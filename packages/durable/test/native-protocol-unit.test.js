import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FlowError,packet } from 'event-driven-design';
import { commandSavepoint } from '../dist/postgres/command-savepoint.js';
import { requireOrder,selectedIdentityAgrees } from '../dist/postgres/routed-target.js';
import { manifestFor } from '../dist/postgres/effect-manifest.js';
import { routedCase } from './fixtures/routed-case.mjs';

// Private protocol specifications for infrastructure/corruption facts. These are
// not fabricated database claims or substitute downstream runtime/concurrency proof.
test('private command protocol never turns a readback SQL failure into an accepted or refused outcome',async()=>{
  const calls=[],scope={workspaceId:'workspace',runId:'11111111-1111-4111-8111-111111111111'};
  const identity={kind:'cancel',actorId:'operator',commandKey:'command',targetId:scope.runId,fingerprint:'a'.repeat(64)};let reads=0;
  const client={query:async sql=>{calls.push(sql);if(sql.startsWith('SELECT')){if(++reads===2)throw Object.assign(Error('database read failed'),{code:'08006'});}return {rows:[]};}};
  await assert.rejects(commandSavepoint(client,scope,identity,async()=>({locked:true}),async()=>{throw new FlowError('PROGRESS_CONFLICT');}),{code:'08006'});
  assert(calls.some(sql=>sql.startsWith('ROLLBACK TO SAVEPOINT')));assert.equal(reads,2);
});

test('private order and identity guards refuse earlier-open or malformed retained facts',async()=>{
  const c=routedCase('private-order'),scope={workspaceId:'workspace',runId:'11111111-1111-4111-8111-111111111111'};
  const manifest=manifestFor(c.profile,'workspace',c.root,scope.runId),target={manifest,input:c.root,run:{input_json:JSON.stringify(c.input.inputs)}};
  let reads=0;await assert.rejects(requireOrder({query:async(sql,values)=>{
    reads++;assert(sql.includes('effect_order_positions')&&sql.includes('external_operations'));
    assert.deepEqual(values,['workspace',c.order.provider,c.order.resourceKey,2]);return {rows:[{blocked:true}]};
  }},scope,target),{code:'EFFECT_ORDER_BLOCKED'});assert.equal(reads,1);
  assert.equal(selectedIdentityAgrees({...target,input:packet({missing:'identity'},{jobId:c.input.jobId})}),false);
});
