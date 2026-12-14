import { settleEffectPositions } from './effect-lifecycle.js';
import { readEffectManifest } from './effect-manifest.js';
import type { StoredRunPin } from './effect-manifest.js';
import { FlowError } from 'event-driven-design';
import type { Pool, PoolClient } from 'pg';
import type { RunStatus } from '../scheduling/policy.js';
import { closeWaits } from '../signals/inbox.js';
import { checkScope } from '../steps/model.js';
import type { StepScope } from '../steps/model.js';
import { lockRunResources, releasePreparedOperations } from './prepared-abandonment.js';
import type { SubmissionQuery } from './stage.js';
import { inTransaction } from './transaction.js';

/** Shared prefix for pool-owned and caller-owned mutation transactions. */
async function lockRunInTransaction(query: SubmissionQuery, scope: StepScope, extra?: { provider: string; resourceKey: string }) {
  const { rows: [run] } = await query<StoredRunPin & {
    execution_digest: string; adapter_digest: string; timeout_ms: number | null;
    deadline_at: Date | null; not_before: Date | null; status: RunStatus; terminal_at: Date | null; join_failure_code: string | null;
  }>(`SELECT run_id,workspace_id,job_id,execution_digest,adapter_digest,timeout_ms,deadline_at,not_before,status,terminal_at,join_failure_code,
    profile_version,effect_digest,effect_manifest,CASE WHEN profile_version=2 THEN input_json ELSE '{}' END AS input_json
    FROM nodeflow_durable.workflow_runs WHERE workspace_id=$1 AND run_id=$2::uuid FOR UPDATE`, [scope.workspaceId, scope.runId]);
  if (!run) return;
  readEffectManifest(run);
  if (extra) {
    if (run.profile_version !== 1) throw new FlowError('PROFILE_INELIGIBLE');
    await query('INSERT INTO nodeflow_durable.external_resources VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [scope.workspaceId,extra.provider,extra.resourceKey]);
  }
  await lockRunResources(query, scope.runId, extra && { ...extra, workspaceId: scope.workspaceId });
  if (run.profile_version === 2) {
    await query('SELECT step_id FROM nodeflow_durable.steps WHERE run_id=$1 ORDER BY step_id FOR UPDATE', [scope.runId]);
    await query(`SELECT o.operation_id FROM nodeflow_durable.external_operations o
      JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id
      WHERE p.run_id=$1 ORDER BY o.operation_id FOR UPDATE OF o`, [scope.runId]);
    await query('SELECT position_id FROM nodeflow_durable.effect_order_positions WHERE run_id=$1 ORDER BY position_id FOR UPDATE', [scope.runId]);
  }
  return run;
}

export async function lockRun(client: PoolClient, scope: StepScope, missingCode = 'RUN_NOT_FOUND', extra?: { provider: string; resourceKey: string }) {
  const run = await lockRunInTransaction((sql, values) => client.query(sql, [...values]), scope, extra);
  if (!run) throw new FlowError(missingCode);
  return run;
}

export async function remainingBudget(client: PoolClient, runId: string): Promise<number | null> {
  const { rows: [row] } = await client.query<{ remaining: number | null }>(`
    SELECT CASE WHEN deadline_at IS NOT NULL THEN
      greatest(0,floor(extract(epoch FROM (deadline_at-clock_timestamp()))*1000))::integer END AS remaining
    FROM nodeflow_durable.workflow_runs WHERE run_id=$1::uuid`, [runId]);
  return row!.remaining;
}

export async function requireActiveRun(client: PoolClient, scope: StepScope, extra?: { provider: string; resourceKey: string }) {
  const run = await lockRun(client, scope, 'RUN_NOT_FOUND', extra);
  const remaining = await remainingBudget(client, scope.runId);
  if (run.status !== 'queued' || (remaining !== null && remaining <= 0)) throw new FlowError('RUN_TERMINATED');
  return run;
}

export async function clearPartialJoins(query: SubmissionQuery, runId: string) {
  await query('DELETE FROM nodeflow_durable.join_groups WHERE run_id=$1::uuid', [runId]);
}

export async function holdRun(client: PoolClient, runId: string, status: 'timed-out' | 'cancelled'): Promise<void> {
  const query: SubmissionQuery = (sql, values) => client.query(sql, [...values]);
  await lockRunResources(query, runId);
  await terminateRun(query, runId, status);
  await client.query(`UPDATE nodeflow_durable.external_operations o
    SET state='uncertain', resolution_revision=resolution_revision+1
    FROM nodeflow_durable.steps s
    WHERE o.intent_step_id=s.step_id AND s.run_id=$1::uuid AND o.state='invocation-intent'`, [runId]);
}

async function terminateRun(query: SubmissionQuery, runId: string, status: 'timed-out' | 'cancelled') {
  await query(`UPDATE nodeflow_durable.workflow_runs SET status=$2, terminal_at=clock_timestamp()
    WHERE run_id=$1::uuid AND status='queued'`, [runId, status]);
  await clearPartialJoins(query, runId);
  await closeWaits(query, runId);
  if (status === 'cancelled') await releasePreparedOperations(query, runId);
  await settleEffectPositions(query, runId);
}

/** Await in a caller-owned Read Committed transaction. The caller owns authorization
 * and any application preconditions. An operation with evidence of invocation
 * prevents cancellation through this entry point.
 */
export async function abandonPreparedRunInTransaction(query: SubmissionQuery, scope: StepScope):
Promise<'stale' | 'invoked' | 'abandoned'> {
  const { workspaceId, runId } = checkScope(scope);
  const run = await lockRunInTransaction(query, { workspaceId, runId });
  if (run?.status !== 'queued') return 'stale';
  // The resource/step prefix may have waited: recheck the database deadline now.
  const { rows: [clock] } = await query<{ due: boolean }>(`SELECT deadline_at IS NULL OR deadline_at>clock_timestamp() AS due
    FROM nodeflow_durable.workflow_runs WHERE run_id=$1::uuid`, [runId]);
  if (!clock!.due) return 'stale';
  const { rows: [effect] } = await query<{ invoked: boolean }>(`
    SELECT EXISTS (
      SELECT 1 FROM nodeflow_durable.external_step_operations link
      JOIN nodeflow_durable.steps s USING (step_id)
      JOIN nodeflow_durable.external_operations o USING (operation_id)
      WHERE s.run_id=$1::uuid AND o.intent_step_id IS NOT NULL
    ) AS invoked
  `, [runId]);
  if (effect!.invoked) return 'invoked';
  await terminateRun(query, runId, 'cancelled');
  return 'abandoned';
}

export async function finishRunIfDone(client: PoolClient, runId: string): Promise<void> {
  const { rowCount } = await client.query(`UPDATE nodeflow_durable.workflow_runs r SET terminal_at=clock_timestamp(),
    join_failure_code=CASE WHEN EXISTS (SELECT 1 FROM nodeflow_durable.join_groups WHERE run_id=$1::uuid) THEN 'JOIN_INCOMPLETE' END,
    status=CASE WHEN EXISTS (SELECT 1 FROM nodeflow_durable.steps WHERE run_id=$1::uuid AND status='failed')
      OR EXISTS (SELECT 1 FROM nodeflow_durable.join_groups WHERE run_id=$1::uuid) THEN 'failed' ELSE 'completed' END
    WHERE r.run_id=$1::uuid AND r.status='queued' AND r.steps_initialized
      AND NOT EXISTS (SELECT 1 FROM nodeflow_durable.waits WHERE run_id=$1::uuid AND state='waiting')
      AND NOT EXISTS (SELECT 1 FROM nodeflow_durable.steps WHERE run_id=$1::uuid AND status IN ('ready','routing'))`, [runId]);
  if (rowCount) await clearPartialJoins((sql, values) => client.query(sql, [...values]), runId);
  await settleEffectPositions((sql, values) => client.query(sql, [...values]), runId);
}

export function runTiming(pool: Pool, scope: StepScope, cancel = false) {
  scope = checkScope(scope);
  return inTransaction(pool, async client => {
    const run = await lockRun(client, scope);
    const remaining = await remainingBudget(client, scope.runId);
    let status = run.status;
    if (status === 'queued') {
      if (remaining !== null && remaining <= 0) status = 'timed-out';
      else if (cancel) status = 'cancelled';
      if (status !== 'queued') await holdRun(client, scope.runId, status);
    }
    await settleEffectPositions((sql, values) => client.query(sql, [...values]), scope.runId);
    return Object.freeze({ status, deadlineAt: run.deadline_at?.toISOString() ?? null,
      notBefore: run.not_before?.toISOString() ?? null,
      ...(run.join_failure_code && { failureCode: run.join_failure_code }) });
  });
}
