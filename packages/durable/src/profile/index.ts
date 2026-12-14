import { createHash } from 'node:crypto';
import { compileGraph, describeRegistry, executionIdentity, FlowError } from 'event-driven-design';
import type { ExecutionIdentityInput, Registry } from 'event-driven-design';
import { canonicalJson } from 'event-driven-design/model';
import type { ComponentDescriptorV2, GraphSpec } from 'event-driven-design/model';
import { joinPolicy, prepareBoundedTasks, waitSignalName } from 'event-driven-design/task-profile';
import { readDurableProfilePin } from '../model/index.js';
import type { DurableProfilePin } from '../model/index.js';
import { signalRetentionHours, pendingSignalsPerWorkspace } from '../signals/model.js';
import { rememberProfile } from './definition.js';

import { profileEligibility, validateRoutedProfileDefinition } from '../model/eligibility.js';
import type { DurableTaskAdapter } from '../model/index.js';
import { record, requireEligible } from '../model/order-declaration.js';
import { isExternalTask } from './external.js';
import type { ExternalAdapter } from './external.js';
import { bindExternal, sha } from './effect.js';
export type { DurableTaskAdapter } from '../model/index.js';

export type DurableProfileOptions = Readonly<{
  graph: GraphSpec;
  registry: Registry;
  identity: Omit<ExecutionIdentityInput, 'graph'>;
  adapters: readonly DurableTaskAdapter[];
  externalAdapters?: Readonly<Record<string, ExternalAdapter>>;
}>;

function prepare(options: DurableProfileOptions) {
  const compiled = compileGraph(options.graph, options.registry);
  if (!compiled.ok) throw new FlowError('PROFILE_INELIGIBLE');
  const passiveCatalog = describeRegistry(options.registry);
  if (!validateRoutedProfileDefinition(options.graph, passiveCatalog, options.adapters).ok) throw new FlowError('PROFILE_INELIGIBLE');
  const { adapters, operators, external } = profileEligibility(options.graph, passiveCatalog, options.adapters);
  const executables = options.externalAdapters === undefined ? {} : record(options.externalAdapters);
  requireEligible(Object.keys(executables).length === (external ? 1 : 0));
  let boundExternal;
  if (external) {
    const { adapter, nodeId } = external;
    requireEligible(isExternalTask(options.registry[adapter.component]!) && Object.hasOwn(executables, adapter.component));
    const executable = bindExternal(adapter, executables[adapter.component] as ExternalAdapter);
    boundExternal = Object.freeze({ nodeId, adapter, executable,
      effectDigest: sha({ nodeId, component: adapter.component, execution: 'external', binding: adapter.binding, order: adapter.order }) });
  }
  const { spec, catalog, registry, invoke, invokeOnce, invokeDelivery } = prepareBoundedTasks(compiled.graph, operators,
    new Set(external ? [external.nodeId] : []));
  const joins = new Map(spec.nodes.flatMap(node => {
    const policy = joinPolicy(registry[node.component]!);
    return policy ? [[node.id, policy] as const] : [];
  }));
  const waits = new Map(spec.nodes.flatMap(node => {
    const name = waitSignalName(registry[node.component]!);
    return name ? [[node.id, name] as const] : [];
  }));
  const { runtimeVersion, policyVersion, serviceProfileDigest, bindings } = options.identity;
  const execution = executionIdentity({ graph: spec, bindings, runtimeVersion, policyVersion, serviceProfileDigest });
  if (execution.status !== 'verified') throw new FlowError('PROFILE_INELIGIBLE');
  if (adapters.length !== bindings.length) throw new FlowError('PROFILE_INELIGIBLE');
  const implementations = new Map(bindings.map(binding => [binding.component, binding.implementationDigest]));
  for (const adapter of adapters) {
    if (!implementations.has(adapter.component) || implementations.get(adapter.component) !== adapter.implementationDigest) {
      throw new FlowError('PROFILE_INELIGIBLE');
    }
    implementations.delete(adapter.component);
  }
  const byComponent = new Map<string, ComponentDescriptorV2>(catalog.components.map(component => [component.id + '@' + component.version, component]));
  const pin = readDurableProfilePin({
    format: 'nodeflow.durable-profile', version: boundExternal ? 2 : 1, executionDigest: execution.digest,
    ...(boundExternal && { effectDigest: boundExternal.effectDigest }),
    adapterDigest: createHash('sha256').update(canonicalJson([...adapters]
      .sort((a, b) => a.component < b.component ? -1 : 1).map(adapter => {
        const { in: input, out: output, configuration } = byComponent.get(adapter.component)!;
        const join = joinPolicy(registry[adapter.component]!);
        const name = waitSignalName(registry[adapter.component]!);
        const wait = name && { name, signalRetentionHours, pendingSignalsPerWorkspace };
        return { adapter, input, output, configuration: configuration ?? null, ...(join && { join }), ...(wait && { wait }) };
      }))).digest('hex'),
  });
  const profile = Object.freeze({ pin, invoke, invokeOnce, invokeDelivery, routed: operators.size > 0 || !!boundExternal });
  rememberProfile(profile, { spec, registry, operators, joins, waits, ...(boundExternal && { external: boundExternal }) });
  return profile;
}

/** Admit a new pure task profile. Application review is the authority for replay safety. */
export function prepareDurableProfile(options: DurableProfileOptions) {
  try { return prepare(options); }
  catch { throw new FlowError('PROFILE_INELIGIBLE'); }
}

/** Resolve only the exact profile recorded for an existing run. */
export function resumeDurableProfile(pin: DurableProfilePin, options: DurableProfileOptions) {
  try {
    const expected = readDurableProfilePin(pin);
    const current = prepare(options);
    if (expected.version === current.pin.version && expected.executionDigest === current.pin.executionDigest &&
        expected.adapterDigest === current.pin.adapterDigest &&
        (expected.version === 1 || (current.pin.version === 2 && expected.effectDigest === current.pin.effectDigest))) {
      return current;
    }
  } catch {
    // Missing or invalid bindings are unavailable for this recorded run.
  }
  throw new FlowError('VERSION_UNAVAILABLE');
}
