import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withReadOnlyTransaction,readOperation } from '../dist/postgres/read-transaction.js';
import { inTransaction } from '../dist/postgres/transaction.js';
function fixture(fault={}){
  const calls=[],releases=[];let checkout=0;
  const client={on(){},removeListener(){},release(value){releases.push(value);},async query(statement){const sql=typeof statement==='string'?statement:statement.text;calls.push(sql);if(sql==='COMMIT'&&fault.commit)throw fault.commit;if(sql==='ROLLBACK'&&fault.rollback)throw fault.rollback;return {rows:[],rowCount:0,command:sql==='COMMIT'?(fault.wrongAck?'ROLLBACK':'COMMIT'):'SELECT'};}};
  return {pool:{async connect(){checkout++;return client;}},calls,releases,checkout:()=>checkout};
}
test('ER17 commit uncertainty discards; rollback failure preserves the primary error',async()=>{
  for(const fault of [{commit:Error('ack lost')},{wrongAck:true}]){
    const f=fixture(fault);await assert.rejects(withReadOnlyTransaction(f.pool,'workspace',()=>7));assert.deepEqual(f.releases,[true]);assert(f.calls.includes('ROLLBACK'));
  }
  const primary=Error('callback failed'),f=fixture({rollback:Error('disconnect')});
  await assert.rejects(withReadOnlyTransaction(f.pool,'workspace',()=>{throw primary;}),error=>error===primary);assert.deepEqual(f.releases,[true]);
  const mutable=fixture();assert.equal(await inTransaction(mutable.pool,async()=>9),9);assert.deepEqual(mutable.releases,[false]);
});
test('ER17 escaped async owner cannot use or poison a live read capability',async()=>{
  const f=fixture();let ready,finish,captured;
  const waiting=new Promise(resolve=>{ready=resolve;}),gate=new Promise(resolve=>{finish=resolve;});
  const owner=withReadOnlyTransaction(f.pool,'workspace',async tx=>{captured=tx;ready();await gate;return 7;});
  await waiting;
  await assert.rejects(readOperation(captured,async()=>42),{code:'TRANSACTION_SCOPE'});
  await assert.rejects(readOperation({...captured},async()=>42),{code:'READ_TRANSACTION_REQUIRED'});
  finish();assert.equal(await owner,7);assert.deepEqual(f.releases,[false]);
});
test('ER17 caught active scope error poisons; callback throw and pending work never commit',async()=>{
  const f=fixture();const primary=Error('query failed');
  await assert.rejects(withReadOnlyTransaction(f.pool,'workspace',async tx=>{await assert.rejects(readOperation(tx,async()=>{throw primary;}),error=>error===primary);}),{code:'TRANSACTION_ABORTED'});
  assert(!f.calls.includes('COMMIT'));
});
