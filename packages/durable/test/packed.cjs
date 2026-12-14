const assert = require('node:assert/strict');
const { copyFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { installedPackage } = require('../../../test/package-fixture.cjs');

const { fixture, root, run, dispose } = installedPackage({ additionalPackages: ['packages/durable'] });
try {
  assert.equal(require(join(fixture, 'node_modules/event-driven-design-durable/package.json')).version, '1.0.0-next.2');
  const tests = readFileSync(join(root, 'packages/durable/test/profile.test.js'), 'utf8')
    .replace('../dist/index.js', 'event-driven-design-durable')
    .replace('../dist/model/index.js', 'event-driven-design-durable/model')
    .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres')
    .replace('../../../test/operator-identity-fixture.cjs', './operator-identity-fixture.cjs');
  writeFileSync(join(fixture, 'profile.test.mjs'), tests);
  copyFileSync(join(root, 'test/operator-identity-fixture.cjs'), join(fixture, 'operator-identity-fixture.cjs'));
  mkdirSync(join(fixture, 'fixtures'), { recursive: true });
  for (const file of ['routing-profile.mjs', 'join-profile.mjs', 'wait-profile.mjs', 'external-profile.mjs']) {
    const profile = readFileSync(join(root, 'packages/durable/test/fixtures', file), 'utf8')
      .replace('../../dist/index.js', 'event-driven-design-durable');
    writeFileSync(join(fixture, 'fixtures', file), profile);
  }
  const profileResult = run(process.execPath, ['--test', '--test-reporter=tap', 'profile.test.mjs']);
  assert.match(profileResult, /^# pass 15$/m);
  assert.match(profileResult, /^# fail 0$/m);

  run(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import { registerHooks } from 'node:module';
    const hook = registerHooks({
      resolve(specifier, context, next) {
        const result = next(specifier, context);
        assert(!result.url.startsWith('node:'), result.url);
        assert(!/\\/(?:runtime|testing|postgres)(?:[./])/.test(result.url), result.url);
        return result;
      },
    });
    await import('event-driven-design-durable/model');
    hook.deregister();
  `]);
  writeFileSync(join(fixture, 'durable-types.mts'), `
    import { defineConfiguredFunction, contract, packet } from 'event-driven-design';
    import { z } from 'zod';
    import { startExternalWorker, durableWait, defineExternalTask, deriveEffectOrder, prepareDurableProfile, resumeDurableProfile, type DurableProfileOptions, type ExternalAdapter, type ExternalTaskAdapter }  from 'event-driven-design-durable';
    import { readDurableProfilePin, validateRoutedProfileDefinition, type EffectPin }  from 'event-driven-design-durable/model';
    import { abandonPreparedRunInTransaction, stageInTransaction, stageRoutedInTransaction, openPostgresStore, type SignalCommand } from 'event-driven-design-durable/postgres';
    declare const jsonInput: import('event-driven-design').Contract<import('event-driven-design').Json>;
    declare const externalAdapter: ExternalAdapter;
    declare const externalDeclaration: ExternalTaskAdapter;
    // @ts-expect-error pure replay policy cannot be mixed into the external declaration.
    const mixedDeclaration: ExternalTaskAdapter = { ...externalDeclaration, replayPolicy: 'pure' };
    void mixedDeclaration;
    externalAdapter.send satisfies (request: import('event-driven-design-durable/postgres').ExternalOperationRequest, signal: AbortSignal) => Promise<unknown>;
    const external = defineExternalTask({ id: 'external', version: 1, title: 'External', description: '', in: jsonInput, out: jsonInput });
    external.in.in.validate({});
    // @ts-expect-error external components have no configuration port.
    external.in.configuration.validate({});
    declare const effectPin: EffectPin;
    readDurableProfilePin(effectPin);
    validateRoutedProfileDefinition satisfies Function;
    deriveEffectOrder satisfies Function;
    const numeric = contract('number@1', z.number());
    const wait = durableWait(numeric, numeric, 'approved');
    wait.out.out.validate(1);
    const configuration = contract('settings@1', z.strictObject({ multiplier: z.number() }));
    export const component = defineConfiguredFunction({
      id: 'times', version: 1, title: 'Times', description: '', input: numeric, output: numeric, configuration,
      handler: (value, config) => value * config.multiplier,
    });
    declare const options: DurableProfileOptions;
    const profile = prepareDurableProfile(options);
    const ordered = deriveEffectOrder(profile, 'workspace', packet({ workspaceId: 'workspace', revision: 1 }));
    ordered.businessKey satisfies string;
    ordered.revision satisfies number;
    // @ts-expect-error passive metadata is not an executable profile.
    deriveEffectOrder({}, 'workspace', packet(1));
    const reopened = resumeDurableProfile(readDurableProfilePin(profile.pin), options);
    const outcome = await reopened.invoke('times', packet(5), { timeoutMs: 1000 });
    if (outcome.status === 'computed') outcome.packet.parentPacketIds satisfies readonly string[];
    declare const url: string;
    const store = openPostgresStore(url);
    const scope = { workspaceId: 'workspace', runId: 'id' };
    declare const signal: SignalCommand;
    startExternalWorker({ store,scope,profile,workerId:'native',timeoutMs:1000 });
    const [effect] = await store.claimSteps(scope,profile,{workerId:'effect',leaseMs:1000,limit:1,execution:'external'});
    if(effect) {
      const prepared = await store.prepareRoutedExternalOperation(scope,profile,effect);
      if(prepared.status==='failed-before-permit') prepared.receipt.outputPacketId satisfies null;
      else prepared.operation.state satisfies 'prepared';
    }
    const [pendingFinalization] = await store.listPendingExternalFinalizations(scope,profile);
    if(pendingFinalization) (await store.finalizeExternalStep(scope,profile,pendingFinalization)).disposition satisfies 'succeeded'|'mismatch';
    await store.withDurableTransaction('workspace',async tx=>{
      const applied=await tx.submitSignal(scope,profile,signal,()=>true);
      if(applied.status==='applied') applied.receipt.state satisfies 'pending'|'consumed'|'expired'|'closed';
      else applied.code satisfies string;
      // @ts-expect-error callers cannot provide an arbitrary external failure receipt.
      await tx.failExternalStep(scope,{failureCode:'INPUT_CONFLICT'});
    });
    const receipt = await store.submitSignal(scope, profile, signal, (target, command) =>
      target.workspaceId === scope.workspaceId && command.actorId === 'reviewer');
    receipt.state satisfies 'pending' | 'consumed' | 'expired' | 'closed';
    await store.initializeSteps(scope, profile);
    await store.claimSteps(scope, profile, { workerId: 'compute', leaseMs: 1000, limit: 1, execution: 'compute' });
    // @ts-expect-error legacy linked-operation mode cannot be combined with execution classification.
    await store.claimSteps(scope, profile, { workerId: 'ambiguous', leaseMs: 1000, limit: 1, external: true, execution: 'external' });

    const [step] = await store.claimSteps(scope, profile, { workerId: 'worker', leaseMs: 1000, limit: 1 });
    if (step && outcome.status === 'computed') await store.commitStep(scope, profile, {
      stepId: step.stepId, epoch: step.epoch, workerId: 'worker', commitKey: 'commit', result: { kind: 'computed', packet: outcome.packet },
    });
    const target = await store.getReconciliationTarget(scope, 'step', 'operation');
    const resolved = await store.reconcileExternalOperation(scope, profile, {
      operationId: target.binding.operationId, stepId: 'step', commandKey: 'review',
      actorId: 'operator', mode: 'manual', expectedRevision: target.revision,
    }, {
      provider: target.binding.provider, policyVersion: target.binding.policyVersion, authorize: () => true,
      async readEvidence(binding) { return { binding, kind: 'succeeded', evidenceRef: 'receipt', value: 5 }; },
    });
    if (resolved.status === 'mismatch' && 'failureCode' in resolved.receipt) resolved.receipt.failureCode satisfies string | null;
    await store.withDurableTransaction('workspace', async tx => {
      const staged = await stageInTransaction(tx.query, 'workspace', {
        jobId: 'caller-owned', revisionId: 'rev', profilePin: profile.pin, inputs: {},
      });
      staged.created satisfies boolean;
      const abandonment = await abandonPreparedRunInTransaction(tx.query, scope);
      abandonment satisfies 'stale' | 'invoked' | 'abandoned';
      await tx.query<{ revision: number }>('SELECT revision FROM person');
      await tx.stage({ jobId: 'job', revisionId: 'rev', profilePin: profile.pin, inputs: {} });
      const routed = await tx.stageRouted({ jobId: 'routed', revisionId: 'rev', inputs: {} }, profile);
      routed.orderPositionId satisfies string;
      await stageRoutedInTransaction(tx.query, 'workspace', { jobId: 'raw-routed', revisionId: 'rev', inputs: {} }, profile);
      // @ts-expect-error pins/manifests must come from the live profile, not submission data.
      await tx.stageRouted({ jobId: 'routed', revisionId: 'rev', inputs: {}, profilePin: profile.pin }, profile);

    });
  `);
  run(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '--ignoreConfig', '--module', 'nodenext',
    '--strict', '--noEmit', 'durable-types.mts']);
  const postgresUrl = process.env.FBP_POSTGRES_TEST_URL;
  if (postgresUrl) {
    const integration = readFileSync(join(root, 'packages/durable/test/postgres.test.js'), 'utf8')
      .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres')
      .replace('../../../examples/durable/update-person.mjs', './update-person.mjs');
    copyFileSync(join(root, 'examples/durable/update-person.mjs'), join(fixture, 'update-person.mjs'));
    writeFileSync(join(fixture, 'postgres.test.mjs'), integration);
    const steps = readFileSync(join(root, 'packages/durable/test/steps.test.js'), 'utf8')
      .replace('../dist/index.js', 'event-driven-design-durable')
      .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres')
      .replace('../migrations/001-submissions.sql', './node_modules/event-driven-design-durable/migrations/001-submissions.sql');
    writeFileSync(join(fixture, 'steps.test.mjs'), steps);
    const leases = readFileSync(join(root, 'packages/durable/test/leases.test.js'), 'utf8')
      .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres')
      .replace('../dist/index.js', 'event-driven-design-durable');
    writeFileSync(join(fixture, 'leases.test.mjs'), leases);
    const operations = readFileSync(join(root, 'packages/durable/test/operations.test.js'), 'utf8')
      .replace('../dist/index.js', 'event-driven-design-durable')
      .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres');
    writeFileSync(join(fixture, 'operations.test.mjs'), operations);
    const reconciliation = readFileSync(join(root, 'packages/durable/test/reconciliation.test.js'), 'utf8')
      .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres');
    writeFileSync(join(fixture, 'reconciliation.test.mjs'), reconciliation);
    const timing = readFileSync(join(root, 'packages/durable/test/timing.test.js'), 'utf8')
      .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres')
      .replace('../dist/index.js', 'event-driven-design-durable');
    writeFileSync(join(fixture, 'timing.test.mjs'), timing);
    for (const file of ['routing', 'joins', 'signals', 'progress', 'routed-external', 'native-commands', 'routed-process', 'routed-reconciliation', 'routed-ordering', 'routed-capacity']) {
      const routed = readFileSync(join(root, 'packages/durable/test', file + '.test.js'), 'utf8')
        .replace('../dist/postgres/index.js', 'event-driven-design-durable/postgres')
        .replace('../dist/index.js', 'event-driven-design-durable');
      writeFileSync(join(fixture, file + '.test.mjs'), routed);
    }
    for (const file of ['step-profile.mjs', 'step-worker.mjs', 'lease-worker.mjs', 'external-worker.mjs', 'routing-worker.mjs', 'join-worker.mjs', 'wait-worker.mjs', 'contention.mjs', 'routed-case.mjs', 'routed-http.mjs', 'routed-worker.mjs']) {
      const contents = readFileSync(join(root, 'packages/durable/test/fixtures', file), 'utf8')
        .replaceAll('../../dist/index.js', 'event-driven-design-durable')
        .replace('../../dist/postgres/index.js', 'event-driven-design-durable/postgres');
      writeFileSync(join(fixture, 'fixtures', file), contents);
    }
    assert.match(run(process.execPath, ['--test', '--test-reporter=tap', 'postgres.test.mjs', 'steps.test.mjs', 'leases.test.mjs', 'operations.test.mjs', 'reconciliation.test.mjs', 'timing.test.mjs', 'routing.test.mjs', 'joins.test.mjs', 'signals.test.mjs', 'progress.test.mjs', 'routed-external.test.mjs', 'native-commands.test.mjs', 'routed-process.test.mjs', 'routed-reconciliation.test.mjs', 'routed-ordering.test.mjs', 'routed-capacity.test.mjs']), /^# pass 125$/m);
  }
  console.log('Installed durable profile, passive model, and TypeScript declarations passed.');
} finally { dispose(); }
