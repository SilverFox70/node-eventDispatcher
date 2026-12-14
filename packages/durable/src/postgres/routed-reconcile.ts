import { FlowError } from 'event-driven-design';
import type { Pool, PoolClient } from 'pg';
import type { DurableProfile, StepScope } from '../steps/model.js';
import { checkScope, serialize } from '../steps/model.js';
import type { ReconciliationAdapter, ReconciliationCommand } from '../reconciliation/model.js';
import { readCommand, readEvidence } from '../reconciliation/model.js';
import type { CommandApplication, CommandIdentity, RoutedReconciliationResult } from '../commands/native-model.js';
import { sha } from '../profile/effect.js';
import { profileDefinition } from '../profile/definition.js';
import { activeTarget, routedTarget } from './routed-target.js';
import { readTarget } from './reconciliation-target.js';
import { commandSavepoint } from './command-savepoint.js';
import { finalizeExternalInTransaction } from './external-finalize.js';
import { inTransaction } from './transaction.js';
import { remainingBudget } from './run-timing.js';
export async function nativeReconcile(client: PoolClient, scope: StepScope, profile: DurableProfile, input: ReconciliationCommand, evidence: unknown, authorize: (scope: StepScope, command: ReconciliationCommand) => boolean): Promise<CommandApplication<RoutedReconciliationResult>> {
  const command = readCommand(input);
  scope = checkScope(checkScope(scope, command.stepId), command.operationId);
  if (authorize(Object.freeze(scope), command) !== true)
    return { status: 'refused', code: 'RECONCILIATION_FORBIDDEN' };
  const identity: CommandIdentity = { kind: 'reconcile', actorId: command.actorId, commandKey: command.commandKey, targetId: command.operationId, fingerprint: sha(command) };
  const args = [command.operationId, command.stepId, command.commandKey, command.actorId, command.mode, command.expectedRevision];
  return commandSavepoint(client, scope, identity, async () => {
    const target = await routedTarget(client, scope, profile, command.stepId);
    return { target, ...await readTarget(client, scope, command.stepId, command.operationId, true) };
  }, async (context) => {
    const { target, row, binding } = context;
    await activeTarget(client, scope, target);
    if (row.step_status !== 'ready')
      throw new FlowError('ALREADY_RESOLVED');
    if (row.resolution_revision !== command.expectedRevision)
      throw new FlowError('STALE_RECONCILIATION');
    if (!['uncertain', 'succeeded'].includes(row.state))
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    let found: ReturnType<typeof readEvidence>;
    try {
      found = readEvidence(evidence, binding);
    }
    catch {
      throw new FlowError('INVALID_PROVIDER_EVIDENCE');
    }
    if (row.state === 'succeeded' && found.kind !== 'succeeded')
      throw new FlowError('INVALID_PROVIDER_EVIDENCE');
    let result: RoutedReconciliationResult;
    if (found.kind === 'inconclusive') {
      const { rows: [updated] } = await client.query<{
        next_review_at: Date;
      }>(`UPDATE nodeflow_durable.external_operations
    SET resolution_revision=resolution_revision+1,hold_reason=$2,next_review_at=clock_timestamp()+$3::integer*interval '1 millisecond'
    WHERE operation_id=$1 RETURNING next_review_at`, [command.operationId, found.reason, found.reviewAfterMs]);
      result = { status: 'inconclusive', revision: row.resolution_revision + 1, reason: found.reason, nextReviewAt: updated!.next_review_at.toISOString() };
    }
    else {
      const resultJson = found.kind === 'succeeded' ? serialize(found.value) : null;
      if (found.kind === 'succeeded' && (!target.external.executable.resultContract.validate(found.value) ||
        (row.result_json !== null && row.result_json !== resultJson)))
        throw new FlowError('INVALID_PROVIDER_EVIDENCE');
      await client.query(`UPDATE nodeflow_durable.external_operations SET state=$2,result_json=$3,resolution_revision=resolution_revision+1,
    hold_reason=NULL,next_review_at=NULL WHERE operation_id=$1`, [command.operationId, found.kind === 'succeeded' ? 'succeeded' : 'mismatch', resultJson]);
      await activeTarget(client, scope, target);
      const receipt = await finalizeExternalInTransaction(client, scope, profile, { stepId: command.stepId, operationId: command.operationId, expectedRevision: row.resolution_revision + 1 }, found.kind);
      result = { status: found.kind, revision: row.resolution_revision + 1, receipt };
    }
    await client.query(`INSERT INTO nodeflow_durable.reconciliation_audit
    (operation_id,step_id,command_key,actor_id,mode,expected_revision,observed_revision,decision,evidence_ref,command_fingerprint,result_json)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [...args, row.resolution_revision, result.status === 'succeeded' ? 'SUCCEEDED' : result.status === 'mismatch' ? 'MISMATCH' : 'INCONCLUSIVE', found.evidenceRef, identity.fingerprint, serialize(result)]);
    if (await remainingBudget(client, scope.runId) === 0)
      throw new FlowError('RUN_TERMINATED');
    return result;
  }, async (code, context) => {
    await client.query(`INSERT INTO nodeflow_durable.reconciliation_audit
    (operation_id,step_id,command_key,actor_id,mode,expected_revision,observed_revision,decision,command_fingerprint)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [...args, context.row.resolution_revision, code, identity.fingerprint]);
  });
}
/** Evidence lookup is pinned and outside SQL; settlement shares the caller-owned body. */
export async function reconcileRoutedPool(pool: Pool, scope: StepScope, profile: DurableProfile, input: ReconciliationCommand, adapter: ReconciliationAdapter) {
  const command = readCommand(input);
  scope = checkScope(checkScope(scope, command.stepId), command.operationId);
  if (!adapter.authorize(scope, command))
    throw new FlowError('RECONCILIATION_FORBIDDEN');
  const initial = await inTransaction(pool, async (client) => {
    const target = await routedTarget(client, scope, profile, command.stepId);
    return { target, ...await readTarget(client, scope, command.stepId, command.operationId) };
  });
  const { external } = profileDefinition(profile);
  if (!external || adapter.provider !== initial.binding.provider || adapter.policyVersion !== initial.binding.policyVersion)
    throw new FlowError('VERSION_UNAVAILABLE');
  let evidence: unknown;
  try {
    evidence = await external.executable.readEvidence(initial.binding, command);
  }
  catch {
    evidence = null;
  }
  const applied = await inTransaction(pool, client => nativeReconcile(client, scope, profile, command, evidence, adapter.authorize));
  if (applied.status === 'refused')
    throw new FlowError(applied.code);
  return applied.receipt;
}
