import { canonicalJson, validateGraph } from 'event-driven-design/model';
import type { Catalog, GraphSpec, ComponentDescriptorV2, ValidationResult } from 'event-driven-design/model';
import type { DurableTaskAdapter, ExternalTaskAdapter, PureTaskAdapter } from './index.js';
import { checkOrder, checkSelectionSchema, digest, exact, identifier, requireEligible } from './order-declaration.js';

const operatorNames = ['broadcast', 'filter', 'merge', 'join-by-key', 'wait'];
/** Shared passive eligibility. Live preparation additionally checks trusted executable identities. */
export function profileEligibility(spec: GraphSpec, catalog: Catalog, input: readonly DurableTaskAdapter[]) {
  const adapters = JSON.parse(canonicalJson(input, 1024 * 1024)) as DurableTaskAdapter[];
  requireEligible(Array.isArray(adapters));
  const descriptors = new Map<string, ComponentDescriptorV2>(catalog.components.map(c => [c.id + '@' + c.version, c]));
  const used = new Set(spec.nodes.map(n => n.component));
  requireEligible(adapters.length === used.size);
  const seen = new Set<string>();
  const operators = new Map<string, NonNullable<PureTaskAdapter['operator']>>();
  let external: { nodeId: string; adapter: ExternalTaskAdapter } | undefined;
  for (const adapter of adapters) {
    requireEligible(adapter && used.has(adapter.component) && !seen.has(adapter.component) && digest(adapter.implementationDigest));
    seen.add(adapter.component);
    if (adapter.adapterVersion === 1) {
      exact(adapter, Object.hasOwn(adapter, 'operator') ? ['component', 'implementationDigest', 'adapterVersion', 'replayPolicy', 'operator'] :
        ['component', 'implementationDigest', 'adapterVersion', 'replayPolicy']);
      requireEligible(adapter.replayPolicy === 'pure');
      if (Object.hasOwn(adapter, 'operator')) {
        requireEligible(adapter.operator && operatorNames.includes(adapter.operator)); operators.set(adapter.component, adapter.operator);
      }
    } else {
      exact(adapter, ['component', 'implementationDigest', 'adapterVersion', 'execution', 'order', 'binding']);
      requireEligible(adapter.adapterVersion === 2 && adapter.execution === 'external' && !external);
      checkOrder(adapter.order);
      const binding = exact(adapter.binding, ['provider', 'policyVersion', 'requestContractDigest', 'resultContractDigest', 'adapterImplementationDigest', 'prePermitClaimLimit']);
      requireEligible(identifier(binding.provider) && identifier(binding.policyVersion) && binding.prePermitClaimLimit === 3 &&
        [binding.requestContractDigest, binding.resultContractDigest, binding.adapterImplementationDigest].every(digest));
      const nodes = spec.nodes.filter(n => n.component === adapter.component);
      requireEligible(nodes.length === 1);
      const node = nodes[0]!, descriptor = descriptors.get(node.component)!;
      requireEligible(!Object.hasOwn(node, 'retry') && !Object.hasOwn(descriptor, 'configuration') &&
        canonicalJson(Object.keys(descriptor.in)) === '["in"]' && canonicalJson(Object.keys(descriptor.out)) === '["out"]');
      checkSelectionSchema(descriptor.in.in!.schema, adapter.order.effect);
      external = { nodeId: node.id, adapter };
    }
  }
  for (const descriptor of catalog.components) {
    requireEligible((operators.get(descriptor.id + '@' + descriptor.version) === 'join-by-key' || Object.keys(descriptor.in).length <= 32) &&
      Object.keys(descriptor.out).length <= 32);
  }
  if (external) {
    requireEligible(Object.keys(spec.inputs).length === 1 && Object.keys(spec.outputs).length === 1);
    const root = Object.values(spec.inputs)[0]!;
    const component = spec.nodes.find(n => n.id === root.node)!;
    checkSelectionSchema(descriptors.get(component.component)!.in[root.port]!.schema, external.adapter.order.root);
  }
  return { adapters, operators, external };
}

/** Browser-safe structure/selector validation never imports adapters, factories or a store. */
export function validateRoutedProfileDefinition(spec: unknown, catalog: Catalog, adapters: readonly DurableTaskAdapter[]): ValidationResult {
  const result = validateGraph(spec, catalog);
  if (!result.ok) return result;
  try {
    const safeSpec = JSON.parse(canonicalJson(spec, 10 * 1024 * 1024)) as GraphSpec;
    const safeCatalog = JSON.parse(canonicalJson(catalog, 10 * 1024 * 1024)) as Catalog;
    profileEligibility(safeSpec, safeCatalog, adapters);
    return { ok: true };
  } catch { return { ok: false, issues: [{ code: 'PROFILE_INELIGIBLE', path: '$' }] }; }
}
