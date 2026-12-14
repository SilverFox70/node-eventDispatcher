import { createHash } from 'node:crypto';
import { admitPacket, defineComponent, FlowError } from 'event-driven-design';
import type { Contract, Json, Packet } from 'event-driven-design';
import { canonicalJson } from 'event-driven-design/model';
import type { ExternalTaskAdapter, EffectOrder } from '../model/index.js';
import { exact, identifier, requireEligible, selectedValue } from '../model/order-declaration.js';
import { profileDefinition } from './definition.js';
import type { DurableProfile } from '../steps/model.js';
import type { ExternalAdapter } from './external.js';

export const sha = (value: unknown) => createHash('sha256').update(canonicalJson(value, 10 * 1024 * 1024)).digest('hex');
export function contractDigest(contract: Contract<Json>): string {
  // Reuse the core authoritative contract reader; metadata alone is not a Contract.
  defineComponent({ id: 'contract-check', version: 1, title: 'Contract check', description: '',
    in: { in: contract }, out: {}, create: () => async () => {},
  });
  return sha({ id: contract.id, representationId: contract.representationId, schema: contract.schema });
}
export function bindExternal(declaration: ExternalTaskAdapter, input: ExternalAdapter): ExternalAdapter {
  exact(input, ['implementationDigest', 'requestContract', 'resultContract', 'request', 'send', 'validateResult', 'readEvidence']);
  requireEligible(input.implementationDigest === declaration.binding.adapterImplementationDigest &&
    ['request', 'send', 'validateResult', 'readEvidence'].every(k => typeof input[k as keyof ExternalAdapter] === 'function') &&
    contractDigest(input.requestContract) === declaration.binding.requestContractDigest &&
    contractDigest(input.resultContract) === declaration.binding.resultContractDigest);
  return Object.freeze({ ...input });
}
/** Preview the same retained identity that guarded staging will later register. No SQL/provider work. */
export function deriveEffectOrder(profile: DurableProfile, workspaceId: string, rootPacket: Packet): Omit<EffectOrder, 'runId'> {
  let definition: ReturnType<typeof profileDefinition>;
  try { definition = profileDefinition(profile); requireEligible(definition.external); }
  catch { throw new FlowError('PROFILE_INELIGIBLE'); }
  try {
    const { nodeId, adapter, effectDigest } = definition.external!;
    const packet = admitPacket(rootPacket);
    const root = Object.values(definition.spec.inputs)[0]!;
    const rootNode = definition.spec.nodes.find(n => n.id === root.node)!;
    const contract = definition.registry[rootNode.component]!.in[root.port] as Contract<Json>;
    requireEligible(contract.validate(packet.value));
    const selection = adapter.order.root;
    requireEligible(identifier(workspaceId) && selectedValue(packet.value, selection.workspace) === workspaceId);
    const resource = Object.fromEntries(Object.entries(selection.resource).map(([key, path]) => {
      const value = selectedValue(packet.value, path); requireEligible(identifier(value)); return [key, value];
    }));
    const revision = selectedValue(packet.value, selection.revision);
    requireEligible(typeof revision === 'number' && Number.isInteger(revision) && revision >= 1 && revision <= 2147483647);
    const identity = { workspaceId, namespace: adapter.order.namespace, resource };
    return Object.freeze({ nodeId, effectDigest, provider: adapter.binding.provider, policyVersion: adapter.binding.policyVersion,
      resourceKey: 'dor1:' + sha(identity), businessKey: 'dob1:' + sha({ ...identity, revision }), revision });
  } catch { throw new FlowError('INVALID_SUBMISSION'); }
}
