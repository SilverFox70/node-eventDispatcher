import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { barrier } from './fixtures/contention.mjs';
import pg from 'pg';
import * as durable from '../dist/index.js';
import { openPostgresStore } from '../dist/postgres/index.js';
import { routedCase, stageCase, externalClaim, alternateCase } from './fixtures/routed-case.mjs';

const adminUrl = process.env.FBP_POSTGRES_TEST_URL; assert(adminUrl);
const admin = new pg.Pool({ connectionString: adminUrl }), database = 'fbp_t3_' + randomUUID().replaceAll('-', '');
const url = new globalThis.URL(adminUrl); url.pathname = '/'+database;
let store, observer;
before(async () => { await admin.query('CREATE DATABASE '+database); observer = new pg.Pool({ connectionString: url.href }); store = openPostgresStore(url.href); await store.migrate(); });
after(async () => { await store?.close(); await observer?.end(); try { if (observer) await admin.query('DROP DATABASE '+database); } finally { await admin.end(); } });

test('T3 public native boundary and basic result finalization preserve one send and one envelope', async () => {
  assert.equal(typeof durable.startExternalWorker, 'function');
  const c = routedCase('T3-basic'), scope = await stageCase(store, c);
  const [pure,external] = await Promise.all([store.claimSteps(scope,c.profile,{workerId:'pure',leaseMs:60000,limit:1}),externalClaim(store,scope,c.profile)]);
  assert.deepEqual(pure,[]);
  const [claim] = external; assert(claim); assert.equal(claim.epoch, 1);
  await assert.rejects(store.commitStep(scope, c.profile, { stepId: claim.stepId, workerId: claim.workerId, epoch: claim.epoch, commitKey: claim.stepId, result: { kind: 'failed', code: 'COMPONENT_FAILED' } }), { code: 'EXTERNAL_EXECUTION_REQUIRED' });
  const prepared = await store.prepareRoutedExternalOperation(scope, c.profile, claim); assert.equal(prepared.status, 'prepared');
  const operation = prepared.operation;
  assert.deepEqual(await store.prepareRoutedExternalOperation(scope, c.profile, claim), prepared);
  assert.equal(c.observations.attempts.length, 0);
  assert.equal((await store.invokeRoutedExternalOperation(scope, c.profile, claim, operation.operationId, { timeoutMs: 500 })).state, 'succeeded');
  assert.equal(c.observations.attempts.length, 1);
  assert.deepEqual(await externalClaim(store, scope, c.profile), []);
  const [command] = await store.listPendingExternalFinalizations(scope, c.profile); assert(command);
  const receipt = await store.finalizeExternalStep(scope, c.profile, command);
  assert.equal(receipt.disposition, 'succeeded'); assert.equal(receipt.routing, 'committed');
  assert.deepEqual(await store.finalizeExternalStep(scope, c.profile, command), receipt);
  assert.deepEqual(await store.listPendingExternalFinalizations(scope, c.profile), []);
  const [result, extra] = await store.readRoutedOutputs(scope); assert.equal(extra, undefined);
  assert.deepEqual(result.packet.value, { operationId: operation.operationId, providerResult: 7 });
  assert.deepEqual(result.packet.parentPacketIds, [c.root.packetId]);
  assert.equal((await store.getRunTiming(scope)).status, 'completed');
  assert.deepEqual(c.observations.effects, [2]);
});

test('T3 an earlier unprepared admission blocks external claim accounting and allocation', async () => {
  const a = routedCase('T3-order2', 2, 'T3-shared'), b = routedCase('T3-order3', 3, 'T3-shared');
  const sa = await stageCase(store, a), sb = await stageCase(store, b);
  assert.deepEqual(await externalClaim(store, sb, b.profile), []);
  assert.equal((await observer.query('SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1', [sb.runId])).rows[0].epoch, 0);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_operations WHERE resource_key=$1', [b.order.resourceKey])).rows[0].n, 0);
  await store.cancelRun(sa);
  const [claim] = await externalClaim(store, sb, b.profile); assert.equal(claim.epoch, 1);
});


async function until(check, message='the database condition must become true') {
  for(let attempt=0;attempt<400;attempt++){const result=await check();if(result)return result;await delay(5);}assert.fail(message);
}
const workerOptions=(scope,profile)=>({store,scope,profile,workerId:'external-sdk',timeoutMs:500,leaseMs:1000,heartbeatMs:100,pollMs:5,concurrency:1});

test('T3 different graphs share admission order while blocked worker restart and unrelated work progress', {timeout:15000}, async()=>{
  const a=routedCase('T3-cross-a',2,'T3-cross-resource'),b=await alternateCase('T3-cross-b',3,'T3-cross-resource'),other=routedCase('T3-cross-other');
  assert.equal(a.order.resourceKey,b.order.resourceKey);assert.notEqual(a.profile.pin.effectDigest,b.profile.pin.effectDigest);
  const sa=await stageCase(store,a),sb=await stageCase(store,b),so=await stageCase(store,other),observed=barrier();
  let blocked=durable.startExternalWorker({...workerOptions(sb,b.profile),store:{...store,claimSteps:async(...args)=>{const claims=await store.claimSteps(...args);observed.release();return claims;}}});
  const independent=durable.startExternalWorker(workerOptions(so,other.profile));
  try{
    await observed.promise;
    assert.equal((await observer.query('SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1',[sb.runId])).rows[0].epoch,0);
    assert.equal(b.observations.attempts.length,0);
    await until(async()=>(await store.getRunTiming(so)).status==='completed');
    await blocked.stop();await blocked.done;
    blocked=durable.startExternalWorker(workerOptions(sb,b.profile));
    assert.equal(b.observations.attempts.length,0);
    const first=durable.startExternalWorker(workerOptions(sa,a.profile));
    try{await until(async()=>(await store.getRunTiming(sa)).status==='completed');await until(async()=>(await store.getRunTiming(sb)).status==='completed');}
    finally{await first.stop();}
    assert.deepEqual(a.observations.effects,[2]);assert.deepEqual(b.observations.effects,[3]);assert.deepEqual(other.observations.effects,[2]);
    const positions=(await observer.query('SELECT resource_revision,state,release_reason FROM nodeflow_durable.effect_order_positions WHERE resource_key=$1 ORDER BY resource_revision',[a.order.resourceKey])).rows;
    assert.deepEqual(positions.map(p=>[p.resource_revision,p.state,p.release_reason]),[[2,'released','success'],[3,'released','success']]);
  }finally{await blocked.stop();await independent.stop();}
});

test('T3 permanent returned-request validation failures retain one replayable failure and unknown mapper errors hold',async()=>{
  for(const variant of ['identity','payload','shape','throw']){
    const c=routedCase('T3-invalid-'+variant);
    const original=c.options.externalAdapters['external@1'].request;
    c.options.externalAdapters['external@1'].request=(input,identity)=>{
      if(variant==='throw')throw Error('unknown deterministic mapper failure');
      if(variant==='shape')return null;
      const request=original(input,identity);return variant==='identity'?{...request,revision:identity.revision+1}:{...request,payload:null};
    };
    c.profile=durable.prepareDurableProfile(c.options);
    const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
    if(variant==='throw'){
      await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,claim),/unknown deterministic/);
      assert.equal((await store.getRunTiming(scope)).status,'queued');
      assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0].state,'open');
    }else{
      const result=await store.prepareRoutedExternalOperation(scope,c.profile,claim);assert.equal(result.status,'failed-before-permit');
      assert.equal(result.receipt.failureCode,'INVALID_EXTERNAL_OPERATION');assert.equal(result.receipt.outputPacketId,null);
      assert.deepEqual(await store.prepareRoutedExternalOperation(scope,c.profile,claim),result);
      await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,{...claim,workerId:'different'}),{code:'STALE_CLAIM'});
      assert.equal((await store.getRunTiming(scope)).status,'failed');
      const position=(await observer.query('SELECT state,release_reason FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0];assert.deepEqual(position,{state:'released',release_reason:'no-invocation'});
      const later=routedCase('T3-invalid-next-'+variant,3,c.root.value.requestId);const next=await stageCase(store,later);assert.equal((await externalClaim(store,next,later.profile)).length,1);
      await assert.rejects(observer.query('DELETE FROM nodeflow_durable.external_prepermit_failures WHERE step_id=$1',[claim.stepId]),{code:'23514'});
    }
    assert.equal(c.observations.attempts.length,0);
  }
});

test('T3 prepared lease takeover reuses its operation and exhausted three claims stay held until cancellation',async()=>{
  for(const mode of ['takeover','exhaust']){
    const c=routedCase('T3-budget-'+mode),scope=await stageCase(store,c);let operationId;
    const limit=mode==='takeover'?2:3;
    for(let epoch=1;epoch<=limit;epoch++){
      const [claim]=await externalClaim(store,scope,c.profile,'epoch-'+epoch,1000);assert.equal(claim.epoch,epoch);
      const prepared=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
      if(operationId)assert.equal(prepared.operation.operationId,operationId);operationId=prepared.operation.operationId;
      if(mode==='takeover'&&epoch===2){
        assert.equal((await store.invokeRoutedExternalOperation(scope,c.profile,claim,operationId,{timeoutMs:100})).state,'succeeded');
        assert.deepEqual(c.observations.effects,[2]);
      }else await until(async()=>(await observer.query('SELECT lease_expires_at<=clock_timestamp() AS due FROM nodeflow_durable.steps WHERE step_id=$1',[claim.stepId])).rows[0].due);
    }
    assert.deepEqual(await externalClaim(store,scope,c.profile),[]);
    if(mode==='exhaust'){
      assert.equal(c.observations.attempts.length,0);assert.equal((await store.getRunTiming(scope)).status,'queued');
      await store.cancelRun(scope);
      assert.equal((await store.recoverExternalOperation(scope,operationId)).state,'abandoned');
      assert.equal((await observer.query('SELECT release_reason FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0].release_reason,'no-invocation');
    }
  }
});

test('T3 saved result finalizes after lease expiry and receipt replay survives later cancellation',async()=>{
  const c=routedCase('T3-saved-result'),scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile,'save',250);
  const {operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100});
  const [command]=await store.listPendingExternalFinalizations(scope,c.profile);
  await assert.rejects(store.finalizeExternalStep(scope,c.profile,{...command,expectedRevision:99}),{code:'STALE_RECONCILIATION'});
  await until(async()=>(await observer.query('SELECT lease_expires_at<=clock_timestamp() AS due FROM nodeflow_durable.steps WHERE step_id=$1',[claim.stepId])).rows[0].due);
  const [a,b]=await Promise.all([store.finalizeExternalStep(scope,c.profile,command),store.finalizeExternalStep(scope,c.profile,command)]);assert.deepEqual(a,b);
  await store.cancelRun(scope);assert.deepEqual(await store.finalizeExternalStep(scope,c.profile,command),a);
  assert.equal((await store.readRoutedOutputs(scope)).length,1);assert.equal(c.observations.attempts.length,1);
  assert.equal((await observer.query('SELECT epoch FROM nodeflow_durable.steps WHERE step_id=$1',[claim.stepId])).rows[0].epoch,1);
  await assert.rejects(observer.query('UPDATE nodeflow_durable.external_finalizations SET output_packet_id=NULL WHERE operation_id=$1',[operation.operationId]),{code:'23514'});
});

test('T3 selected effect identity mismatch fails before mapper and invoke drift cannot invent another disposition',async()=>{
  const {defineFunction}=await import('event-driven-design');
  const c=routedCase('T3-selected-mismatch'),type=c.options.registry['external@1'].in.in;
  c.options.registry['copy@1']=defineFunction({id:'copy',version:1,title:'Copy',description:'',input:type,output:type,handler:value=>({...value,revision:value.revision+1})});
  c.options.graph.nodes.unshift({id:'copy',component:'copy@1',taskTimeoutMs:100});c.options.graph.inputs.in={node:'copy',port:'in'};
  c.options.graph.edges=[{from:{node:'copy',port:'out'},to:{node:'effect',port:'in'}}];
  c.options.adapters.push({component:'copy@1',implementationDigest:'e'.repeat(64),adapterVersion:1,replayPolicy:'pure'});
  c.options.identity.bindings.push({component:'copy@1',implementationDigest:'e'.repeat(64),contractsDigest:'b'.repeat(64)});
  let mapped=0;const mapper=c.options.externalAdapters['external@1'].request;
  c.options.externalAdapters['external@1'].request=(...args)=>{mapped++;return mapper(...args);};c.profile=durable.prepareDurableProfile(c.options);
  const scope=await stageCase(store,c),[pure]=await store.claimSteps(scope,c.profile,{workerId:'pure',leaseMs:60000,limit:1});
  const result=await c.profile.invokeDelivery(pure.nodeId,pure.input,{timeoutMs:100},pure.inputPort);
  await store.commitRoutingStep(scope,c.profile,{stepId:pure.stepId,workerId:pure.workerId,epoch:pure.epoch,outputs:result.outputs});
  const [claim]=await externalClaim(store,scope,c.profile),failed=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  assert.equal(failed.status,'failed-before-permit');assert.equal(failed.receipt.failureCode,'INPUT_CONFLICT');assert.equal(mapped,0);
  assert.deepEqual(await store.prepareRoutedExternalOperation(scope,c.profile,claim),failed);assert.equal(c.observations.attempts.length,0);

  const drift=routedCase('T3-mapper-drift');let calls=0;const request=drift.options.externalAdapters['external@1'].request;
  drift.options.externalAdapters['external@1'].request=(...args)=>{const value=request(...args);return ++calls===1?value:{...value,businessKey:'changed'};};
  drift.profile=durable.prepareDurableProfile(drift.options);const ds=await stageCase(store,drift),[dc]=await externalClaim(store,ds,drift.profile);
  const prepared=await store.prepareRoutedExternalOperation(ds,drift.profile,dc);
  await assert.rejects(store.invokeRoutedExternalOperation(ds,drift.profile,dc,prepared.operation.operationId,{timeoutMs:100}),{code:'EXTERNAL_OPERATION_HELD'});
  assert.equal((await store.recoverExternalOperation(ds,prepared.operation.operationId)).state,'prepared');
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_prepermit_failures WHERE run_id=$1',[ds.runId])).rows[0].n,0);
  assert.equal(drift.observations.attempts.length,0);
});

test('T3 malformed results and late callbacks never save success release order or resend',async()=>{
  for(const mode of ['malformed','terminal','success-before-terminal']){
    const c=routedCase('T3-response-'+mode),entered=barrier(),release=barrier();
    c.options.externalAdapters['external@1'].send=async request=>{
      c.observations.attempts.push(request);c.observations.effects.push(request.revision);entered.release();
      if(mode==='terminal')await release.promise;
      return mode==='malformed'?{untrusted:'result'}:7;
    };
    c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
    const {operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
    const sending=store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:500});
    const done=sending.then(value=>({value}),error=>({error}));await entered.promise;
    if(mode==='terminal'){await store.cancelRun(scope);release.release();assert.equal((await done).error.code,'RUN_TERMINATED');}
    else assert.equal((await done).value.state,mode==='malformed'?'uncertain':'succeeded');
    if(mode==='success-before-terminal')await store.cancelRun(scope);
    const position=(await observer.query('SELECT state,release_reason FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0];
    assert.deepEqual(position,mode==='success-before-terminal'?{state:'released',release_reason:'success'}:{state:'open',release_reason:null});
    const op=(await observer.query('SELECT state,result_json FROM nodeflow_durable.external_operations WHERE operation_id=$1',[operation.operationId])).rows[0];
    assert.equal(op.state,mode==='success-before-terminal'?'succeeded':'uncertain');if(mode!=='success-before-terminal')assert.equal(op.result_json,null);
    assert.deepEqual(await externalClaim(store,scope,c.profile),[]);
    assert.deepEqual(await store.readRoutedOutputs(scope),[]);assert.equal(c.observations.attempts.length,1);
  }
});

test('T3 mapper identity arguments cannot be mutated to bypass the saved order',async()=>{
  const c=routedCase('T3-identity-mutation');
  c.options.externalAdapters['external@1'].request=(input,identity)=>{identity.revision++;return {...identity,policy:'reconcile-required',payload:input.value};};
  c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
  await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,claim),TypeError);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_operations WHERE resource_key=$1',[c.order.resourceKey])).rows[0].n,0);
  assert.equal((await store.getRunTiming(scope)).status,'queued');assert.equal(c.observations.attempts.length,0);
});

test('T3 guarded native APIs refuse stale foreign malformed and incompatible inputs before side effects',async()=>{
  const c=routedCase('T3-api-guards'),scope=await stageCase(store,c);
  await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,{stepId:randomUUID(),workerId:'none',epoch:1}),{code:'STEP_NOT_FOUND'});
  const changed=durable.prepareDurableProfile({...c.options,identity:{...c.options.identity,serviceProfileDigest:'9'.repeat(64)}});
  await assert.rejects(externalClaim(store,scope,changed),{code:'VERSION_UNAVAILABLE'});
  assert.equal((await observer.query('SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1',[scope.runId])).rows[0].epoch,0);
  const [claim]=await externalClaim(store,scope,c.profile);
  await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,{...claim,workerId:'not-owner'}),{code:'STALE_CLAIM'});
  await assert.rejects(store.prepareRoutedExternalOperation(scope,changed,claim),{code:'VERSION_UNAVAILABLE'});
  const {operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  for(const timeoutMs of [0,1.5,2147483648])await assert.rejects(store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs}),{code:'INVALID_WORKER_OPTIONS'});
  await assert.rejects(store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100,signal:globalThis.AbortSignal.abort()}),{code:'CANCELLED'});
  await assert.rejects(store.invokeRoutedExternalOperation(scope,c.profile,claim,randomUUID(),{timeoutMs:100}),{code:'EXTERNAL_OPERATION_HELD'});
  await assert.rejects(store.finalizeExternalStep(scope,c.profile,{stepId:claim.stepId,operationId:operation.operationId,expectedRevision:0}),{code:'EXTERNAL_OPERATION_HELD'});
  await assert.rejects(store.finalizeExternalStep(scope,c.profile,{stepId:claim.stepId,operationId:randomUUID(),expectedRevision:0}),{code:'EXTERNAL_OPERATION_NOT_FOUND'});
  for(const expectedRevision of [-1,1.5])await assert.rejects(store.finalizeExternalStep(scope,c.profile,{stepId:claim.stepId,operationId:operation.operationId,expectedRevision}),{code:'INVALID_RECONCILIATION_COMMAND'});
  for(const limit of [0,101])await assert.rejects(async()=>store.listPendingExternalFinalizations(scope,c.profile,limit),{code:'INVALID_CLAIM_LIMIT'});
  assert.deepEqual(await store.listPendingExternalFinalizations(scope,c.profile,1),[]);assert.equal(c.observations.attempts.length,0);
  const {waitingCase}=await import('./fixtures/routed-case.mjs'),waiting=await waitingCase(store,'T3-wrong-class');
  await assert.rejects(store.prepareRoutedExternalOperation(waiting.scope,waiting.profile,{stepId:waiting.command.generation,workerId:'wait',epoch:1}),{code:'EXTERNAL_EXECUTION_REQUIRED'});
});

test('T3 post-preparation input corruption is held and successful receipt cannot be redirected',async()=>{
  const c=routedCase('T3-input-corruption'),scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  const packet=(await observer.query('SELECT envelope FROM nodeflow_durable.step_packets WHERE run_id=$1 AND packet_id=$2',[scope.runId,claim.input.packetId])).rows[0].envelope;
  try{
    const corrupted=JSON.parse(packet);corrupted.value.revision++;
    // Explicit disposable-data corruption injection; the supported SDK cannot rewrite retained input.
    await observer.query('UPDATE nodeflow_durable.step_packets SET envelope=$3 WHERE run_id=$1 AND packet_id=$2',[scope.runId,claim.input.packetId,JSON.stringify(corrupted)]);
    await assert.rejects(store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100}),{code:'EXTERNAL_OPERATION_HELD'});
    assert.equal(c.observations.attempts.length,0);
  }finally{await observer.query('UPDATE nodeflow_durable.step_packets SET envelope=$3 WHERE run_id=$1 AND packet_id=$2',[scope.runId,claim.input.packetId,packet]);}
  await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100});
  const [command]=await store.listPendingExternalFinalizations(scope,c.profile),receipt=await store.finalizeExternalStep(scope,c.profile,command);
  await assert.rejects(store.finalizeExternalStep(scope,c.profile,{...command,stepId:randomUUID()}),{code:'OUTCOME_CONFLICT'});
  await assert.rejects(store.finalizeExternalStep(scope,c.profile,{...command,outputPacketId:'invented'}),{code:'INVALID_RECONCILIATION_COMMAND'});
  assert.deepEqual(await store.finalizeExternalStep(scope,c.profile,command),receipt);assert.equal(c.observations.attempts.length,1);
});

test('T3 finalization validates saved result and output envelope while a plain expired run yields no candidates',async()=>{
  const c=routedCase('T3-finalize-corruption'),scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100});const [command]=await store.listPendingExternalFinalizations(scope,c.profile);
  try{
    await observer.query('UPDATE nodeflow_durable.external_operations SET result_json=$2 WHERE operation_id=$1',[operation.operationId,'"corrupt"']);
    await assert.rejects(store.finalizeExternalStep(scope,c.profile,command),{code:'INVALID_PROVIDER_EVIDENCE'});assert.deepEqual(await store.readRoutedOutputs(scope),[]);
  }finally{await observer.query('UPDATE nodeflow_durable.external_operations SET result_json=$2 WHERE operation_id=$1',[operation.operationId,'7']);}
  const {contract}=await import('event-driven-design'),{z}=await import('zod');
  const incompatible=routedCase('T3-incompatible-envelope'),output=contract('incompatible-envelope@1',z.string());
  incompatible.options.registry['external@1']=durable.defineExternalTask({id:'external',version:1,title:'External',description:'',in:incompatible.options.registry['external@1'].in.in,out:output});
  incompatible.profile=durable.prepareDurableProfile(incompatible.options);const is=await stageCase(store,incompatible),[ic]=await externalClaim(store,is,incompatible.profile),ip=await store.prepareRoutedExternalOperation(is,incompatible.profile,ic);
  await store.invokeRoutedExternalOperation(is,incompatible.profile,ic,ip.operation.operationId,{timeoutMs:100});const [invalid]=await store.listPendingExternalFinalizations(is,incompatible.profile);
  await assert.rejects(store.finalizeExternalStep(is,incompatible.profile,invalid),{code:'OUTPUT_CONTRACT'});assert.deepEqual(await store.readRoutedOutputs(is),[]);
  const expired=routedCase('T3-list-expired');expired.options.graph.nodes[0].taskTimeoutMs=25;expired.input.timing={timeoutMs:250};expired.profile=durable.prepareDurableProfile(expired.options);
  const es=await stageCase(store,expired);await until(async()=>(await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[es.runId])).rows[0].due);
  assert.deepEqual(await store.listPendingExternalFinalizations(es,expired.profile),[]);assert.equal((await observer.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[es.runId])).rows[0].status,'queued');
});

test('T3 external worker handles retained failure pre-permit stop and lost result acknowledgment without resending',{timeout:15000},async()=>{
  const {stepProfile}=await import('./fixtures/step-profile.mjs');
  assert.throws(()=>durable.startExternalWorker({...workerOptions({workspaceId:'workspace',runId:randomUUID()},stepProfile())}),{code:'PROFILE_INELIGIBLE'});
  for(const mode of ['failure','before-permit-stop','lost-result-ack']){
    const c=routedCase('T3-worker-'+mode),entered=barrier(),release=barrier(),errors=[];
    if(mode==='failure')c.options.externalAdapters['external@1'].request=()=>null;
    c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c);
    const instrumented={...store,prepareRoutedExternalOperation:async(...args)=>{
      const result=await store.prepareRoutedExternalOperation(...args);if(mode==='before-permit-stop'){entered.release();await release.promise;}return result;
    },invokeRoutedExternalOperation:async(...args)=>{
      const result=await store.invokeRoutedExternalOperation(...args);if(mode==='lost-result-ack')throw Error('result committed; acknowledgment lost');return result;
    }};
    const worker=durable.startExternalWorker({...workerOptions(scope,c.profile),store:instrumented,onError:error=>errors.push(error)});
    try{
      if(mode==='before-permit-stop'){await entered.promise;const stop=worker.stop();release.release();await stop;assert.equal(c.observations.attempts.length,0);}
      else{await until(async()=>(await store.getRunTiming(scope)).status===(mode==='failure'?'failed':'completed'));}
      assert.equal(c.observations.attempts.length,mode==='lost-result-ack'?1:0);
      if(mode==='lost-result-ack'){assert.equal(errors.length,1);assert.equal((await store.readRoutedOutputs(scope)).length,1);}
    }finally{release.release();await worker.stop();}
  }
});

test('T3 an aborted response and a default node timeout keep a possible invocation uncertain',async()=>{
  const c=routedCase('T3-aborted-response'),entered=barrier(),controller=new globalThis.AbortController();delete c.options.graph.nodes[0].taskTimeoutMs;
  c.options.externalAdapters['external@1'].send=async(request,signal)=>{
    c.observations.attempts.push(request);entered.release();await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}));return 7;
  };
  c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  const response=store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:1000,signal:controller.signal});
  await entered.promise;controller.abort();assert.equal((await response).state,'uncertain');
  await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,claim),{code:'EXTERNAL_OPERATION_HELD'});
  assert.deepEqual(await externalClaim(store,scope,c.profile),[]);assert.equal(c.observations.attempts.length,1);
});

test('T3 failure receipt creation rolls back when its last deadline or lease boundary is lost',{timeout:15000},async()=>{
  for(const mode of ['lease','deadline']){
    const c=routedCase('T3-failure-boundary-'+mode);c.options.externalAdapters['external@1'].request=()=>null;
    if(mode==='deadline'){c.options.graph.nodes[0].taskTimeoutMs=25;c.input.timing={timeoutMs:1000};}
    c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile,'failure-boundary',mode==='lease'?250:60000);
    await observer.query(`CREATE OR REPLACE FUNCTION failure_receipt_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.step_id='${claim.stepId}'::uuid THEN PERFORM pg_advisory_xact_lock(761235,105); END IF; RETURN NEW; END $$;`);
    if(mode==='lease')await observer.query('CREATE TRIGGER failure_receipt_pause AFTER INSERT ON nodeflow_durable.external_prepermit_failures FOR EACH ROW EXECUTE FUNCTION failure_receipt_pause()');
    const holder=await observer.connect();await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,105)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const preparing=store.prepareRoutedExternalOperation(scope,c.profile,claim).then(value=>({value}),error=>({error}));
    try{
      const {waitForBlock}=await import('./fixtures/contention.mjs');await waitForBlock(observer,pid);
      await until(async()=>mode==='lease'?(await observer.query('SELECT lease_expires_at<=clock_timestamp() AS due FROM nodeflow_durable.steps WHERE step_id=$1',[claim.stepId])).rows[0].due:
        (await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[scope.runId])).rows[0].due);
    }finally{await holder.query('ROLLBACK');holder.release();}
    assert.equal((await preparing).error.code,mode==='lease'?'STALE_CLAIM':'RUN_TERMINATED');
    assert.equal((await observer.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[scope.runId])).rows[0].status,'queued');
    assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0].state,'open');
    for(const table of ['external_prepermit_failures','step_outcomes'])assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.'+table+' WHERE run_id=$1',[scope.runId])).rows[0].n,0);
    assert.equal(c.observations.attempts.length,0);
  }
});


test('T3 repeat preparation refuses a changed valid request fingerprint without replacing its operation',async()=>{
  const c=routedCase('T3-prepare-fingerprint');let calls=0;const original=c.options.externalAdapters['external@1'].request;
  c.options.externalAdapters['external@1'].request=(...args)=>{const request=original(...args);return ++calls===1?request:{...request,payload:{...request.payload,revision:99}};};
  c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile);
  const first=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  await assert.rejects(store.prepareRoutedExternalOperation(scope,c.profile,claim),{code:'EXTERNAL_OPERATION_HELD'});
  assert.equal((await store.recoverExternalOperation(scope,first.operation.operationId)).state,'prepared');assert.equal(c.observations.attempts.length,0);
});

test('T3 validated provider request is immutable across the post-permit adapter boundary',async()=>{
  const c=routedCase('T3-send-input-mutation');c.options.externalAdapters['external@1'].send=async request=>{
    request.revision++;request.payload.requestId='different-resource';c.observations.attempts.push(request);return 7;
  };
  c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
  assert.equal((await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100})).state,'uncertain');
  assert.equal(c.observations.attempts.length,0);assert.deepEqual(await store.readRoutedOutputs(scope),[]);
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0].state,'open');
});


test('T3 worker skips an authentic claim delayed beyond its database deadline',{timeout:15000},async()=>{
  const c=routedCase('T3-delayed-claim');c.options.graph.nodes[0].taskTimeoutMs=25;c.input.timing={timeoutMs:500};c.profile=durable.prepareDurableProfile(c.options);const scope=await stageCase(store,c),returned=barrier();let preparations=0;
  const worker=durable.startExternalWorker({...workerOptions(scope,c.profile),store:{...store,
    claimSteps:async(...args)=>{const claims=await store.claimSteps(...args);if(claims.length){await until(async()=>(await observer.query('SELECT deadline_at<clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[scope.runId])).rows[0].due);returned.release();}return claims;},
    prepareRoutedExternalOperation:(...args)=>{preparations++;return store.prepareRoutedExternalOperation(...args);}}});
  try{await returned.promise;await until(async()=>(await store.getRunTiming(scope)).status==='timed-out');}finally{await worker.stop();}
  assert.equal(preparations,0);assert.equal(c.observations.attempts.length,0);
});

test('T3 shared pure worker surfaces unexpected join commit failures without a replacement outcome',async()=>{
  const {joinProfile}=await import('./fixtures/join-profile.mjs'),{packet,FlowError}=await import('event-driven-design');
  for(const fault of [Error('join SQL unavailable'),new FlowError('STALE_CLAIM')]){
    const jobId='T3-join-error-'+randomUUID(),profile=joinProfile(),{runId}=await store.withDurableTransaction('workspace',tx=>tx.stage({jobId,revisionId:'join',profilePin:profile.pin,inputs:{'a-stats':[packet(1,{jobId,key:'key'})],species:[packet(2,{jobId,key:'key'})]}}));
    const scope={workspaceId:'workspace',runId};await store.initializeSteps(scope,profile);const seen=barrier(),errors=[];
    const worker=durable.startStepWorker({...workerOptions(scope,profile),store:{...store,commitRoutingStep:async()=>{throw fault;}},onError:error=>{errors.push(error);seen.release();}});
    try{await seen.promise;}finally{await worker.stop();}
    assert.equal(errors[0],fault);assert.deepEqual(await store.readRoutedOutputs(scope),[]);
    assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.step_outcomes WHERE run_id=$1',[runId])).rows[0].n,0);
  }
});

// T3-R01: pause the last completion statement, after the earlier active-target check.
test('T3-R01 final completion deadline rolls back new normal finalization', { timeout: 15000 }, async () => {
  const c = routedCase('T3-R01-final-budget');
  c.input.timing = { timeoutMs: 1200 };
  c.options.graph.nodes[0].taskTimeoutMs = 25;
  c.profile = durable.prepareDurableProfile(c.options);
  const scope = await stageCase(store, c), [claim] = await externalClaim(store, scope, c.profile);
  const { operation } = await store.prepareRoutedExternalOperation(scope, c.profile, claim);
  await store.invokeRoutedExternalOperation(scope, c.profile, claim, operation.operationId, { timeoutMs: 100 });
  const [command] = await store.listPendingExternalFinalizations(scope, c.profile);
  const facts = async () => (await observer.query(`SELECT o.*,p.state AS position_state,p.release_reason
    FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id
    WHERE o.operation_id=$1`, [operation.operationId])).rows[0];
  const saved = await facts();
  await observer.query(`CREATE FUNCTION final_completion_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.run_id='${scope.runId}'::uuid AND NEW.status='completed'
    THEN PERFORM pg_advisory_xact_lock(761240,1); END IF; RETURN NEW; END $$;
    CREATE TRIGGER final_completion_pause AFTER UPDATE ON nodeflow_durable.workflow_runs
    FOR EACH ROW EXECUTE FUNCTION final_completion_pause()`);
  const holder = await observer.connect();
  await holder.query('BEGIN');
  await holder.query('SELECT pg_advisory_xact_lock(761240,1)');
  const pid = (await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending = store.finalizeExternalStep(scope, c.profile, command)
    .then(value => ({ value }), error => ({ error: error.code }));
  try {
    const { waitForBlock } = await import('./fixtures/contention.mjs');
    const waiting = await waitForBlock(observer, pid);
    assert.match((await observer.query('SELECT query FROM pg_stat_activity WHERE pid=$1', [waiting])).rows[0].query, /SET terminal_at/);
    await until(async () => (await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [scope.runId])).rows[0].due);
  } finally {
    await holder.query('ROLLBACK');
    holder.release();
  }
  assert.deepEqual(await pending, { error: 'RUN_TERMINATED' });
  assert.deepEqual(await facts(), saved);
  assert.deepEqual(await store.readRoutedOutputs(scope), []);
  for (const table of ['external_finalizations', 'routing_commits', 'step_outcomes']) {
    const result = await observer.query(`SELECT count(*)::int AS n FROM nodeflow_durable.${table} WHERE step_id=$1`, [claim.stepId]);
    assert.equal(result.rows[0].n, 0, table);
  }
  assert.equal((await observer.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [scope.runId])).rows[0].status, 'queued');
  assert.equal((await observer.query('SELECT status FROM nodeflow_durable.steps WHERE step_id=$1', [claim.stepId])).rows[0].status, 'ready');
  assert.equal(c.observations.attempts.length, 1);
});

// T3-R03 uses explicit schema-valid retained-fact corruption, never SDK-created permit history.
for (const path of ['claim', 'prepare', 'permit']) {
  test(`T3-R03 ${path} holds partial retained intent without erasing facts or sending`, { timeout: 15000 }, async () => {
    for (const [field, value] of [['intent_epoch', 99], ['intent_worker', 'retained-worker'], ['intent_at', '2000-01-01T00:00:00Z']]) {
      const c = routedCase(`T3-R03-${path}-${field}`), scope = await stageCase(store, c);
      const [claim] = await externalClaim(store, scope, c.profile, 'retained-claim', path === 'claim' ? 1000 : 60000);
      const { operation } = await store.prepareRoutedExternalOperation(scope, c.profile, claim);
      await observer.query(`UPDATE nodeflow_durable.external_operations SET ${field}=$2 WHERE operation_id=$1`, [operation.operationId, value]);
      const facts = async () => (await observer.query(`SELECT o.*,p.state AS position_state,p.release_reason,s.epoch,s.status AS step_status
        FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.effect_order_positions p ON p.position_id=o.order_position_id
        JOIN nodeflow_durable.steps s ON s.step_id=$2 WHERE o.operation_id=$1`, [operation.operationId, claim.stepId])).rows[0];
      const saved = await facts();
      if (path === 'claim') {
        await until(async () => (await observer.query('SELECT lease_expires_at<=clock_timestamp() AS due FROM nodeflow_durable.steps WHERE step_id=$1', [claim.stepId])).rows[0].due);
        assert.deepEqual(await externalClaim(store, scope, c.profile, 'replacement'), []);
      } else if (path === 'prepare') {
        await assert.rejects(store.prepareRoutedExternalOperation(scope, c.profile, claim), { code: 'EXTERNAL_OPERATION_HELD' });
      } else {
        await assert.rejects(store.invokeRoutedExternalOperation(scope, c.profile, claim, operation.operationId, { timeoutMs: 100 }), { code: 'EXTERNAL_OPERATION_HELD' });
      }
      assert.deepEqual(await facts(), saved);
      assert.equal(c.observations.attempts.length, 0);
      assert.deepEqual(await store.readRoutedOutputs(scope), []);
      for (const table of ['external_prepermit_failures', 'external_finalizations', 'step_outcomes']) {
        assert.equal((await observer.query(`SELECT count(*)::int AS n FROM nodeflow_durable.${table} WHERE step_id=$1`, [claim.stepId])).rows[0].n, 0, table);
      }
    }
  });
}
