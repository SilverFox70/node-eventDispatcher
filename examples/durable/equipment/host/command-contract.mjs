import { z } from 'zod';
import { id } from '../registry/contracts.mjs';
import { fail } from './admission.mjs';
const revision = z.number().int().min(0).max(2147483647);
const operation = { stepId:z.uuid(),operationId:z.uuid(),expectedRevision:revision };
export const commandSchema = z.discriminatedUnion('kind',[
  z.strictObject({kind:z.literal('review'),commandKey:id,nodeId:id,generation:z.uuid(),expectedRevision:revision.min(1),decision:z.enum(['approve','decline'])}),
  z.strictObject({kind:z.literal('cancel'),commandKey:id,lifecycleRevision:z.string().regex(/^[a-f0-9]{64}$/)}),
  ...['lookup','reconcile'].map(kind=>z.strictObject({kind:z.literal(kind),commandKey:id,...operation})),
]);
export function commandOf(input) { const parsed=commandSchema.safeParse(input);if(!parsed.success)fail('INVALID_COMMAND');return parsed.data; }
export const receiptOf = row => ({commandKey:row.command_key,requestId:row.request_id,runId:row.run_id,state:row.state,result:row.result_json});
export function nativeCommand(actor,command,scope) {
  if(command.kind==='review')return {kind:'signal',targetId:command.generation,command:{nodeId:command.nodeId,generation:command.generation,expectedRevision:command.expectedRevision,commandKey:command.commandKey,actorId:actor.actorId,signalName:'equipment-review',payload:{decision:command.decision}}};
  if(command.kind==='cancel')return {kind:'cancel',targetId:scope.runId,command:{actorId:actor.actorId,commandKey:command.commandKey,expectedRevision:command.lifecycleRevision}};
  return {kind:'reconcile',targetId:command.operationId,command:{stepId:command.stepId,operationId:command.operationId,actorId:actor.actorId,commandKey:command.commandKey,mode:'manual',expectedRevision:command.expectedRevision}};
}
export function acceptedResult(kind,result,command) {
  if(kind==='review')return {code:'REVIEW_RECORDED',referenceId:command.generation};
  if(kind==='cancel')return {code:'CANCEL_RECORDED',referenceId:null};
  return {code:result.status==='succeeded'?'RECONCILED':result.status==='mismatch'?'MISMATCH':'INCONCLUSIVE',referenceId:result.receipt?.outcomeId??null};
}
export const refusalCodes = {
  SIGNAL_CONFLICT:'STALE_TARGET',PROGRESS_CONFLICT:'STALE_TARGET',ALREADY_RESOLVED:'STALE_TARGET',STALE_RECONCILIATION:'STALE_TARGET',DUPLICATE_RESOLUTION:'STALE_TARGET',
  RUN_TERMINATED:'RUN_TERMINATED',EXTERNAL_OPERATION_HELD:'OPERATION_HELD',INVALID_PROVIDER_EVIDENCE:'INVALID_PROVIDER_EVIDENCE',
};
