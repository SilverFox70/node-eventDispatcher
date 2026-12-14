import { FlowError } from 'event-driven-design';
import type { SubmissionQuery } from './stage.js';

type State = { position_id: string; state: string; release_reason: string | null; status: string;
  operation_id: string | null; operation_state: string | null; result_json: string | null;
  intent_step_id: string | null; intent_epoch: number | null; intent_worker: string | null; intent_at: unknown };
/** Own run/resources are already locked. Never acquires another run or sends an effect. */
export async function settleEffectPositions(query: SubmissionQuery, runId: string): Promise<void> {
  const { rows: positions } = await query<{ position_id: string }>(
    'SELECT position_id FROM nodeflow_durable.effect_order_positions WHERE run_id=$1::uuid', [runId]);
  if (!positions.length) return;
  await query('SELECT step_id FROM nodeflow_durable.steps WHERE run_id=$1::uuid ORDER BY step_id FOR UPDATE', [runId]);
  await query(`SELECT o.operation_id FROM nodeflow_durable.external_operations o
    JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id
    WHERE p.run_id=$1::uuid ORDER BY o.operation_id FOR UPDATE OF o`, [runId]);
  const { rows } = await query<State>(`SELECT p.position_id,p.state,p.release_reason,r.status,
    o.operation_id,o.state AS operation_state,o.result_json,o.intent_step_id,o.intent_epoch,o.intent_worker,o.intent_at
    FROM nodeflow_durable.effect_order_positions p JOIN nodeflow_durable.workflow_runs r USING(run_id)
    LEFT JOIN nodeflow_durable.external_operations o ON o.order_position_id=p.position_id
    WHERE p.run_id=$1::uuid ORDER BY p.position_id FOR UPDATE OF p`, [runId]);
  for (const row of rows) {
    const intent = [row.intent_step_id,row.intent_epoch,row.intent_worker,row.intent_at].some(v => v !== null);
    const state = row.operation_state;
    if ((['prepared','abandoned'].includes(state!) && intent) ||
      (row.state === 'released' && ((row.release_reason === 'success' && state !== 'succeeded') ||
       (row.release_reason === 'mismatch' && state !== 'mismatch') ||
       (row.release_reason === 'no-invocation' && (intent || (state !== null && state !== 'abandoned')))))) {
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    }
    if (row.state === 'released') continue;
    let reason: 'success' | 'mismatch' | 'no-invocation' | undefined;
    if (state === 'succeeded') reason = 'success';
    else if (state === 'mismatch') reason = 'mismatch';
    else if (row.status !== 'queued') {
      if (!row.operation_id || (state === 'prepared' && !intent) || state === 'abandoned') {
        if (state === 'prepared') await query(`UPDATE nodeflow_durable.external_operations SET state='abandoned',resolution_revision=resolution_revision+1 WHERE operation_id=$1 AND state='prepared'`, [row.operation_id]);
        reason = 'no-invocation';
      } else if (state === 'invocation-intent') {
        await query(`UPDATE nodeflow_durable.external_operations SET state='uncertain',resolution_revision=resolution_revision+1 WHERE operation_id=$1 AND state='invocation-intent'`, [row.operation_id]);
      }
    } else if (state === 'abandoned') throw new FlowError('EXTERNAL_OPERATION_HELD');
    if (reason) await query(`UPDATE nodeflow_durable.effect_order_positions SET state='released',release_reason=$2 WHERE position_id=$1 AND state='open'`, [row.position_id, reason]);
  }
}
