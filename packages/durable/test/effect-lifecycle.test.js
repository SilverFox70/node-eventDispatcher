import assert from 'node:assert/strict';
import { test } from 'node:test';
import { settleEffectPositions } from '../dist/postgres/effect-lifecycle.js';

// Unit specification of the private transition owner. These rows do NOT claim
// that T2 can produce a v2 operation/permit: that DB/worker proof belongs to T3.
const base = { position_id: 'position', state: 'open', release_reason: null, status: 'queued',
  operation_id: null, operation_state: null, result_json: null,
  intent_step_id: null, intent_epoch: null, intent_worker: null, intent_at: null };
const operation = state => ({ operation_id: 'operation', operation_state: state });
const intent = { intent_step_id: 'step', intent_epoch: 1, intent_worker: 'worker', intent_at: 'saved-time' };
const cases = [
  ['active without operation holds', {}, []],
  ['active prepared holds', operation('prepared'), []],
  ['terminal without operation releases', { status: 'completed' }, ['release:no-invocation']],
  ['terminal prepared abandons then releases', { status: 'timed-out', ...operation('prepared') }, ['abandon', 'release:no-invocation']],
  ['terminal abandoned releases', { status: 'cancelled', ...operation('abandoned') }, ['release:no-invocation']],
  ['terminal possible permit holds uncertain', { status: 'cancelled', ...operation('invocation-intent'), ...intent }, ['uncertain']],
  ['terminal uncertainty stays held', { status: 'failed', ...operation('uncertain'), ...intent }, []],
  ['active uncertainty stays held', { ...operation('uncertain'), ...intent }, []],
  ['retained success releases', { ...operation('succeeded'), ...intent, result_json: '1' }, ['release:success']],
  ['retained mismatch releases', { ...operation('mismatch'), ...intent }, ['release:mismatch']],
  ['later terminal preserves success', { state: 'released', release_reason: 'success', status: 'cancelled', ...operation('succeeded'), ...intent, result_json: '1' }, []],
  ['later terminal preserves mismatch', { state: 'released', release_reason: 'mismatch', status: 'cancelled', ...operation('mismatch'), ...intent }, []],
  ['released no-invocation is stable', { state: 'released', release_reason: 'no-invocation', status: 'failed' }, []],
  ['prepared permit contradiction refuses', { ...operation('prepared'), ...intent }, null],
  ['abandoned permit contradiction refuses', { ...operation('abandoned'), ...intent }, null],
  ['active abandonment contradiction refuses', operation('abandoned'), null],
  ['released success without success refuses', { state: 'released', release_reason: 'success' }, null],
  ['released mismatch without mismatch refuses', { state: 'released', release_reason: 'mismatch' }, null],
  ['released no-invocation with possible permit refuses', { state: 'released', release_reason: 'no-invocation', ...operation('uncertain'), ...intent }, null],
];
test('private lifecycle transition contract: unit specification, not native execution proof', async () => {
  for (const [name, fields, expected] of cases) {
    const writes = [], calls = [];
    const query = async (sql, values) => {
      calls.push(sql);
      if (sql.startsWith('SELECT position_id')) return { rows: [{ position_id: 'position' }] };
      if (sql.startsWith('SELECT p.position_id')) return { rows: [{ ...base, ...fields }] };
      if (sql.startsWith('UPDATE nodeflow_durable.external_operations')) {
        assert.deepEqual(values, ['operation']);
        writes.push(sql.includes("state='abandoned'") ? 'abandon' : 'uncertain');
      }
      if (sql.startsWith('UPDATE nodeflow_durable.effect_order_positions')) {
        assert.equal(values[0], 'position'); writes.push('release:' + values[1]);
      }
      return { rows: [] };
    };
    if (expected === null) await assert.rejects(settleEffectPositions(query, 'run'), { code: 'EXTERNAL_OPERATION_HELD' }, name);
    else await settleEffectPositions(query, 'run');
    assert.deepEqual(writes, expected ?? [], name);
    assert(calls[1].includes('ORDER BY step_id FOR UPDATE'), name);
    assert(calls[2].includes('FOR UPDATE OF o'), name);
    assert(calls[3].includes('FOR UPDATE OF p'), name);
  }
  let calls = 0;
  await settleEffectPositions(async () => { calls++; return { rows: [] }; }, 'v1');
  assert.equal(calls, 1);
});

import { manifestFor, readEffectManifest, checkStoredProfile } from '../dist/postgres/effect-manifest.js';
import { externalOptions, sha } from './fixtures/external-profile.mjs';
import { prepareDurableProfile } from '../dist/index.js';
import { packet } from 'event-driven-design';
import { canonicalJson } from 'event-driven-design/model';

test('private retained metadata reader refuses malformed pin/manifest/root relationships', () => {
  const options = externalOptions(), profile = prepareDurableProfile(options);
  const root = packet({ workspaceId: 'workspace', requestId: 'r', revision: 2 }, { jobId: 'job' });
  const runId = '12345678-1234-4234-8234-123456789012';
  const manifest = manifestFor(profile, 'workspace', root, runId);
  const run = { run_id: runId, workspace_id: 'workspace', job_id: 'job', input_json: canonicalJson({ in: [root] }),
    profile_version: 2, effect_digest: manifest.effectDigest, effect_manifest: canonicalJson(manifest) };
  assert.deepEqual(readEffectManifest(run), manifest); checkStoredProfile(profile, run);
  assert.equal(readEffectManifest({ ...run, profile_version: 1, effect_digest: null, effect_manifest: null }), null);
  const rows = [{ ...run, profile_version: 0 }, { ...run, profile_version: 1 }, { ...run, effect_manifest: null },
    { ...run, effect_manifest: 'invalid' }, { ...run, effect_digest: '0'.repeat(64) },
    { ...run, input_json: '{}' }, { ...run, input_json: canonicalJson({ in: [] }) },
    { ...run, input_json: canonicalJson({ in: [root, root] }) }, { ...run, job_id: 'foreign' }, { ...run, workspace_id: 'foreign' }];
  const change = f => {
    const m = globalThis.structuredClone(manifest); f(m);
    m.effectDigest = sha({ nodeId: m.nodeId, component: m.component, execution: m.execution, binding: m.binding, order: m.orderDeclaration });
    m.order.effectDigest = m.effectDigest;
    rows.push({ ...run, effect_digest: m.effectDigest, effect_manifest: canonicalJson(m) });
  };
  change(m => { m.extra = true; }); change(m => { m.binding.extra = true; }); change(m => { m.order.extra = true; });
  change(m => { m.execution = 'compute'; }); change(m => { m.binding.provider = ''; }); change(m => { m.binding.policyVersion = ''; });
  change(m => { m.binding.prePermitClaimLimit = 4; }); change(m => { m.binding.requestContractDigest = 'bad'; });
  change(m => { m.order.runId = 'other'; }); change(m => { m.order.nodeId = 'other'; });
  change(m => { m.order.provider = 'other'; }); change(m => { m.order.policyVersion = 'other'; });
  change(m => { m.order.resourceKey = 'other'; }); change(m => { m.order.businessKey = 'other'; });
  change(m => { m.orderDeclaration.root.workspace = ['missing']; });
  for (const values of [{ requestId: '' }, { revision: 0 }, { revision: 2147483648 }, { revision: '2' }]) {
    rows.push({ ...run, input_json: canonicalJson({ in: [packet({ ...root.value, ...values }, { jobId: 'job' })] }) });
  }
  for (const bad of rows) assert.throws(() => readEffectManifest(bad), { code: 'VERSION_UNAVAILABLE' });
  assert.throws(() => checkStoredProfile(profile, { ...run, profile_version: 1, effect_digest: null, effect_manifest: null }), { code: 'VERSION_UNAVAILABLE' });
  const changed = externalOptions(); changed.adapters[0].order.namespace = 'changed';
  assert.throws(() => checkStoredProfile(prepareDurableProfile(changed), run), { code: 'VERSION_UNAVAILABLE' });
  const renamed = { ...run, input_json: canonicalJson({ other: [root] }) };
  assert.deepEqual(readEffectManifest(renamed), manifest);
  assert.throws(() => checkStoredProfile(profile, renamed), { code: 'VERSION_UNAVAILABLE' });
  assert.deepEqual(options.calls, []);
});
