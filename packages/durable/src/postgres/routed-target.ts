import { freezeJson } from '../submission/immutable-json.js';
import { admitPacket, FlowError } from 'event-driven-design';
import type { PoolClient } from 'pg';
import type { ClaimIdentity, DurableProfile, StepScope } from '../steps/model.js';
import { checkPin, checkScope, serialize } from '../steps/model.js';
import { selectedValue } from '../model/order-declaration.js';
import { readOperation } from '../operations/model.js';
import { readEffectManifest } from './effect-manifest.js';
import { lockRun, remainingBudget } from './run-timing.js';
export async function routedTarget(client: PoolClient, scope: StepScope, profile: DurableProfile, stepId: string) {
  checkScope(scope, stepId);
  const run = await lockRun(client, scope);
  const definition = checkPin(profile, run.execution_digest, run.adapter_digest, run);
  if (run.profile_version !== 2 || !definition.external)
    throw new FlowError('PROFILE_INELIGIBLE');
  const { rows: [step] } = await client.query<{
    step_id: string;
    node_id: string;
    input_packet_id: string;
    envelope: string;
    execution_class: string;
    status: string;
    epoch: number;
    lease_owner: string | null;
    live: boolean;
  }>(`SELECT s.*,p.envelope,s.lease_expires_at>clock_timestamp() AS live FROM nodeflow_durable.steps s
  JOIN nodeflow_durable.step_packets p ON (p.run_id,p.packet_id)=(s.run_id,s.input_packet_id)
  WHERE s.run_id=$1 AND s.step_id=$2`, [scope.runId, stepId]);
  if (!step)
    throw new FlowError('STEP_NOT_FOUND');
  if (step.execution_class !== 'external' || step.node_id !== definition.external.nodeId)
    throw new FlowError('EXTERNAL_EXECUTION_REQUIRED');
  const manifest = readEffectManifest(run)!;
  return { run, definition, external: definition.external, manifest, step, input: admitPacket(JSON.parse(step.envelope)) };
}
export type RoutedTarget = Awaited<ReturnType<typeof routedTarget>>;
export async function activeTarget(client: PoolClient, scope: StepScope, target: RoutedTarget, claim?: ClaimIdentity) {
  const remaining = await remainingBudget(client, scope.runId);
  if (target.run.status !== 'queued' || remaining === 0)
    throw new FlowError('RUN_TERMINATED');
  if (claim) {
    const { rows: [row] } = await client.query<{
      live: boolean;
    }>(`SELECT status='ready' AND epoch=$2 AND lease_owner=$3
    AND lease_expires_at>clock_timestamp() AS live FROM nodeflow_durable.steps WHERE step_id=$1`, [claim.stepId, claim.epoch, claim.workerId]);
    if (!row?.live)
      throw new FlowError('STALE_CLAIM');
  }
  return remaining;
}
export async function requireOrder(client: PoolClient, scope: StepScope, target: RoutedTarget) {
  const order = target.manifest.order;
  const { rows: [row] } = await client.query<{
    blocked: boolean;
  }>(`SELECT
  EXISTS(SELECT 1 FROM nodeflow_durable.effect_order_positions WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3
    AND resource_revision<$4 AND state='open') OR
  EXISTS(SELECT 1 FROM nodeflow_durable.external_operations WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3
    AND resource_revision<$4 AND state NOT IN ('succeeded','mismatch','abandoned')) AS blocked`, [scope.workspaceId, order.provider, order.resourceKey, order.revision]);
  if (row!.blocked)
    throw new FlowError('EFFECT_ORDER_BLOCKED');
}
/** Runtime-owned identity checks stay distinct from unknown mapper exceptions. */
export function selectedIdentityAgrees(target: RoutedTarget): boolean {
  try {
    const { manifest, input, run } = target;
    const saved = Object.values(JSON.parse(run.input_json) as Record<string, unknown[]>)[0]![0];
    const root = admitPacket(saved), a = manifest.orderDeclaration.root, b = manifest.orderDeclaration.effect;
    return input.jobId === root.jobId &&
      serialize(selectedValue(input.value, b.workspace)) === serialize(selectedValue(root.value, a.workspace)) &&
      serialize(selectedValue(input.value, b.revision)) === serialize(selectedValue(root.value, a.revision)) &&
      Object.keys(a.resource).every(k => serialize(selectedValue(input.value, b.resource[k]!)) === serialize(selectedValue(root.value, a.resource[k]!)));
  }
  catch {
    return false;
  }
}
export function mappedRequest(target: RoutedTarget) {
  const { runId: omittedRun, nodeId: omittedNode, effectDigest: omittedDigest, ...identity } = target.manifest.order;
  void omittedRun;
  void omittedNode;
  void omittedDigest;
  // An exception from this trusted deterministic callback is never a permanent input classification.
  const mapped = target.external.executable.request(target.input, Object.freeze(identity));
  try {
    const parsed = readOperation(mapped);
    const { provider, resourceKey, businessKey, revision, policyVersion } = parsed.request;
    if (serialize({ provider, resourceKey, businessKey, revision, policyVersion }) !== serialize(identity) ||
      !target.external.executable.requestContract.validate(parsed.request.payload))
      return null;
    freezeJson(parsed.request);
    return parsed;
  }
  catch {
    return null;
  }
}
