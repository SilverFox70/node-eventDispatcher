import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

/** Exclusive, flushed evidence writes; callers must stop if retention fails. */
export function writeJson(file, value) {
  const fd = fs.openSync(file, 'wx', 0o600);
  try {
    fs.writeFileSync(fd, JSON.stringify(value, null, 2) + '\n');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Verify the supplied fixture before any database/provider/worker activity.
 * Attempt receipts describe this invocation only, never previous fixture use.
 * Docker output/errors and inherited application credentials are not retained.
 */
export function prepareWalkthrough() {
  let session, attemptDirectory;
  try {
    session = fs.realpathSync(process.env.ND_SESSION);
    assert(fs.statSync(session).isDirectory());
    attemptDirectory = fs.mkdtempSync(path.join(session, 'preflight-'));
    fs.chmodSync(attemptDirectory, 0o700);
    writeJson(path.join(attemptDirectory, 'started.json'), {
      format: 'nodeflow.equipment-preflight', version: 1,
      stage: 'started', runtimeReached: false,
      limitation: 'This invocation only; not proof of an unused database or retry authority.'
    });
  } catch {
    throw new Error('Cannot retain preflight evidence in the supplied session; runtime was not started. Preserve stderr and ask for the missing prerequisite.');
  }
  let stage = 'inputs', ownershipChecked = false;
  const record = (name, value) => writeJson(path.join(attemptDirectory, name + '.json'), value);
  try {
    const example = fs.realpathSync(process.env.ND_PACKAGE);
    const consumer = fs.realpathSync('.');
    const evidence = path.join(session, 'evidence');
    const bundle = path.join(session, 'bundle');
    for (const directory of [evidence, bundle]) {
      assert.equal(fs.realpathSync(directory), directory);
      assert(fs.statSync(directory).isDirectory());
    }
    stage = 'fixture';
    const manifest = fs.realpathSync(process.env.ND_FIXTURE);
    const m = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    assert.equal(m.format, 'nodedispatcher-t7-fixture-v1');
    assert.equal(m.manifest, manifest);
    assert.equal(path.dirname(manifest), session);
    assert.equal(m.session, session);
    assert.equal(m.consumer, consumer);
    stage = 'authorization';
    assert.equal(m.state, 'ready');
    assert.equal(m.runtimeAuthorized, true);
    assert(typeof m.authorization === 'string' && m.authorization.trim().length > 0);
    stage = 'fixture-identity';
    assert(/^[a-f0-9]{24}$/.test(m.id) && /^[a-f0-9]{64}$/.test(m.container));
    assert.equal(m.name, 'nd-t7-' + m.id);
    assert(typeof m.volume === 'string' && m.volume.length > 0);
    assert(typeof m.dockerEndpoint === 'string' && m.dockerEndpoint.startsWith('unix:///'));
    assert(/^[a-z][a-z0-9_]{0,62}$/.test(m.database));
    assert(Number.isInteger(m.port) && m.port > 0 && m.port <= 65535);
    stage = 'unused-session';
    for (const name of ['runtime-intent.json', 'runtime-result.json', 'runtime-closeout.json',
      'runtime-failure.json', 'provider.jsonl', 'provider-binding.json', 'runtime-binding.json',
      'review-intent.json', 'review-acknowledgment.json']) {
      assert(!fs.existsSync(path.join(evidence, name)));
    }
    const dockerEnv = {PATH: process.env.PATH, HOME: process.env.HOME, DOCKER_HOST: m.dockerEndpoint};
    const inspect = args => JSON.parse(execFileSync('docker', args, {
      env: dockerEnv, stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000
    }))[0];
    const owned = labels => {
      assert.equal(labels['nodedispatcher.t7.owner'], m.id);
      assert.equal(labels['nodedispatcher.t7.manifest'], manifest);
    };
    stage = 'container-access-and-ownership';
    record('container-check-started', {stage, runtimeReached: false, ownershipChecked: false});
    const info = inspect(['inspect', m.container]);
    assert.equal(info.Id, m.container);
    assert.equal(info.Name, '/' + m.name);
    owned(info.Config.Labels);
    assert.equal(info.State.Running, true);
    assert(!info.HostConfig.Binds?.length);
    assert.equal(info.Mounts.length, 1);
    assert.equal(info.Mounts[0].Type, 'volume');
    assert.equal(info.Mounts[0].Name, m.volume);
    assert.equal(info.Mounts[0].Destination, '/var/lib/postgresql');
    stage = 'volume-access-and-ownership';
    record('volume-check-started', {stage, runtimeReached: false, ownershipChecked: false});
    owned(inspect(['volume', 'inspect', m.volume]).Labels);
    stage = 'loopback-binding';
    const ports = info.NetworkSettings.Ports['5432/tcp'];
    assert.equal(ports.length, 1);
    assert.equal(ports[0].HostIp, '127.0.0.1');
    assert.equal(Number(ports[0].HostPort), m.port);
    ownershipChecked = true;
    stage = 'runtime-intent-storage';
    const save = (name, value) => writeJson(path.join(evidence, name + '.json'), value);
    save('runtime-intent', {manifest, operation: 'T7 copied commands', database: m.database, preflightAttempt: attemptDirectory});
    record('result', {format: 'nodeflow.equipment-preflight', version: 1,
      stage: 'passed', ok: true, exit: 0, ownershipChecked, runtimeReached: false,
      limitation: 'Runtime has not started at this checkpoint; consult later entry/reached and closeout evidence.'});
    return {session, example, manifest, m, evidence, bundle, save, attemptDirectory,
      connectionString: 'postgresql://postgres@127.0.0.1:' + m.port + '/' + m.database,
      enterRuntime() {
        record('runtime-entry', {stage: 'database-access-starting', runtimeReached: 'unknown',
          databaseAccessMayHaveStarted: true,
          limitation: 'Written before the first database query; absence of a reached receipt is not proof of no access.'});
      },
      runtimeReached() {
        record('runtime-reached', {stage: 'first-database-query-returned', runtimeReached: true});
      }
    };
  } catch (error) {
    try {
      record('result', {format: 'nodeflow.equipment-preflight', version: 1, stage,
        ok: false, exit: 1, ownershipChecked, runtimeReached: false,
        commandExit: Number.isInteger(error.status) ? error.status : null,
        limitation: 'This invocation stopped before database/provider/worker activity; prior fixture state and retry authority require facilitator verification.'});
    } catch {
      // Started/stage files remain; missing result means incomplete evidence.
    }
    // eslint-disable-next-line preserve-caught-error -- Docker causes may expose credentials; retain only stage/status.
    throw new Error('Walkthrough preflight stopped at ' + stage + '; evidence: ' + attemptDirectory + '. Preserve this attempt and request the missing prerequisite; do not automatically retry.');
  }
}
