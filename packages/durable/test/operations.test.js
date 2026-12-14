import { externalOptions } from './fixtures/external-profile.mjs';
import { prepareDurableProfile, deriveEffectOrder, durableWait } from '../dist/index.js';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import pg from 'pg';
import { barrier, waitForBlock } from './fixtures/contention.mjs';
import { broadcast, merge, filter, defineFunction, derivePacket, packet } from 'event-driven-design';
import { abandonPreparedRunInTransaction, stageRoutedInTransaction, openPostgresStore } from '../dist/postgres/index.js';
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

async function claimed(jobId, workerId = jobId, leaseMs = 60000) {
  const workspaceId = 'workspace';
  const { runId } = await store.withDurableTransaction(workspaceId, tx => tx.stage({
    jobId, revisionId: 'two-step', profilePin: profile.pin, inputs: { request: [packet(1, { jobId })] },
  }));
  const scope = { workspaceId, runId };
  await store.initializeSteps(scope, profile);
  const [claim] = await store.claimSteps(scope, profile, { workerId, leaseMs, limit: 1 });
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

test('fresh schema thirteen preserves terminal-operation evidence constraints', async () => {
  assert.equal((await observer.query('SELECT version FROM nodeflow_durable.schema_version')).rows[0].version, 13);
  const work = await claimed('schema-constraints'), request = requestFor('schema-constraints');
  const operation = await prepare(work, request);
  for (const [sql, constraint] of [
    ["UPDATE nodeflow_durable.external_operations SET state='unknown',intent_step_id=(SELECT step_id FROM nodeflow_durable.external_step_operations WHERE operation_id=$1) WHERE operation_id=$1", 'external_operations_state_check'],
    ["UPDATE nodeflow_durable.external_operations SET state='mismatch' WHERE operation_id=$1", 'external_operations_intent_check'],
    ["UPDATE nodeflow_durable.external_operations SET state='abandoned',intent_epoch=1 WHERE operation_id=$1", 'external_operations_abandoned_check'],
  ]) await assert.rejects(observer.query(sql, [operation.operationId]), { code: '23514', constraint });
  assert.equal((await store.recoverExternalOperation(work.scope, operation.operationId)).state, 'prepared');
});


function routedCase(jobId, resource, revision = 2) {
  const options = externalOptions();
  options.adapters[0].binding.provider = 'fixture'; options.adapters[0].binding.policyVersion = 'v1';
  const profile = prepareDurableProfile(options);
  const root = packet({ workspaceId: 'workspace', requestId: resource, revision }, { jobId });
  const input = { jobId, revisionId: 'routed', inputs: { in: [root] } };
  return { options, profile, root, input, order: deriveEffectOrder(profile, 'workspace', root) };
}

test('T2 registered later admission refuses an older new legacy prepare before operation allocation', async () => {
  const legacy = await claimed('T2-legacy-backdate');
  const later = routedCase('T2-later-position', 'T2-mixed-resource', 3);
  await store.withDurableTransaction('workspace', tx => tx.stageRouted(later.input, later.profile));
  await assert.rejects(prepare(legacy, requestFor(later.order.resourceKey, 2)), { code: 'INPUT_CONFLICT' });
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_operations WHERE resource_key=$1', [later.order.resourceKey])).rows[0].n, 0);
  assert.deepEqual(later.options.calls, []);
});


const stageCase = c => store.withDurableTransaction('workspace', tx => tx.stageRouted(c.input, c.profile));
const position = async runId => (await observer.query('SELECT * FROM nodeflow_durable.effect_order_positions WHERE run_id=$1', [runId])).rows[0];
function addCopy(c) {
  const contract = c.options.registry['external@1'].in.in;
  c.options.registry['copy@1'] = defineFunction({ id: 'copy', version: 1, title: 'Copy', description: '', input: contract, output: contract, handler: value => value });
  c.options.adapters.push({ component: 'copy@1', implementationDigest: 'f'.repeat(64), adapterVersion: 1, replayPolicy: 'pure' });
  c.options.identity.bindings.push({ component: 'copy@1', implementationDigest: 'f'.repeat(64), contractsDigest: 'b'.repeat(64) });
  c.options.graph.nodes.unshift({ id: 'copy', component: 'copy@1' });
  c.options.graph.inputs.in = { node: 'copy', port: 'in' };
  c.options.graph.edges = [{ from: { node: 'copy', port: 'out' }, to: { node: 'effect', port: 'in' } }];
  c.profile = prepareDurableProfile(c.options);
  return c;
}

test('T2 live staging is atomic, exact replay is stable and invalid roots never stage', async () => {
  const c = routedCase('T2-replay', 'T2-replay-resource');
  const first = await stageCase(c);
  assert.deepEqual(await stageCase(c), { ...first, created: false });
  assert.equal((await position(first.runId)).state, 'open');
  const saved = (await observer.query('SELECT * FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [first.runId])).rows[0];
  assert.equal(saved.profile_version, 2); assert.equal(saved.effect_digest, c.profile.pin.effectDigest);
  assert.equal(JSON.parse(saved.effect_manifest).order.runId, first.runId);
  await assert.rejects(stageCase({ ...c, input: { ...c.input, revisionId: 'changed' } }), { code: 'INPUT_CONFLICT' });
  for (const change of [input => { input.profilePin = c.profile.pin; }, input => { input.effectOrder = c.order; },
    input => { input.inputs = {}; }, input => { input.inputs.in = []; }, input => { input.inputs.extra = input.inputs.in; },
    input => { input.inputs.in = [packet({ workspaceId: 'foreign', requestId: 'r', revision: 1 }, { jobId: input.jobId })]; }]) {
    const input = globalThis.structuredClone(c.input); input.jobId = 'invalid-' + randomUUID();
    input.inputs.in = [packet(c.root.value, { jobId: input.jobId })]; change(input);
    await assert.rejects(store.withDurableTransaction('workspace', tx => tx.stageRouted(input, c.profile)), { code: 'INVALID_SUBMISSION' });
    assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.workflow_runs WHERE job_id=$1', [input.jobId])).rows[0].n, 0);
  }
  await assert.rejects(store.withDurableTransaction('workspace', tx => tx.stageRouted(c.input, { ...c.profile })), { code: 'VERSION_UNAVAILABLE' });
  await assert.rejects(store.withDurableTransaction('workspace', tx => tx.stageRouted(c.input, profile)), { code: 'PROFILE_INELIGIBLE' });
  const rollback = routedCase('T2-rollback', 'T2-rollback-resource');
  rollback.options.adapters[0].order.namespace = 'T2-rollback-family';
  rollback.profile = prepareDurableProfile(rollback.options);
  rollback.order = deriveEffectOrder(rollback.profile, 'workspace', rollback.root);
  await assert.rejects(store.withDurableTransaction('workspace', async tx => { await tx.stageRouted(rollback.input, rollback.profile); throw Error('rollback'); }), /rollback/);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.workflow_runs WHERE job_id=$1', [rollback.input.jobId])).rows[0].n, 0);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.effect_order_families WHERE namespace=$1', ['T2-rollback-family'])).rows[0].n, 0);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_resources WHERE resource_key=$1', [rollback.order.resourceKey])).rows[0].n, 0);
  assert.deepEqual(c.options.calls, []);
});

test('T2 retained families and positions refuse incompatible or backdated admission', async () => {
  const a2 = routedCase('T2-order2', 'T2-order-resource', 2), a3 = routedCase('T2-order3', 'T2-order-resource', 3);
  const first = await stageCase(a2), second = await stageCase(a3);
  assert.equal((await position(first.runId)).resource_key, (await position(second.runId)).resource_key);
  await assert.rejects(stageCase(routedCase('T2-backdate', 'T2-order-resource', 1)), { code: 'INPUT_CONFLICT' });
  const different = routedCase('T2-family-conflict', 'T2-family-resource', 1);
  different.options.adapters[0].order.root.resource = { subject: ['requestId'] };
  different.options.adapters[0].order.effect.resource = { subject: ['requestId'] };
  different.profile = prepareDurableProfile(different.options);
  await assert.rejects(stageCase(different), { code: 'INPUT_CONFLICT' });
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.workflow_runs WHERE job_id=$1', [different.input.jobId])).rows[0].n, 0);
  for (const runId of [first.runId, second.runId]) await store.cancelRun({ workspaceId: 'workspace', runId });
  assert.equal((await position(first.runId)).release_reason, 'no-invocation');
  assert.deepEqual(await stageCase(a2), { ...first, created: false });
  await assert.rejects(stageCase(routedCase('T2-after-release-backdate', 'T2-order-resource', 2)), { code: 'INPUT_CONFLICT' });
  await assert.rejects(observer.query("UPDATE nodeflow_durable.effect_order_positions SET state='open',release_reason=NULL WHERE position_id=$1", [first.orderPositionId]), { code: '23514' });
  await assert.rejects(observer.query('DELETE FROM nodeflow_durable.effect_order_positions WHERE position_id=$1', [first.orderPositionId]), { code: '23514' });
  await assert.rejects(observer.query("UPDATE nodeflow_durable.workflow_runs SET input_json='{}' WHERE run_id=$1", [first.runId]), { code: '23514' });
});

test('T2 compute routing persists external class and excludes compute claims and raw callbacks', async () => {
  const c = addCopy(routedCase('T2-compute-class', 'T2-compute-resource'));
  const staged = await stageCase(c), scope = { workspaceId: 'workspace', runId: staged.runId };
  await store.initializeSteps(scope, c.profile); await store.initializeSteps(scope, c.profile);
  const [claim] = await store.claimSteps(scope, c.profile, { workerId: 'T2-compute', leaseMs: 60000, limit: 1 });
  assert.equal(claim.nodeId, 'copy');
  const result = await c.profile.invokeDelivery('copy', claim.input, { timeoutMs: 1000 }, 'in');
  assert.equal(await store.commitRoutingStep(scope, c.profile, { stepId: claim.stepId, epoch: claim.epoch, workerId: claim.workerId, outputs: result.outputs }), 'committed');
  const effect = (await observer.query("SELECT * FROM nodeflow_durable.steps WHERE run_id=$1 AND execution_class='external'", [scope.runId])).rows[0];
  assert.equal(effect.node_id, 'effect'); assert.equal(effect.max_claims, 3); assert.equal(effect.epoch, 0);
  assert.deepEqual(await store.claimSteps(scope, c.profile, { workerId: 'compute', leaseMs: 60000, limit: 100 }), []);
  assert.deepEqual(await store.sweepReady(scope), []);
  for (const options of [{ external: true }]) await assert.rejects(async () => store.claimSteps(scope, c.profile, { workerId: 'external', leaseMs: 60000, limit: 1, ...options }), { code: 'PROFILE_INELIGIBLE' });
  await assert.rejects(async () => store.claimSteps(scope, c.profile, { workerId: 'external', leaseMs: 60000, limit: 1, execution: 'compute', external: true }), { code: 'INVALID_LEASE' });
  const fake = { stepId: effect.step_id, workerId: 'external', epoch: 1 }, request = requestFor(c.order.resourceKey, 2);
  await assert.rejects(store.prepareExternalOperation(scope, fake, request), { code: 'PROFILE_INELIGIBLE' });
  let sends = 0;
  await assert.rejects(store.invokeExternalOperation(scope, fake, randomUUID(), request, async () => { sends++; return 1; }), { code: 'PROFILE_INELIGIBLE' });
  assert.equal(sends, 0); assert.deepEqual(c.options.calls, []);
  await assert.rejects(store.commitRoutingStep(scope, c.profile, { ...fake, outputs: [] }), { code: 'EXTERNAL_EXECUTION_REQUIRED' });
  await assert.rejects(observer.query("UPDATE nodeflow_durable.steps SET execution_class='compute' WHERE step_id=$1", [effect.step_id]), { code: '23514' });
  const progress = await store.queryRun(scope, { actorId: 'viewer' }, () => true);
  assert.equal(progress.steps.find(s => s.nodeId === 'effect').attempts, 0);
  await store.cancelRun(scope); await store.cancelRun(scope);
  assert.equal((await position(scope.runId)).release_reason, 'no-invocation');
});

test('T2 terminal completion, failure and timeout release only never-invoked positions', async () => {
  const timed = routedCase('T2-timeout', 'T2-timeout-resource');
  timed.options.graph.nodes[0].taskTimeoutMs = 25;
  timed.profile = prepareDurableProfile(timed.options);
  timed.input.timing = { timeoutMs: 250 };
  const t = await stageCase(timed), scope = { workspaceId: 'workspace', runId: t.runId };
  await store.initializeSteps(scope, timed.profile);
  const saved = (await observer.query('SELECT deadline_at,timeout_ms FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [t.runId])).rows[0];
  assert.equal(saved.timeout_ms, 250);
  await clockBoundary('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1', t.runId);
  assert.equal((await store.getRunTiming(scope)).status, 'timed-out');
  assert.equal((await position(t.runId)).release_reason, 'no-invocation');
  const released = (await observer.query('SELECT xmin::text AS version FROM nodeflow_durable.effect_order_positions WHERE run_id=$1', [t.runId])).rows[0];
  const terminal = (await observer.query('SELECT terminal_at,deadline_at FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [t.runId])).rows[0];
  assert.deepEqual(terminal.deadline_at, saved.deadline_at);
  assert.equal((await store.getRunTiming(scope)).status, 'timed-out');
  assert.deepEqual((await observer.query('SELECT xmin::text AS version FROM nodeflow_durable.effect_order_positions WHERE run_id=$1', [t.runId])).rows[0], released);
  assert.deepEqual((await observer.query('SELECT terminal_at,deadline_at FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [t.runId])).rows[0], terminal);
  const nextLegacy = await claimed('T2-timeout-next-legacy');
  assert.equal((await prepare(nextLegacy, requestFor(timed.order.resourceKey, 3))).state, 'prepared');
  const later = await stageCase(routedCase('T2-timeout-next-v2', 'T2-timeout-resource', 4));
  assert.equal((await position(later.runId)).state, 'open');
  assert.deepEqual(timed.options.calls, []);
  const failed = addCopy(routedCase('T2-failure', 'T2-failure-resource'));
  const f = await stageCase(failed), fs = { workspaceId: 'workspace', runId: f.runId };
  await store.initializeSteps(fs, failed.profile);
  const [claim] = await store.claimSteps(fs, failed.profile, { workerId: 'fail', leaseMs: 60000, limit: 1 });
  await store.commitStep(fs, failed.profile, { stepId: claim.stepId, workerId: claim.workerId, epoch: claim.epoch, commitKey: 'failed', result: { kind: 'failed', code: 'COMPONENT_FAILED' } });
  assert.equal((await position(f.runId)).release_reason, 'no-invocation');
  assert.equal((await store.getRunTiming(fs)).status, 'failed');
});

test('T2 earlier open position blocks a newer legacy prepare; unrelated resources progress', async () => {
  const c = routedCase('T2-unprepared-earlier', 'T2-unprepared-resource', 2), staged = await stageCase(c);
  const later = await claimed('T2-newer-legacy');
  await assert.rejects(prepare(later, requestFor(c.order.resourceKey, 3)), { code: 'EFFECT_ORDER_BLOCKED' });
  const unrelated = await claimed('T2-unrelated');
  assert.equal((await prepare(unrelated, requestFor('T2-other-resource', 1))).state, 'prepared');
  await store.cancelRun({ workspaceId: 'workspace', runId: staged.runId });
  assert.equal((await prepare(later, requestFor(c.order.resourceKey, 3))).state, 'prepared');
});


test('T2 a filtered route completes and releases its never-invoked admission', async () => {
  const c = routedCase('T2-filter-complete', 'T2-filter-resource');
  const type = c.options.registry['external@1'].in.in;
  c.options.registry['filter@1'] = filter(type, () => false);
  c.options.graph.nodes.unshift({ id: 'filter', component: 'filter@1' });
  c.options.graph.inputs.in = { node: 'filter', port: 'in' };
  c.options.graph.edges = [{ from: { node: 'filter', port: 'out' }, to: { node: 'effect', port: 'in' } }];
  c.options.adapters.push({ component: 'filter@1', implementationDigest: 'e'.repeat(64), adapterVersion: 1, replayPolicy: 'pure', operator: 'filter' });
  c.options.identity.bindings.push({ component: 'filter@1', implementationDigest: 'e'.repeat(64), contractsDigest: 'b'.repeat(64) });
  c.profile = prepareDurableProfile(c.options);
  const staged = await stageCase(c), scope = { workspaceId: 'workspace', runId: staged.runId };
  await store.initializeSteps(scope, c.profile);
  const [claim] = await store.claimSteps(scope, c.profile, { workerId: 'filter', leaseMs: 60000, limit: 1 });
  const result = await c.profile.invokeDelivery(claim.nodeId, claim.input, { timeoutMs: 1000 }, claim.inputPort);
  assert.deepEqual(result.outputs, { out: [] });
  await store.commitRoutingStep(scope, c.profile, { stepId: claim.stepId, workerId: claim.workerId, epoch: claim.epoch, outputs: { out: [] } });
  assert.equal((await store.getRunTiming(scope)).status, 'completed');
  assert.equal((await position(scope.runId)).release_reason, 'no-invocation');
  assert.deepEqual(c.options.calls, []);
});

test('T2 two actual routed deliveries cannot create a second external step', async () => {
  const c = routedCase('T2-two-deliveries', 'T2-two-resource'), type = c.options.registry['external@1'].in.in;
  c.options.registry['broadcast@1'] = broadcast(type, ['a', 'b']); c.options.registry['merge@1'] = merge(type, ['a', 'b']);
  c.options.graph.nodes.unshift({ id: 'fork', component: 'broadcast@1' }, { id: 'merge', component: 'merge@1' });
  c.options.graph.inputs.in = { node: 'fork', port: 'in' };
  c.options.graph.edges = ['a','b'].map(port => ({ from: { node: 'fork', port }, to: { node: 'merge', port } }));
  c.options.graph.edges.push({ from: { node: 'merge', port: 'out' }, to: { node: 'effect', port: 'in' } });
  for (const name of ['broadcast','merge']) {
    c.options.adapters.push({ component: name+'@1', implementationDigest: 'e'.repeat(64), adapterVersion: 1, replayPolicy: 'pure', operator: name });
    c.options.identity.bindings.push({ component: name+'@1', implementationDigest: 'e'.repeat(64), contractsDigest: 'b'.repeat(64) });
  }
  c.profile = prepareDurableProfile(c.options);
  const staged = await stageCase(c), scope = { workspaceId: 'workspace', runId: staged.runId };
  await store.initializeSteps(scope, c.profile);
  for (let n = 0; n < 3; n++) {
    const [claim] = await store.claimSteps(scope, c.profile, { workerId: 'two-deliveries', leaseMs: 60000, limit: 1 });
    assert(claim);
    const result = await c.profile.invokeDelivery(claim.nodeId, claim.input, { timeoutMs: 1000 }, claim.inputPort);
    const command = { stepId: claim.stepId, workerId: claim.workerId, epoch: claim.epoch,
      outputs: result.outputs };
    if (n === 2) await assert.rejects(store.commitRoutingStep(scope, c.profile, command), { code: 'EXTERNAL_DELIVERY_CONFLICT' });
    else assert.equal(await store.commitRoutingStep(scope, c.profile, command), 'committed');
  }
  assert.equal((await observer.query("SELECT count(*)::int AS n FROM nodeflow_durable.steps WHERE run_id=$1 AND execution_class='external'", [scope.runId])).rows[0].n, 1);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_operations WHERE resource_key=$1', [c.order.resourceKey])).rows[0].n, 0);
  await store.cancelRun(scope);
});

test('T2 admission serialization is observed while both transactions are open', async () => {
  const first = routedCase('T2-race2', 'T2-race-resource', 2), second = routedCase('T2-race3', 'T2-race-resource', 3);
  const entered = barrier(), release = barrier(), secondEntered = barrier(); let ownerPid, waitingPid;
  const a = store.withDurableTransaction('workspace', async tx => {
    ownerPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const staged = await tx.stageRouted(first.input, first.profile); entered.release(); await release.promise; return staged;
  });
  await entered.promise;
  const b = store.withDurableTransaction('workspace', async tx => {
    waitingPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid; secondEntered.release();
    return tx.stageRouted(second.input, second.profile);
  });
  try {
    await secondEntered.promise; await waitForBlock(observer, ownerPid, waitingPid);
    assert.equal((await observer.query("SELECT count(*)::int AS n FROM nodeflow_durable.effect_order_positions WHERE resource_key=$1", [first.order.resourceKey])).rows[0].n, 0);
  } finally { release.release(); }
  const [x,y] = await Promise.all([a,b]);
  assert.notEqual(x.orderPositionId, y.orderPositionId);
  assert.equal((await position(x.runId)).resource_revision, 2); assert.equal((await position(y.runId)).resource_revision, 3);
});

test('T2 prepare and invoke wait for resource before locking their own step', async () => {
  for (const phase of ['prepare','invoke']) {
    const r = 'T2-lock-' + phase, prior = await claimed('T2-lock-prior-' + phase), work = await claimed('T2-lock-work-' + phase);
    await prepare(prior, requestFor(r, 1));
    const request = requestFor(r, 2), operation = phase === 'invoke' ? await prepare(work, request) : null;
    const owner = await observer.connect(), probe = await observer.connect();
    await owner.query('BEGIN'); await owner.query('SELECT run_id FROM nodeflow_durable.workflow_runs WHERE run_id=$1 FOR UPDATE', [prior.scope.runId]);
    await owner.query('SELECT resource_key FROM nodeflow_durable.external_resources WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3 FOR UPDATE', ['workspace','fixture',r]);
    const ownerPid = (await owner.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    let sends = 0;
    const pending = phase === 'prepare' ? prepare(work, request) : invoke(work, operation, request, async () => { sends++; return 2; });
    // Attach failure handling immediately; the invoke is expected to stay held after release.
    const settled = pending.then(value => ({ value }), error => ({ error }));
    try {
      await waitForBlock(observer, ownerPid);
      await probe.query('BEGIN');
      await probe.query('SELECT step_id FROM nodeflow_durable.steps WHERE step_id=$1 FOR UPDATE NOWAIT', [work.claim.stepId]);
      await probe.query('ROLLBACK');
    } finally { await owner.query('ROLLBACK'); await probe.query('ROLLBACK'); owner.release(); probe.release(); }
    const result = await settled;
    if (phase === 'invoke') assert.equal(result.error.code, 'EXTERNAL_OPERATION_HELD');
    else assert.equal(result.value.state, 'prepared');
    assert.equal(sends, 0);
  }
});


test('T2 caught staging conflicts roll back domain changes and incomplete standalone admissions cannot commit', async () => {
  await observer.query(`CREATE TABLE t2_domain (id text PRIMARY KEY, value integer NOT NULL); INSERT INTO t2_domain VALUES ('counter',0)`);
  const later = routedCase('T2-domain-later', 'T2-domain-resource', 3); await stageCase(later);
  const older = routedCase('T2-domain-older', 'T2-domain-resource', 2);
  await assert.rejects(store.withDurableTransaction('workspace', async tx => {
    await tx.query('UPDATE t2_domain SET value=1 WHERE id=$1', ['counter']);
    try { await tx.stageRouted(older.input, older.profile); } catch (error) { assert.equal(error.code, 'INPUT_CONFLICT'); }
  }), { code: 'TRANSACTION_ABORTED' });
  assert.equal((await observer.query('SELECT value FROM t2_domain')).rows[0].value, 0);
  const raw = await observer.connect();
  try {
    await raw.query('BEGIN');
    await assert.rejects(stageRoutedInTransaction((sql, values) => raw.query(sql, values), 'workspace', older.input, older.profile), { code: 'INPUT_CONFLICT' });
    await assert.rejects(raw.query('COMMIT'), { code: '23514' });
  } finally { await raw.query('ROLLBACK'); raw.release(); }
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.workflow_runs WHERE job_id=$1', [older.input.jobId])).rows[0].n, 0);
});


async function clockBoundary(sql, id) {
  for (let attempt = 0; attempt < 500; attempt++) {
    if ((await observer.query(sql, [id])).rows[0].due) return;
    await delay(5);
  }
  assert.fail('database clock must cross the saved deadline/lease boundary');
}

async function waitingCase(name, resource) {
  const c = routedCase(name, resource), type = c.options.registry['external@1'].in.in;
  c.options.registry['durable-wait@1'] = durableWait(type, type, 'continue');
  c.options.graph.nodes.unshift({ id: 'review', component: 'durable-wait@1' });
  c.options.graph.inputs.in = { node: 'review', port: 'in' };
  c.options.graph.edges = [{ from: { node: 'review', port: 'out' }, to: { node: 'effect', port: 'in' } }];
  c.options.adapters.push({ component: 'durable-wait@1', implementationDigest: 'e'.repeat(64), adapterVersion: 1, replayPolicy: 'pure', operator: 'wait' });
  c.options.identity.bindings.push({ component: 'durable-wait@1', implementationDigest: 'e'.repeat(64), contractsDigest: 'b'.repeat(64) });
  c.profile = prepareDurableProfile(c.options);
  const staged = await stageCase(c), scope = { workspaceId: 'workspace', runId: staged.runId };
  await store.initializeSteps(scope, c.profile);
  const [claim] = await store.claimSteps(scope, c.profile, { workerId: name, leaseMs: 60000, limit: 1 });
  await store.registerWait(scope, c.profile, claim);
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1', [scope.runId])).rows[0].state, 'waiting');
  return { ...c, scope, claim };
}

const holdResource = (client, key) => client.query('SELECT resource_key FROM nodeflow_durable.external_resources WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3 FOR UPDATE', ['workspace','fixture',key]);

test('T2-R01 caller-owned abandonment locks steps before closing a real wait', { timeout: 15000 }, async () => {
  const c = await waitingCase('T2-R01-wait', 'T2-R01-resource');
  const resource = await observer.connect(), step = await observer.connect(), probe = await observer.connect();
  let pending;
  try {
    await resource.query('BEGIN'); await holdResource(resource, c.order.resourceKey);
    const resourcePid = (await resource.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    await step.query('BEGIN');
    await step.query('SELECT step_id FROM nodeflow_durable.steps WHERE step_id=$1 FOR UPDATE', [c.claim.stepId]);
    const stepPid = (await step.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    pending = store.withDurableTransaction('workspace', tx => abandonPreparedRunInTransaction(tx.query, c.scope));
    // Observe both transactions live; while resource-blocked the wait is untouched.
    const mutationPid = await waitForBlock(observer, resourcePid);
    await probe.query('BEGIN');
    await probe.query('SELECT generation FROM nodeflow_durable.waits WHERE run_id=$1 FOR UPDATE NOWAIT', [c.scope.runId]);
    await probe.query('ROLLBACK');
    await resource.query('COMMIT');
    await waitForBlock(observer, stepPid, mutationPid);
    await probe.query('BEGIN');
    // Pre-fix abandonment already owns this wait while it waits on the step.
    await probe.query('SELECT generation FROM nodeflow_durable.waits WHERE run_id=$1 FOR UPDATE NOWAIT', [c.scope.runId]);
    await probe.query('ROLLBACK');
  } finally {
    await probe.query('ROLLBACK'); await resource.query('ROLLBACK'); await step.query('ROLLBACK');
    probe.release(); resource.release(); step.release();
    if (pending) assert.equal(await pending, 'abandoned');
  }
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1', [c.scope.runId])).rows[0].state, 'closed');
  assert.equal((await position(c.scope.runId)).release_reason, 'no-invocation');
  assert.equal(await store.withDurableTransaction('workspace', tx => abandonPreparedRunInTransaction(tx.query, c.scope)), 'stale');
  assert.deepEqual(c.options.calls, []);
});

test('T2-R02 failed-send uncertainty uses the mutation prefix after cancellation recovery and lease loss', { timeout: 20000 }, async () => {
  for (const mode of ['cancel','recover','lease-loss']) {
    const work = await claimed('T2-R02-'+mode, 'T2-R02-'+mode, mode === 'cancel' ? 60000 : 250);
    const request = requestFor('T2-R02-'+mode), op = await prepare(work, request);
    const entered = barrier(), finish = barrier(); let sends = 0, competing;
    const sending = invoke(work, op, request, async () => { sends++; entered.release(); await finish.promise; throw Error('local lost reply'); });
    const settled = sending.then(value => ({ value }), error => ({ error }));
    const holder = await observer.connect();
    try {
      await entered.promise;
      await holder.query('BEGIN');
      // A send callback must run without the library holding its resource lock.
      await holder.query('SELECT resource_key FROM nodeflow_durable.external_resources WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3 FOR UPDATE NOWAIT', ['workspace','fixture',request.resourceKey]);
      if (mode !== 'cancel') await clockBoundary('SELECT lease_expires_at<=clock_timestamp() AS due FROM nodeflow_durable.steps WHERE step_id=$1', work.claim.stepId);
      if (mode !== 'lease-loss') {
        const holderPid = (await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
        competing = mode === 'cancel' ? store.cancelRun(work.scope) : store.recoverExternalOperation(work.scope, op.operationId);
        const competingPid = await waitForBlock(observer, holderPid);
        finish.release();
        await waitForBlock(observer, competingPid);
        assert.equal((await observer.query('SELECT state FROM nodeflow_durable.external_operations WHERE operation_id=$1', [op.operationId])).rows[0].state, 'invocation-intent');
      } else {
        finish.release();
        const holderPid = (await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
        await waitForBlock(observer, holderPid);
      }
    } finally {
      finish.release(); await holder.query('ROLLBACK'); holder.release();
      if (competing) await competing;
    }
    const done = await settled; if (done.error) throw done.error;
    assert.equal(done.value.state, 'uncertain'); assert.equal(sends, 1);
    const row = (await observer.query('SELECT state,resolution_revision FROM nodeflow_durable.external_operations WHERE operation_id=$1', [op.operationId])).rows[0];
    assert.equal(row.state, 'uncertain'); assert.equal(Number(row.resolution_revision), 2);
    assert.equal((await store.getRunTiming(work.scope)).status, mode === 'cancel' ? 'cancelled' : 'queued');
    await assert.rejects(invoke(work, op, request, () => assert.fail('no resend')), { code: mode === 'cancel' ? 'RUN_TERMINATED' : 'STALE_CLAIM' });
  }
});

test('T2-R03 stage and cancellation serialize at family and resource boundaries', { timeout: 15000 }, async () => {
  for (const boundary of ['family','resource']) {
    const resourceName = 'T2-R03-'+boundary, old = await waitingCase(resourceName+'-old', resourceName);
    const next = routedCase(resourceName+'-next', resourceName, 3);
    const unrelated = await stageCase(routedCase(resourceName+'-unrelated', resourceName+'-other', 1));
    const entered = barrier(), release = barrier(); let ownerPid, contenderPid, pending, other;
    try {
      if (boundary === 'family') {
        pending = store.withDurableTransaction('workspace', async tx => {
          ownerPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
          return stageRoutedInTransaction(async (sql, values) => {
            const result = await tx.query(sql, values);
            if (sql.includes('FROM nodeflow_durable.effect_order_families') && sql.includes('FOR UPDATE')) { entered.release(); await release.promise; }
            return result;
          }, 'workspace', next.input, next.profile);
        });
        await entered.promise;
        // The pool-owned cancel has no family dependency and must finish here.
        assert.equal((await store.cancelRun(old.scope)).status, 'cancelled');
        assert.equal((await position(old.scope.runId)).state, 'released');
      } else {
        pending = store.withDurableTransaction('workspace', async tx => {
          ownerPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
          return abandonPreparedRunInTransaction(async (sql, values) => {
            const result = await tx.query(sql, values);
            if (sql.includes('FOR UPDATE OF resource')) { entered.release(); await release.promise; }
            return result;
          }, old.scope);
        });
        await entered.promise;
        other = store.withDurableTransaction('workspace', async tx => {
          contenderPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
          return tx.stageRouted(next.input, next.profile);
        });
        // contenderPid is assigned before its family/resource queries queue.
        await waitForBlock(observer, ownerPid);
        await waitForBlock(observer, ownerPid, contenderPid);
        assert.equal((await position(old.scope.runId)).state, 'open');
      }
      // Existing independent work progresses even while the family/resource is held.
      assert.equal((await store.cancelRun({ workspaceId: 'workspace', runId: unrelated.runId })).status, 'cancelled');
    } finally { release.release(); }
    const firstResult = await pending;
    const stagedNext = boundary === 'family' ? firstResult : await other;
    if (boundary === 'resource') assert.equal(firstResult, 'abandoned');
    assert.equal((await position(old.scope.runId)).release_reason, 'no-invocation');
    assert.equal((await position(stagedNext.runId)).state, 'open');
    assert.equal((await position(stagedNext.runId)).resource_revision, 3);
    assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.external_operations WHERE resource_key=$1', [next.order.resourceKey])).rows[0].n, 0);
    assert.deepEqual(old.options.calls, []); assert.deepEqual(next.options.calls, []);
    await store.cancelRun({ workspaceId: 'workspace', runId: stagedNext.runId });
  }
});
