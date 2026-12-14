import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after,before,test } from 'node:test';
import pg from 'pg';
import { derivePacket } from 'event-driven-design';
import { openPostgresStore } from '../dist/postgres/index.js';
import { prepareDurableProfile } from '../dist/index.js';
import { continuationCase,stageCase,externalClaim } from './fixtures/routed-case.mjs';

const adminUrl=process.env.FBP_POSTGRES_TEST_URL;assert(adminUrl);
const admin=new pg.Pool({connectionString:adminUrl}),database='fbp_t3_capacity_'+randomUUID().replaceAll('-','');
const url=new globalThis.URL(adminUrl);url.pathname='/'+database;let store,observer;
before(async()=>{await admin.query('CREATE DATABASE '+database);observer=new pg.Pool({connectionString:url.href});store=openPostgresStore(url.href);await store.migrate();});
after(async()=>{await store?.close();await observer?.end();try{if(observer)await admin.query('DROP DATABASE '+database);}finally{await admin.end();}});

test('T3 C14 defensive pending finalization preserves one batch under explicitly injected capacity',async()=>{
  for(const mode of ['normal','evidence']){
    const c=await continuationCase('T3-capacity-'+mode,1);
    if(mode==='evidence'){
      c.options.externalAdapters['external@1'].send=async request=>{c.observations.attempts.push(request);c.observations.effects.push(request.revision);throw Error('reply lost');};
      c.profile=prepareDurableProfile(c.options);
    }
    const scope=await stageCase(store,c),[claim]=await externalClaim(store,scope,c.profile),{operation}=await store.prepareRoutedExternalOperation(scope,c.profile,claim);
    const invocation=await store.invokeRoutedExternalOperation(scope,c.profile,claim,operation.operationId,{timeoutMs:100});assert.equal(invocation.state,mode==='normal'?'succeeded':'uncertain');
    // User-approved C14 fault fixture: a prior delivery on this edge is NOT reachable
    // under the current single-external-delivery SDK rule. Inject only occupancy;
    // every external step/claim/operation/permit/result still comes from the real SDK.
    const faultSourcePacket=derivePacket({operationId:operation.operationId,providerResult:7},[c.root]);
    const faultPacket=derivePacket(faultSourcePacket.value,[faultSourcePacket]),faultStep=randomUUID(),faultSource=randomUUID();
    await observer.query('INSERT INTO nodeflow_durable.step_packets(run_id,packet_id,parent_packet_id,envelope) VALUES($1,$2,$3,$4)',[scope.runId,faultSourcePacket.packetId,c.root.packetId,JSON.stringify(faultSourcePacket)]);
    await observer.query('INSERT INTO nodeflow_durable.step_packets(run_id,packet_id,parent_packet_id,envelope) VALUES($1,$2,$3,$4)',[scope.runId,faultPacket.packetId,faultSourcePacket.packetId,JSON.stringify(faultPacket)]);
    await observer.query("INSERT INTO nodeflow_durable.steps(step_id,run_id,node_id,input_packet_id,max_claims,input_port,status) VALUES($1,$2,'after',$3,1,'in','completed')",[faultSource,scope.runId,faultSourcePacket.packetId]);
    await observer.query("INSERT INTO nodeflow_durable.steps(step_id,run_id,node_id,input_packet_id,max_claims,input_port) VALUES($1,$2,'after',$3,1,'in')",[faultStep,scope.runId,faultPacket.packetId]);
    // The edge occupancy has a synthetic compute source, not a second delivery
    // from the real external step. This avoids its separate uniqueness guard
    // masking the capacity predicate during the deliberately bypassed-guard proof.
    await observer.query('INSERT INTO nodeflow_durable.deliveries(run_id,edge_index,sequence,source_step_id,target_step_id,packet_id) VALUES($1,0,1,$2,$3,$4)',[scope.runId,faultSource,faultStep,faultPacket.packetId]);
    let receipt;
    if(mode==='normal'){
      const [command]=await store.listPendingExternalFinalizations(scope,c.profile);receipt=await store.finalizeExternalStep(scope,c.profile,command);
    }else{
      const target=await store.getReconciliationTarget(scope,claim.stepId,operation.operationId),command={stepId:claim.stepId,operationId:operation.operationId,actorId:'operator',commandKey:'capacity-evidence',mode:'lookup',expectedRevision:target.revision};
      const applied=await store.withDurableTransaction('workspace',tx=>tx.reconcileExternalOperation(scope,c.profile,command,{kind:'succeeded',binding:target.binding,evidenceRef:'capacity-proof',value:7},()=>true));
      assert.equal(applied.status,'applied');receipt=applied.receipt.receipt;
    }
    assert.equal(receipt.routing,'pending');assert.equal(receipt.disposition,'succeeded');
    const target=await store.getReconciliationTarget(scope,claim.stepId,operation.operationId),command={stepId:claim.stepId,operationId:operation.operationId,expectedRevision:target.revision};
    assert.deepEqual(await store.finalizeExternalStep(scope,c.profile,command),receipt);
    const batch=(await observer.query('SELECT outputs FROM nodeflow_durable.routing_commits WHERE step_id=$1',[claim.stepId])).rows[0].outputs;
    assert.equal(JSON.parse(batch)[0].packet.packetId,receipt.outputPacketId);assert.equal(await store.flushRouting(scope,c.profile),0);
    // Drain only the synthetic occupancy; retain its explicit fault ledger and
    // emit no synthetic business output. Mark the injected compute occupant
    // processed so the existing FIFO guard does not treat it as unclaimed.
    // No external epoch or permit is fabricated; real continuation uses the SDK.
    await observer.query("UPDATE nodeflow_durable.steps SET status='completed',epoch=1 WHERE step_id=$1",[faultStep]);
    assert.equal(await store.flushRouting(scope,c.profile),1);assert.equal(await store.flushRouting(scope,c.profile),0);
    const committed=await store.finalizeExternalStep(scope,c.profile,command);assert.deepEqual(committed,{...receipt,routing:'committed'});
    assert.equal((await observer.query('SELECT outputs FROM nodeflow_durable.routing_commits WHERE step_id=$1',[claim.stepId])).rows[0].outputs,batch);
    const [next]=await store.claimSteps(scope,c.profile,{workerId:'continuation',leaseMs:60000,limit:1});assert.equal(next.input.packetId,receipt.outputPacketId);
    const computed=await c.profile.invokeDelivery(next.nodeId,next.input,{timeoutMs:100},next.inputPort);
    await store.commitRoutingStep(scope,c.profile,{stepId:next.stepId,workerId:next.workerId,epoch:next.epoch,outputs:computed.outputs});
    assert.equal((await store.readRoutedOutputs(scope)).length,1);assert.equal((await store.getRunTiming(scope)).status,'completed');
    assert.equal(c.observations.attempts.length,1);assert.deepEqual(c.observations.effects,[2]);
    assert.equal((await observer.query("SELECT count(*)::int AS n FROM nodeflow_durable.steps WHERE run_id=$1 AND execution_class='external'",[scope.runId])).rows[0].n,1);
  }
});
