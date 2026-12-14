import { randomUUID } from 'node:crypto';
import { FlowError } from 'event-driven-design';
import type { Pool, PoolClient } from 'pg';
import type { ClaimIdentity, DurableProfile, StepScope } from '../steps/model.js';
import type { PrePermitFailureReceipt, RoutedPreparation } from '../steps/model.js';
import { sha } from '../profile/effect.js';
import { inTransaction } from './transaction.js';
import { activeTarget, mappedRequest, requireOrder, routedTarget, selectedIdentityAgrees } from './routed-target.js';
import type { RoutedTarget } from './routed-target.js';
import { saveStepOutcome } from './outcome.js';
import { clearPartialJoins, remainingBudget } from './run-timing.js';
import { closeWaits } from '../signals/inbox.js';
import { settleEffectPositions } from './effect-lifecycle.js';
export async function prepermitReceipt(client: PoolClient, target: RoutedTarget, claim: ClaimIdentity): Promise<PrePermitFailureReceipt | null> {
  const { rows: [row] } = await client.query<{
    worker_id: string;
    epoch: number;
    outcome_id: string;
    failure_code: PrePermitFailureReceipt['failureCode'];
    input_fingerprint: string;
  }>('SELECT * FROM nodeflow_durable.external_prepermit_failures WHERE step_id=$1', [claim.stepId]);
  if (!row)
    return null;
  if (row.worker_id !== claim.workerId || row.epoch !== claim.epoch || row.input_fingerprint !== failureFingerprint(target, row.failure_code))
    throw new FlowError('STALE_CLAIM');
  return Object.freeze({ stepId: claim.stepId, nodeId: target.step.node_id, outcomeId: row.outcome_id, failureCode: row.failure_code, outputPacketId: null });
}
const failureFingerprint = (target: RoutedTarget, failureCode: string) => sha({ input: target.input, order: target.manifest.order, failureCode });
async function failBeforePermit(client: PoolClient, scope: StepScope, target: RoutedTarget, claim: ClaimIdentity, failureCode: PrePermitFailureReceipt['failureCode']): Promise<RoutedPreparation> {
  const saved = await saveStepOutcome(client, scope.runId, claim.stepId, target.step.node_id, target.input.packetId, target.definition, { fingerprint: failureFingerprint(target, failureCode), packet: null, failureCode }, claim.stepId);
  // Check the still-live ready claim at the last boundary before changing its status.
  await activeTarget(client, scope, target, claim);
  await client.query("UPDATE nodeflow_durable.steps SET status='failed' WHERE step_id=$1", [claim.stepId]);
  await client.query("UPDATE nodeflow_durable.workflow_runs SET status='failed',terminal_at=clock_timestamp() WHERE run_id=$1", [scope.runId]);
  const query = (sql: string, values: readonly unknown[]) => client.query(sql, [...values]);
  await clearPartialJoins(query, scope.runId);
  await closeWaits(query, scope.runId);
  await settleEffectPositions(query, scope.runId);
  await client.query(`INSERT INTO nodeflow_durable.external_prepermit_failures
  (step_id,run_id,node_id,worker_id,epoch,input_fingerprint,outcome_id,failure_code,execution_digest,adapter_digest,effect_digest)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [claim.stepId, scope.runId, target.step.node_id, claim.workerId, claim.epoch, failureFingerprint(target, failureCode), saved.outcomeId, failureCode,
    target.run.execution_digest, target.run.adapter_digest, target.run.effect_digest]);
  if (await remainingBudget(client, scope.runId) === 0)
    throw new FlowError('RUN_TERMINATED');
  const { rows: [lease] } = await client.query<{
    live: boolean;
  }>('SELECT lease_expires_at>clock_timestamp() AS live FROM nodeflow_durable.steps WHERE step_id=$1', [claim.stepId]);
  if (!lease!.live)
    throw new FlowError('STALE_CLAIM');
  return { status: 'failed-before-permit', receipt: { stepId: claim.stepId, nodeId: target.step.node_id, outcomeId: saved.outcomeId, failureCode, outputPacketId: null } };
}
export function prepareRoutedExternalOperation(pool: Pool, scope: StepScope, profile: DurableProfile, claim: ClaimIdentity): Promise<RoutedPreparation> {
  claim = { ...claim };
  return inTransaction(pool, async (client) => {
    const target = await routedTarget(client, scope, profile, claim.stepId);
    const replay = await prepermitReceipt(client, target, claim);
    if (replay)
      return { status: 'failed-before-permit', receipt: replay };
    await activeTarget(client, scope, target, claim);
    await requireOrder(client, scope, target);
    const { rows: [existing] } = await client.query<{
      operation_id: string;
      state: string;
      fingerprint: string;
      intent_step_id: string | null;
      intent_epoch: number | null;
      intent_worker: string | null;
      intent_at: Date | null;
    }>(`SELECT o.* FROM nodeflow_durable.external_operations o
    JOIN nodeflow_durable.external_step_operations link USING(operation_id) WHERE link.step_id=$1`, [claim.stepId]);
    if (existing && (existing.state !== 'prepared' ||
      [existing.intent_step_id, existing.intent_epoch, existing.intent_worker, existing.intent_at].some(value => value !== null)))
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    if (!selectedIdentityAgrees(target))
      return failBeforePermit(client, scope, target, claim, 'INPUT_CONFLICT');
    const mapped = mappedRequest(target);
    if (!mapped)
      return failBeforePermit(client, scope, target, claim, 'INVALID_EXTERNAL_OPERATION');
    if (existing) {
      if (existing.fingerprint !== mapped.fingerprint)
        throw new FlowError('EXTERNAL_OPERATION_HELD');
      await activeTarget(client, scope, target, claim);
      return { status: 'prepared', operation: { operationId: existing.operation_id, state: 'prepared' } };
    }
    const { order } = target.manifest, operationId = randomUUID();
    const { rows } = await client.query(`SELECT 1 FROM nodeflow_durable.external_operations WHERE workspace_id=$1 AND provider=$2
    AND (business_key=$3 OR (resource_key=$4 AND resource_revision >= $5))`, [scope.workspaceId, order.provider, order.businessKey, order.resourceKey, order.revision]);
    if (rows.length)
      throw new FlowError('INPUT_CONFLICT');
    await client.query(`INSERT INTO nodeflow_durable.external_operations
    (operation_id,workspace_id,provider,business_key,resource_key,resource_revision,policy_version,fingerprint,order_position_id)
    SELECT $1,$2,$3,$4,$5,$6,$7,$8,position_id FROM nodeflow_durable.effect_order_positions WHERE run_id=$9`, [operationId, scope.workspaceId, order.provider, order.businessKey, order.resourceKey, order.revision, order.policyVersion, mapped.fingerprint, scope.runId]);
    await client.query('INSERT INTO nodeflow_durable.external_step_operations VALUES($1,$2)', [claim.stepId, operationId]);
    await activeTarget(client, scope, target, claim);
    return { status: 'prepared', operation: { operationId, state: 'prepared' } };
  });
}
