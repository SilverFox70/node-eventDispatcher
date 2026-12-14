import { externalOptions, sha } from './fixtures/external-profile.mjs';
import { waitOptions } from './fixtures/wait-profile.mjs';
import { joinProfileOptions } from './fixtures/join-profile.mjs';
import { routingProfile } from './fixtures/routing-profile.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { broadcast, compileGraph, contract, defineComponent, defineConfiguredFunction, defineFunction, describeRegistry, FlowError, packet } from 'event-driven-design';
import { runGraph } from 'event-driven-design/testing';
import { z } from 'zod';
import { prepareDurableProfile, resumeDurableProfile, defineExternalTask, deriveEffectOrder } from '../dist/index.js';
import { readDurableProfilePin, validateRoutedProfileDefinition } from '../dist/model/index.js';

const numeric = contract('durable-number@1', z.number());
const configuration = contract('durable-config@1', z.strictObject({ delta: z.number() }));
const fields = { id: 'adjust', version: 1, title: 'Adjust', description: '' };
const implementationDigest = 'a'.repeat(64);
const binding = { component: 'adjust@1', implementationDigest, contractsDigest: 'b'.repeat(64) };
const adapter = { component: binding.component, implementationDigest, adapterVersion: 1, replayPolicy: 'pure' };
const config = { delta: 3 };
const retry = { maxRetries: 1, codes: ['TEMPORARY'], delayMs: 0, idempotent: true };
const invokeOptions = { timeoutMs: 2000 };
const endpoint = port => ({ node: 'step', port });

function options(component, nodeOptions = {}) {
  return {
    graph: { version: 2, nodes: [{ id: 'step', component: binding.component, ...nodeOptions }],
      edges: [], inputs: { in: endpoint('in') }, outputs: { out: endpoint('out') } },
    registry: { [binding.component]: component }, adapters: [adapter],
    identity: { bindings: [binding], runtimeVersion: 'core@1', policyVersion: 'policy@1', serviceProfileDigest: 'c'.repeat(64) },
  };
}

function configured(handler) {
  return defineConfiguredFunction({ ...fields, input: numeric, output: numeric, configuration, handler });
}

function memory(profile, input) {
  const compiled = compileGraph(profile.graph, profile.registry);
  assert(compiled.ok);
  return runGraph(compiled.graph, { inputs: { in: [input] }, decisionEvidence: true, ...invokeOptions });
}

test('pure configured work shares output, lineage, validation and retry accounting', async () => {
  const component = configured((value, settings, context) => {
    if (context.attempt === 1) throw new FlowError('TEMPORARY');
    return value < 0 ? 'invalid' : value + settings.delta;
  });
  const candidate = options(component, { config, retry, taskTimeoutMs: 500 });
  const profile = prepareDurableProfile(candidate);
  const input = packet(4, { jobId: 'durable-job', key: 'task' });
  const inMemory = await memory(candidate, input);
  const computed = await profile.invoke('step', input, invokeOptions);
  assert.equal(computed.status, 'computed');
  const comparable = ({ value, jobId, key, parentPacketIds }) => ({ value, jobId, key, parentPacketIds });
  assert.deepEqual(comparable(computed.packet), comparable(inMemory.outputs.out[0]));
  assert.deepEqual(comparable(computed.packet), { value: 7, jobId: 'durable-job', key: 'task', parentPacketIds: [input.packetId] });
  assert.notEqual(computed.packet.packetId, inMemory.outputs.out[0].packetId);
  const memoryAttempts = inMemory.diagnostics.events.filter(event => event.kind === 'attempt-started');
  assert.equal(computed.attemptIds.length, memoryAttempts.length);
  assert.equal(new Set(computed.attemptIds).size, 2);
  const replay = await resumeDurableProfile(JSON.parse(JSON.stringify(profile.pin)), candidate).invoke('step', input, invokeOptions);
  assert.equal(replay.status, 'computed');
  assert.deepEqual(comparable(replay.packet), comparable(computed.packet));
  assert.notEqual(replay.packet.packetId, computed.packet.packetId);
  assert.notEqual(replay.runId, computed.runId);
  assert(replay.attemptIds.every(id => !computed.attemptIds.includes(id)));

  const wrongOutput = packet(-1);
  const stopped = await profile.invoke('step', wrongOutput, invokeOptions);
  assert.equal(stopped.status, 'stopped');
  assert.deepEqual(stopped.terminal, (await memory(candidate, wrongOutput)).terminal);
  assert.equal(stopped.terminal.code, 'OUTPUT_CONTRACT');
  assert.equal(stopped.attemptIds.length, 2);
  await assert.rejects(profile.invoke('step', packet('wrong'), invokeOptions), { code: 'INPUT_CONTRACT' });
  await assert.rejects(memory(candidate, packet('wrong')), { code: 'INPUT_CONTRACT' });
});

test('pure is an explicit adapter declaration and grants zero default retries', async () => {
  let entered = 0;
  const ordinary = defineComponent({ ...fields, in: { in: numeric }, out: { out: numeric },
    create: () => { entered++; return async () => {}; },
  });
  assert.throws(() => prepareDurableProfile(options(ordinary)), { code: 'PROFILE_INELIGIBLE' });
  assert.equal(entered, 0);
  const pure = defineFunction({ ...fields, input: numeric, output: numeric, handler: () => {
    entered++;
    throw new FlowError('TEMPORARY');
  } });
  const candidate = options(pure);
  const result = await prepareDurableProfile(candidate).invoke('step', packet(1), invokeOptions);
  assert.equal(result.status, 'stopped');
  assert.equal(result.attemptIds.length, 1);
  assert.equal(entered, 1);
  for (const adapters of [[], null, [null], [{ ...adapter, replayPolicy: 'provider-idempotent' }],
    [{ ...adapter, adapterVersion: 2 }], [{ ...adapter, component: 'other@1' }],
    [{ ...adapter, implementationDigest: 'd'.repeat(64) }], [{ ...adapter, extra: true }]]) {
    assert.throws(() => prepareDurableProfile({ ...candidate, adapters }), { code: 'PROFILE_INELIGIBLE' });
  }
  assert.throws(() => prepareDurableProfile({ ...candidate, graph: { ...candidate.graph, nodes: [] } }), { code: 'PROFILE_INELIGIBLE' });
  assert.throws(() => prepareDurableProfile({ ...candidate, identity: { ...candidate.identity, bindings: [] } }), { code: 'PROFILE_INELIGIBLE' });
  assert.equal(entered, 1);
});

test('resume refuses missing or changed code and contracts before invoking a replacement', () => {
  let entered = 0;
  const component = configured(value => value);
  const candidate = options(component, { config });
  const { pin } = prepareDurableProfile(candidate);
  const replaced = configured(value => { entered++; return value; });
  const replacementDigest = 'd'.repeat(64);
  const versioned = {
    ...candidate, registry: { [binding.component]: replaced },
    adapters: [{ ...adapter, implementationDigest: replacementDigest }],
    identity: { ...candidate.identity, bindings: [{ ...binding, implementationDigest: replacementDigest }] },
  };
  const contractChange = defineConfiguredFunction({
    ...fields, input: contract('durable-number@2', z.number()), output: numeric, configuration,
    handler: value => { entered++; return value; },
  });
  for (const unavailable of [versioned, { ...candidate, registry: {} },
    { ...candidate, registry: { [binding.component]: contractChange } },
    { ...candidate, identity: { ...candidate.identity, runtimeVersion: 'core@2' } },
    { ...candidate, adapters: [{ ...adapter, adapterVersion: 2 }] }]) {
    assert.throws(() => resumeDurableProfile(pin, unavailable), { code: 'VERSION_UNAVAILABLE' });
  }
  assert.throws(() => resumeDurableProfile({ ...pin, version: 2 }, candidate), { code: 'VERSION_UNAVAILABLE' });
  assert.equal(entered, 0);
  assert.deepEqual(readDurableProfilePin(pin), pin);
  for (const invalid of [null, { ...pin, format: 'other' }, { ...pin, executionDigest: 'bad' },
    { ...pin, adapterDigest: 'bad' }, { ...pin, extra: true }, { ...pin, extra: ' '.repeat(1024) }]) {
    assert.throws(() => readDurableProfilePin(invalid), /INVALID_PROFILE_PIN/);
  }
});


test('reviewed routing operators run the shared kernel and reject incompatible declarations', async () => {
  const profile = routingProfile();
  const input = packet(1);
  const forked = await profile.invokeDelivery('fork', input, { timeoutMs: 1000 }, 'in');
  assert.equal(forked.status, 'computed');
  assert.deepEqual(forked.outputs.left[0].parentPacketIds, [input.packetId]);
  const component = defineFunction({ ...fields, input: numeric, output: numeric, handler: value => value });
  const candidate = options(component);
  const names = Array.from({ length: 33 }, (_, index) => 'out-' + index);
  const wide = broadcast(numeric, names);
  const binding = { component: 'broadcast@1', implementationDigest, contractsDigest: 'b'.repeat(64) };
  assert.throws(() => prepareDurableProfile({
    graph: { version: 1, nodes: [{ id: 'fork', component: binding.component }], edges: [],
      inputs: { in: { node: 'fork', port: 'in' } },
      outputs: Object.fromEntries(names.map(port => [port, { node: 'fork', port }])) },
    registry: { [binding.component]: wide }, identity: { ...candidate.identity, bindings: [binding] },
    adapters: [{ ...adapter, component: binding.component, operator: 'broadcast' }],
  }), { code: 'PROFILE_INELIGIBLE' });
  for (const operator of ['broadcast', 'unknown', null]) {
    assert.throws(() => prepareDurableProfile({ ...candidate, adapters: [{ ...adapter, operator }] }),
      { code: 'PROFILE_INELIGIBLE' });
  }
});

test('durable keyed joins pin ordered slots and admit 2–256 distinct ports', async () => {
  const candidate = joinProfileOptions();
  const profile = prepareDurableProfile(candidate);
  assert.equal(profile.routed, true);
  await assert.rejects(profile.invokeDelivery('join', packet(1), invokeOptions, 'stats'), { code: 'UNKNOWN_TASK_NODE' });
  for (const changed of [joinProfileOptions(['species', 'stats']), joinProfileOptions(undefined, { maxKeys: 1 })]) {
    assert.throws(() => resumeDurableProfile(profile.pin, changed), { code: 'VERSION_UNAVAILABLE' });
  }
  for (const count of [2, 256]) {
    const options = joinProfileOptions(Array.from({ length: count }, (_, index) => 'port-' + index));
    assert.equal(prepareDurableProfile(options).routed, true);
  }
  for (const count of [1, 257]) {
    assert.throws(() => joinProfileOptions(Array.from({ length: count }, (_, index) => 'port-' + index)),
      { code: 'INVALID_ARGUMENT' });
  }
  const duplicate = { ...candidate, graph: { ...candidate.graph, inputs: {
    ...candidate.graph.inputs, duplicate: candidate.graph.inputs['a-stats'],
  } } };
  assert.throws(() => prepareDurableProfile(duplicate), { code: 'PROFILE_INELIGIBLE' });
});

test('durable waits pin their signal name and refuse an unbranded adapter', async () => {
  const candidate = waitOptions();
  const profile = prepareDurableProfile(candidate);
  assert.equal(profile.routed, true);
  await assert.rejects(profile.invokeDelivery('review', packet(1), invokeOptions, 'in'), { code: 'UNKNOWN_TASK_NODE' });
  assert.throws(() => resumeDurableProfile(profile.pin, waitOptions('other')), { code: 'VERSION_UNAVAILABLE' });
  const adapters = candidate.adapters.map(adapter => adapter.operator ? { ...adapter, operator: 'filter' } : adapter);
  assert.throws(() => prepareDurableProfile({ ...candidate, adapters }), { code: 'PROFILE_INELIGIBLE' });
});


test('external declaration pins exact metadata and excludes every pure invocation without adapter calls', async () => {
  const candidate = externalOptions(), profile = prepareDurableProfile(candidate);
  assert.equal(profile.pin.version, 2);
  assert.equal(profile.routed, true);
  const declaration = candidate.adapters[0];
  assert.equal(profile.pin.effectDigest, sha({ nodeId: 'effect', component: 'external@1', execution: 'external', binding: declaration.binding, order: declaration.order }));
  assert.deepEqual(readDurableProfilePin(profile.pin), profile.pin);
  assert.deepEqual(resumeDurableProfile(profile.pin, candidate).pin, profile.pin);
  for (const invoke of [profile.invoke, profile.invokeOnce, profile.invokeDelivery]) {
    await assert.rejects(invoke('effect', packet({ workspaceId: 'w', requestId: 'r', revision: 2 }), invokeOptions, 'in'), { code: 'EXTERNAL_EXECUTION_REQUIRED' });
  }
  await assert.rejects(candidate.registry['external@1'].create()({}), { code: 'EXTERNAL_EXECUTION_REQUIRED' });
  assert.deepEqual(candidate.calls, []);
  const externalComponent = candidate.registry['external@1'];
  const copy = defineFunction({ id: 'copy', version: 1, title: 'Copy', description: '', input: externalComponent.in.in,
    output: externalComponent.in.in, handler: value => value });
  const mixed = { ...candidate,
    registry: { ...candidate.registry, 'copy@1': copy },
    graph: { ...candidate.graph, nodes: [{ id: 'copy', component: 'copy@1' }, ...candidate.graph.nodes],
      inputs: { in: { node: 'copy', port: 'in' } }, edges: [{ from: { node: 'copy', port: 'out' }, to: { node: 'effect', port: 'in' } }] },
    identity: { ...candidate.identity, bindings: [...candidate.identity.bindings, { component: 'copy@1', implementationDigest: 'f'.repeat(64), contractsDigest: 'b'.repeat(64) }] },
    adapters: [...candidate.adapters, { component: 'copy@1', implementationDigest: 'f'.repeat(64), adapterVersion: 1, replayPolicy: 'pure' }] };
  const mixedProfile = prepareDurableProfile(mixed), input = packet({ workspaceId: 'w', requestId: 'r', revision: 2 });
  const copied = await mixedProfile.invoke('copy', input, invokeOptions);
  assert.equal(copied.status, 'computed'); assert.deepEqual(copied.packet.value, input.value);
  assert.deepEqual(copied.packet.parentPacketIds, [input.packetId]);
  await assert.rejects(mixedProfile.invoke('effect', copied.packet, invokeOptions), { code: 'EXTERNAL_EXECUTION_REQUIRED' });
  assert.deepEqual(candidate.calls, []);
  const pure = { ...declaration, adapterVersion: 1, replayPolicy: 'pure' };
  delete pure.order; delete pure.binding; delete pure.execution;
  assert.throws(() => prepareDurableProfile({ ...candidate, adapters: [pure], externalAdapters: undefined }), { code: 'PROFILE_INELIGIBLE' });
});

test('passive external validation grants no executable brand or callback authority', () => {
  const candidate = externalOptions(), catalog = describeRegistry(candidate.registry);
  assert.deepEqual(validateRoutedProfileDefinition(candidate.graph, catalog, candidate.adapters), { ok: true });
  const source = candidate.registry['external@1'];
  const unbranded = defineComponent({ id: source.id, version: source.version, title: source.title, description: source.description, in: source.in, out: source.out,
    create: () => { candidate.calls.push('factory'); return async () => {}; } });
  const registry = { 'external@1': unbranded };
  assert.deepEqual(validateRoutedProfileDefinition(candidate.graph, describeRegistry(registry), candidate.adapters), { ok: true });
  assert.throws(() => prepareDurableProfile({ ...candidate, registry }), { code: 'PROFILE_INELIGIBLE' });
  assert.deepEqual(candidate.calls, []);
  const invalid = { ...candidate.graph, nodes: [{ id: 'effect', component: 'missing@1' }] };
  assert(validateRoutedProfileDefinition(invalid, catalog, candidate.adapters).issues.some(i => i.code === 'UNKNOWN_COMPONENT'));
});

test('external metadata rejects malformed declarations, bindings, selector paths and unsupported schemas', () => {
  const base = externalOptions(), catalog = describeRegistry(base.registry);
  const bad = [];
  const change = f => { const a = globalThis.structuredClone(base.adapters); f(a[0], a); bad.push(a); };
  bad.push(null, [], [null], {});
  change(a => { a.extra = true; }); change(a => { a.adapterVersion = 3; });
  change(a => { a.replayPolicy = 'pure'; }); change(a => { a.execution = 'pure'; });
  change(a => { a.implementationDigest = 'x'; }); change(a => { a.component = 'missing@1'; });
  change((a, all) => { all.push(a); }); change(a => { a.binding.prePermitClaimLimit = 2; });
  change(a => { a.binding.provider = ''; }); change(a => { a.binding.policyVersion = null; });
  for (const field of ['requestContractDigest', 'resultContractDigest', 'adapterImplementationDigest']) change(a => { a.binding[field] = 'bad'; });
  change(a => { a.binding.extra = true; }); change(a => { a.order.namespace = ''; });
  change(a => { a.order.releasePolicy = 'other'; }); change(a => { a.order.version = 2; });
  change(a => { a.order.extra = true; }); change(a => { a.order.root.extra = true; });
  for (const value of [[], Array(9).fill('x'), [''], ['__proto__'], ['prototype'], ['constructor'], [1], ['x'.repeat(129)], 'workspaceId']) change(a => { a.order.root.workspace = value; });
  for (const value of [{}, { Wrong: ['requestId'] }, { constructor: ['requestId'] }, { other: ['requestId'] }]) change(a => { a.order.root.resource = value; });
  for (const value of [['missing'], ['revision', 'x'], ['requestId']]) change(a => { a.order.root.revision = value; });
  change(a => { a.order.effect.resource.requestId = ['revision']; });
  for (const adapters of bad) {
    const result = validateRoutedProfileDefinition(base.graph, catalog, adapters);
    assert.equal(result.ok, false, JSON.stringify(adapters));
    assert.equal(result.issues[0].code, 'PROFILE_INELIGIBLE');
    assert.throws(() => prepareDurableProfile({ ...base, adapters }), { code: 'PROFILE_INELIGIBLE' });
  }
  for (const mutate of [c => { c.components[0].in.in.schema.required = ['workspaceId','revision']; },
    c => { c.components[0].in.in.schema.properties.requestId = { type: 'array', items: { type: 'string' } }; },
    c => { c.components[0].in.in.schema.properties.revision = { type: 'string' }; }]) {
    const copy = globalThis.structuredClone(catalog); mutate(copy);
    assert.equal(validateRoutedProfileDefinition(base.graph, copy, base.adapters).ok, false);
  }
  assert.deepEqual(base.calls, []);
});

test('live external preparation requires exact trusted adapter code and authoritative contracts', () => {
  for (const mutate of [o => { delete o.externalAdapters; }, o => { o.externalAdapters = null; }, o => { o.externalAdapters.extra = o.externalAdapters['external@1']; },
    o => { o.externalAdapters = { wrong: o.externalAdapters['external@1'] }; },
    o => { o.externalAdapters['external@1'].implementationDigest = 'e'.repeat(64); },
    o => { o.externalAdapters['external@1'].send = false; }, o => { o.externalAdapters['external@1'].extra = true; },
    o => { o.externalAdapters['external@1'].requestContract = { ...o.externalAdapters['external@1'].requestContract }; },
    o => { o.externalAdapters['external@1'].resultContract = numeric; },
    o => { o.identity.bindings[0].implementationDigest = 'e'.repeat(64); }]) {
    const o = externalOptions(); mutate(o); assert.throws(() => prepareDurableProfile(o), { code: 'PROFILE_INELIGIBLE' }); assert.deepEqual(o.calls, []);
  }
  assert.throws(() => defineExternalTask({}), { code: 'INVALID_ARGUMENT' });
});

test('external profiles reject multiple effects, retry, config and multiple root/result bindings', () => {
  for (const mutate of [o => { o.graph.nodes[0].retry = retry; },
    o => { o.graph.nodes.push({ id: 'second', component: 'external@1' }); o.graph.inputs.second = { node: 'second', port: 'in' }; o.graph.outputs.second = { node: 'second', port: 'out' }; assert.equal(compileGraph(o.graph, o.registry).ok, true); },
    o => { o.graph.inputs.other = o.graph.inputs.in; }, o => { o.graph.outputs.other = o.graph.outputs.out; }]) {
    const o = externalOptions(); mutate(o); assert.throws(() => prepareDurableProfile(o), { code: 'PROFILE_INELIGIBLE' });
  }
});

test('v2 resume compares version and every digest; declaration/contract/code changes cannot substitute', () => {
  const o = externalOptions(), { pin } = prepareDurableProfile(o);
  for (const value of [{ ...pin, version: 1 }, { ...pin, version: 3 }, { ...pin, effectDigest: 'e'.repeat(64) },
    { ...pin, executionDigest: 'e'.repeat(64) }, { ...pin, adapterDigest: 'e'.repeat(64) }, { ...pin, effectDigest: null }]) {
    assert.throws(() => resumeDurableProfile(value, o), { code: 'VERSION_UNAVAILABLE' });
  }
  const changed = externalOptions(); changed.adapters[0].order.namespace = 'other';
  assert.notEqual(prepareDurableProfile(changed).pin.effectDigest, pin.effectDigest);
  assert.throws(() => resumeDurableProfile(pin, changed), { code: 'VERSION_UNAVAILABLE' });
  assert.throws(() => resumeDurableProfile(pin, { ...o, registry: {} }), { code: 'VERSION_UNAVAILABLE' });
  const before = prepareDurableProfile(o).pin;
  o.adapters[0].order.namespace = 'edited';
  assert.deepEqual(resumeDurableProfile(before, externalOptions()).pin, before);
});

test('order preview uses canonical bounded keys and refuses invalid root identities without effects', () => {
  const o = externalOptions(), profile = prepareDurableProfile(o);
  const input = { workspaceId: 'w', requestId: 'r', revision: 2 };
  const order = deriveEffectOrder(profile, 'w', packet(input));
  assert.deepEqual(order, { provider: 'provider', policyVersion: 'policy-v1', revision: 2, nodeId: 'effect', effectDigest: profile.pin.effectDigest,
    resourceKey: 'dor1:' + sha({ namespace: 'equipment', resource: { requestId: 'r' }, workspaceId: 'w' }),
    businessKey: 'dob1:' + sha({ namespace: 'equipment', resource: { requestId: 'r' }, revision: 2, workspaceId: 'w' }) });
  assert.equal(order.resourceKey.length, 69); assert.equal(order.businessKey.length, 69); assert(Object.isFrozen(order));
  for (const revision of [1, 2147483647]) {
    const boundary = deriveEffectOrder(profile, 'w', packet({ ...input, revision }));
    assert.equal(boundary.revision, revision); assert.equal(boundary.resourceKey, order.resourceKey);
    assert.notEqual(boundary.businessKey, order.businessKey);
  }
  assert.equal(deriveEffectOrder(profile, 'w', packet({ ...input, requestId: 'r'.repeat(128) })).resourceKey.length, 69);
  for (const count of [32, 33]) {
    const wide = externalOptions();
    const resources = Object.fromEntries(Array.from({ length: count }, (_, i) => ['r' + i, ['requestId']]));
    wide.adapters[0].order.root.resource = resources; wide.adapters[0].order.effect.resource = resources;
    if (count === 32) assert.equal(deriveEffectOrder(prepareDurableProfile(wide), 'w', packet(input)).businessKey.length, 69);
    else assert.throws(() => prepareDurableProfile(wide), { code: 'PROFILE_INELIGIBLE' });
  }
  const deep = externalOptions();
  let schema = z.strictObject({ workspaceId: z.string(), requestId: z.string(), revision: z.number().int() });
  let value = input;
  for (let level = 0; level < 7; level++) { schema = z.strictObject({ context: schema }); value = { context: value }; }
  const nested = contract('nested-subject@1', schema), prefix = Array(7).fill('context');
  deep.registry['external@1'] = defineExternalTask({ id: 'external', version: 1, title: 'External', description: '', in: nested, out: deep.registry['external@1'].out.out });
  deep.externalAdapters['external@1'].requestContract = nested;
  deep.adapters[0].binding.requestContractDigest = sha({ id: nested.id, representationId: nested.representationId, schema: nested.schema });
  for (const side of ['root', 'effect']) deep.adapters[0].order[side] = { workspace: [...prefix, 'workspaceId'], resource: { requestId: [...prefix, 'requestId'] }, revision: [...prefix, 'revision'] };
  assert.equal(deriveEffectOrder(prepareDurableProfile(deep), 'w', packet(value)).resourceKey, order.resourceKey);

  for (const changed of [{ ...input, workspaceId: 'other' }, { ...input, requestId: '' }, { ...input, requestId: 'x'.repeat(129) },
    { ...input, revision: 0 }, { ...input, revision: 2147483648 }, { ...input, revision: '2' }, [], null]) {
    assert.throws(() => deriveEffectOrder(profile, 'w', packet(changed)), { code: 'INVALID_SUBMISSION' });
  }
  assert.throws(() => deriveEffectOrder({}, 'w', packet(input)), { code: 'PROFILE_INELIGIBLE' });
  assert.throws(() => deriveEffectOrder(profile, 'w', {}), { code: 'INVALID_SUBMISSION' });
  assert.deepEqual(o.calls, []);
});


test('v2 remains ineligible for legacy submission before any SQL', async () => {
  const { stageInTransaction } = await import('../dist/postgres/index.js');
  const o = externalOptions(), profile = prepareDurableProfile(o);
  let queries = 0;
  const query = async () => { queries++; throw Error('SQL must not start'); };
  await assert.rejects(stageInTransaction(query, 'w', { jobId: 'job', revisionId: 'rev', profilePin: profile.pin,
    inputs: { in: [packet({ workspaceId: 'w', requestId: 'r', revision: 1 }, { jobId: 'job' })] } }), { code: 'PROFILE_INELIGIBLE' });
  assert.equal(queries, 0); assert.deepEqual(o.calls, []);
  const v1Shaped = { ...profile.pin }; delete v1Shaped.effectDigest;
  assert.throws(() => resumeDurableProfile({ ...v1Shaped, version: 1 }, o), { code: 'VERSION_UNAVAILABLE' });
});

test('named operator definitions preserve passive/live eligibility and independent join policy', async () => {
  const api=await import('event-driven-design');
  const {createRequire}=await import('node:module');
  const {namedOperators}=createRequire(import.meta.url)('../../../test/operator-identity-fixture.cjs');
  const f=namedOperators(api), catalog=api.describeRegistry(f.registry);
  const bindings=Object.keys(f.registry).map(component=>({component,implementationDigest,contractsDigest:'b'.repeat(64)}));
  const operators={numbers:'broadcast',pair:'join-by-key',routes:'broadcast',positive:'filter',nonpositive:'filter',selected:'merge','final-merge':'merge',pairs:'broadcast',product:'join-by-key'};
  const adapters=bindings.map(b=>({component:b.component,implementationDigest,adapterVersion:1,replayPolicy:'pure',operator:operators[b.component.split('@')[0]]}));
  assert.equal(validateRoutedProfileDefinition(f.graph,catalog,adapters).ok,true);
  const p=prepareDurableProfile({graph:f.graph,registry:f.registry,adapters,identity:{bindings,runtimeVersion:'named@1',policyVersion:'policy@1',serviceProfileDigest:'c'.repeat(64)}});
  const {joinPolicy}=await import('event-driven-design/task-profile');
  assert.equal(joinPolicy(f.components.first).outputId,'identity-pair@1');assert.equal(joinPolicy(f.components.second).outputId,'identity-product@1');
  const input=packet({left:2,right:2},{jobId:'named',key:'key'});
  const yes=await p.invokeDelivery('yes',input,{timeoutMs:2000},'in');
  const no=await p.invokeDelivery('no',input,{timeoutMs:2000},'in');
  assert.equal(yes.outputs.out.length,1);assert.equal(no.outputs.out.length,0);
});
