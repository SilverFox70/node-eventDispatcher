const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {fixture, modules, document, value, set} = require('./equipment-evidence-fixtures.cjs');

test('every actual equipment role/profile has bounded nonsecret provenance in both formats', async () => {
  const f = await fixture();
  for (const role of Object.keys(f.roles)) f.add(role);
  const result = f.run(); assert.equal(result.exit, 0);
  assert.equal(result.verification.restoreRehearsal, 'recorded-claims-present');
  assert.equal(result.artifacts.length, Object.keys(f.roles).length);
  for (const artifact of result.artifacts) {
    assert.equal(artifact.status, 'summarized'); assert(artifact.source.startsWith(f.root));
    assert(artifact.facts.length); assert(artifact.facts.every(fact => fact.field));
    const allowedMissing = {'preflight-result': ['commandExit'], fixture: ['participantExecutionAuthorized']};
    for (const fact of artifact.facts.filter(fact => fact.status === 'unavailable')) assert((allowedMissing[artifact.role] ?? []).includes(fact.field), artifact.role + ':' + fact.field);
  }
  const json = f.renderJson(result), text = f.renderText(result);
  for (const marker of ['UNKNOWN_EXTENSION', 'UNKNOWN_PAYLOAD', 'ACTUAL_AUTHORIZATION_TEXT']) {
    assert(!json.includes(marker)); assert(!text.includes(marker));
  }
  assert.deepEqual(JSON.parse(json), result);
  for (const a of result.artifacts) {
    assert(text.includes('Source: ' + a.source));
    for (const fact of a.facts) assert(text.includes('#' + fact.field));
  }
  const logical01 = result.artifacts.find(a => a.role === 'logical-i01');
  assert(!logical01.facts.some(fact => fact.field.includes('pgDumpExit')));
  assert(!result.artifacts.find(a => a.role === 'cluster-i03').facts.some(fact => fact.field.includes('nativeRestoreRehearsal')));
});

test('false, unknown, unavailable and a known null marker remain distinct', async () => {
  const f = await fixture();
  f.add('preflight-started'); f.add('preflight-entry'); f.add('preflight-reached');
  const data = document(f.roles['confirmation-before']);
  delete data.execution.readAt;
  data.request.confirmedRevision = null;
  data.unavailableFields = ['execution.readVersion'];
  f.add('confirmation-before', data);
  const intent = document(f.roles['confirmation-intent']);
  intent.output = {jobId: null, requestId: null, businessRevision: null};
  intent.unavailableOutputFields = ['jobId', 'value.requestId', 'value.revision'];
  f.add('confirmation-intent', intent);
  const result = f.run(); assert.equal(result.exit, 0);
  const reached = result.artifacts.slice(0, 3).map(a => a.facts.find(fact => fact.field === 'runtimeReached').value);
  assert.deepEqual(reached, [false, 'unknown', true]);
  const before = result.artifacts[3];
  assert.equal(before.facts.find(fact => fact.field === 'request.confirmedRevision').status, 'recorded');
  assert.equal(before.facts.find(fact => fact.field === 'execution.readAt').status, 'unavailable');
  assert.equal(before.facts.find(fact => fact.field === 'execution.readVersion').status, 'unavailable');
  assert(result.artifacts[4].facts.filter(fact => fact.field.startsWith('output.')).every(fact => fact.status === 'unavailable'));
});

test('preflight result remains its false checkpoint and cannot be relabeled as the later reached observation', async () => {
  const f = await fixture(); const data = document(f.roles['preflight-result']);
  data.ok = true; data.exit = 0; data.runtimeReached = false;
  const checkpoint = f.add('preflight-result', data); f.add('preflight-reached');
  assert.equal(f.run().exit, 0);
  data.runtimeReached = true; fs.writeFileSync(checkpoint.item.file, JSON.stringify(data));
  const result = f.run(); assert.equal(result.exit, 1);
  assert(result.issues.some(i => i.code === 'ROLE_INCOMPATIBLE'));
  assert.equal(result.artifacts[1].facts.find(fact => fact.field === 'runtimeReached').value, true);
});

test('malformed, unsupported-version and role-incompatible files stay visible to machine callers', async () => {
  const f = await fixture();
  f.add('view', {...document(f.roles.view), version: 99});
  f.add('view', {format: 'foreign', version: 1});
  f.add('confirmation-intent', {resultPacketId: 'packet'});
  f.add('runtime-result', {ok: 'SECRET_BAD_TYPE'});
  f.add('logical-i01', {});
  const result = f.run(); assert.equal(result.exit, 1);
  assert(result.issues.some(i => i.code === 'VERSION_UNSUPPORTED'));
  assert(result.issues.some(i => i.code === 'ROLE_INCOMPATIBLE'));
  assert(result.issues.some(i => i.code === 'SHAPE_INVALID'));
  assert.equal(result.artifacts.length, 5); assert(!JSON.stringify(result).includes('SECRET_BAD_TYPE'));
});

test('all selected scalar types reject incompatible values and redact unsafe references/origins', async () => {
  const {roles, scalar} = await modules;
  const types = new Set(Object.values(roles).flatMap(role => [...Object.values(role.fields),
    ...Object.values(role.array?.fields ?? {}), ...Object.values(role.arrays?.steps?.fields ?? {})]));
  for (const type of types) {
    assert.doesNotThrow(() => scalar(value(type), type));
    assert.throws(() => scalar({}, type));
  }
  for (const origin of ['http://name:SECRET@127.0.0.1', 'http://127.0.0.1/?token=SECRET',
    'http://127.0.0.1/#SECRET', 'http://127.0.0.1/SECRET', 'postgres://SECRET', 'malformed']) assert.equal(scalar(origin, 'origin'), null);
  for (const reference of ['../SECRET', '/tmp/SECRET?token=value', 'http://SECRET', '/path/\nPRIVATE']) assert.equal(scalar(reference, 'ref'), null);
  assert.equal(scalar('https://example.test', 'origin'), 'https://example.test');
  assert.equal(scalar('http://SECRET', 'endpoint'), null);
  assert.equal(scalar(' ', 'authorization-recorded'), false);
  assert.equal(scalar(null, 'nullable-int'), null); assert.equal(scalar('identifier', 'nullable-id'), 'identifier');
  assert.throws(() => scalar([-1], 'ints')); assert.throws(() => scalar([{kind: 'send'}], 'capabilities'));
});

test('selected references are descriptive and never followed; unknown graph/payload extensions omitted', async () => {
  const f = await fixture();
  const b = document(f.roles['provider-binding']);
  b.credentialFile = '/never-open/private/provider-credentials.json'; b.journal = '/never-open/provider.jsonl';
  b.origin = 'http://name:VERY_PRIVATE@127.0.0.1/?token=ANOTHER_PRIVATE';
  f.add('provider-binding', b);
  const view = document(f.roles.view); view.topology.graph = {packet: 'SECRET_GRAPH'};
  view.steps = [{payload: 'SECRET_CAPTURE'}]; f.add('view', view);
  const opened = [], open = fs.openSync;
  fs.openSync = (file, ...args) => { opened.push(file); return open(file, ...args); };
  let result;
  try { result = f.run(); } finally { fs.openSync = open; }
  assert.equal(result.exit, 0); assert.deepEqual(new Set(opened), new Set([f.inventory, ...f.inputs.map(i => i.file)]));
  const output = f.renderText(result) + f.renderJson(result);
  for (const word of ['VERY_PRIVATE', 'ANOTHER_PRIVATE', 'SECRET_GRAPH', 'SECRET_CAPTURE']) assert(!output.includes(word));
  assert(output.includes('reference only')); assert(result.issues.some(i => i.code === 'FIELD_REDACTED'));
});

test('null nested optional state is not-applicable; empty backup records are a gap', async () => {
  const f = await fixture();
  const data = document(f.roles.view); data.order = null; data.fulfillment = null; delete data.projection;
  f.add('view', data); f.add('logical-i03', []);
  const result = f.run();
  assert.equal(result.exit, 0);
  assert.equal(result.verification.restoreRehearsal, 'not-evidenced');
  assert.equal(result.artifacts[0].facts.find(fact => fact.field === 'order.state').status, 'not-applicable');
  assert(result.issues.some(i => i.code === 'BACKUP_RECORDS_EMPTY'));
});

test('invalid selected array shapes, object fields and missing producer fields are distinct', async () => {
  const f = await fixture();
  for (const change of [data => data.steps = {}, data => data.steps = Array(513).fill({}),
    data => data.steps[0] = null, data => delete data.steps[0].stepId]) {
    const data = document(f.roles.node); change(data); f.add('node', data);
  }
  const bad = document(f.roles['confirmation-before']); bad.unavailableFields = [1]; f.add('confirmation-before', bad);
  f.add('logical-i03', Array(513).fill({}));
  const result = f.run(); assert.equal(result.exit, 1); assert.equal(result.artifacts.length, 6);
  const good = await fixture(); const missing = document(good.roles['confirmation-before']);
  delete missing.request.confirmedRevision; good.add('confirmation-before', missing);
  assert.equal(good.run().exit, 0);
});

test('expected constraints expose explicit stale and identity mismatches without comparing timestamps', async () => {
  const f = await fixture();
  f.add('view', undefined, {expected: {'execution.readVersion': 'different-version', 'request.requestId': 'different-request'}});
  const result = f.run(); assert.equal(result.exit, 0);
  assert(result.issues.some(i => i.code === 'STALE_SNAPSHOT'));
  assert(result.issues.some(i => i.code === 'EXPECTED_FIELD_MISMATCH'));
});

test('caller-selectable expectations cannot add paths or non-scalar projections', async () => {
  for (const expected of [[], {'arbitrary.payload': 'PRIVATE'}, {constructor: 'PRIVATE'}, {'request.requestId': {}},
    {'request.currentRevision': null}, {'order.blockedByEarlier': 'yes'}, {'execution.readVersion': 1}]) {
    const f = await fixture(); f.add('view', undefined, {expected}); assert.equal(f.run().exit, 1);
  }
  const f = await fixture(); f.add('provider-binding', undefined, {expected: {origin: 'http://example.test'}});
  assert.equal(f.run().exit, 1);
});

test('malformed unavailable paths cannot introduce new selectors or leak extension names', async () => {
  const f = await fixture(); const data = document(f.roles['confirmation-before']);
  data.unavailableFields = ['raw.PRIVATE_EXTENSION']; f.add('confirmation-before', data);
  assert(!JSON.stringify(f.run()).includes('PRIVATE_EXTENSION'));
  const d = document(f.roles['confirmation-after']); set(d, 'execution.origin.profileVersion', -1);
  f.add('confirmation-after', d); assert.equal(f.run().exit, 1);
});

test('producer-unavailable fields cannot bypass redaction with a raw object or sensitive string', async () => {
  const f = await fixture(); const data = document(f.roles['confirmation-before']);
  data.request.confirmedRevision = {token: 'PRIVATE_UNAVAILABLE_VALUE'};
  data.execution.readVersion = 'PRIVATE_UNAVAILABLE_VALUE';
  data.unavailableFields = ['request.confirmedRevision', 'execution.readVersion'];
  f.add('confirmation-before', data);
  const intent = document(f.roles['confirmation-intent']);
  intent.output = {jobId: {token: 'PRIVATE_UNAVAILABLE_VALUE'}, requestId: 'PRIVATE_UNAVAILABLE_VALUE', businessRevision: {payload: 'PRIVATE_UNAVAILABLE_VALUE'}};
  intent.unavailableOutputFields = ['jobId', 'value.requestId', 'value.revision'];
  f.add('confirmation-intent', intent);
  const result = f.run(); assert.equal(result.exit, 0);
  for (const artifact of result.artifacts) for (const fact of artifact.facts.filter(fact => fact.status === 'unavailable')) assert.equal(fact.value, null);
  assert(!(f.renderText(result) + f.renderJson(result)).includes('PRIVATE_UNAVAILABLE_VALUE'));
});
