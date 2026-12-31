const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {equipment} = require('./equipment-paths.cjs');
const {walkthroughCode} = require('./equipment-walkthrough-fixtures.cjs');
const helper = import(pathToFileURL(path.join(equipment, 'adoption/walkthrough-confirmation.mjs')).href);

function fixture({businessRevision = 2, currentRevision = 2, disposition = 'confirmed'} = {}) {
  const evidence = fs.mkdtempSync(path.join(process.env.ND_CONFIRMATION_TEST_ROOT ?? os.tmpdir(), 'nd-confirmation-'));
  const actor = {workspaceId: 'workspace', actorId: 'requester', token: 'DO_NOT_CAPTURE'};
  const scope = {workspaceId: 'workspace', runId: 'exact-run'};
  const output = {packetId: 'exact-output', jobId: 'job', value: {requestId: 'request', revision: businessRevision}};
  let calls = 0, reads = 0, marker = null;
  const response = {runId: scope.runId, resultPacketId: output.packetId,
    requestId: 'request', revision: businessRevision, disposition};
  const host = {
    async readView(a, target) {
      assert.equal(a, actor); assert.deepEqual(target, {requestId: 'request', runId: scope.runId});
      reads++;
      return {request: {requestId: 'request', currentRevision, admittedRevision: businessRevision,
        confirmedRevision: marker, domainReadVersion: 'domain-' + reads},
      execution: {runId: scope.runId, status: 'completed', origin: {executionDigest: 'exact-origin'},
        readAt: 'snapshot-' + reads, readVersion: 'read-' + reads}};
    },
    async confirmResult(a, actualScope, packetId) {
      assert.equal(a, actor); assert.equal(actualScope, scope); assert.equal(packetId, output.packetId);
      // Intent and a completed, not-yet-confirmed observation must already be durable.
      assert.equal(read('intent').resultPacketId, output.packetId);
      assert.equal(read('before').execution.status, 'completed');
      assert.equal(read('before').request.confirmedRevision, null);
      calls++;
      if (disposition === 'confirmed') marker = businessRevision;
      return response;
    }
  };
  const file = suffix => path.join(evidence, 'confirmation-case-' + suffix + '.json');
  const read = suffix => JSON.parse(fs.readFileSync(file(suffix), 'utf8'));
  const block = suffix => fs.writeFileSync(file(suffix), 'preserved-existing-evidence', {flag: 'wx'});
  return {options: {host, actor, scope, requestId: 'request', output, name: 'case', evidence},
    file, read, block, calls: () => calls, marker: () => marker, response};
}

for (const [name, settings] of [['automatic', {}], ['older', {currentRevision: 3, disposition: 'obsolete'}],
  ['newest', {businessRevision: 3, currentRevision: 3}]]) {
  test(`${name} retains exact result and independent before/after marker snapshots`, async () => {
    const f = fixture(settings), {retainConfirmation} = await helper;
    const returned = await retainConfirmation(f.options);
    assert.deepEqual(returned.response, f.response);
    assert.deepEqual(f.read('result').response, f.response);
    assert.equal(f.read('intent').output.businessRevision, f.response.revision);
    assert.deepEqual(f.read('intent').actor, {workspaceId: 'workspace', actorId: 'requester'});
    assert.equal(f.read('before').request.confirmedRevision, null);
    assert.equal(f.read('after').request.confirmedRevision, settings.disposition === 'obsolete' ? null : f.response.revision);
    assert.notEqual(f.read('before').execution.readVersion, f.read('after').execution.readVersion);
    assert.notEqual(f.read('before').request.domainReadVersion, f.read('after').request.domainReadVersion);
    assert.deepEqual(f.read('before').unavailableFields, []);
    assert.deepEqual(f.read('intent').unavailableOutputFields, []);
    assert.equal(f.calls(), 1);
    for (const suffix of ['before', 'intent', 'result', 'after']) {
      assert.equal(fs.statSync(f.file(suffix)).mode & 0o600, 0o600);
      if (process.platform !== 'win32') assert.equal(fs.statSync(f.file(suffix)).mode & 0o777, 0o600);
      assert(!fs.readFileSync(f.file(suffix), 'utf8').includes('DO_NOT_CAPTURE'));
    }
  });
}

for (const suffix of ['before', 'intent']) {
  test(`${suffix} storage failure prevents confirmation and preserves existing bytes`, async () => {
    const f = fixture(), {retainConfirmation} = await helper;
    f.block(suffix);
    await assert.rejects(retainConfirmation(f.options), /acknowledgment not-invoked/);
    assert.equal(f.calls(), 0); assert.equal(f.marker(), null);
    assert.equal(fs.readFileSync(f.file(suffix), 'utf8'), 'preserved-existing-evidence');
    assert.equal(f.read('failure').acknowledgment, 'not-invoked');
    assert(!fs.existsSync(f.file('result')));
  });
}

test('post-call result storage failure is unknown acknowledgment, without retry', async () => {
  const f = fixture(), {retainConfirmation} = await helper;
  f.block('result');
  await assert.rejects(retainConfirmation(f.options), /result-storage; acknowledgment unknown/);
  assert.equal(f.calls(), 1); assert.equal(f.marker(), 2);
  assert.equal(f.read('failure').stage, 'result-storage');
  assert.equal(f.read('failure').acknowledgment, 'unknown');
  assert(fs.existsSync(f.file('intent'))); assert(!fs.existsSync(f.file('after')));
  assert.equal(fs.readFileSync(f.file('result'), 'utf8'), 'preserved-existing-evidence');
});

test('missing failure receipt never retries and leaves intent unchanged', async () => {
  const f = fixture(), {retainConfirmation} = await helper;
  f.block('result'); f.block('failure');
  await assert.rejects(retainConfirmation(f.options), /acknowledgment unknown/);
  const intent = fs.readFileSync(f.file('intent'));
  await assert.rejects(retainConfirmation(f.options), /acknowledgment not-invoked/);
  assert.equal(f.calls(), 1);
  assert.deepEqual(fs.readFileSync(f.file('intent')), intent);
  assert.equal(fs.readFileSync(f.file('failure'), 'utf8'), 'preserved-existing-evidence');
});

test('a confirmation call rejection remains unknown and redacts the thrown cause', async () => {
  const f = fixture(), {retainConfirmation} = await helper;
  f.options.host.confirmResult = async () => { throw new Error('DO_NOT_CAPTURE'); };
  await assert.rejects(retainConfirmation(f.options), error =>
    !error.message.includes('DO_NOT_CAPTURE') && error.message.includes('confirmation-call'));
  assert.equal(f.read('failure').acknowledgment, 'unknown');
  assert(!fs.existsSync(f.file('result')));
});

test('before-read failure prevents confirmation', async () => {
  const f = fixture(), {retainConfirmation} = await helper;
  f.options.host.readView = async () => { throw new Error('read unavailable'); };
  await assert.rejects(retainConfirmation(f.options), /before-observation/);
  assert.equal(f.calls(), 0); assert(!fs.existsSync(f.file('intent')));
});

for (const mode of ['read', 'storage']) {
  test(`after ${mode} failure retains result but makes no atomic snapshot claim`, async () => {
    const f = fixture(), {retainConfirmation} = await helper;
    if (mode === 'storage') f.block('after');
    else {
      const read = f.options.host.readView; let reads = 0;
      f.options.host.readView = (...args) => { if (++reads === 2) throw new Error('read unavailable'); return read(...args); };
    }
    await assert.rejects(retainConfirmation(f.options), /after-observation; acknowledgment retained/);
    assert.equal(f.calls(), 1); assert.deepEqual(f.read('result').response, f.response);
    assert.equal(f.read('failure').acknowledgment, 'retained');
  });
}

test('missing observation and output metadata stays explicitly unavailable', async () => {
  const f = fixture(), {retainConfirmation} = await helper;
  f.options.host.readView = async () => ({});
  f.options.host.confirmResult = async () => f.response;
  f.options.output = {packetId: 'exact-output', value: {}};
  await retainConfirmation(f.options);
  assert.equal(f.read('before').request.confirmedRevision, null);
  assert(f.read('before').unavailableFields.includes('request.confirmedRevision'));
  assert(f.read('before').unavailableFields.includes('execution.readVersion'));
  assert.deepEqual(f.read('intent').unavailableOutputFields, ['jobId', 'value.requestId', 'value.revision']);
});

test('copied automatic section stops before confirmation if completed-observation storage fails', async () => {
  const f = fixture(), {retainConfirmation} = await helper;
  const {writeJson} = await import(pathToFileURL(path.join(equipment, 'adoption/walkthrough-preflight.mjs')).href);
  const script = walkthroughCode(fs.readFileSync(path.join(equipment, 'adoption/WALKTHROUGH.md'), 'utf8'));
  const section = script.slice(script.indexOf('  const output=await finish'), script.indexOf('  const q=ordered.inputs'));
  const file = path.join(f.options.evidence, 'execution-completed-unconfirmed.json');
  fs.writeFileSync(file, 'preserved-existing-evidence', {flag: 'wx'});
  const execute = new Function('finish', 'auto', 'a', 'host', 'actor', 'target', 'save', 'assert', 'confirm',
    'return (async()=>{' + section + '})()');
  await assert.rejects(execute(async () => f.options.output, {inputs: {requestId: 'request'}},
    {runId: f.options.scope.runId}, f.options.host, f.options.actor,
    (requestId, a) => ({requestId, runId: a.runId}),
    (name, value) => writeJson(path.join(f.options.evidence, name + '.json'), value), assert,
    () => retainConfirmation(f.options)), {code: 'EEXIST'});
  assert.equal(f.calls(), 0);
  assert.equal(fs.readFileSync(file, 'utf8'), 'preserved-existing-evidence');
});

test('evidence writes request exclusive owner-only access, flush and close, and refuse collisions', async () => {
  const f = fixture();
  const {writeJson} = await import(pathToFileURL(path.join(equipment, 'adoption/walkthrough-preflight.mjs')).href);
  const calls = [], originals = {openSync: fs.openSync, fsyncSync: fs.fsyncSync, closeSync: fs.closeSync};
  for (const [name, original] of Object.entries(originals)) fs[name] = (...args) => {
    calls.push({name, args}); return original(...args);
  };
  try { writeJson(f.file('private'), {recorded: true}); }
  finally { Object.assign(fs, originals); }
  assert.deepEqual(calls[0], {name: 'openSync', args: [f.file('private'), 'wx', 0o600]});
  assert.equal(calls[1].name, 'fsyncSync'); assert.equal(calls[2].name, 'closeSync');
  assert.equal(calls[1].args[0], calls[2].args[0]);
  const before = fs.readFileSync(f.file('private'));
  assert.throws(() => writeJson(f.file('private'), {replacement: true}), {code: 'EEXIST'});
  assert.deepEqual(fs.readFileSync(f.file('private')), before);
});
