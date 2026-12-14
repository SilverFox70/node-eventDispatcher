import { may } from './access.mjs';
import { business } from '../registry/contracts.mjs';
export const originOf = progress => ({revisionId:progress.revisionId,profileVersion:progress.profileVersion,executionDigest:progress.executionDigest,adapterDigest:progress.adapterDigest,effectDigest:progress.effectDigest});
export function stepView(step,actor,progress) {
  const actions=[];
  if(progress.status==='queued') {
    if(step.wait?.state==='waiting'&&may(actor,'review'))actions.push({kind:'review',nodeId:step.nodeId,generation:step.wait.generation,expectedRevision:step.wait.revision,choices:['approve','decline']});
    if(may(actor,'cancel'))actions.push({kind:'cancel',lifecycleRevision:progress.lifecycleRevision});
    if(step.operation&&may(actor,'reconcile')&&step.stage==='uncertain')actions.push({kind:'reconcile',stepId:step.stepId,operationId:step.operation.operationId,expectedRevision:step.operation.revision});
  }
  if(step.operation&&may(actor,'lookup'))actions.push({kind:'lookup',stepId:step.stepId,operationId:step.operation.operationId,expectedRevision:step.operation.revision});
  return {...step,wait:step.wait?{generation:step.wait.generation,revision:step.wait.revision,state:step.wait.state}:null,actions};
}
export function outcome(admitted,progress,facts) {
  if(admitted.current_revision!==admitted.revision)return {outcome:'obsolete',reason:null};
  if(facts.receipt?.disposition==='confirmed'&&facts.receipt.revision===admitted.revision&&facts.receipt.requestId===admitted.request_id&&admitted.confirmed_revision===admitted.revision)return {outcome:'confirmed',reason:null};
  const result=facts.output?.value;
  if(progress.status==='completed'&&facts.output?.jobId===admitted.job_id&&facts.output?.key===admitted.root.key&&business.safeParse(result).success&&result.requestId===admitted.request_id&&result.revision===admitted.revision&&['rejected','declined'].includes(result.kind))return {outcome:result.kind,reason:result.reason??null};
  if(progress.status!=='queued'&&progress.status!=='completed')return {outcome:'stopped',reason:progress.failureCode};
  if(facts.operation&&['uncertain','invocation-intent'].includes(facts.operation.state))return {outcome:'uncertain',reason:null};
  if(facts.waiting)return {outcome:'review',reason:null};
  if(facts.operation||result?.kind==='fulfilled')return {outcome:'awaiting-effect',reason:null};
  return {outcome:'checking',reason:null};
}
export async function runFacts(tx,scope) {
  const args=[scope.runId];
  const operation=(await tx.query(`SELECT o.*,f.outcome_id,f.output_packet_id,f.disposition AS final_disposition,s.status AS step_status
    FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id)
    JOIN nodeflow_durable.steps s USING(step_id) LEFT JOIN nodeflow_durable.external_finalizations f USING(operation_id)
    WHERE s.run_id=$1`,args)).rows[0];
  const order=(await tx.query(`SELECT p.position_id,p.state,EXISTS(SELECT 1 FROM nodeflow_durable.effect_order_positions old
    WHERE old.workspace_id=p.workspace_id AND old.provider=p.provider AND old.resource_key=p.resource_key AND old.resource_revision<p.resource_revision AND old.state='open') AS blocked
    FROM nodeflow_durable.effect_order_positions p WHERE p.run_id=$1`,args)).rows[0];
  const waiting=(await tx.query("SELECT 1 FROM nodeflow_durable.waits WHERE run_id=$1 AND state='waiting' LIMIT 1",args)).rows.length>0;
  const outputRow=(await tx.query(`SELECT p.envelope FROM nodeflow_durable.routed_outputs o JOIN nodeflow_durable.step_packets p ON(p.run_id,p.packet_id)=(o.run_id,o.packet_id)
    WHERE o.run_id=$1 AND o.port='result' ORDER BY o.output_sequence LIMIT 1`,args)).rows[0];
  const receipt=(await tx.query(`SELECT c.response FROM equipment.result_receipts c JOIN nodeflow_durable.routed_outputs o ON(o.run_id,o.packet_id)=(c.run_id,c.result_packet_id) WHERE c.workspace_id=$1 AND c.run_id=$2 AND o.port='result' ORDER BY o.output_sequence LIMIT 1`,[scope.workspaceId,scope.runId])).rows[0]?.response;
  return {operation,order,waiting,output:outputRow?JSON.parse(outputRow.envelope):null,receipt};
}
export function fulfillment(facts) {
  const op=facts.operation;if(!op)return null;
  return {operationId:op.operation_id,resolutionRevision:op.resolution_revision,state:op.state,
    finalization:op.final_disposition==='mismatch'?'mismatch':op.outcome_id?(op.step_status==='routing'?'pending-routing':'committed'):'absent',
    resultPacketId:op.output_packet_id??null,confirmation:facts.receipt?.disposition==='confirmed'?'confirmed':facts.receipt?.disposition==='obsolete'?'obsolete':op.state==='succeeded'?'pending':'ineligible'};
}
