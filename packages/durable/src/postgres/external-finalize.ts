import { randomUUID } from 'node:crypto';
import { derivePacket, FlowError } from 'event-driven-design';
import type { Json } from 'event-driven-design';
import type { Pool, PoolClient } from 'pg';
import type { DurableProfile, StepScope } from '../steps/model.js';
import { checkPin, checkScope, contractAt, serialize } from '../steps/model.js';
import type { ExternalFinalization, RoutedEffectReceipt } from '../steps/model.js';
import { sha } from '../profile/effect.js';
import { inTransaction } from './transaction.js';
import { activeTarget, routedTarget } from './routed-target.js';
import { clearPartialJoins, finishRunIfDone, lockRun, remainingBudget } from './run-timing.js';
import { materializeRoute } from './routing-materialize.js';
import { saveStepOutcome } from './outcome.js';
import { closeWaits } from '../signals/inbox.js';
import { settleEffectPositions } from './effect-lifecycle.js';
export async function savedFinalization(client: PoolClient, scope: StepScope, command: ExternalFinalization): Promise<RoutedEffectReceipt | null> {
  const { rows: [row] } = await client.query<{
    operation_id: string;
    step_id: string;
    outcome_id: string;
    output_packet_id: string | null;
    disposition: 'succeeded' | 'mismatch';
    admitted: boolean | null;
  }>(`SELECT f.*,c.admitted FROM nodeflow_durable.external_finalizations f
  JOIN nodeflow_durable.steps s USING(step_id) LEFT JOIN nodeflow_durable.routing_commits c USING(step_id)
  WHERE s.run_id=$1 AND f.operation_id=$2`, [scope.runId, command.operationId]);
  if (!row)
    return null;
  if (row.step_id !== command.stepId)
    throw new FlowError('OUTCOME_CONFLICT');
  return Object.freeze({ stepId: row.step_id, operationId: row.operation_id, outcomeId: row.outcome_id,
    outputPacketId: row.output_packet_id, disposition: row.disposition,
    routing: row.disposition === 'mismatch' ? 'none' : row.admitted ? 'committed' : 'pending' });
}
/** One owner for normal results and evidence reconciliation. Never sends or accepts output JSON. */
export async function finalizeExternalInTransaction(client: PoolClient, scope: StepScope, profile: DurableProfile, command: ExternalFinalization, disposition: 'succeeded' | 'mismatch' = 'succeeded'): Promise<RoutedEffectReceipt> {
  command = JSON.parse(serialize(command)) as ExternalFinalization;
  checkScope(checkScope(scope, command.stepId), command.operationId);
  if (Object.keys(command).length !== 3 || !Number.isInteger(command.expectedRevision) || command.expectedRevision < 0 || command.expectedRevision > 2147483647)
    throw new FlowError('INVALID_RECONCILIATION_COMMAND');
  const run = await lockRun(client, scope);
  checkPin(profile, run.execution_digest, run.adapter_digest, run);
  if (run.profile_version !== 2)
    throw new FlowError('PROFILE_INELIGIBLE');
  const replay = await savedFinalization(client, scope, command);
  if (replay)
    return replay;
  const target = await routedTarget(client, scope, profile, command.stepId);
  await activeTarget(client, scope, target);
  const { rows: [op] } = await client.query<{
    state: string;
    result_json: string | null;
    resolution_revision: number;
  }>(`SELECT o.* FROM nodeflow_durable.external_operations o
  JOIN nodeflow_durable.external_step_operations link USING(operation_id) WHERE link.step_id=$1 AND o.operation_id=$2 AND o.order_position_id IS NOT NULL`, [command.stepId, command.operationId]);
  if (!op)
    throw new FlowError('EXTERNAL_OPERATION_NOT_FOUND');
  if (op.resolution_revision !== command.expectedRevision)
    throw new FlowError('STALE_RECONCILIATION');
  if (op.state !== disposition)
    throw new FlowError('EXTERNAL_OPERATION_HELD');
  if (disposition === 'mismatch') {
    const saved = await saveStepOutcome(client, scope.runId, command.stepId, target.step.node_id, target.input.packetId, target.definition, { fingerprint: sha({ disposition }), packet: null, failureCode: 'PROVIDER_MISMATCH' }, command.stepId);
    await client.query(`INSERT INTO nodeflow_durable.external_finalizations
    (operation_id,step_id,outcome_id,result_fingerprint,output_packet_id,disposition) VALUES($1,$2,$3,$4,NULL,'mismatch')`, [command.operationId, command.stepId, saved.outcomeId, sha({ disposition })]);
    await client.query("UPDATE nodeflow_durable.steps SET status='failed' WHERE step_id=$1", [command.stepId]);
    await client.query("UPDATE nodeflow_durable.workflow_runs SET status='failed',terminal_at=clock_timestamp() WHERE run_id=$1", [scope.runId]);
    const query = (sql: string, values: readonly unknown[]) => client.query(sql, [...values]);
    await clearPartialJoins(query, scope.runId);
    await closeWaits(query, scope.runId);
    await settleEffectPositions(query, scope.runId);
    if (await remainingBudget(client, scope.runId) === 0)
      throw new FlowError('RUN_TERMINATED');
    return { stepId: command.stepId, operationId: command.operationId, outcomeId: saved.outcomeId, outputPacketId: null, disposition: 'mismatch', routing: 'none' };
  }
  if (op.result_json === null)
    throw new FlowError('EXTERNAL_OPERATION_HELD');
  const result = JSON.parse(op.result_json) as Json;
  if (!target.external.executable.resultContract.validate(result))
    throw new FlowError('INVALID_PROVIDER_EVIDENCE');
  const envelope = derivePacket({ operationId: command.operationId, providerResult: result }, [target.input]);
  if (!contractAt(target.definition, target.step.node_id, 'out').validate(envelope.value))
    throw new FlowError('OUTPUT_CONTRACT');
  const outcomeId = randomUUID(), outputs = serialize([{ port: 'out', packet: envelope }]);
  await client.query(`INSERT INTO nodeflow_durable.external_finalizations
  (operation_id,step_id,outcome_id,result_fingerprint,output_packet_id,disposition) VALUES($1,$2,$3,$4,$5,'succeeded')`, [command.operationId, command.stepId, outcomeId, sha(result), envelope.packetId]);
  await client.query("UPDATE nodeflow_durable.steps SET status='routing' WHERE step_id=$1", [command.stepId]);
  await client.query('INSERT INTO nodeflow_durable.routing_commits(step_id,run_id,fingerprint,outputs) VALUES($1,$2,$3,$4)', [command.stepId, scope.runId, sha(result), outputs]);
  const admitted = await materializeRoute(client, scope.runId, target.definition, { step_id: command.stepId, node_id: target.step.node_id, input_packet_id: target.input.packetId, outputs });
  await activeTarget(client, scope, target);
  await finishRunIfDone(client, scope.runId);
  if (await remainingBudget(client, scope.runId) === 0)
    throw new FlowError('RUN_TERMINATED');
  return Object.freeze({ stepId: command.stepId, operationId: command.operationId, outcomeId, outputPacketId: envelope.packetId,
    disposition: 'succeeded', routing: admitted ? 'committed' : 'pending' });
}
export function finalizeExternalStep(pool: Pool, scope: StepScope, profile: DurableProfile, command: ExternalFinalization) {
  return inTransaction(pool, client => finalizeExternalInTransaction(client, scope, profile, command));
}
export function listPendingExternalFinalizations(pool: Pool, scope: StepScope, profile: DurableProfile, limit = 100) {
  scope = checkScope(scope);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    throw new FlowError('INVALID_CLAIM_LIMIT');
  return inTransaction(pool, async (client) => {
    const run = await lockRun(client, scope);
    checkPin(profile, run.execution_digest, run.adapter_digest, run);
    if (run.profile_version !== 2)
      throw new FlowError('PROFILE_INELIGIBLE');
    if (run.status !== 'queued' || await remainingBudget(client, scope.runId) === 0)
      return [];
    const { rows } = await client.query<{
      step_id: string;
      operation_id: string;
      resolution_revision: number;
    }>(`SELECT link.step_id,o.operation_id,o.resolution_revision
    FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations link USING(operation_id)
    JOIN nodeflow_durable.steps s USING(step_id) LEFT JOIN nodeflow_durable.external_finalizations f USING(operation_id)
    WHERE s.run_id=$1 AND o.state='succeeded' AND f.operation_id IS NULL ORDER BY link.step_id LIMIT $2`, [scope.runId, limit]);
    return rows.map(row => Object.freeze({ stepId: row.step_id, operationId: row.operation_id, expectedRevision: row.resolution_revision }));
  });
}
