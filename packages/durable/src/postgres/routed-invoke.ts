import { FlowError } from 'event-driven-design';
import type { Json } from 'event-driven-design';
import type { Pool } from 'pg';
import type { ClaimIdentity, DurableProfile, StepScope } from '../steps/model.js';
import { checkScope, serialize } from '../steps/model.js';
import type { ExternalOperation } from '../operations/model.js';
import { inTransaction } from './transaction.js';
import { activeTarget, mappedRequest, requireOrder, routedTarget, selectedIdentityAgrees } from './routed-target.js';
import { lockRun } from './run-timing.js';
import { settleEffectPositions } from './effect-lifecycle.js';
/** Commit one durable permit, then invoke the exact trusted adapter outside SQL. */
export async function invokeRoutedExternalOperation(pool: Pool, scope: StepScope, profile: DurableProfile, claim: ClaimIdentity, operationId: string, options: {
  timeoutMs: number;
  signal?: AbortSignal;
}): Promise<ExternalOperation> {
  scope = checkScope(checkScope(scope, claim.stepId), operationId);
  claim = { ...claim };
  if (!Number.isSafeInteger(options.timeoutMs) || options.timeoutMs < 1 || options.timeoutMs > 2147483647)
    throw new FlowError('INVALID_WORKER_OPTIONS');
  if (options.signal?.aborted)
    throw new FlowError('CANCELLED');
  const prepared = await inTransaction(pool, async (client) => {
    const target = await routedTarget(client, scope, profile, claim.stepId);
    const remaining = await activeTarget(client, scope, target, claim);
    await requireOrder(client, scope, target);
    if (!selectedIdentityAgrees(target))
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    const mapped = mappedRequest(target);
    if (!mapped)
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    const { rowCount } = await client.query(`UPDATE nodeflow_durable.external_operations o
    SET state='invocation-intent',resolution_revision=resolution_revision+1,intent_step_id=$2,intent_epoch=$3,intent_worker=$4,intent_at=clock_timestamp()
    FROM nodeflow_durable.external_step_operations link,nodeflow_durable.effect_order_positions position
    WHERE o.operation_id=$1 AND link.operation_id=o.operation_id AND link.step_id=$2 AND o.order_position_id=position.position_id
    AND position.run_id=$5 AND position.state='open' AND o.state='prepared' AND o.intent_step_id IS NULL
    AND o.intent_epoch IS NULL AND o.intent_worker IS NULL AND o.intent_at IS NULL AND o.fingerprint=$6`, [operationId, claim.stepId, claim.epoch, claim.workerId, scope.runId, mapped.fingerprint]);
    if (rowCount !== 1)
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    await activeTarget(client, scope, target, claim);
    const timeoutMs = Math.min(options.timeoutMs, remaining ?? 2147483647, target.definition.spec.nodes.find(n => n.id === target.step.node_id)!.taskTimeoutMs ?? 2147483647);
    return { target, request: mapped.request, timeoutMs };
  });
  const signal = globalThis.AbortSignal.any([globalThis.AbortSignal.timeout(prepared.timeoutMs), ...(options.signal ? [options.signal] : [])]);
  let result: Json;
  try {
    const raw = await prepared.target.external.executable.send(prepared.request, signal);
    if (signal.aborted)
      throw new FlowError('CANCELLED');
    result = JSON.parse(serialize(prepared.target.external.executable.validateResult(raw, prepared.request))) as Json;
    if (!prepared.target.external.executable.resultContract.validate(result))
      throw new FlowError('INVALID_PROVIDER_EVIDENCE');
  }
  catch {
    await inTransaction(pool, async (client) => {
      await lockRun(client, scope);
      await client.query("UPDATE nodeflow_durable.external_operations SET state='uncertain',resolution_revision=resolution_revision+1 WHERE operation_id=$1 AND state='invocation-intent'", [operationId]);
    });
    return { operationId, state: 'uncertain' };
  }
  await inTransaction(pool, async (client) => {
    const target = await routedTarget(client, scope, profile, claim.stepId);
    await activeTarget(client, scope, target, claim);
    const { rowCount } = await client.query(`UPDATE nodeflow_durable.external_operations SET state='succeeded',result_json=$2,resolution_revision=resolution_revision+1
    WHERE operation_id=$1 AND state='invocation-intent' AND intent_step_id=$3 AND intent_epoch=$4 AND intent_worker=$5`, [operationId, serialize(result), claim.stepId, claim.epoch, claim.workerId]);
    if (rowCount !== 1)
      throw new FlowError('EXTERNAL_OPERATION_HELD');
    await activeTarget(client, scope, target, claim);
    await settleEffectPositions((sql, values) => client.query(sql, [...values]), scope.runId);
    await activeTarget(client, scope, target, claim);
  });
  return { operationId, state: 'succeeded' };
}
