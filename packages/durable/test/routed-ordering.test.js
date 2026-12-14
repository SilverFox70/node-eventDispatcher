import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { after,before,test } from 'node:test';
import pg from 'pg';
import { packet } from 'event-driven-design';
import { openPostgresStore } from '../dist/postgres/index.js';
import { prepareDurableProfile } from '../dist/index.js';
import { routedCase,stageCase,externalClaim } from './fixtures/routed-case.mjs';
import { stepProfile } from './fixtures/step-profile.mjs';
import { waitForBlock } from './fixtures/contention.mjs';

const adminUrl=process.env.FBP_POSTGRES_TEST_URL;assert(adminUrl);
const admin=new pg.Pool({connectionString:adminUrl}),database='fbp_t3_order_'+randomUUID().replaceAll('-','');
const url=new globalThis.URL(adminUrl);url.pathname='/'+database;let store,observer;
before(async()=>{await admin.query('CREATE DATABASE '+database);observer=new pg.Pool({connectionString:url.href});store=openPostgresStore(url.href);await store.migrate();});
after(async()=>{await store?.close();await observer?.end();try{if(observer)await admin.query('DROP DATABASE '+database);}finally{await admin.end();}});
async function until(check){for(let n=0;n<500;n++){if(await check())return;await delay(5);}assert.fail('database boundary must arrive');}
async function legacy(name,identity,prepare=true){
  const profile=stepProfile(),{runId}=await store.withDurableTransaction('workspace',tx=>tx.stage({jobId:name,revisionId:'legacy',profilePin:profile.pin,inputs:{request:[packet(1,{jobId:name})]}}));
  const scope={workspaceId:'workspace',runId};await store.initializeSteps(scope,profile);
  const [claim]=await store.claimSteps(scope,profile,{workerId:name,leaseMs:60000,limit:1});
  const request={provider:identity.provider,businessKey:identity.businessKey,resourceKey:identity.resourceKey,revision:identity.revision,policyVersion:identity.policyVersion,policy:'reconcile-required',payload:1};
  const operation=prepare?await store.prepareExternalOperation(scope,claim,request):undefined;return {profile,scope,claim,request,operation};
}

test('T3 a genuinely expired prepared v2 operation abandons with order release and lets legacy revision progress',async()=>{
  const c=routedCase('T3-timeout-prepared',2,'T3-timeout-mixed');c.options.graph.nodes[0].taskTimeoutMs=25;c.input.timing={timeoutMs:500};c.profile=prepareDurableProfile(c.options);
  const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),prepared=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  assert.equal(prepared.status,'prepared');assert.equal(c.observations.attempts.length,0);
  await until(async()=>(await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[scope.runId])).rows[0].due);
  assert.equal((await store.getRunTiming(scope)).status,'timed-out');assert.equal((await store.recoverExternalOperation(scope,prepared.operation.operationId)).state,'abandoned');
  const read=async()=>(await observer.query('SELECT o.state,o.resolution_revision,p.release_reason FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id WHERE p.run_id=$1',[scope.runId])).rows[0];
  const released=await read();assert.deepEqual(released,{state:'abandoned',resolution_revision:1,release_reason:'no-invocation'});await store.getRunTiming(scope);assert.deepEqual(await read(),released);
  const next=routedCase('T3-next-legacy',3,'T3-timeout-mixed'),old=await legacy('T3-mixed-legacy',next.order);let sends=0;
  await assert.rejects(store.listPendingExternalFinalizations(old.scope,old.profile),{code:'PROFILE_INELIGIBLE'});
  await assert.rejects(store.finalizeExternalStep(old.scope,old.profile,{stepId:old.claim.stepId,operationId:old.operation.operationId,expectedRevision:0}),{code:'PROFILE_INELIGIBLE'});
  await assert.rejects(store.prepareRoutedExternalOperation(old.scope,old.profile,old.claim),{code:'PROFILE_INELIGIBLE'});
  assert.equal((await store.invokeExternalOperation(old.scope,old.claim,old.operation.operationId,old.request,async()=>{sends++;return 2;})).state,'succeeded');assert.equal(sends,1);
});

test('T3 unresolved legacy work blocks v2 claim until exact legacy evidence settles it',async()=>{
  const earlier=routedCase('T3-legacy-key',2,'T3-legacy-hold'),old=await legacy('T3-old-uncertain',earlier.order);let sends=0;
  assert.equal((await store.invokeExternalOperation(old.scope,old.claim,old.operation.operationId,old.request,async()=>{sends++;throw Error('lost legacy reply');})).state,'uncertain');
  const c=routedCase('T3-after-legacy',3,'T3-legacy-hold'),scope=await stageCase(store,c);
  assert.deepEqual(await externalClaim(store,scope,c.profile),[]);assert.equal((await observer.query('SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1',[scope.runId])).rows[0].epoch,0);
  const target=await store.getReconciliationTarget(old.scope,old.claim.stepId,old.operation.operationId);
  await store.reconcileExternalOperation(old.scope,old.profile,{stepId:old.claim.stepId,operationId:old.operation.operationId,actorId:'operator',commandKey:'legacy-evidence',mode:'lookup',expectedRevision:target.revision},
    {provider:target.binding.provider,policyVersion:target.binding.policyVersion,authorize:()=>true,readEvidence:async()=>({kind:'succeeded',binding:target.binding,evidenceRef:'legacy-exact',value:2})});
  const [claim]=await externalClaim(store,scope,c.profile);assert.equal(claim.epoch,1);const {operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  assert.equal((await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100})).state,'succeeded');assert.deepEqual(c.observations.effects,[3]);assert.equal(sends,1);
});

test('T3 cancellation and permit serialize in both winning orders with no unauthorized resend',{timeout:15000},async()=>{
  for(const winner of ['cancel','permit']){
    const c=routedCase('T3-race-'+winner),scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
    const holder=await observer.connect();await holder.query('BEGIN');let cancelling,sending;
    try{
      const holderPid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      if(winner==='cancel'){
        await holder.query('SELECT resource_key FROM nodeflow_durable.external_resources WHERE resource_key=$1 FOR UPDATE',[c.order.resourceKey]);
        cancelling=store.cancelRun(scope);const cancelPid=await waitForBlock(observer,holderPid);
        sending=store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:500}).then(value=>({value}),error=>({error}));
        await waitForBlock(observer,cancelPid);
      }else{
        await observer.query(`CREATE OR REPLACE FUNCTION permit_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
          IF NEW.state='invocation-intent' AND OLD.state='prepared' AND NEW.operation_id='${operation.operationId}'::uuid THEN PERFORM pg_advisory_xact_lock(761235,103); END IF; RETURN NEW; END $$;
          CREATE TRIGGER permit_pause AFTER UPDATE ON nodeflow_durable.external_operations FOR EACH ROW EXECUTE FUNCTION permit_pause()`);
        await holder.query('SELECT pg_advisory_xact_lock(761235,103)');
        sending=store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:500}).then(value=>({value}),error=>({error}));
        const permitPid=await waitForBlock(observer,holderPid);cancelling=store.cancelRun(scope);await waitForBlock(observer,permitPid);
      }
      assert.equal(c.observations.attempts.length,0);
    }finally{await holder.query('ROLLBACK');holder.release();}
    assert.equal((await cancelling).status,'cancelled');assert.equal((await sending).error.code,'RUN_TERMINATED');
    const row=(await observer.query('SELECT state,intent_step_id FROM nodeflow_durable.external_operations WHERE operation_id=$1',[operation.operationId])).rows[0];
    assert.equal(row.state,winner==='cancel'?'abandoned':'uncertain');assert.equal(row.intent_step_id,winner==='cancel'?null:claim.stepId);
    const position=(await observer.query('SELECT state,release_reason FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0];
    assert.deepEqual(position,winner==='cancel'?{state:'released',release_reason:'no-invocation'}:{state:'open',release_reason:null});
    assert.equal(c.observations.attempts.length,winner==='cancel'?0:1);assert.deepEqual(await store.readRoutedOutputs(scope),[]);
  }
});

test('T3 conflicting legacy business identity cannot be silently linked to a native position',async()=>{
  const c=routedCase('T3-business-collision'),other={...c.order,resourceKey:'legacy-other-resource',revision:1};
  const old=await legacy('T3-business-collision-old',other);assert.equal(old.operation.state,'prepared');
  const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
  await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,claim),{code:'INPUT_CONFLICT'});
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_step_operations WHERE step_id=$1',[claim.stepId])).rows[0].n,0);
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0].state,'open');assert.equal(c.observations.attempts.length,0);
});


test('T3 prepared terminal release serializes later native and legacy dispatch at the real resource boundary',{timeout:15000},async()=>{
  for(const mode of ['native','legacy']){
    const c=routedCase('T3-terminal-mixed-'+mode,2,'T3-terminal-resource-'+mode),scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
    const {operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
    const next=routedCase('T3-terminal-next-'+mode,3,c.root.value.requestId);
    const later=mode==='native'?{scope:await stageCase(store,next)}:await legacy('T3-terminal-legacy',next.order,false);
    await observer.query(`CREATE OR REPLACE FUNCTION terminal_mixed_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.operation_id='${operation.operationId}'::uuid AND OLD.state='prepared' AND NEW.state='abandoned'
      THEN PERFORM pg_advisory_xact_lock(761235,104); END IF; RETURN NEW; END $$;
      DROP TRIGGER IF EXISTS terminal_mixed_pause ON nodeflow_durable.external_operations;
      CREATE TRIGGER terminal_mixed_pause AFTER UPDATE ON nodeflow_durable.external_operations FOR EACH ROW EXECUTE FUNCTION terminal_mixed_pause()`);
    const holder=await observer.connect();await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,104)');
    let cancelling,dispatch;
    try{
      const holderPid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      cancelling=store.cancelRun(scope);const terminalPid=await waitForBlock(observer,holderPid);
      dispatch=(mode==='native'?externalClaim(store,later.scope,next.profile):store.prepareExternalOperation(later.scope,later.claim,later.request)).then(value=>({value}),error=>({error}));
      const waiting=await waitForBlock(observer,terminalPid);
      assert.match((await observer.query('SELECT query FROM pg_stat_activity WHERE pid=$1',[waiting])).rows[0].query,/external_resources/);
      const before=(await observer.query('SELECT o.state,p.state AS position FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id WHERE o.operation_id=$1',[operation.operationId])).rows[0];
      assert.deepEqual(before,{state:'prepared',position:'open'});assert.equal(c.observations.attempts.length,0);assert.equal(next.observations.attempts.length,0);
    }finally{await holder.query('ROLLBACK');holder.release();}
    assert.equal((await cancelling).status,'cancelled');const result=await dispatch;assert.equal(result.error,undefined);
    const after=(await observer.query('SELECT o.state,p.state AS position FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id WHERE o.operation_id=$1',[operation.operationId])).rows[0];
    assert.deepEqual(after,{state:'abandoned',position:'released'});
    if(mode==='native'){
      const [nextClaim]=result.value;assert(nextClaim);const prepared=await store.prepareRoutedExternalOperation(later.scope,next.profile,nextClaim);
      assert.equal((await store.invokeRoutedExternalOperation(later.scope,next.profile,nextClaim,prepared.operation.operationId,{timeoutMs:100})).state,'succeeded');assert.deepEqual(next.observations.effects,[3]);
    }else{
      let calls=0;assert.equal((await store.invokeExternalOperation(later.scope,later.claim,result.value.operationId,later.request,async()=>{calls++;return 2;})).state,'succeeded');assert.equal(calls,1);
    }
    assert.equal(c.observations.attempts.length,0);
  }
});
