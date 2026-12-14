import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { after,before,test } from 'node:test';
import pg from 'pg';
import { openPostgresStore } from '../dist/postgres/index.js';
import { startExternalWorker } from '../dist/index.js';
import { httpCase } from './fixtures/routed-http.mjs';
import { stageCase,externalClaim } from './fixtures/routed-case.mjs';
import { sha } from './fixtures/external-profile.mjs';

const adminUrl=process.env.FBP_POSTGRES_TEST_URL;assert(adminUrl);
const admin=new pg.Pool({connectionString:adminUrl}),database='fbp_t3_process_'+randomUUID().replaceAll('-','');
const url=new globalThis.URL(adminUrl);url.pathname='/'+database;
let store,observer;
before(async()=>{await admin.query('CREATE DATABASE '+database);observer=new pg.Pool({connectionString:url.href});store=openPostgresStore(url.href);await store.migrate();});
after(async()=>{await store?.close();await observer?.end();try{if(observer)await admin.query('DROP DATABASE '+database);}finally{await admin.end();}});
async function until(check){for(let n=0;n<600;n++){const result=await check();if(result)return result;await delay(5);}assert.fail('observed process/database boundary must arrive');}
async function provider(mode){
  const attempts=[],effects=[],records=new Map();let lookups=0;
  const server=createServer(async(req,res)=>{
    if(req.method==='GET'){
      lookups++;const key=new globalThis.URL(req.url,'http://loopback').searchParams.get('fingerprint');
      res.setHeader('content-type','application/json');res.end(JSON.stringify({present:records.has(key),value:7}));return;
    }
    let body='';for await(const chunk of req)body+=chunk;
    const request=JSON.parse(body);attempts.push(request);effects.push(request.revision);records.set(sha(request),request);
    if(mode==='lost-reply'){res.destroy();return;}
    if(mode==='pause')return;
    res.setHeader('content-type','application/json');res.end('7');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return {origin:'http://127.0.0.1:'+server.address().port,attempts,effects,get lookups(){return lookups;},
    close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}};
}
function childWorker(c,scope,provider,mode){
  const child=fork(new globalThis.URL('./fixtures/routed-worker.mjs',import.meta.url),[],{env:{...process.env,T3_DATABASE_URL:url.href,T3_SCOPE:JSON.stringify(scope),T3_CASE:c.input.jobId,T3_PROVIDER:provider.origin,T3_MODE:mode}});
  const messages=[];child.on('message',message=>messages.push(message));const exited=once(child,'exit');
  return {child,messages,exited,kill:async()=>{if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await exited;}};
}

test('T3 accepted HTTP effect survives killed external worker and pinned evidence reconciles without resend',{timeout:20000},async()=>{
  const p=await provider('lost-reply'),c=httpCase('T3-process-loss',p.origin),scope=await stageCase(store,c),owned=childWorker(c,scope,p,'normal');
  try{
    await until(async()=>{const row=(await observer.query("SELECT o.* FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.effect_order_positions position ON position.position_id=o.order_position_id WHERE position.run_id=$1",[scope.runId])).rows[0];return row?.state==='uncertain'&&row;});
    await owned.kill();assert.equal(p.attempts.length,1);assert.deepEqual(p.effects,[2]);
    const {rows:[link]}=await observer.query('SELECT link.* FROM nodeflow_durable.external_step_operations link JOIN nodeflow_durable.steps s USING(step_id) WHERE s.run_id=$1',[scope.runId]);
    const target=await store.getReconciliationTarget(scope,link.step_id,link.operation_id);
    const command={operationId:link.operation_id,stepId:link.step_id,actorId:'operator',commandKey:'exact-success',mode:'lookup',expectedRevision:target.revision};
    const adapter={provider:target.binding.provider,policyVersion:target.binding.policyVersion,authorize:()=>true,readEvidence:()=>assert.fail('use pinned adapter evidence reader')};
    const result=await store.reconcileExternalOperation(scope,c.profile,command,adapter);assert.equal(result.status,'succeeded');assert.equal(result.receipt.disposition,'succeeded');
    assert.deepEqual(await store.reconcileExternalOperation(scope,c.profile,command,adapter),result);
    assert.equal((await store.getRunTiming(scope)).status,'completed');assert.equal((await store.readRoutedOutputs(scope)).length,1);
    assert.equal(p.attempts.length,1);assert.deepEqual(p.effects,[2]);assert(p.lookups>=1);
  }finally{await owned.kill();await p.close();}
});

test('T3 committed permit with no provider request remains uncertain after process restart and ABSENT lookup',{timeout:20000},async()=>{
  const p=await provider('normal'),c=httpCase('T3-process-gap',p.origin),scope=await stageCase(store,c),owned=childWorker(c,scope,p,'permit-gap');
  let restarted;
  try{
    await until(()=>owned.messages.some(message=>message.kind==='before-http'));
    const row=(await observer.query('SELECT o.*,link.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations link USING(operation_id) JOIN nodeflow_durable.steps s USING(step_id) WHERE s.run_id=$1',[scope.runId])).rows[0];
    assert.equal(row.state,'invocation-intent');assert.equal(p.attempts.length,0);await owned.kill();
    await until(async()=>(await observer.query('SELECT lease_expires_at<=clock_timestamp() AS due FROM nodeflow_durable.steps WHERE step_id=$1',[row.step_id])).rows[0].due);
    assert.equal((await store.recoverExternalOperation(scope,row.operation_id)).state,'uncertain');
    const target=await store.getReconciliationTarget(scope,row.step_id,row.operation_id),command={operationId:row.operation_id,stepId:row.step_id,actorId:'operator',commandKey:'absent',mode:'lookup',expectedRevision:target.revision};
    const result=await store.reconcileExternalOperation(scope,c.profile,command,{provider:target.binding.provider,policyVersion:target.binding.policyVersion,authorize:()=>true,readEvidence:()=>assert.fail('pinned reader only')});
    assert.equal(result.status,'inconclusive');assert.equal(result.reason,'ABSENT');
    assert.deepEqual(await externalClaim(store,scope,c.profile),[]);
    const observed=[];restarted=startExternalWorker({store:{...store,claimSteps:async(...args)=>{const claims=await store.claimSteps(...args);observed.push(claims);return claims;}},scope,profile:c.profile,workerId:'restart',timeoutMs:500,leaseMs:500,heartbeatMs:100,pollMs:5});
    await until(()=>observed.length>0);await restarted.stop();
    assert.equal(p.attempts.length,0);assert.equal(p.effects.length,0);
    assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[scope.runId])).rows[0].state,'open');
  }finally{await restarted?.stop();await owned.kill();await p.close();}
});

test('T3 a killed worker after saved result resumes finalization without another lease or HTTP request',{timeout:20000},async()=>{
  const p=await provider('normal'),c=httpCase('T3-process-saved',p.origin),scope=await stageCase(store,c),owned=childWorker(c,scope,p,'saved-result');let restarted;
  try{
    await until(()=>owned.messages.some(message=>message.kind==='result-saved'));await owned.kill();
    assert.equal((await store.readRoutedOutputs(scope)).length,0);
    restarted=startExternalWorker({store,scope,profile:c.profile,workerId:'finalize-restart',timeoutMs:500,leaseMs:500,heartbeatMs:100,pollMs:5});
    await until(async()=>(await store.getRunTiming(scope)).status==='completed');await restarted.stop();
    assert.equal((await observer.query('SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1',[scope.runId])).rows[0].epoch,1);
    assert.equal((await store.readRoutedOutputs(scope)).length,1);assert.equal(p.attempts.length,1);assert.deepEqual(p.effects,[2]);
  }finally{await restarted?.stop();await owned.kill();await p.close();}
});

test('T3 stopping an external worker aborts HTTP and waits for uncertainty with no SQL lock across send',{timeout:20000},async()=>{
  const p=await provider('pause'),c=httpCase('T3-process-stop',p.origin),scope=await stageCase(store,c),owned=childWorker(c,scope,p,'normal');
  try{
    await until(()=>p.effects.length===1);
    const probe=await observer.connect();try{
      await probe.query('BEGIN');await probe.query('SELECT resource_key FROM nodeflow_durable.external_resources WHERE resource_key=$1 FOR UPDATE NOWAIT',[c.order.resourceKey]);await probe.query('ROLLBACK');
    }finally{probe.release();}
    owned.child.send({kind:'stop'});const [exit,signal]=await owned.exited;assert.equal(exit,0);assert.equal(signal,null);
    const row=(await observer.query('SELECT o.state FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations link USING(operation_id) JOIN nodeflow_durable.steps s USING(step_id) WHERE s.run_id=$1',[scope.runId])).rows[0];
    assert.equal(row.state,'uncertain');assert.equal(p.attempts.length,1);assert.deepEqual(p.effects,[2]);assert.deepEqual(await store.readRoutedOutputs(scope),[]);
  }finally{await owned.kill();await p.close();}
});
