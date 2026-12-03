import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { barrier, waitForBlock } from './fixtures/contention.mjs';
import { derivePacket, packet } from 'event-driven-design';
import { abandonPreparedRunInTransaction, openPostgresStore } from '../dist/postgres/index.js';
import { stepProfile } from './fixtures/step-profile.mjs';

const adminUrl = process.env.FBP_POSTGRES_TEST_URL;
assert(adminUrl);
const admin = new pg.Pool({ connectionString: adminUrl });
const database = 'fbp_s43_' + randomUUID().replaceAll('-', '');
const url = new globalThis.URL(adminUrl);
url.pathname = '/' + database;
const profile = stepProfile({ retry: true });
let store, observer;
before(async () => {
  await admin.query('CREATE DATABASE ' + database);
  observer = new pg.Pool({ connectionString: url.href });
  store = openPostgresStore(url.href);
  await store.migrate();
});
after(async () => {
  await store?.close();
  await observer?.end();
  try { if (observer) await admin.query('DROP DATABASE ' + database); }
  finally { await admin.end(); }
});

async function claimed(jobId, workerId = jobId) {
  const workspaceId = 'workspace';
  const { runId } = await store.withDurableTransaction(workspaceId, tx => tx.stage({
    jobId, revisionId: 'two-step', profilePin: profile.pin, inputs: { request: [packet(1, { jobId })] },
  }));
  const scope = { workspaceId, runId };
  await store.initializeSteps(scope, profile);
  const [claim] = await store.claimSteps(scope, profile, { workerId, leaseMs: 60000, limit: 1 });
  return { scope, claim };
}
const requestFor = (resourceKey, revision = 7) => ({
  provider: 'fixture', businessKey: resourceKey + '-' + revision, resourceKey, revision,
  policy: 'reconcile-required', policyVersion: 'v1', payload: { name: 'Example' },
});
const prepare = (work, request) => store.prepareExternalOperation(work.scope, work.claim, request);
const invoke = (work, operation, request, send) =>
  store.invokeExternalOperation(work.scope, work.claim, operation.operationId, request, send);
const expire = work => observer.query(
  "UPDATE nodeflow_durable.steps SET lease_expires_at=clock_timestamp()-interval '1 second' WHERE step_id=$1", [work.claim.stepId]);

test('business keys deduplicate across jobs and serialize resource revisions', async () => {
  const earlier = await claimed('earlier'), duplicate = await claimed('duplicate'), later = await claimed('later');
  const request = requestFor('ordering');
  const first = await prepare(earlier, request);
  assert.deepEqual(await prepare(duplicate, request), first);
  await assert.rejects(prepare(duplicate, { ...request, payload: null }), { code: 'INPUT_CONFLICT' });
  await assert.rejects(prepare(duplicate, { ...request, businessKey: 'alias' }), { code: 'INPUT_CONFLICT' });
  const next = requestFor('ordering', 8);
  await assert.rejects(prepare(duplicate, next), { code: 'INPUT_CONFLICT' });
  const second = await prepare(later, next);
  let sends = 0;
  const send = async payload => { sends++; return payload; };
  assert.equal(sends, 0);
  await assert.rejects(invoke(later, second, next, send), { code: 'EXTERNAL_OPERATION_HELD' });
  await assert.rejects(invoke(earlier, first, { ...request, payload: 5 }, send), { code: 'EXTERNAL_OPERATION_HELD' });
  const results = await Promise.allSettled([invoke(earlier, first, request, send), invoke(duplicate, first, request, send)]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(sends, 1);
  assert.equal((await invoke(later, second, next, send)).state, 'succeeded');
  assert.equal(sends, 2);
  assert.equal((await store.recoverExternalOperation(duplicate.scope, first.operationId)).state, 'succeeded');
  await assert.rejects(store.recoverExternalOperation({ ...duplicate.scope, workspaceId: 'other' }, first.operationId),
    { code: 'EXTERNAL_OPERATION_NOT_FOUND' });
  await assert.rejects(store.commitStep(earlier.scope, profile, {
    stepId: earlier.claim.stepId, epoch: earlier.claim.epoch, workerId: earlier.claim.workerId, commitKey: 'external',
    result: { kind: 'computed', packet: derivePacket(2, [earlier.claim.input]) },
  }), { code: 'EXTERNAL_OPERATION_HELD' });
});

test('prepared abandonment rolls back, preserves shared reservations, and releases the next revision', async () => {
  const first = await claimed('abandon-first'), shared = await claimed('abandon-shared');
  const successor = await claimed('abandon-successor'), replay = await claimed('abandon-replay');
  const request = requestFor('abandon'), next = requestFor('abandon', 8);
  const original = await prepare(first, request);
  await prepare(shared, request);
  const later = await prepare(successor, next);
  let sends = 0;
  const send = async payload => { sends++; return payload; };
  assert.equal((await store.cancelRun(first.scope)).status, 'cancelled');
  assert.equal((await store.recoverExternalOperation(first.scope, original.operationId)).state, 'prepared');
  await assert.rejects(invoke(successor, later, next, send), { code: 'EXTERNAL_OPERATION_HELD' });

  const abandon = scope => store.withDurableTransaction(scope.workspaceId,
    tx => abandonPreparedRunInTransaction(tx.query, scope));
  await assert.rejects(store.withDurableTransaction(shared.scope.workspaceId, async tx => {
    assert.equal(await abandonPreparedRunInTransaction(tx.query, shared.scope), 'abandoned');
    throw Error('rollback');
  }), /rollback/);
  assert.equal((await store.getRunTiming(shared.scope)).status, 'queued');
  assert.equal((await store.recoverExternalOperation(shared.scope, original.operationId)).state, 'prepared');
  assert.equal(await abandon(shared.scope), 'abandoned');
  assert.equal(await abandon(shared.scope), 'stale');
  assert.equal(await abandon({ ...shared.scope, runId: randomUUID() }), 'stale');
  await assert.rejects(abandon({ ...shared.scope, runId: 'bad' }), { code: 'INVALID_STEP_SCOPE' });
  const expired = await claimed('abandon-expired');
  await observer.query("UPDATE nodeflow_durable.workflow_runs SET timeout_ms=1,deadline_at=clock_timestamp()-interval '1 second' WHERE run_id=$1", [expired.scope.runId]);
  assert.equal(await abandon(expired.scope), 'stale');
  assert.equal((await store.recoverExternalOperation(first.scope, original.operationId)).state, 'abandoned');
  const { rows: [retained] } = await observer.query(`SELECT intent_step_id, intent_epoch, intent_worker, intent_at, result_json
    FROM nodeflow_durable.external_operations WHERE operation_id=$1`, [original.operationId]);
  assert.deepEqual(retained, { intent_step_id: null, intent_epoch: null, intent_worker: null, intent_at: null, result_json: null });
  await assert.rejects(invoke(shared, original, request, send), { code: 'RUN_TERMINATED' });
  await assert.rejects(prepare(replay, request), { code: 'EXTERNAL_OPERATION_HELD' });
  assert.equal(sends, 0);
  assert.equal((await invoke(successor, later, next, send)).state, 'succeeded');
  assert.equal(await abandon(successor.scope), 'invoked');
  await assert.rejects(invoke(successor, later, next, send), { code: 'EXTERNAL_OPERATION_HELD' });
  assert.equal(sends, 1);
});

test('accepted HTTP request survives a killed worker as uncertainty with one provider call', { timeout: 15000 }, async () => {
  const work = await claimed('original'), replacement = await claimed('replacement'), newer = await claimed('newer');
  const request = requestFor('crash');
  const operation = await prepare(work, request);
  assert.deepEqual(await prepare(replacement, request), operation);
  const next = requestFor('crash', 8), nextOperation = await prepare(newer, next);
  let calls = 0, accepted;
  const arrival = new Promise(resolve => { accepted = resolve; });
  const server = createServer(req => { calls++; req.resume(); req.on('end', accepted); });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const endpoint = 'http://127.0.0.1:' + server.address().port;
  const child = fork(new globalThis.URL('./fixtures/external-worker.mjs', import.meta.url), []);
  const exited = once(child, 'exit');
  try {
    child.send({ url: url.href, ...work, operationId: operation.operationId, request, endpoint });
    await Promise.race([arrival, exited.then(() => { throw Error('worker exited before provider accepted'); })]);
    assert.equal((await store.recoverExternalOperation(work.scope, operation.operationId)).state, 'invocation-intent');
    child.kill('SIGKILL');
    assert.deepEqual(await exited, [null, 'SIGKILL']);
    await expire(work);
    assert.equal((await store.recoverExternalOperation(replacement.scope, operation.operationId)).state, 'uncertain');
    const send = payload => globalThis.fetch(endpoint, { method: 'POST', body: JSON.stringify(payload) });
    await assert.rejects(invoke(replacement, operation, request, send), { code: 'EXTERNAL_OPERATION_HELD' });
    await assert.rejects(invoke(newer, nextOperation, next, send), { code: 'EXTERNAL_OPERATION_HELD' });
    assert.deepEqual(await store.sweepReady(work.scope), []);
    assert.deepEqual(await store.claimSteps(work.scope, profile, { workerId: 'takeover', leaseMs: 1000, limit: 1 }), []);
    assert.equal(calls, 1);
  } finally {
    child.kill('SIGKILL');
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await exited;
  }
});

test('expired leases cannot issue permits, and ambiguous provider failures hold the resource', async () => {
  const work = await claimed('expire');
  const request = requestFor('expire');
  const operation = await prepare(work, request);
  await expire(work);
  let calls = 0;
  const send = async () => { calls++; throw Error('provider response lost'); };
  await assert.rejects(invoke(work, operation, request, send), { code: 'STALE_CLAIM' });
  assert.equal(calls, 0);
  const [claim] = await store.claimSteps(work.scope, profile, { workerId: 'new-owner', external: true, leaseMs: 60000, limit: 1 });
  assert.equal(claim.epoch, 2);
  assert.equal((await invoke({ ...work, claim }, operation, request, send)).state, 'uncertain');
  assert.equal(calls, 1);
  for (const patch of [{ provider: '!' }, { revision: 0 }, { revision: 2147483648 }, { revision: 1.5 },
    { policy: 'provider-idempotent' }, { extra: true }, { policyVersion: '', payload: null }]) {
    await assert.rejects(prepare({ ...work, claim }, { ...request, ...patch }), { code: 'INVALID_EXTERNAL_OPERATION' });
  }
  await assert.rejects(prepare(work, null), { code: 'INVALID_EXTERNAL_OPERATION' });
  const lost = await claimed('late-result');
  const other = await claimed('late-replacement');
  const lateRequest = requestFor('late');
  const lateOperation = await prepare(lost, lateRequest);
  await prepare(other, lateRequest);
  let lateCalls = 0;
  const server = createServer((_request, response) => { lateCalls++; response.end('true'); });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const endpoint = 'http://127.0.0.1:' + server.address().port;
  try {
    await assert.rejects(invoke(lost, lateOperation, lateRequest, async () => {
      // The permit committed, but the original process has not sent HTTP yet.
      await expire(lost);
      assert.equal((await store.recoverExternalOperation(lost.scope, lateOperation.operationId)).state, 'uncertain');
      await assert.rejects(invoke(other, lateOperation, lateRequest, send), { code: 'EXTERNAL_OPERATION_HELD' });
      assert.equal(lateCalls, 0);
      const response = await globalThis.fetch(endpoint, { method: 'POST' });
      return response.json();
    }), { code: 'STALE_CLAIM' });
    assert.equal(lateCalls, 1);
    assert.equal((await store.recoverExternalOperation(lost.scope, lateOperation.operationId)).state, 'uncertain');
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});

test('cancelling the last queued run releases its never-invoked reservation', async () => {
  const first = await claimed('cancel-prepared-first'), shared = await claimed('cancel-prepared-shared');
  const later = await claimed('cancel-prepared-next');
  const request = requestFor('cancel-prepared'), next = requestFor('cancel-prepared', 8);
  const original = await prepare(first, request);
  await prepare(shared, request);
  const successor = await prepare(later, next);
  let sends = 0;
  const send = async value => { sends++; return value; };
  await store.cancelRun(first.scope);
  assert.equal((await store.recoverExternalOperation(shared.scope, original.operationId)).state, 'prepared');
  await assert.rejects(invoke(later, successor, next, send), { code: 'EXTERNAL_OPERATION_HELD' });
  const snapshot = await store.queryRun(shared.scope, { actorId: 'operator' }, () => true);
  await store.cancelProgress(shared.scope, { actorId: 'operator', expectedRevision: snapshot.lifecycleRevision }, () => true);
  assert.equal((await store.recoverExternalOperation(shared.scope, original.operationId)).state, 'abandoned');
  const after = await store.queryRun(shared.scope, { actorId: 'operator' }, () => true);
  assert.equal(after.status, 'cancelled');
  assert.equal(after.steps.find(step => step.operation).operation.state, 'abandoned');
  assert.equal((await store.queryRun(shared.scope, { actorId: 'operator' }, () => true)).readVersion, after.readVersion);
  assert.equal(sends, 0);
  assert.equal((await invoke(later, successor, next, send)).state, 'succeeded');
  assert.equal(sends, 1);
});


async function abandonmentTransaction(work) {
  const client = new pg.Client({ connectionString: url.href });
  await client.connect();
  await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
  const { rows: [row] } = await client.query('SELECT pg_backend_pid() AS pid');
  try { return await work(client, row.pid); }
  finally { await client.query('ROLLBACK'); await client.end(); }
}

test('prepared abandonment serializes with invocation and shared preparation', async () => {
  const work = await claimed('race-abandon-first');
  const request = requestFor('race-abandon');
  const operation = await prepare(work, request);
  let sends = 0;
  const send = async value => { sends++; return value; };
  await abandonmentTransaction(async (client, pid) => {
    const query = (sql, values) => client.query(sql, [...values]);
    assert.equal(await abandonPreparedRunInTransaction(query, work.scope), 'abandoned');
    const pending = invoke(work, operation, request, send).then(value => ({ value }), error => ({ error }));
    await waitForBlock(observer, pid);
    assert.equal(sends, 0);
    await client.query('COMMIT');
    assert.equal((await pending).error.code, 'RUN_TERMINATED');
  });
  assert.equal(sends, 0);

  const invoked = await claimed('race-permit-first');
  const invokedRequest = requestFor('race-permit');
  const prepared = await prepare(invoked, invokedRequest);
  const arrived = barrier(), release = barrier();
  const pending = invoke(invoked, prepared, invokedRequest, async value => {
    sends++; arrived.release(); await release.promise; return value;
  });
  try {
    await arrived.promise;
    assert.equal(await store.withDurableTransaction(invoked.scope.workspaceId,
      tx => abandonPreparedRunInTransaction(tx.query, invoked.scope)), 'invoked');
  } finally { release.release(); }
  assert.equal((await pending).state, 'succeeded');
  assert.equal(sends, 1);

  for (const winner of ['abandon', 'prepare']) {
    const original = await claimed('shared-race-original-' + winner);
    const joining = await claimed('shared-race-joining-' + winner);
    const request = requestFor('shared-race-' + winner);
    const operation = await prepare(original, request);
    await abandonmentTransaction(async (client, pid) => {
      const query = (sql, values) => client.query(sql, [...values]);
      if (winner === 'abandon') {
        await client.query('SELECT resource_key FROM nodeflow_durable.external_resources WHERE resource_key=$1 FOR UPDATE', [request.resourceKey]);
        const pending = prepare(joining, request).then(value => ({ value }), error => ({ error }));
        await waitForBlock(observer, pid);
        assert.equal(await abandonPreparedRunInTransaction(query, original.scope), 'abandoned');
        await client.query('COMMIT');
        assert.equal((await pending).error.code, 'EXTERNAL_OPERATION_HELD');
      } else {
        const locked = barrier(), release = barrier();
        let first = true;
        const pending = abandonPreparedRunInTransaction(async (sql, values) => {
          const result = await query(sql, values);
          if (first) { first = false; locked.release(); await release.promise; }
          return result;
        }, original.scope);
        try {
          await locked.promise;
          assert.deepEqual(await prepare(joining, request), operation);
        } finally { release.release(); }
        assert.equal(await pending, 'abandoned');
        await client.query('COMMIT');
      }
    });
    assert.equal((await store.recoverExternalOperation(original.scope, operation.operationId)).state,
      winner === 'abandon' ? 'abandoned' : 'prepared');
  }
  assert.equal(sends, 1);
});

async function isolatedWorker(message) {
  const child = fork(new globalThis.URL('./fixtures/external-worker.mjs', import.meta.url), []);
  const exited = once(child, 'exit');
  try {
    const reply = once(child, 'message');
    child.send({ url: url.href, ...message });
    const [value] = await Promise.race([reply, exited.then(() => { throw Error('worker exited before reply'); })]);
    assert.equal(value.code, undefined, value.code);
    child.disconnect();
    assert.deepEqual(await exited, [0, null]);
    return value;
  } finally { child.kill('SIGKILL'); }
}

test('separate processes stage and reconcile a lost reply without resubmitting or resending', { timeout: 15000 }, async () => {
  await observer.query('CREATE TABLE worker_business (job_id text PRIMARY KEY, revision integer NOT NULL)');
  const jobId = 'process-composition';
  const staged = await isolatedWorker({ action: 'stage', jobId });
  assert.equal(staged.created, true);
  const scope = { workspaceId: 'workspace', runId: staged.runId };
  await store.initializeSteps(scope, profile);
  const [claim] = await store.claimSteps(scope, profile, { workerId: 'process-owner', leaseMs: 60000, limit: 1 });
  const work = { scope, claim }, request = requestFor('process-composition');
  const operation = await prepare(work, request);
  const later = await claimed('process-next'), nextRequest = requestFor('process-composition', 8);
  const next = await prepare(later, nextRequest);
  let sends = 0, binding;
  const accepted = barrier();
  const server = createServer((req, response) => {
    if (req.method === 'GET') {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ binding, evidenceRef: 'provider-exact-mismatch', kind: 'mismatch' }));
    } else {
      sends++; binding = JSON.parse(req.headers['x-fixture-binding']);
      req.resume(); req.on('end', accepted.release);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const endpoint = 'http://127.0.0.1:' + server.address().port;
  const child = fork(new globalThis.URL('./fixtures/external-worker.mjs', import.meta.url), []);
  const exited = once(child, 'exit');
  try {
    child.send({ url: url.href, ...work, operationId: operation.operationId, request, endpoint });
    await Promise.race([accepted.promise, exited.then(() => { throw Error('worker exited before acceptance'); })]);
    child.kill('SIGKILL');
    assert.deepEqual(await exited, [null, 'SIGKILL']);
    await expire(work);
    assert.equal((await store.recoverExternalOperation(scope, operation.operationId)).state, 'uncertain');
    let laterSends = 0;
    const laterSend = async value => { laterSends++; return value; };
    await assert.rejects(invoke(later, next, nextRequest, laterSend), { code: 'EXTERNAL_OPERATION_HELD' });
    const initial = await store.getReconciliationTarget(scope, claim.stepId, operation.operationId);
    const result = await isolatedWorker({ action: 'resolve', ...work, operationId: operation.operationId,
      request, endpoint, revision: initial.revision });
    assert.equal(result.status, 'mismatch');
    assert.equal(result.receipt.failureCode, 'PROVIDER_MISMATCH');
    assert.equal(result.receipt.outputPacketId, null);
    assert.equal(result.receipt.successorId, null);
    assert.equal((await store.getRunTiming(scope)).status, 'failed');
    assert.equal((await invoke(later, next, nextRequest, laterSend)).state, 'succeeded');
    assert.equal(laterSends, 1);
    assert.equal(sends, 1);
    const { rows: [business] } = await observer.query('SELECT revision FROM worker_business WHERE job_id=$1', [jobId]);
    assert.equal(business.revision, 1);
    assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.workflow_runs WHERE job_id=$1', [jobId])).rows[0].n, 1);
    const before = await store.queryRun(scope, { actorId: 'operator' }, () => true);
    assert.equal((await store.queryRun(scope, { actorId: 'operator' }, () => true)).readVersion, before.readVersion);
    await assert.rejects(invoke(work, operation, request, () => assert.fail('no old resend')), { code: 'RUN_TERMINATED' });
    assert.equal(sends, 1);
  } finally {
    child.kill('SIGKILL');
    await exited;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});

test('fresh schema twelve enforces terminal-operation evidence constraints', async () => {
  assert.equal((await observer.query('SELECT version FROM nodeflow_durable.schema_version')).rows[0].version, 12);
  const work = await claimed('schema-constraints'), request = requestFor('schema-constraints');
  const operation = await prepare(work, request);
  for (const [sql, constraint] of [
    ["UPDATE nodeflow_durable.external_operations SET state='unknown',intent_step_id=(SELECT step_id FROM nodeflow_durable.external_step_operations WHERE operation_id=$1) WHERE operation_id=$1", 'external_operations_state_check'],
    ["UPDATE nodeflow_durable.external_operations SET state='mismatch' WHERE operation_id=$1", 'external_operations_intent_check'],
    ["UPDATE nodeflow_durable.external_operations SET state='abandoned',intent_epoch=1 WHERE operation_id=$1", 'external_operations_abandoned_check'],
  ]) await assert.rejects(observer.query(sql, [operation.operationId]), { code: '23514', constraint });
  assert.equal((await store.recoverExternalOperation(work.scope, operation.operationId)).state, 'prepared');
});
