import { admitPacket, FlowError } from 'event-driven-design';
import { canonicalJson } from 'event-driven-design/model';
import type { EffectOrder, EffectOrderDeclaration, ExternalTaskAdapter } from '../model/index.js';
import { checkOrder, digest, exact, identifier, selectedValue } from '../model/order-declaration.js';
import { deriveEffectOrder, sha } from '../profile/effect.js';
import { profileDefinition } from '../profile/definition.js';
import type { DurableProfile } from '../steps/model.js';

export type StoredRunPin = {
  profile_version: number; effect_digest: string | null; effect_manifest: string | null;
  run_id: string; workspace_id: string; job_id: string; input_json: string;
};
export type EffectManifest = Readonly<{
  nodeId: string; component: string; execution: 'external'; binding: ExternalTaskAdapter['binding'];
  orderDeclaration: EffectOrderDeclaration; effectDigest: string; order: EffectOrder;
}>;
export function manifestFor(profile: DurableProfile, workspace: string, root: unknown, runId: string): EffectManifest {
  const { external } = profileDefinition(profile);
  if (profile.pin.version !== 2 || !external) throw new FlowError('PROFILE_INELIGIBLE');
  const order = deriveEffectOrder(profile, workspace, admitPacket(root));
  return { nodeId: external.nodeId, component: external.adapter.component, execution: 'external',
    binding: external.adapter.binding, orderDeclaration: external.adapter.order,
    effectDigest: external.effectDigest, order: { ...order, runId } };
}
/** Validate retained metadata before it can determine execution class; never default malformed v2 to compute. */
export function readEffectManifest(run: StoredRunPin): EffectManifest | null {
  try {
    if (run.profile_version === 1 && run.effect_digest === null && run.effect_manifest === null) return null;
    if (run.profile_version !== 2 || typeof run.effect_manifest !== 'string') throw Error();
    const m = JSON.parse(run.effect_manifest) as EffectManifest;
    exact(m, ['nodeId','component','execution','binding','orderDeclaration','effectDigest','order']);
    exact(m.binding, ['provider','policyVersion','requestContractDigest','resultContractDigest','adapterImplementationDigest','prePermitClaimLimit']);
    exact(m.order, ['provider','resourceKey','businessKey','revision','policyVersion','nodeId','effectDigest','runId']);
    checkOrder(m.orderDeclaration);
    if (canonicalJson(m) !== run.effect_manifest || m.execution !== 'external' || m.effectDigest !== run.effect_digest ||
      m.effectDigest !== sha({ nodeId: m.nodeId, component: m.component, execution: m.execution, binding: m.binding, order: m.orderDeclaration }) ||
      m.binding.prePermitClaimLimit !== 3 || ![m.binding.requestContractDigest,m.binding.resultContractDigest,m.binding.adapterImplementationDigest].every(digest) || !identifier(m.binding.provider) || !identifier(m.binding.policyVersion) ||
      m.order.runId !== run.run_id || m.order.nodeId !== m.nodeId || m.order.effectDigest !== m.effectDigest ||
      m.order.provider !== m.binding.provider || m.order.policyVersion !== m.binding.policyVersion) throw Error();
    const inputs = Object.values(JSON.parse(run.input_json)) as unknown[][];
    if (inputs.length !== 1 || !Array.isArray(inputs[0]) || inputs[0].length !== 1) throw Error();
    const root = admitPacket(inputs[0][0]);
    const select = m.orderDeclaration.root;
    if (root.jobId !== run.job_id || selectedValue(root.value, select.workspace) !== run.workspace_id) throw Error();
    const resource = Object.fromEntries(Object.entries(select.resource).map(([key, path]) => {
      const value = selectedValue(root.value, path); if (!identifier(value)) throw Error(); return [key, value];
    }));
    const revision = selectedValue(root.value, select.revision);
    if (!Number.isInteger(revision) || Number(revision) < 1 || Number(revision) > 2147483647 || revision !== m.order.revision) throw Error();
    const identity = { workspaceId: run.workspace_id, namespace: m.orderDeclaration.namespace, resource };
    if (m.order.resourceKey !== 'dor1:' + sha(identity) || m.order.businessKey !== 'dob1:' + sha({ ...identity, revision })) throw Error();
    return m;
  } catch { throw new FlowError('VERSION_UNAVAILABLE'); }
}
export function checkStoredProfile(profile: DurableProfile, run: StoredRunPin): void {
  const manifest = readEffectManifest(run);
  if (profile.pin.version !== run.profile_version || (manifest &&
    (profile.pin.version !== 2 || profile.pin.effectDigest !== run.effect_digest))) throw new FlowError('VERSION_UNAVAILABLE');
  if (manifest) {
    const definition = profileDefinition(profile), rootName = Object.keys(definition.spec.inputs)[0]!;
    const root = (JSON.parse(run.input_json) as Record<string, unknown[]>)[rootName]?.[0];
    try {
      if (canonicalJson(manifestFor(profile, run.workspace_id, root, run.run_id)) !== run.effect_manifest) throw Error();
    } catch { throw new FlowError('VERSION_UNAVAILABLE'); }
  }
}
