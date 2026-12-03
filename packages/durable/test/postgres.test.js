import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { waitForBlock } from './fixtures/contention.mjs';
import { packet } from 'event-driven-design';
import { stagePersonUpdate } from '../../../examples/durable/update-person.mjs';
import { openPostgresStore, stageInTransaction } from '../dist/postgres/index.js';

const adminUrl = process.env.FBP_POSTGRES_TEST_URL;
assert(adminUrl, 'Set FBP_POSTGRES_TEST_URL to an isolated PostgreSQL test server with CREATEDB access.');
const admin = new pg.Pool({ connectionString: adminUrl });
const database = 'fbp_s40_' + randomUUID().replaceAll('-', '');
let store, observer, created = false;
const workspace = 'workspace';
const profilePin = {
  format: 'nodeflow.durable-profile', version: 1, executionDigest: 'a'.repeat(64), adapterDigest: 'b'.repeat(64),
};
const submission = (jobId, value = 1) => ({
  jobId, revisionId: 'revision-v1', profilePin, inputs: { request: [packet(value, { jobId })] },
});
const count = async (job, workspaceId = workspace) => Number((await observer.query(
  'SELECT count(*) FROM nodeflow_durable.workflow_runs WHERE workspace_id = $1 AND job_id = $2', [workspaceId, job],
)).rows[0].count);
const personRevision = async () => (await observer.query('SELECT revision FROM person WHERE id = 1')).rows[0].revision;
function barrier() {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
}

before(async () => {
  await admin.query('CREATE DATABASE ' + database);
  created = true;
  const url = new globalThis.URL(adminUrl);
  url.pathname = '/' + database;
  observer = new pg.Pool({ connectionString: url.href });
  store = openPostgresStore(url.href);
  await Promise.all([store.migrate(), store.migrate()]);
  await observer.query('CREATE TABLE person (id integer PRIMARY KEY, revision integer NOT NULL)');
  await observer.query('INSERT INTO person VALUES (1, 0)');
});
after(async () => {
  await store?.close();
  await observer?.end();
  try { if (created) await admin.query('DROP DATABASE ' + database); }
  finally { await admin.end(); }
});

test('business revision and obligation commit together and replay returns the original run', async () => {
  const request = submission('commit', { value: 'a\u0000b' });
  let leaked;
  const staged = await store.withDurableTransaction(workspace, async tx => {
    leaked = tx;
    const { rows: before } = await tx.query('SELECT pg_backend_pid() AS pid');
    const run = await stagePersonUpdate(tx, { personId: 1, expectedRevision: 0, submission: request });
    const { rows: after } = await tx.query('SELECT pg_backend_pid() AS pid');
    assert.equal(before[0].pid, after[0].pid);
    assert.equal(await personRevision(), 0);
    assert.equal(await count('commit'), 0);
    return run;
  });
  assert(staged.created);
  assert.notEqual(staged.runId, request.inputs.request[0].packetId);
  assert.equal(await personRevision(), 1);
  assert.equal(await count('commit'), 1);
  const persisted = (await observer.query('SELECT * FROM nodeflow_durable.workflow_runs WHERE run_id = $1', [staged.runId])).rows[0];
  assert.equal(persisted.status, 'queued');
  assert.equal(persisted.revision_id, request.revisionId);
  assert.equal(persisted.execution_digest, profilePin.executionDigest);
  assert.equal(persisted.adapter_digest, profilePin.adapterDigest);
  assert.deepEqual(JSON.parse(persisted.input_json), request.inputs);
  assert.match(persisted.input_fingerprint, /^[a-f0-9]{64}$/);
  const replay = await store.withDurableTransaction(workspace, tx => stagePersonUpdate(tx, {
    personId: 1, expectedRevision: 0, submission: globalThis.structuredClone(request),
  }));
  assert.deepEqual(replay, { runId: staged.runId, created: false });
  assert.equal(await personRevision(), 1);
  await assert.rejects(store.withDurableTransaction(workspace, tx => stagePersonUpdate(tx, {
    personId: 1, expectedRevision: 0, submission: submission('stale-person'),
  })), /PERSON_REVISION_CONFLICT/);
  assert.equal(await count('stale-person'), 0);
  const isolated = await store.withDurableTransaction('other-workspace', tx => tx.stage(request));
  assert.notEqual(isolated.runId, staged.runId);
  assert.equal(await count('commit', 'other-workspace'), 1);
  assert.throws(() => leaked.stage(submission('expired')), { code: 'TRANSACTION_SCOPE' });
  assert.throws(() => leaked.query('SELECT 1'), { code: 'TRANSACTION_SCOPE' });
  assert.equal(await count('expired'), 0);
});

test('rollback, pending work, and caught SQL failures leave no durable or business write', async () => {
  let leaked;
  await assert.rejects(store.withDurableTransaction(workspace, async tx => {
    leaked = tx;
    await tx.query('UPDATE person SET revision = 9 WHERE id = 1');
    await tx.stage(submission('rollback'));
    throw Error('application refused');
  }), /application refused/);
  assert.equal(await personRevision(), 1);
  assert.equal(await count('rollback'), 0);
  assert.throws(() => leaked.stage(submission('expired')), { code: 'TRANSACTION_SCOPE' });
  await assert.rejects(store.withDurableTransaction(workspace, tx => {
    void tx.stage(submission('pending'));
  }), { code: 'TRANSACTION_WORK_PENDING' });
  assert.equal(await count('pending'), 0);
  await assert.rejects(store.withDurableTransaction(workspace, async tx => {
    await tx.stage(submission('caught'));
    await assert.rejects(tx.query('SELECT 1/0'), { code: '22012' });
  }), { code: 'TRANSACTION_ABORTED' });
  assert.equal(await count('caught'), 0);
  for (const sql of ['COMMIT', null]) {
    await assert.rejects(store.withDurableTransaction(workspace, tx => tx.query(sql)), { code: 'DOMAIN_STATEMENT_REFUSED' });
  }
  await assert.rejects(store.withDurableTransaction(workspace, tx => tx.query('SELECT 1; COMMIT')), { code: '42601' });
});

test('racing jobs resolve on commit, conflicting inputs refuse, and cross-connection capabilities fail', async () => {
  const hold = barrier(), entered = barrier();
  let owner, ownerPid;
  const winning = store.withDurableTransaction(workspace, async tx => {
    owner = tx;
    ownerPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const result = await tx.stage(submission('race', 1));
    entered.release();
    await hold.promise;
    return result;
  });
  await entered.promise;
  try {
    assert.equal(await count('race'), 0);
    await store.withDurableTransaction(workspace, async tx => {
      assert.throws(() => owner.stage(submission('foreign')), { code: 'TRANSACTION_SCOPE' });
      await assert.rejects(store.withDurableTransaction(workspace, () => {}), { code: 'TRANSACTION_NESTED' });
      assert.equal((await tx.query('SELECT 1 AS value')).rows[0].value, 1);
    });
    const racing = barrier();
    const losing = store.withDurableTransaction(workspace, async tx => {
      const { rows } = await tx.query('SELECT pg_backend_pid() AS pid');
      racing.release(rows[0].pid);
      return tx.stage(submission('race', 2));
    });
    const refused = assert.rejects(losing, { code: 'INPUT_CONFLICT' });
    const loserPid = await racing.promise;
    assert.notEqual(loserPid, ownerPid);
    let blocked = false;
    try {
      for (let attempt = 0; attempt < 100; attempt++) {
        const { rows } = await observer.query('SELECT $1 = ANY(pg_blocking_pids($2)) AS blocked', [ownerPid, loserPid]);
        if (rows[0].blocked) { blocked = true; break; }
        await delay(10);
      }
      assert(blocked, 'losing INSERT must wait for the uncommitted winning transaction');
    } finally { hold.release(); }

    assert((await winning).created);
    await refused;
    assert.equal(await count('race'), 1);
    assert.equal(await count('foreign'), 0);
  } finally { hold.release(); await winning; }
});

test('a disconnected transaction rolls back and the pool still accepts work', async () => {
  await assert.rejects(store.withDurableTransaction(workspace, async tx => {
    const { rows } = await tx.query('SELECT pg_backend_pid() AS pid');
    await tx.query('UPDATE person SET revision = 99 WHERE id = 1');
    await tx.stage(submission('disconnect'));
    await observer.query('SELECT pg_terminate_backend($1, 1000)', [rows[0].pid]);
    throw Error('connection ended before commit');
  }), /connection ended before commit/);
  assert.equal(await personRevision(), 1);
  assert.equal(await count('disconnect'), 0);
  assert((await store.withDurableTransaction(workspace, tx => tx.stage(submission('after-disconnect')))).created);
});

async function callerTransaction(work) {
  const client = new pg.Client({ connectionString: observer.options.connectionString });
  client.on('error', () => {});
  await client.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const query = (sql, values) => client.query(sql, [...values]);
    const result = await work(query, client);
    assert.equal((await client.query('COMMIT')).command, 'COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { await client.end(); }
}

test('caller-owned staging commits and rolls back with its business transaction', async () => {
  await observer.query('INSERT INTO person VALUES (2, 0)');
  const revision = async () => (await observer.query('SELECT revision FROM person WHERE id=2')).rows[0].revision;
  const request = submission('caller-commit');
  const first = await callerTransaction(async query => {
    const run = await stageInTransaction(query, workspace, request);
    await query('UPDATE person SET revision=revision+1 WHERE id=$1', [2]);
    assert.equal(await count('caller-commit'), 0);
    assert.equal(await revision(), 0);
    return run;
  });
  assert.equal(first.created, true);
  assert.equal(await revision(), 1);
  assert.equal(await count('caller-commit'), 1);
  assert.deepEqual(await callerTransaction(query => stageInTransaction(query, workspace, request)),
    { runId: first.runId, created: false });
  for (const mode of ['throw', 'stale', 'disconnect']) {
    await assert.rejects(callerTransaction(async (query, client) => {
      await stageInTransaction(query, workspace, submission('caller-' + mode));
      if (mode === 'stale') {
        const changed = await query('UPDATE person SET revision=99 WHERE id=2 AND revision=0', []);
        if (changed.rowCount !== 1) throw Error('PERSON_REVISION_CONFLICT');
      }
      await query('UPDATE person SET revision=99 WHERE id=2', []);
      if (mode === 'disconnect') {
        const { rows: [row] } = await client.query('SELECT pg_backend_pid() AS pid');
        await observer.query('SELECT pg_terminate_backend($1, 1000)', [row.pid]);
      }
      throw Error('caller refused');
    }), mode === 'stale' ? /PERSON_REVISION_CONFLICT/ : /caller refused/);
    assert.equal(await count('caller-' + mode), 0);
    assert.equal(await revision(), 1);
  }
  await assert.rejects(stageInTransaction(() => assert.fail('no invalid submission query'), workspace, null),
    { code: 'INVALID_SUBMISSION' });
  const failure = new Error('query failed');
  await assert.rejects(stageInTransaction(async () => { throw failure; }, workspace, request), error => error === failure);
});

test('caller-owned racing submissions see the winning commit or rollback', async () => {
  for (const mode of ['same', 'conflict', 'rollback']) {
    const one = new pg.Client({ connectionString: observer.options.connectionString });
    const two = new pg.Client({ connectionString: observer.options.connectionString });
    await one.connect(); await two.connect();
    try {
      await one.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await two.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      const [{ rows: [a] }, { rows: [b] }] = await Promise.all([
        one.query('SELECT pg_backend_pid() AS pid'), two.query('SELECT pg_backend_pid() AS pid'),
      ]);
      const request = submission('caller-race-' + mode);
      const first = await stageInTransaction((sql, values) => one.query(sql, [...values]), workspace, request);
      const pending = stageInTransaction((sql, values) => two.query(sql, [...values]), workspace,
        mode === 'conflict' ? submission(request.jobId, 2) : request).then(value => ({ value }), error => ({ error }));
      await waitForBlock(observer, a.pid, b.pid);
      assert.equal(await count(request.jobId), 0);
      await one.query(mode === 'rollback' ? 'ROLLBACK' : 'COMMIT');
      const result = await pending;
      if (mode === 'conflict') {
        assert.equal(result.error.code, 'INPUT_CONFLICT');
        await two.query('ROLLBACK');
      } else {
        assert.equal(result.value.created, mode === 'rollback');
        if (mode === 'same') assert.equal(result.value.runId, first.runId);
        else assert.notEqual(result.value.runId, first.runId);
        await two.query('COMMIT');
      }
      assert.equal(await count(request.jobId), 1);
    } finally {
      await one.query('ROLLBACK').catch(() => {}); await two.query('ROLLBACK').catch(() => {});
      await one.end(); await two.end();
    }
  }
});

test('invalid envelopes refuse before inserts and unknown schema versions refuse migration', async () => {
  const request = submission('invalid');
  const invalid = [
    null, { ...request, extra: true }, { ...request, jobId: '!' }, { ...request, revisionId: '' },
    { ...request, inputs: null }, { ...request, inputs: 3 }, { ...request, inputs: [] },
    { ...request, inputs: { '': [] } }, { ...request, inputs: { ['x'.repeat(129)]: [] } },
    { ...request, inputs: { request: 1 } }, { ...request, inputs: { request: [packet(1, { jobId: 'other' })] } },
    { ...request, inputs: { request: [request.inputs.request[0], request.inputs.request[0]] } },
    { ...request, inputs: Object.fromEntries(Array.from({ length: 4097 }, (_, i) => ['in-' + i, []])) },
    { ...request, inputs: { request: Array.from({ length: 4097 }, () => packet(1, { jobId: request.jobId })) } },
    { ...request, profilePin: { ...profilePin, version: 2 } },
  ];
  for (const input of invalid) {
    await assert.rejects(store.withDurableTransaction(workspace, tx => tx.stage(input)), { code: 'INVALID_SUBMISSION' });
  }
  assert.equal(await count('invalid'), 0);
  await assert.rejects(store.withDurableTransaction('!', () => {}), { code: 'INVALID_WORKSPACE' });
  await assert.rejects(stageInTransaction(() => {
    assert.fail('invalid workspace must not reach the caller transaction');
  }, '!', request), { code: 'INVALID_WORKSPACE' });
  await observer.query('UPDATE nodeflow_durable.schema_version SET version = 99');
  await assert.rejects(store.migrate(), { code: 'UNSUPPORTED_DURABLE_SCHEMA' });
});
