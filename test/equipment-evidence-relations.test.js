const test = require('node:test');
const assert = require('node:assert/strict');
const {structuredClone} = globalThis;
const {fixture, document} = require('./equipment-evidence-fixtures.cjs');

test('legitimate automatic and older/newest runs stay separate; obsolete business revision differs from current', async () => {
  const f = await fixture();
  for (const group of ['automatic', 'older', 'newest']) {
    const revision = group === 'newest' ? 3 : 2;
    const before = document(f.roles['confirmation-before']);
    before.request = {requestId: group === 'automatic' ? 'request-a' : 'request-b', currentRevision: group === 'automatic' ? 2 : 3,
      admittedRevision: revision, confirmedRevision: null, domainReadVersion: 'before-domain'};
    before.execution.runId = group + '-run'; before.execution.readVersion = 'stable-execution';
    const after = structuredClone(before); after.request.domainReadVersion = 'after-domain';
    after.request.confirmedRevision = group === 'older' ? null : revision;
    const intent = document(f.roles['confirmation-intent']);
    intent.target = {requestId: before.request.requestId, runId: before.execution.runId}; intent.scope.runId = before.execution.runId;
    intent.output = {requestId: before.request.requestId, jobId: group + '-job', businessRevision: revision}; intent.resultPacketId = group + '-packet';
    const result = document(f.roles['confirmation-result']);
    result.response = {requestId: before.request.requestId, runId: before.execution.runId,
      revision, resultPacketId: intent.resultPacketId, disposition: group === 'older' ? 'obsolete' : 'confirmed'};
    const ids = [['confirmation-before', before], ['confirmation-intent', intent], ['confirmation-result', result], ['confirmation-after', after]]
      .map(([role, data]) => f.add(role, data, {group, subject: group}).item.id);
    if (group === 'automatic') ids.push(f.add('execution-observation', {...structuredClone(before),
      execution: {...before.execution, jobId: intent.output.jobId}, resultPacketId: intent.resultPacketId}, {group, subject: group}).item.id);
    f.links.push({kind: 'confirmation', inputs: ids});
  }
  const result = f.run(); assert.equal(result.exit, 0);
  assert(!result.issues.some(i => i.code.includes('MISMATCH') || i.code.includes('INCOMPATIBLE')));
});

test('declared confirmation identity/revision conflicts remain incompatible; unknown acknowledgment is not overwritten', async () => {
  const f = await fixture();
  const a = f.add('confirmation-intent');
  a.data.output = {requestId: 'identity', jobId: 'job', businessRevision: 2};
  require('node:fs').writeFileSync(a.item.file, JSON.stringify(a.data));
  const data = document(f.roles['confirmation-result']); data.response = {runId: 'foreign-run', requestId: 'foreign-request',
    resultPacketId: 'foreign-output', revision: 3, disposition: 'confirmed'};
  const b = f.add('confirmation-result', data);
  const failure = f.add('confirmation-failure', {stage: 'result-storage', acknowledgment: 'unknown'});
  const after = f.add('confirmation-after');
  f.links.push({kind: 'confirmation', inputs: [a.item.id, b.item.id, failure.item.id, after.item.id]});
  const result = f.run(); assert.equal(result.exit, 0);
  for (const code of ['IDENTITY_MISMATCH', 'BUSINESS_REVISION_MISMATCH', 'ACKNOWLEDGMENT_UNKNOWN']) assert(result.issues.some(i => i.code === code));
  assert.equal(result.artifacts[2].facts.find(fact => fact.field === 'acknowledgment').value, 'unknown');
});

test('a separate later committed marker cannot recover a missing confirmation acknowledgment', async () => {
  const f = await fixture(); const before = f.add('confirmation-before');
  const intent = f.add('confirmation-intent');
  const observed = document(f.roles['confirmation-after']);
  observed.request.confirmedRevision = 2; observed.request.domainReadVersion = 'later-domain';
  const after = f.add('confirmation-after', observed);
  const failure = f.add('confirmation-failure', {stage: 'result-storage', acknowledgment: 'unknown'});
  const missing = f.add('confirmation-result', null, {file: null});
  f.links.push({kind: 'confirmation', inputs: [before.item.id, intent.item.id, after.item.id, failure.item.id, missing.item.id]});
  const result = f.run(); assert.equal(result.exit, 0);
  assert(result.issues.some(i => i.code === 'ACKNOWLEDGMENT_UNKNOWN'));
  assert(result.issues.some(i => i.code === 'RELATIONSHIP_INCOMPLETE'));
  assert.equal(result.artifacts[2].facts.find(fact => fact.field === 'request.confirmedRevision').value, 2);
  assert.equal(result.artifacts[3].facts.find(fact => fact.field === 'acknowledgment').value, 'unknown');
  assert.equal(result.artifacts[4].status, 'not-supplied');
});

test('matching declared binding/view/node references pass; versioned digest conflicts stay visible', async () => {
  const f = await fixture(); const a = f.add('runtime-binding'), b = f.add('view'), c = f.add('node');
  f.links.push({kind: 'binding', inputs: [a.item.id, b.item.id, c.item.id]});
  assert(!f.run().issues.some(i => i.code === 'BINDING_MISMATCH'));
  b.data.execution.origin.profileVersion = 3; require('node:fs').writeFileSync(b.item.file, JSON.stringify(b.data));
  assert(f.run().issues.some(i => i.code === 'BINDING_MISMATCH'));
  b.data.execution.origin.profileVersion = 2; require('node:fs').writeFileSync(b.item.file, JSON.stringify(b.data));
  c.data.origin.revisionId = 'foreign-origin'; require('node:fs').writeFileSync(c.item.file, JSON.stringify(c.data));
  assert(f.run().issues.some(i => i.code === 'BINDING_MISMATCH'));
  c.data.origin.revisionId = 'identity'; require('node:fs').writeFileSync(c.item.file, JSON.stringify(c.data));
  const changed = document(f.roles['runtime-binding']); changed.semanticBundleDigest = 'b'.repeat(64); changed.pin.executionDigest = 'c'.repeat(64);
  const d = f.add('runtime-binding', changed);
  f.links.push({kind: 'binding', inputs: [a.item.id, d.item.id]});
  assert(f.run().issues.some(i => i.code === 'BINDING_MISMATCH'));
});

test('review command target revision never substitutes for business revision; mismatched receipt identities surface', async () => {
  const f = await fixture(); const intent = f.add('review-intent'); const ack = f.add('review-acknowledgment');
  f.links.push({kind: 'review', inputs: [intent.item.id, ack.item.id]});
  assert(!f.run().issues.some(i => i.code === 'REVIEW_IDENTITY_MISMATCH'));
  ack.data.receipt.commandKey = 'foreign-key'; require('node:fs').writeFileSync(ack.item.file, JSON.stringify(ack.data));
  assert(f.run().issues.some(i => i.code === 'REVIEW_IDENTITY_MISMATCH'));
});

test('historical ready fixture and stopped custody stay recorded; stop is not a fresh liveness probe', async () => {
  const f = await fixture(); const receipt = f.add('fixture'); const close = f.add('custody-i03');
  close.data.containerStatus = 'exited'; require('node:fs').writeFileSync(close.item.file, JSON.stringify(close.data));
  f.links.push({kind: 'custody', inputs: [receipt.item.id, close.item.id]});
  const result = f.run(); assert(!result.issues.some(i => i.code === 'CUSTODY_IDENTITY_MISMATCH'));
  assert(result.limitations.some(text => text.includes('no current service state')));
  close.data.volume = 'foreign-volume'; require('node:fs').writeFileSync(close.item.file, JSON.stringify(close.data));
  assert(f.run().issues.some(i => i.code === 'CUSTODY_IDENTITY_MISMATCH'));
});

test('missing, cross-case, wrong-role, missing-group and duplicate-role links are explicit gaps', async () => {
  const f = await fixture(); const missing = f.add('confirmation-result', null, {file: null});
  const a = f.add('confirmation-before'); const b = f.add('confirmation-after', undefined, {case: 'other'});
  const c = f.add('confirmation-intent'); delete c.item.group;
  const d = f.add('confirmation-before'); const view = f.add('view');
  for (const [kind, inputs] of [['confirmation', [a.item.id, missing.item.id]], ['confirmation', [a.item.id, b.item.id]],
    ['confirmation', [a.item.id, c.item.id]], ['confirmation', [a.item.id, d.item.id]], ['confirmation', [a.item.id, view.item.id]],
    ['binding', [a.item.id, view.item.id]], ['review', [a.item.id, view.item.id]], ['custody', [a.item.id, view.item.id]]]) f.links.push({kind, inputs});
  const result = f.run(); assert.equal(result.exit, 0);
  assert(result.issues.some(i => i.code === 'RELATIONSHIP_INCOMPLETE')); assert(result.issues.some(i => i.code === 'RELATIONSHIP_INCOMPATIBLE'));
  assert(f.renderText(result).includes('RELATIONSHIP_INCOMPATIBLE'));
});

test('same exact domain snapshot identity with conflicting marker values is contradictory', async () => {
  const f = await fixture(); const before = f.add('confirmation-before');
  const changed = structuredClone(before.data); changed.request.confirmedRevision = 2;
  const after = f.add('confirmation-after', changed);
  f.links.push({kind: 'confirmation', inputs: [before.item.id, after.item.id]});
  assert(f.run().issues.some(i => i.code === 'CONTRADICTORY_EVIDENCE'));
  delete changed.request.confirmedRevision;
  require('node:fs').writeFileSync(after.item.file, JSON.stringify(changed));
  assert(!f.run().issues.some(i => i.code === 'CONTRADICTORY_EVIDENCE'));
  require('node:fs').writeFileSync(after.item.file, JSON.stringify(before.data));
  assert(!f.run().issues.some(i => i.code === 'CONTRADICTORY_EVIDENCE'));
  delete before.data.request.confirmedRevision;
  require('node:fs').writeFileSync(before.item.file, JSON.stringify(before.data));
  assert(!f.run().issues.some(i => i.code === 'CONTRADICTORY_EVIDENCE'));
});

test('failed acknowledgment stages and inconsistent preflight exits are descriptive contradictions', async () => {
  const f = await fixture();
  for (const [stage, acknowledgment] of [['before-observation', 'not-invoked'], ['after-observation', 'retained'],
    ['confirmation-call', 'unknown'], ['result-storage', 'not-invoked']]) f.add('confirmation-failure', {stage, acknowledgment});
  const passed = document(f.roles['preflight-result']); passed.ok = true; passed.exit = 0;
  f.add('preflight-result', passed, {group: undefined});
  const failed = structuredClone(passed); failed.ok = false; failed.exit = 1; f.add('preflight-result', failed);
  const impossible = structuredClone(passed); impossible.exit = 1; f.add('preflight-result', impossible);
  const result = f.run(); assert.equal(result.exit, 0);
  assert.equal(result.issues.filter(i => i.code === 'CONTRADICTORY_EVIDENCE').length, 2);
  assert(f.renderText(result).includes('preflight-result'));
});
