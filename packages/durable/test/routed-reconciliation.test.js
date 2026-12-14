import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { after,before,test } from 'node:test';
import pg from 'pg';
import { openPostgresStore } from '../dist/postgres/index.js';
import { prepareDurableProfile } from '../dist/index.js';
import { routedCase,stageCase,externalClaim } from './fixtures/routed-case.mjs';
import { sha } from './fixtures/external-profile.mjs';
import { waitForBlock } from './fixtures/contention.mjs';

const adminUrl=process.env.FBP_POSTGRES_TEST_URL;assert(adminUrl);
const admin=new pg.Pool({connectionString:adminUrl}),database='fbp_t3_reconcile_'+randomUUID().replaceAll('-','');
const url=new globalThis.URL(adminUrl);url.pathname='/'+database;
let store,observer;
before(async()=>{await admin.query('CREATE DATABASE '+database);observer=new pg.Pool({connectionString:url.href});store=openPostgresStore(url.href);await store.migrate();await observer.query('CREATE TABLE reconcile_host(id text PRIMARY KEY,state text)');});
after(async()=>{await store?.close();await observer?.end();try{if(observer)await admin.query('DROP DATABASE '+database);}finally{await admin.end();}});
async function uncertain(name,timing){
  const c=routedCase(name);if(timing){c.input.timing=timing;c.options.graph.nodes[0].taskTimeoutMs=25;}
  c.options.externalAdapters['external@1'].send=async request=>{c.observations.attempts.push(request);c.observations.effects.push(request.revision);throw Error('reply lost');};
  c.profile=prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
  const {operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);assert.equal((await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100})).state,'uncertain');
  const target=await store.getReconciliationTarget(scope,claim.stepId,operation.operationId);
  const command={operationId:operation.operationId,stepId:claim.stepId,actorId:'operator',commandKey:name,mode:'lookup',expectedRevision:target.revision};
  return {...c,scope,claim,operation,target,command,evidence:{kind:'succeeded',binding:target.binding,evidenceRef:'exact-evidence',value:7}};
}
const apply=(tx,c,evidence=c.evidence,command=c.command)=>tx.reconcileExternalOperation(c.scope,c.profile,command,evidence,()=>true);
const identity=c=>({kind:'reconcile',actorId:c.command.actorId,commandKey:c.command.commandKey,targetId:c.operation.operationId,fingerprint:sha(c.command)});
async function authoritative(c){
  return {run:(await observer.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0],
    operation:(await observer.query('SELECT state,result_json,resolution_revision FROM nodeflow_durable.external_operations WHERE operation_id=$1',[c.operation.operationId])).rows[0],
    position:(await observer.query('SELECT state,release_reason FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[c.scope.runId])).rows[0],
    outputs:await store.readRoutedOutputs(c.scope),finalizations:(await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_finalizations WHERE operation_id=$1',[c.operation.operationId])).rows[0].n};
}

test('T3 routed reconciliation rolls back with host tail and retained mismatch has no success continuation',async()=>{
  const c=await uncertain('T3-mismatch'),before=await authoritative(c),mismatch={kind:'mismatch',binding:c.target.binding,evidenceRef:'exact-mismatch'};
  await assert.rejects(store.withDurableTransaction('workspace',async tx=>{const result=await apply(tx,c,mismatch);assert.equal(result.receipt.status,'mismatch');await tx.query('INSERT INTO reconcile_host VALUES($1,$2)',['mismatch','accepted']);throw Error('host rollback');}),/host rollback/);
  assert.deepEqual(await authoritative(c),before);
  const result=await store.withDurableTransaction('workspace',async tx=>{const result=await apply(tx,c,mismatch);await tx.query('INSERT INTO reconcile_host VALUES($1,$2)',['mismatch','accepted']);return result;});
  assert.equal(result.status,'applied');assert.equal(result.receipt.status,'mismatch');assert.equal(result.receipt.receipt.outputPacketId,null);assert.equal(result.receipt.receipt.routing,'none');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>apply(tx,c,mismatch)),result);
  assert.deepEqual(await store.finalizeExternalStep(c.scope,c.profile,{stepId:c.claim.stepId,operationId:c.operation.operationId,expectedRevision:c.command.expectedRevision}),result.receipt.receipt);
  const state=await authoritative(c);assert.equal(state.run.status,'failed');assert.deepEqual(state.position,{state:'released',release_reason:'mismatch'});assert.deepEqual(state.outputs,[]);
  assert.equal((await observer.query('SELECT failure_code FROM nodeflow_durable.step_outcomes WHERE step_id=$1',[c.claim.stepId])).rows[0].failure_code,'PROVIDER_MISMATCH');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'recorded',result:result.receipt});
  assert.equal(c.observations.attempts.length,1);
});

test('T3 invalid foreign forbidden and inconclusive evidence preserve disposition and exact accepted outcome',async()=>{
  const c=await uncertain('T3-evidence'),before=await authoritative(c);
  for(const evidence of [{...c.evidence,binding:{...c.target.binding,resourceRevision:99}},{...c.evidence,value:'wrong'},null,undefined,{...c.evidence,value:Number.NaN}]){
    const result=await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(c.scope,c.profile,c.command,evidence,()=>true));assert.deepEqual(result,{status:'refused',code:'INVALID_PROVIDER_EVIDENCE'});assert.deepEqual(await authoritative(c),before);
  }
  const forbidden=await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(c.scope,c.profile,c.command,c.evidence,()=>false));assert.deepEqual(forbidden,{status:'refused',code:'RECONCILIATION_FORBIDDEN'});
  const accepted={kind:'inconclusive',binding:c.target.binding,evidenceRef:'absent-evidence',reason:'ABSENT',reviewAfterMs:1000};
  const result=await store.withDurableTransaction('workspace',tx=>apply(tx,c,accepted));assert.equal(result.receipt.status,'inconclusive');assert.equal(result.receipt.reason,'ABSENT');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>apply(tx,c,accepted)),result);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'recorded',result:result.receipt});
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>apply(tx,c,accepted,{...c.command,expectedRevision:result.receipt.revision})),{status:'refused',code:'INPUT_CONFLICT'});
  assert.equal((await authoritative(c)).position.state,'open');assert.equal(c.observations.attempts.length,1);
  const audits=(await observer.query('SELECT decision,result_json FROM nodeflow_durable.reconciliation_audit WHERE operation_id=$1',[c.operation.operationId])).rows;
  assert.equal(audits.filter(a=>a.decision==='INCONCLUSIVE').length,1);assert(audits.filter(a=>a.decision==='INVALID_PROVIDER_EVIDENCE').every(a=>a.result_json===null));
});

test('T3 same-client reconciliation exclusion rolls back the first success after a caught second command',async()=>{
  const c=await uncertain('T3-reconcile-overlap'),before=await authoritative(c);
  await assert.rejects(store.withDurableTransaction('workspace',async tx=>{
    const results=await Promise.allSettled([apply(tx,c),apply(tx,c)]);assert.equal(results[1].reason.code,'TRANSACTION_COMMAND_CONFLICT');
  }),{code:'TRANSACTION_ABORTED'});assert.deepEqual(await authoritative(c),before);
});

test('T3 deadline refusal after tentative finalization retains only sanitized refusal audit and host record',{timeout:15000},async()=>{
  const c=await uncertain('T3-late-reconcile',{timeoutMs:1000}),before=await authoritative(c),holder=await observer.connect();
  await observer.query(`CREATE FUNCTION late_resolution_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF EXISTS(SELECT 1 FROM nodeflow_durable.steps s JOIN nodeflow_durable.workflow_runs r USING(run_id) WHERE s.step_id=NEW.step_id AND r.job_id='T3-late-reconcile')
    THEN PERFORM pg_advisory_xact_lock(761235,102); END IF; RETURN NEW; END $$;
    CREATE TRIGGER late_resolution_pause AFTER INSERT ON nodeflow_durable.external_finalizations FOR EACH ROW EXECUTE FUNCTION late_resolution_pause()`);
  await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,102)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending=store.withDurableTransaction('workspace',async tx=>{const result=await apply(tx,c);assert.deepEqual(result,{status:'refused',code:'RUN_TERMINATED'});await tx.query('INSERT INTO reconcile_host VALUES($1,$2)',['late','refused']);return result;});void pending.catch(()=>{});
  try{
    await waitForBlock(observer,pid);
    for(let n=0;n<400;n++){if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;await delay(5);}
    assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
  }finally{await holder.query('ROLLBACK');holder.release();}
  await pending;assert.deepEqual(await authoritative(c),before);
  const rows=(await observer.query('SELECT decision,result_json,evidence_ref FROM nodeflow_durable.reconciliation_audit WHERE operation_id=$1',[c.operation.operationId])).rows;
  assert.deepEqual(rows,[{decision:'RUN_TERMINATED',result_json:null,evidence_ref:null}]);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'absent'});
  assert.equal((await observer.query('SELECT state FROM reconcile_host WHERE id=$1',['late'])).rows[0].state,'refused');assert.equal(c.observations.attempts.length,1);
});

test('T3 current revision state and validated saved results cannot be replaced by new evidence',async()=>{
  const c=await uncertain('T3-current-evidence');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>apply(tx,c,c.evidence,{...c.command,expectedRevision:99})),{status:'refused',code:'STALE_RECONCILIATION'});
  const prepared=routedCase('T3-before-permit-reconcile'),ps=await stageCase(store,prepared),[pc]=await externalClaim(store,ps,prepared.profile),{operation}=await store.prepareRoutedExternalOperation(ps,prepared.profile,pc);
  const pt=await store.getReconciliationTarget(ps,pc.stepId,operation.operationId),command={operationId:operation.operationId,stepId:pc.stepId,actorId:'operator',commandKey:'before-permit',mode:'lookup',expectedRevision:0};
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(ps,prepared.profile,command,{kind:'succeeded',binding:pt.binding,evidenceRef:'not-invoked',value:7},()=>true)),{status:'refused',code:'EXTERNAL_OPERATION_HELD'});
  await store.invokeRoutedExternalOperation(ps,prepared.profile,pc,operation.operationId,{timeoutMs:100});
  const saved=await store.getReconciliationTarget(ps,pc.stepId,operation.operationId),current={...command,commandKey:'saved-current',expectedRevision:saved.revision};
  for(const evidence of [{kind:'mismatch',binding:saved.binding,evidenceRef:'cannot-replace'},{kind:'succeeded',binding:saved.binding,evidenceRef:'changed-value',value:8}]){
    assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(ps,prepared.profile,current,evidence,()=>true)),{status:'refused',code:'INVALID_PROVIDER_EVIDENCE'});
  }
  const [finalization]=await store.listPendingExternalFinalizations(ps,prepared.profile);await store.finalizeExternalStep(ps,prepared.profile,finalization);
  // A different command cannot settle an already finalized step, even if a later pure path keeps the run active.
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(ps,prepared.profile,{...current,commandKey:'after-complete'}, {kind:'mismatch',binding:saved.binding,evidenceRef:'terminal'},()=>true)),{status:'refused',code:'RUN_TERMINATED'});
  assert.equal(prepared.observations.attempts.length,1);
});

test('T3 pool reconciliation keeps authorization binding evidence failures and native refusals distinct',async()=>{
  const c=await uncertain('T3-pool-controls'),adapter={provider:c.target.binding.provider,policyVersion:c.target.binding.policyVersion,authorize:()=>true,readEvidence:()=>assert.fail('use pinned reader')};
  await assert.rejects(store.reconcileExternalOperation(c.scope,c.profile,c.command,{...adapter,authorize:()=>false}),{code:'RECONCILIATION_FORBIDDEN'});
  await assert.rejects(store.reconcileExternalOperation(c.scope,c.profile,c.command,{...adapter,policyVersion:'foreign'}),{code:'VERSION_UNAVAILABLE'});
  await assert.rejects(store.reconcileExternalOperation(c.scope,c.profile,{...c.command,expectedRevision:99},adapter),{code:'STALE_RECONCILIATION'});
  const failing=routedCase('T3-evidence-unavailable');failing.options.externalAdapters['external@1'].send=async()=>{throw Error('reply lost');};
  failing.options.externalAdapters['external@1'].readEvidence=async()=>{throw Error('lookup unavailable');};failing.profile=prepareDurableProfile(failing.options);
  const scope=await stageCase(store,failing),[claim]=await externalClaim(store,scope,failing.profile),prepared=await store.prepareRoutedExternalOperation(scope,failing.profile,claim);
  await store.invokeRoutedExternalOperation(scope,failing.profile,claim,prepared.operation.operationId,{timeoutMs:100});
  const target=await store.getReconciliationTarget(scope,claim.stepId,prepared.operation.operationId);
  await assert.rejects(store.reconcileExternalOperation(scope,failing.profile,{...c.command,stepId:claim.stepId,operationId:prepared.operation.operationId,expectedRevision:target.revision},adapter),{code:'INVALID_PROVIDER_EVIDENCE'});
  assert.deepEqual(await store.readRoutedOutputs(scope),[]);
});

test('T3 an already finalized effect in an active graph cannot be resolved by a new command',async()=>{
  const {defineFunction}=await import('event-driven-design'),c=routedCase('T3-finalized-active'),type=c.options.registry['external@1'].out.out;
  c.options.registry['after@1']=defineFunction({id:'after',version:1,title:'After',description:'',input:type,output:type,handler:value=>value});
  c.options.graph.nodes.push({id:'after',component:'after@1',taskTimeoutMs:100});c.options.graph.edges=[{from:{node:'effect',port:'out'},to:{node:'after',port:'in'}}];c.options.graph.outputs.out={node:'after',port:'out'};
  c.options.adapters.push({component:'after@1',implementationDigest:'e'.repeat(64),adapterVersion:1,replayPolicy:'pure'});c.options.identity.bindings.push({component:'after@1',implementationDigest:'e'.repeat(64),contractsDigest:'b'.repeat(64)});
  c.profile=prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100});
  const target=await store.getReconciliationTarget(scope,claim.stepId,operation.operationId),command={stepId:claim.stepId,operationId:operation.operationId,actorId:'operator',commandKey:'saved-success',mode:'lookup',expectedRevision:target.revision};
  const accepted=await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(scope,c.profile,command,{kind:'succeeded',binding:target.binding,evidenceRef:'same-saved',value:7},()=>true));
  assert.equal(accepted.receipt.status,'succeeded');assert.equal((await store.getRunTiming(scope)).status,'queued');
  const current=await store.getReconciliationTarget(scope,claim.stepId,operation.operationId);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(scope,c.profile,{...command,commandKey:'new-after-finalization',expectedRevision:current.revision},{kind:'succeeded',binding:current.binding,evidenceRef:'same-saved',value:7},()=>true)),{status:'refused',code:'ALREADY_RESOLVED'});
  assert.equal(c.observations.attempts.length,1);
});

test('T3 deadline after tentative mismatch rolls failed outcome order release and finalization back',{timeout:15000},async()=>{
  const c=await uncertain('T3-late-mismatch',{timeoutMs:1000}),before=await authoritative(c),holder=await observer.connect();
  await observer.query(`CREATE FUNCTION late_mismatch_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.disposition='mismatch' THEN PERFORM pg_advisory_xact_lock(761235,108); END IF; RETURN NEW; END $$;
    CREATE TRIGGER late_mismatch_pause AFTER INSERT ON nodeflow_durable.external_finalizations FOR EACH ROW EXECUTE FUNCTION late_mismatch_pause()`);
  await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,108)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending=store.withDurableTransaction('workspace',tx=>apply(tx,c,{kind:'mismatch',binding:c.target.binding,evidenceRef:'late-mismatch'}));void pending.catch(()=>{});
  try{
    await waitForBlock(observer,pid);
    for(let n=0;n<400;n++){if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;await delay(5);}
    assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
  }finally{await holder.query('ROLLBACK');holder.release();}
  assert.deepEqual(await pending,{status:'refused',code:'RUN_TERMINATED'});assert.deepEqual(await authoritative(c),before);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.step_outcomes WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  assert.deepEqual((await observer.query('SELECT decision,result_json FROM nodeflow_durable.reconciliation_audit WHERE operation_id=$1',[c.operation.operationId])).rows,[{decision:'RUN_TERMINATED',result_json:null}]);
});

test('T3 deadline after accepted audit rolls every native acceptance back before saving refusal',{timeout:15000},async()=>{
  const c=await uncertain('T3-late-audit',{timeoutMs:1000}),before=await authoritative(c),holder=await observer.connect();
  await observer.query(`CREATE FUNCTION late_audit_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.command_key='T3-late-audit' AND NEW.decision='SUCCEEDED' THEN PERFORM pg_advisory_xact_lock(761235,109); END IF; RETURN NEW; END $$;
    CREATE TRIGGER late_audit_pause AFTER INSERT ON nodeflow_durable.reconciliation_audit FOR EACH ROW EXECUTE FUNCTION late_audit_pause()`);
  await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,109)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending=store.withDurableTransaction('workspace',async tx=>{
    const result=await apply(tx,c);assert.deepEqual(result,{status:'refused',code:'RUN_TERMINATED'});
    await tx.query('INSERT INTO reconcile_host VALUES($1,$2)',['late-audit','refused']);
  });void pending.catch(()=>{});
  try{
    await waitForBlock(observer,pid);
    for(let n=0;n<400;n++){if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;await delay(5);}
    assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
  }finally{await holder.query('ROLLBACK');holder.release();}
  await pending;assert.deepEqual(await authoritative(c),before);
  assert.deepEqual((await observer.query('SELECT decision,result_json FROM nodeflow_durable.reconciliation_audit WHERE operation_id=$1',[c.operation.operationId])).rows,[{decision:'RUN_TERMINATED',result_json:null}]);
  assert.equal((await observer.query('SELECT state FROM reconcile_host WHERE id=$1',['late-audit'])).rows[0].state,'refused');
});

test('T3 two caller-owned host reservations serialize native acceptance through commit loss and rollback',{timeout:15000},async()=>{
  const {barrier}=await import('./fixtures/contention.mjs');
  for(const mode of ['commit','rollback']){
    const c=await uncertain('T3-two-session-'+mode),ready=barrier(),release=barrier(),hostId='two-session-'+mode;
    await observer.query('INSERT INTO reconcile_host VALUES($1,$2)',[hostId,'pending']);let ownerPid,waitingPid;
    const a=store.withDurableTransaction('workspace',async tx=>{
      ownerPid=(await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      await tx.query('SELECT state FROM reconcile_host WHERE id=$1 FOR UPDATE',[hostId]);
      const result=await apply(tx,c);assert.equal(result.status,'applied');await tx.query('UPDATE reconcile_host SET state=$2 WHERE id=$1',[hostId,'accepted']);
      ready.release();await release.promise;if(mode==='rollback')throw Error('host tail rollback');return result;
    });const aResult=a.then(value=>({value}),error=>({error}));await ready.promise;
    const b=store.withDurableTransaction('workspace',async tx=>{
      waitingPid=(await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      const host=(await tx.query('SELECT state FROM reconcile_host WHERE id=$1 FOR UPDATE',[hostId])).rows[0];
      if(host.state==='accepted'){
        const saved=await tx.readCommandOutcome(c.scope,identity(c),()=>true);assert.equal(saved.state,'recorded');return {status:'applied',receipt:saved.result};
      }
      const result=await apply(tx,c,JSON.parse(JSON.stringify(c.evidence)));assert.equal(result.status,'applied');
      await tx.query('UPDATE reconcile_host SET state=$2 WHERE id=$1',[hostId,'accepted']);return result;
    });void b.catch(()=>{});
    try{await waitForBlock(observer,ownerPid);await waitForBlock(observer,ownerPid,waitingPid);}
    finally{release.release();}
    const [first,second]=await Promise.all([aResult,b]);assert.equal(second.status,'applied');if(mode==='commit')assert.deepEqual(first.value,second);else assert.match(first.error.message,/host tail rollback/);
    assert.equal((await observer.query("SELECT count(*)::int AS n FROM nodeflow_durable.reconciliation_audit WHERE operation_id=$1 AND decision='SUCCEEDED'",[c.operation.operationId])).rows[0].n,1);
    assert.equal((await store.readRoutedOutputs(c.scope)).length,1);assert.equal(c.observations.attempts.length,1);
  }
});
