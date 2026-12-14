const assert = require('node:assert/strict');

// Fixed registered test fixtures only. No procedure text or arbitrary code is executed.
const recipeIds = [
  'equipment-auto-v1', 'equipment-policy-reject-v1', 'equipment-stock-reject-v1',
  'equipment-capacity-reject-v1', 'equipment-review-approve-v1',
  'equipment-review-decline-v1', 'equipment-invalid-v1', 'equipment-forbidden-v1',
];
const reviewIds = new Set(['equipment-review-approve-v1', 'equipment-review-decline-v1']);
const rejectionReasons = {
  'equipment-policy-reject-v1': 'policy-denied',
  'equipment-stock-reject-v1': 'insufficient-stock',
  'equipment-capacity-reject-v1': 'unavailable-capacity',
};

async function reviewWait(f, admitted, which = f.host) {
  const worker = await which.start({ workspaceId: f.actor.workspaceId, runId: admitted.runId });
  try {
    return await f.until(async () => (await f.pool.query(
      "SELECT * FROM nodeflow_durable.waits WHERE run_id=$1 AND state='waiting'", [admitted.runId]
    )).rows[0]);
  } finally { await worker.stop(); }
}
const reviewCommand = (wait, decision, key = 'review-decision') => ({
  nodeId: wait.node_id, generation: wait.generation, expectedRevision: wait.revision,
  commandKey: key, decision,
});
async function obligationCounts(f) {
  const counts = {};
  for (const table of ['equipment.admissions', 'nodeflow_durable.workflow_runs', 'nodeflow_durable.effect_order_positions']) {
    counts[table] = (await f.pool.query('SELECT count(*) FROM ' + table)).rows[0].count;
  }
  return counts;
}
function observations(f, requestId) {
  const events = f.provider.observations();
  return {
    requests: events.filter(e => e.kind === 'request' && e.payload.requestId === requestId),
    effects: events.filter(e => e.kind === 'effect' && e.payload.requestId === requestId),
    allRequests: events.filter(e => e.kind === 'request').length,
    allEffects: events.filter(e => e.kind === 'effect').length,
  };
}
function assertObservations(scenario, actual, before, observed, confirmedRevision) {
  assert.equal(observed.requests.length, scenario.expected.providerRequests, scenario.id + ' provider requests');
  assert.equal(observed.effects.length, scenario.expected.providerEffects, scenario.id + ' provider effects');
  assert.equal(observed.allRequests - before.allRequests, observed.requests.length, 'no unlisted request');
  assert.equal(observed.allEffects - before.allEffects, observed.effects.length, 'no unlisted effect');
  const effectOrder = observed.effects.length ? [{ requestId: actual.requestId, revisions: observed.effects.map(e => e.payload.revision) }] : [];
  assert.deepEqual(effectOrder, scenario.expected.effectOrder, scenario.id + ' effect order');
  assert.equal(confirmedRevision, scenario.expected.confirmedRevision, scenario.id + ' confirmed revision');
}

/** Execute the complete validated inputs of one fixed recipe through the actual host. */
async function executeRecipe(f, scenario) {
  assert(recipeIds.includes(scenario.fixtureId), 'unsupported registered recipe');
  const isReview = reviewIds.has(scenario.fixtureId);
  const isForbidden = scenario.fixtureId === 'equipment-forbidden-v1';
  const invalid = scenario.fixtureId === 'equipment-invalid-v1';
  const command = isReview || isForbidden ? scenario.inputs.command : scenario.inputs;
  await f.seed(command.requestId);
  const before = observations(f, command.requestId);
  if (isForbidden || invalid) {
    const principals = {
      viewer: { actor: { ...f.actor, capabilities: [] }, code: 'FORBIDDEN' },
      foreign: { actor: { ...f.actor, workspaceId: 'foreign-recipe-workspace' }, code: 'NOT_FOUND' },
    };
    const selected = isForbidden ? principals[scenario.inputs.principal] : { actor: f.actor, code: 'INVALID_COMMAND' };
    assert(selected, 'principal must be one of the registered fixture aliases');
    const counts = await obligationCounts(f);
    let refusal;
    try { await f.host.admit(selected.actor, command); } catch (error) { refusal = error; }
    assert(refusal, 'declared refused recipe must not admit work');
    assert.equal(refusal.code, selected.code);
    assert.equal(scenario.expected.businessOutcome, 'stopped');
    assert.deepEqual(await obligationCounts(f), counts);
    const row = (await f.pool.query('SELECT revision,confirmed_revision FROM equipment.requests WHERE request_id=$1', [command.requestId])).rows[0];
    assert.equal(row.revision, 1); assert.equal(row.confirmed_revision, null);
    assertObservations(scenario, { requestId: command.requestId }, before, observations(f, command.requestId), row.confirmed_revision);
    return { businessOutcome: 'stopped', code: refusal.code, principal: isForbidden ? scenario.inputs.principal : null };
  }

  const admitted = await f.host.admit(f.actor, command);
  const scope = { workspaceId: f.actor.workspaceId, runId: admitted.runId };
  if (isReview) {
    const wait = await reviewWait(f, admitted);
    assert.equal(observations(f, command.requestId).allRequests, before.allRequests, 'no dispatch before declared decision');
    await f.host.review({ ...f.actor, actorId: 'reviewer', capabilities: ['review'] }, scope,
      reviewCommand(wait, scenario.inputs.decision.decision));
  }
  const output = await f.complete(admitted);
  const receipt = await f.host.confirmResult(f.actor, scope, output.packetId);
  assert.equal(receipt.disposition, scenario.expected.businessOutcome, scenario.id + ' business outcome');
  const resultKinds = { confirmed: 'fulfilled', rejected: 'rejected', declined: 'declined' };
  assert.equal(output.value.kind, resultKinds[scenario.expected.businessOutcome]);
  if (rejectionReasons[scenario.fixtureId]) assert.equal(output.value.reason, rejectionReasons[scenario.fixtureId]);
  assert.deepEqual(await f.host.confirmResult(f.actor, scope, output.packetId), receipt);
  const projected = await f.host.readView(f.actor, { requestId: command.requestId, runId: admitted.runId });
  assert.equal(projected.request.outcome, scenario.expected.businessOutcome, scenario.id + ' saved business projection');
  const observed = observations(f, command.requestId);
  const marker = (await f.pool.query('SELECT confirmed_revision FROM equipment.requests WHERE request_id=$1', [command.requestId])).rows[0].confirmed_revision;
  assertObservations(scenario, { requestId: command.requestId }, before, observed, marker);
  if (observed.requests.length) {
    const [operation] = (await f.pool.query(`SELECT o.business_key FROM nodeflow_durable.external_operations o
      JOIN nodeflow_durable.external_step_operations l USING(operation_id)
      JOIN nodeflow_durable.steps s USING(step_id) WHERE s.run_id=$1`, [admitted.runId])).rows;
    assert.deepEqual(observed.requests[0].payload, {
      workspaceId: f.actor.workspaceId, requestId: command.requestId, revision: admitted.revision,
      sku: command.sku, units: command.units, zone: command.zone, businessKey: operation.business_key,
    });
  }
  const joins = (await f.pool.query('SELECT node_id FROM nodeflow_durable.join_completions WHERE run_id=$1', [admitted.runId])).rows;
  assert.equal(joins.some(j => j.node_id === 'review-context'), isReview);
  assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.waits WHERE run_id=$1', [admitted.runId])).rows[0].count, isReview ? '1' : '0');
  return { businessOutcome: receipt.disposition, result: output.value, receipt };
}
module.exports = { recipeIds, executeRecipe, reviewWait, reviewCommand };
