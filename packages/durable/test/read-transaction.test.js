import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { openPostgresStore, queryRunInTransaction } from '../dist/postgres/index.js';
import { stepProfile } from './fixtures/step-profile.mjs';
import { packet } from 'event-driven-design';

const adminUrl = process.env.FBP_POSTGRES_TEST_URL;
assert(adminUrl);
const database = 'equipment_t6_read_' + randomUUID().replaceAll('-', '');
let store, other, observer;
before(async () => {
  const admin = new pg.Pool({ connectionString: adminUrl });
  try { await admin.query('CREATE DATABASE ' + database); } finally { await admin.end(); }
  const url = new globalThis.URL(adminUrl); url.pathname = '/' + database;
  store = openPostgresStore(url.href); other = openPostgresStore(url.href); observer = new pg.Pool({ connectionString: url.href });
  await store.migrate();
  await observer.query('CREATE TABLE snapshot_subject (revision int); INSERT INTO snapshot_subject VALUES (1)');
});
after(async () => { await Promise.all([store?.close(), other?.close(), observer?.end()]); });
const workspace = 'read-workspace';
const allow = () => true;

test('ER17 same-client read-only snapshot survives an actual concurrent writer', async () => {
  const profile = stepProfile();
  const admitted = await store.withDurableTransaction(workspace, tx => tx.stage({ jobId: 'snapshot', revisionId: 'saved', profilePin: profile.pin, inputs: { request: [packet(7, { jobId: 'snapshot' })] } }));
  const scope = { workspaceId: workspace, runId: admitted.runId }; await store.initializeSteps(scope, profile);
  let captured;
  await store.withReadOnlyTransaction(workspace, async tx => {
    captured = tx;
    const first = (await tx.query("SELECT revision,pg_backend_pid() AS pid,current_setting('transaction_isolation') AS isolation,current_setting('transaction_read_only') AS readonly,current_setting('statement_timeout') AS timeout FROM snapshot_subject")).rows[0];
    assert.equal(first.isolation, 'repeatable read'); assert.equal(first.readonly, 'on'); assert.equal(first.timeout, '5s');
    await observer.query('UPDATE snapshot_subject SET revision=2');
    const page = await queryRunInTransaction(tx, scope, { actorId: 'reader', limit: 1 }, allow);
    assert.equal(page.runId, scope.runId); assert.equal(page.profileVersion, 1); assert.equal(page.effectDigest, null);
    const second = (await tx.query('SELECT revision,pg_backend_pid() AS pid FROM snapshot_subject')).rows[0];
    assert.equal(first.revision, second.revision); assert.equal(first.pid, second.pid);
  });
  await assert.rejects(async () => captured.query('SELECT 1'), { code: 'TRANSACTION_SCOPE' });
  await store.withReadOnlyTransaction(workspace, async tx => assert.equal((await tx.query('SELECT revision FROM snapshot_subject')).rows[0].revision, 2));
});

test('ER17 invalid capabilities/workspaces reject before SQL or authorization', async () => {
  const scope = { workspaceId: workspace, runId: randomUUID() }; let authorized = 0;
  for (const forged of [{}, () => {}, undefined]) await assert.rejects(async () => queryRunInTransaction(forged, scope, { actorId: 'reader' }, () => { authorized++; return true; }), { code: 'READ_TRANSACTION_REQUIRED' });
  await assert.rejects(store.withReadOnlyTransaction('!', () => {}), { code: 'INVALID_WORKSPACE' });
  await assert.rejects(store.withReadOnlyTransaction(workspace, null), { code: 'READ_TRANSACTION_REQUIRED' });
  await assert.rejects(store.withReadOnlyTransaction(workspace, async tx => {
    await assert.rejects(queryRunInTransaction(tx, { ...scope, workspaceId: 'foreign' }, { actorId: 'reader' }, () => { authorized++; return true; }), { code: 'INVALID_WORKSPACE' });
  }), { code: 'TRANSACTION_ABORTED' });
  assert.equal(authorized, 0);
});

test('ER17 caught SQL/shape/write failures poison; no partial success', async () => {
  for (const sql of [null, 'COMMIT', 'SET statement_timeout=0', 'UPDATE snapshot_subject SET revision=3', 'SELECT 1; SELECT 2', 'WITH changed AS (DELETE FROM snapshot_subject RETURNING *) SELECT * FROM changed', 'SELECT missing_column FROM snapshot_subject']) {
    await assert.rejects(store.withReadOnlyTransaction(workspace, async tx => { await assert.rejects(async () => tx.query(sql)); return 'must not escape'; }), { code: 'TRANSACTION_ABORTED' });
  }
  assert.equal((await observer.query('SELECT revision FROM snapshot_subject')).rows[0].revision, 2);
});

test('ER17 overlap reserves synchronously and poisons; detached pending work drains before reuse', async () => {
  await assert.rejects(store.withReadOnlyTransaction(workspace, async tx => {
    const first = tx.query('SELECT 1');
    await assert.rejects(async () => tx.query('SELECT 2'), { code: 'TRANSACTION_READ_CONFLICT' }); await first;
  }), { code: 'TRANSACTION_ABORTED' });
  await assert.rejects(store.withReadOnlyTransaction(workspace, tx => { void tx.query('SELECT 1'); }), { code: 'TRANSACTION_WORK_PENDING' });
  await store.withReadOnlyTransaction(workspace, async tx => assert.equal((await tx.query('SELECT 9 AS n')).rows[0].n, 9));
});

test('ER17 mutable/read nesting is refused across stores; absent mutators grant no authority', async () => {
  await store.withReadOnlyTransaction(workspace, async tx => {
    assert.equal(tx.stage, undefined); assert.equal(tx.submitSignal, undefined);
    await assert.rejects(other.withDurableTransaction(workspace, () => {}), { code: 'TRANSACTION_NESTED' });
    await assert.rejects(other.withReadOnlyTransaction(workspace, () => {}), { code: 'TRANSACTION_NESTED' });
  });
  await store.withDurableTransaction(workspace, async () => {
    await assert.rejects(other.withReadOnlyTransaction(workspace, () => {}), { code: 'TRANSACTION_NESTED' });
  });
});

test('ER17 actual statement timeout aborts and the next client is clean',async()=>{
  await assert.rejects(store.withReadOnlyTransaction(workspace,tx=>tx.query('SELECT pg_sleep(10)')),{code:'57014'});
  await store.withReadOnlyTransaction(workspace,async tx=>{
    const row=(await tx.query("SELECT current_setting('idle_in_transaction_session_timeout') AS idle,current_setting('lock_timeout') AS lock")).rows[0];
    assert.equal(row.idle,'5s');assert.equal(row.lock,'1s');
  });
});

test('ER17 progress reserves through asynchronous authorization, then caught overlap poisons',async()=>{
  const profile=stepProfile(),jobId='authorization-slot';
  const admitted=await store.withDurableTransaction(workspace,tx=>tx.stage({jobId,revisionId:'saved',profilePin:profile.pin,inputs:{request:[packet(7,{jobId})]}}));
  const scope={workspaceId:workspace,runId:admitted.runId};let release;
  const gate=new Promise(resolve=>{release=resolve;});
  await assert.rejects(store.withReadOnlyTransaction(workspace,async tx=>{
    const progress=queryRunInTransaction(tx,scope,{actorId:'reader'},async()=>{await gate;return true;});
    await assert.rejects(tx.query('SELECT 1'),{code:'TRANSACTION_READ_CONFLICT'});release();await progress;
    await assert.rejects(tx.query('SELECT 1'),{code:'TRANSACTION_ABORTED'});
  }),{code:'TRANSACTION_ABORTED'});
});

test('ER17 actual idle timeout closes and discards the owned backend',async()=>{
  let expiredPid;
  await assert.rejects(store.withReadOnlyTransaction(workspace,async tx=>{
    expiredPid=(await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const end=Date.now()+9000;
    for(;;){
      const found=(await observer.query('SELECT 1 FROM pg_stat_activity WHERE pid=$1',[expiredPid])).rows.length;
      if(!found)break;if(Date.now()>end)assert.fail('Read-only idle backend did not expire under its fixed DB timeout');
      await new Promise(resolve=>globalThis.setTimeout(resolve,25));
    }
    await assert.rejects(tx.query('SELECT 1'));
  }),{code:'TRANSACTION_ABORTED'});
  await store.withReadOnlyTransaction(workspace,async tx=>assert.notEqual((await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid,expiredPid));
});

test('ER17 captured mutable and raw staging helpers cannot write through a read scope',async()=>{
  const {stageInTransaction}=await import('../dist/postgres/index.js');const profile=stepProfile(),jobId='read-write-refusal';
  const submission={jobId,revisionId:'saved',profilePin:profile.pin,inputs:{request:[packet(7,{jobId})]}};
  let captured;
  await store.withDurableTransaction(workspace,tx=>{captured=tx.stage;});
  await store.withReadOnlyTransaction(workspace,async tx=>{
    await assert.rejects(async()=>captured(submission),{code:'TRANSACTION_SCOPE'});
    assert.equal((await tx.query('SELECT 1 AS n')).rows[0].n,1);
  });
  await assert.rejects(store.withReadOnlyTransaction(workspace,async tx=>{
    await assert.rejects(stageInTransaction(tx.query,workspace,submission),{code:'DOMAIN_STATEMENT_REFUSED'});
  }),{code:'TRANSACTION_ABORTED'});
  assert.equal((await observer.query('SELECT count(*) FROM nodeflow_durable.workflow_runs WHERE job_id=$1',[jobId])).rows[0].count,'0');
});
