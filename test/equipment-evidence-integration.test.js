const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {fixture, document} = require('./equipment-evidence-fixtures.cjs');
const {equipment} = require('./equipment-paths.cjs');

test('refused review receipts retain null references, outcome, provenance and linked identities', async () => {
  const f = await fixture();
  for (const code of ['STALE_TARGET', 'RUN_TERMINATED']) {
    const intent = f.add('review-intent');
    const data = document(f.roles['review-acknowledgment']);
    data.receipt.state = 'refused';
    data.receipt.result = {code, referenceId: null};
    const acknowledgment = f.add('review-acknowledgment', data);
    f.links.push({kind: 'review', inputs: [intent.item.id, acknowledgment.item.id]});
  }
  const result = f.run();
  assert.equal(result.exit, 0);
  assert.deepEqual(result.issues, []);
  for (const artifact of result.artifacts.filter(a => a.role === 'review-acknowledgment')) {
    assert.equal(artifact.status, 'summarized');
    assert.equal(artifact.source, f.inputs.find(input => input.id === artifact.id).file);
    const fact = field => artifact.facts.find(fact => fact.field === field);
    assert.equal(fact('receipt.state').value, 'refused');
    assert.equal(fact('receipt.result.referenceId').status, 'recorded');
    assert.equal(fact('receipt.result.referenceId').value, null);
    assert(['STALE_TARGET', 'RUN_TERMINATED'].includes(fact('receipt.result.code').value));
  }
  assert(f.renderText(result).includes('#receipt.result.referenceId=null [recorded]'));
  assert.deepEqual(JSON.parse(f.renderJson(result)), result);
});

test('prepared operation revision zero is recorded in views and nodes', async () => {
  const f = await fixture();
  for (const role of ['view', 'blocked-view', 'node']) {
    const data = document(f.roles[role]);
    if (role === 'node') data.steps[0].operation = {operationId: 'synthetic-operation', revision: 0, state: 'prepared'};
    else data.fulfillment = {operationId: 'synthetic-operation', resolutionRevision: 0, state: 'prepared',
      finalization: 'absent', resultPacketId: null, confirmation: 'ineligible'};
    f.add(role, data);
  }
  const result = f.run();
  assert.equal(result.exit, 0);
  assert.deepEqual(result.issues, []);
  for (const artifact of result.artifacts) {
    const field = artifact.role === 'node' ? 'steps[0].operation.revision' : 'fulfillment.resolutionRevision';
    assert.equal(artifact.facts.find(fact => fact.field === field).value, 0);
    assert.equal(artifact.facts.find(fact => fact.field === field).status, 'recorded');
  }
});

test('operation revisions still reject negative, fractional and string values; business and wait revisions stay positive', async () => {
  for (const invalid of [-1, 0.5, '0']) {
    const f = await fixture();
    const view = document(f.roles.view); view.fulfillment.resolutionRevision = invalid;
    const node = document(f.roles.node); node.steps[0].operation.revision = invalid;
    f.add('view', view); f.add('node', node);
    const result = f.run();
    assert.equal(result.exit, 1);
    assert(result.artifacts.every(artifact => artifact.status === 'malformed'));
  }
  const f = await fixture();
  const view = document(f.roles.view); view.request.admittedRevision = 0;
  const node = document(f.roles.node); node.steps[0].wait = {generation: 'synthetic-generation', revision: 0, state: 'waiting'};
  f.add('view', view); f.add('node', node);
  const result = f.run();
  assert.equal(result.exit, 1);
  assert(result.artifacts.every(artifact => artifact.status === 'malformed'));
});

test('I03 helper-produced unavailable origin remains an evidence gap in both snapshots', async () => {
  const f = await fixture();
  const {retainConfirmation} = await import(pathToFileURL(path.join(
    equipment, 'adoption/walkthrough-confirmation.mjs')).href);
  const evidence = path.join(f.root, 'producer'); fs.mkdirSync(evidence);
  const snapshot = document(f.roles['confirmation-before']); delete snapshot.execution.origin;
  const intent = document(f.roles['confirmation-intent']);
  const response = document(f.roles['confirmation-result']).response;
  let mockCalls = 0;
  await retainConfirmation({host: {
    readView: async () => snapshot,
    confirmResult: async () => { mockCalls++; return response; }
  }, actor: intent.actor, scope: intent.scope, requestId: intent.target.requestId,
  output: {packetId: intent.resultPacketId, jobId: intent.output.jobId,
    value: {requestId: intent.output.requestId, revision: intent.output.businessRevision}},
  name: 'synthetic', evidence});
  assert.equal(mockCalls, 1);
  for (const suffix of ['before', 'after']) {
    const file = path.join(evidence, 'confirmation-synthetic-' + suffix + '.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(file)).unavailableFields, ['execution.origin']);
    f.inputs.push({id: suffix, role: 'confirmation-' + suffix, case: 'synthetic', subject: 'synthetic', file});
  }
  const result = f.run();
  assert.equal(result.exit, 0);
  assert.equal(result.evidenceStatus, 'partial');
  for (const artifact of result.artifacts) {
    const facts = artifact.facts.filter(fact => fact.field.startsWith('execution.origin.'));
    assert.equal(facts.length, 5);
    for (const fact of facts) {
      assert.equal(fact.status, 'unavailable'); assert.equal(fact.value, null);
      assert(result.issues.some(issue => issue.input === artifact.id && issue.field === fact.field && issue.code === 'FIELD_UNAVAILABLE'));
    }
  }
  assert(f.renderText(result).includes('#execution.origin.revisionId=null [unavailable]'));
  assert.deepEqual(JSON.parse(f.renderJson(result)), result);
});

test('unavailable ancestors redact descendants without masking siblings or similarly named fields', async () => {
  const f = await fixture();
  const hidden = document(f.roles['confirmation-before']);
  hidden.execution.origin = {revisionId: {token: 'PRIVATE_ANCESTOR_VALUE'}, profileVersion: 'PRIVATE_ANCESTOR_VALUE',
    executionDigest: 'PRIVATE_ANCESTOR_VALUE', adapterDigest: 'PRIVATE_ANCESTOR_VALUE', effectDigest: 'PRIVATE_ANCESTOR_VALUE'};
  hidden.unavailableFields = ['execution.origin']; f.add('confirmation-before', hidden);
  const leaf = document(f.roles['confirmation-before']);
  leaf.unavailableFields = ['execution.orig', 'execution.origin.revisionId']; f.add('confirmation-before', leaf);
  const optional = document(f.roles['confirmation-before']);
  optional.execution.origin = null; optional.unavailableFields = []; f.add('confirmation-before', optional);
  const result = f.run();
  assert.equal(result.exit, 0);
  const facts = index => result.artifacts[index].facts;
  assert(facts(0).filter(fact => fact.field.startsWith('execution.origin.')).every(fact => fact.status === 'unavailable' && fact.value === null));
  assert.equal(facts(0).find(fact => fact.field === 'execution.status').status, 'recorded');
  assert.equal(facts(1).find(fact => fact.field === 'execution.origin.revisionId').status, 'unavailable');
  assert.equal(facts(1).find(fact => fact.field === 'execution.origin.profileVersion').status, 'recorded');
  assert(facts(2).filter(fact => fact.field.startsWith('execution.origin.')).every(fact => fact.status === 'not-applicable'));
  assert(!(f.renderText(result) + f.renderJson(result)).includes('PRIVATE_ANCESTOR_VALUE'));
});
