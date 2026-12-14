import { FlowError } from 'event-driven-design';
import type { Json } from 'event-driven-design';
import type { PoolClient } from 'pg';
import type { CommandIdentity, CommandOutcome } from '../commands/native-model.js';
import { checkScope, serialize } from '../steps/model.js';
import type { StepScope } from '../steps/model.js';
import { validIdentifier } from '../submission/input.js';
import { authorizeProgress } from '../query/progress-model.js';
import type { ProgressAuthorization } from '../query/progress-model.js';
export function checkCommandIdentity(scope: StepScope, command: CommandIdentity) {
  checkScope(scope, command.targetId);
  if (!command || Object.keys(command).length !== 5 || !['signal', 'cancel', 'reconcile'].includes(command.kind) ||
    !validIdentifier(command.actorId) || !validIdentifier(command.commandKey) ||
    typeof command.targetId !== 'string' || typeof command.fingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(command.fingerprint) ||
    (command.kind === 'cancel' && command.targetId !== scope.runId))
    throw new FlowError('INVALID_ARGUMENT');
}
/** Caller owns scoped authorization; accepted rows only, never refusal audits. */
export async function acceptedCommandOutcome(client: PoolClient, scope: StepScope, command: CommandIdentity): Promise<CommandOutcome> {
  checkCommandIdentity(scope, command);
  let sql: string;
  const args: unknown[] = [scope.workspaceId, scope.runId, command.targetId, command.commandKey];
  if (command.kind === 'signal')
    sql = `SELECT i.actor_id,i.fingerprint,i.command_result_json AS result_json
  FROM nodeflow_durable.signal_inbox i WHERE i.workspace_id=$1 AND i.run_id=$2 AND i.generation=$3 AND i.command_key=$4`;
  else if (command.kind === 'cancel')
    sql = `SELECT actor_id,fingerprint,result_json FROM nodeflow_durable.cancellation_receipts
  WHERE workspace_id=$1 AND run_id=$2 AND run_id=$3 AND command_key=$4`;
  else
    sql = `SELECT a.actor_id,a.command_fingerprint AS fingerprint,a.result_json FROM nodeflow_durable.reconciliation_audit a
  JOIN nodeflow_durable.steps s USING(step_id) JOIN nodeflow_durable.workflow_runs r USING(run_id)
  WHERE r.workspace_id=$1 AND s.run_id=$2 AND a.operation_id=$3 AND a.command_key=$4 AND a.decision IN ('SUCCEEDED','MISMATCH','INCONCLUSIVE')`;
  const { rows: [row] } = await client.query<{
    actor_id: string;
    fingerprint: string | null;
    result_json: string | null;
  }>(sql, args);
  if (!row)
    return { state: 'absent' };
  if (row.actor_id !== command.actorId || row.fingerprint !== command.fingerprint)
    throw new FlowError('INPUT_CONFLICT');
  if (row.result_json === null)
    return { state: 'absent' };
  return { state: 'recorded', result: JSON.parse(row.result_json) as Json };
}
export async function readCommandOutcome(client: PoolClient, scope: StepScope, command: CommandIdentity, authorize: ProgressAuthorization) {
  command = Object.freeze(JSON.parse(serialize(command)) as CommandIdentity);
  checkCommandIdentity(scope, command);
  await authorizeProgress(scope, command.actorId, authorize);
  return acceptedCommandOutcome(client, scope, command);
}
