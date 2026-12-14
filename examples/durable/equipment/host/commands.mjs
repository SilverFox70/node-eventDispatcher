import { randomUUID } from 'node:crypto';
import { id } from '../registry/contracts.mjs';
import { canonical,digest,freeze } from '../adoption/issues.mjs';
import { principal,fail } from './admission.mjs';
import { access,scopeOf,targetOf } from './access.mjs';
import { commandOf,receiptOf,nativeCommand,acceptedResult,refusalCodes } from './command-contract.mjs';
const readRow = async(tx,actor,target,key,lock=false)=>(await tx.query(`SELECT * FROM equipment.command_receipts WHERE workspace_id=$1 AND run_id=$2 AND command_key=$3${lock?' FOR UPDATE':''}`,[actor.workspaceId,target.runId,key])).rows[0];
function same(row,actor,fingerprint) { if(row.actor_id!==actor.actorId||row.fingerprint!==fingerprint)fail('INPUT_CONFLICT'); }
async function validateTarget(tx,actor,target,command) {
  await access(tx,actor,target,command.kind);
  if(command.kind==='review') {
    const row=(await tx.query('SELECT 1 FROM nodeflow_durable.waits WHERE run_id=$1 AND node_id=$2 AND generation=$3',[target.runId,command.nodeId,command.generation])).rows[0];
    if(!row)fail('NOT_FOUND');
  } else if(command.kind!=='cancel') {
    const row=(await tx.query(`SELECT 1 FROM nodeflow_durable.external_step_operations l JOIN nodeflow_durable.steps s USING(step_id)
      WHERE s.run_id=$1 AND s.step_id=$2 AND l.operation_id=$3`,[target.runId,command.stepId,command.operationId])).rows[0];
    if(!row)fail('NOT_FOUND');
  }
}
export async function commandStatus(host,actor,input,key) {
  principal(actor);const target=targetOf(input);if(!id.safeParse(key).success)fail('INVALID_COMMAND');
  return host.store.withReadOnlyTransaction(actor.workspaceId,async tx=>{
    const row=await readRow(tx,actor,target,key);if(!row)fail('NOT_FOUND');
    await access(tx,actor,target,row.command_json.kind);if(row.actor_id!==actor.actorId)fail('NOT_FOUND');return freeze(receiptOf(row));
  });
}
/** Reserve identity, prefetch read-only evidence outside SQL, then commit one native action and receipt. */
export async function executeCommand(host,actor,input,value) {
  const command=commandOf(value),target=targetOf(input);principal(actor);
  const fingerprint=digest(command),scope=scopeOf(actor,target);
  const reserved=await host.store.withDurableTransaction(actor.workspaceId,async tx=>{
    await validateTarget(tx,actor,target,command);
    await tx.query(`INSERT INTO equipment.command_receipts(workspace_id,run_id,command_key,request_id,actor_id,fingerprint,command_json,state,result_json)
      VALUES($1,$2,$3,$4,$5,$6,$7,'pending',NULL) ON CONFLICT DO NOTHING`,[actor.workspaceId,target.runId,command.commandKey,target.requestId,actor.actorId,fingerprint,canonical(command)]);
    const row=await readRow(tx,actor,target,command.commandKey);same(row,actor,fingerprint);return row;
  });
  if(reserved.state!=='pending')return freeze(receiptOf(reserved));
  let exact,evidence;
  if(command.kind!=='cancel')exact=await host.resolveSaved(scope);
  if(['lookup','reconcile'].includes(command.kind)) {
    const saved=await host.store.getReconciliationTarget(scope,command.stepId,command.operationId);
    try { evidence=await exact.readEvidence(saved.binding); } catch { fail('UNAVAILABLE'); }
  }
  return host.store.withDurableTransaction(actor.workspaceId,async tx=>{
    await tx.query("SELECT set_config('lock_timeout','5000',true),set_config('statement_timeout','5000',true)",[]);
    const row=await readRow(tx,actor,target,command.commandKey,true);same(row,actor,fingerprint);
    await access(tx,actor,target,command.kind);
    if(row.state!=='pending')return freeze(receiptOf(row));
    let result,state='completed';
    if(command.kind==='lookup') {
      const observationId=randomUUID();
      await tx.query('INSERT INTO equipment.observations VALUES($1,$2,$3,$4,$5,$6)',[actor.workspaceId,target.runId,observationId,command.operationId,evidence.kind,new Date().toISOString()]);
      result={code:'EVIDENCE_OBSERVED',referenceId:observationId};
    } else {
      const native=nativeCommand(actor,command,scope),identity={kind:native.kind,actorId:actor.actorId,commandKey:command.commandKey,targetId:native.targetId,fingerprint:digest(native.command)};
      let recorded=await tx.readCommandOutcome(scope,identity,()=>true),applied;
      if(recorded.state==='recorded')applied={status:'applied',receipt:recorded.result};
      else if(command.kind==='review')applied=await tx.submitSignal(scope,exact.profile,native.command,()=>true);
      else if(command.kind==='cancel')applied=await tx.cancelRunCommand(scope,native.command,()=>true);
      else applied=await tx.reconcileExternalOperation(scope,exact.profile,native.command,evidence,()=>true);
      if(applied.status==='refused') {
        recorded=await tx.readCommandOutcome(scope,identity,()=>true);
        if(recorded.state==='recorded')applied={status:'applied',receipt:recorded.result};
      }
      if(applied.status==='applied') {
        result=acceptedResult(command.kind,applied.receipt,command);if(command.kind==='cancel')result.referenceId=scope.runId;
      } else {
        const code=refusalCodes[applied.code];
        if(!code)fail(['SIGNAL_FORBIDDEN','RECONCILIATION_FORBIDDEN'].includes(applied.code)?'FORBIDDEN':['VERSION_UNAVAILABLE','PROFILE_INELIGIBLE'].includes(applied.code)?'VERSION_UNAVAILABLE':applied.code==='INPUT_CONFLICT'?'INPUT_CONFLICT':'UNAVAILABLE');
        state='refused';result={code,referenceId:null};
      }
    }
    const updated=(await tx.query(`UPDATE equipment.command_receipts SET state=$4,result_json=$5 WHERE workspace_id=$1 AND run_id=$2 AND command_key=$3 AND state='pending' RETURNING *`,[actor.workspaceId,target.runId,command.commandKey,state,canonical(result)])).rows[0];
    return freeze(receiptOf(updated));
  });
}
