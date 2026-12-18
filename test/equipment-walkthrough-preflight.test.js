const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const equipment = path.resolve('examples/durable/equipment');
const helper = path.join(equipment, 'adoption/walkthrough-preflight.mjs');
const script = fs.readFileSync(path.join(equipment, 'adoption/WALKTHROUGH.md'), 'utf8')
  .split('```js\n')[1].split('\n```')[0] + '\n';

function fixture(mode) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(
    process.env.ND_PREFLIGHT_TEST_ROOT ?? os.tmpdir(), 'nd-preflight-')));
  const session = path.join(root, 'session');
  fs.mkdirSync(session, {mode: 0o700});
  for (const name of ['bundle', 'evidence']) fs.mkdirSync(path.join(session, name));
  const manifest = path.join(session, 'fixture.json');
  const id = '1234567890abcdef12345678';
  const m = {format: 'nodedispatcher-t7-fixture-v1', id, manifest, session,
    consumer: root, container: 'a'.repeat(64), name: 'nd-t7-' + id,
    volume: 'nd-t7-' + id + '-pg', dockerEndpoint: 'unix:///owned/test-only.sock',
    database: 'nd_preflight_test', port: 12345, runtimeAuthorized: mode !== 'unauthorized',
    authorization: 'Synthetic isolated preflight test only; no runtime authority', state: 'ready'};
  fs.writeFileSync(manifest, JSON.stringify(m));
  fs.writeFileSync(path.join(root, 'package.json'), '{}');
  fs.mkdirSync(path.join(root, 'node_modules/pg'), {recursive: true});
  fs.writeFileSync(path.join(root, 'node_modules/pg/index.js'),
    'exports.Pool=class {constructor(){throw new Error("DATABASE_BOUNDARY_MUST_NOT_BE_REACHED")}};');
  const copied = path.join(session, 'walkthrough.mjs');
  fs.writeFileSync(copied, script);
  const labels = {'nodedispatcher.t7.owner': id, 'nodedispatcher.t7.manifest': manifest};
  const info = {Id: m.container, Name: '/' + m.name, State: {Running: true},
    Config: {Labels: {...labels}}, HostConfig: {Binds: []},
    Mounts: [{Type: 'volume', Name: m.volume, Destination: '/var/lib/postgresql'}],
    NetworkSettings: {Ports: {'5432/tcp': [{HostIp: '127.0.0.1', HostPort: '12345'}]}}};
  if (mode === 'bad-format') m.format = 'wrong';
  if (mode === 'not-ready') m.state = 'stopped';
  if (mode === 'blank-authority') m.authorization = ' ';
  if (mode === 'bad-identity') m.id = 'wrong';
  if (mode === 'bad-database') m.database = 'foreign/database';
  if (mode === 'bad-port') m.port = 0;
  fs.writeFileSync(manifest, JSON.stringify(m));
  if (mode === 'not-running') info.State.Running = false;
  if (mode === 'host-bind') info.HostConfig.Binds = ['/unowned:/data'];
  if (mode === 'wrong-mount') info.Mounts[0].Destination = '/wrong';
  if (mode === 'foreign') info.Config.Labels['nodedispatcher.t7.owner'] = 'foreign';
  if (mode === 'public-port') info.NetworkSettings.Ports['5432/tcp'][0].HostIp = '0.0.0.0';
  const volume = {Labels: {...labels}};
  if (mode === 'foreign-volume') volume.Labels['nodedispatcher.t7.owner'] = 'foreign';
  const docker = path.join(root, 'docker');
  fs.writeFileSync(docker, `#!${process.execPath}\n` +
    `const fs=require('node:fs');const args=process.argv.slice(2);\n` +
    `fs.appendFileSync(${JSON.stringify(path.join(root, 'docker-calls.jsonl'))},JSON.stringify(args)+'\\n');\n` +
    (mode === 'denied' || mode === 'result-storage'
      ? `${mode === 'result-storage' ? `for(const n of fs.readdirSync(${JSON.stringify(session)}))if(n.startsWith('preflight-'))fs.chmodSync(${JSON.stringify(session)}+'/'+n,0o500);` : ''}process.stderr.write('SIMULATED_SECRET_DO_NOT_RETAIN');process.exit(13);\n`
      : `if(args[0]==='volume'){${mode === 'intent-storage' ? `fs.chmodSync(${JSON.stringify(path.join(session, 'evidence'))},0o500);` : ''}}
process.stdout.write(JSON.stringify([args[0]==='volume'?${JSON.stringify(volume)}:${JSON.stringify(info)}]));\n`));
  fs.chmodSync(docker, 0o700);
  if (mode === 'used') fs.writeFileSync(path.join(session, 'evidence/runtime-result.json'), 'retained-original');
  if (mode === 'missing-fixture') m.manifest = path.join(session, 'absent.json');
  if (mode === 'attempt-storage') fs.chmodSync(session, 0o500);
  return {root, session, copied, manifest: m.manifest, env: {
    PATH: root, HOME: root, ND_PACKAGE: equipment, ND_SESSION: session,
    ND_FIXTURE: m.manifest}, calls() {
    const p = path.join(root, 'docker-calls.jsonl');
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').map(JSON.parse) : [];
  }};
}
function run(f, code) {
  return spawnSync(process.execPath, code ? ['--input-type=module', '-e', code] : [f.copied],
    {cwd: f.root, env: {...f.env, ...(process.env.NODE_V8_COVERAGE ?
      {NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE} : {})}, encoding: 'utf8', timeout: 10000});
}
function attempts(f) {
  return fs.readdirSync(f.session).filter(n => n.startsWith('preflight-')).map(n => path.join(f.session, n));
}
function result(f) {
  const dirs = attempts(f); assert.equal(dirs.length, 1);
  return JSON.parse(fs.readFileSync(path.join(dirs[0], 'result.json'), 'utf8'));
}
for (const [mode, expectedCalls] of [['denied', 1], ['unauthorized', 0], ['missing-fixture', 0],
  ['foreign', 1], ['public-port', 2], ['used', 0], ['intent-storage', 2],
  ['bad-format', 0], ['not-ready', 0], ['blank-authority', 0], ['bad-identity', 0],
  ['bad-database', 0], ['bad-port', 0], ['not-running', 1], ['host-bind', 1],
  ['wrong-mount', 1], ['foreign-volume', 2]]) {
  test(`copied walkthrough stops safely for ${mode}`, () => {
    const f = fixture(mode), p = run(f);
    assert.notEqual(p.status, 0); assert.equal(p.error, undefined);
    const r = result(f);
    assert.equal(fs.statSync(attempts(f)[0]).mode & 0o777, 0o700);
    assert.equal(fs.statSync(path.join(attempts(f)[0], 'result.json')).mode & 0o777, 0o600);
    if (mode === 'denied') assert.equal(r.commandExit, 13);
    assert.equal(r.ok, false); assert.equal(r.exit, 1); assert.equal(r.runtimeReached, false);
    assert.equal(f.calls().length, expectedCalls);
    assert(!p.stderr.includes('SIMULATED_SECRET_DO_NOT_RETAIN'));
    assert(!JSON.stringify(r).includes('SIMULATED_SECRET_DO_NOT_RETAIN'));
    for (const name of ['runtime-entry.json', 'runtime-reached.json'])
      assert(!fs.existsSync(path.join(attempts(f)[0], name)));
    assert(!fs.existsSync(path.join(f.session, 'evidence/provider.jsonl')));
    if (mode === 'used') assert.equal(fs.readFileSync(path.join(f.session, 'evidence/runtime-result.json'), 'utf8'), 'retained-original');
  });
}
test('attempt receipt storage failure prevents any Docker access', () => {
  const f = fixture('attempt-storage'), p = run(f);
  assert.notEqual(p.status, 0); assert.equal(f.calls().length, 0);
  assert.equal(attempts(f).length, 0);
});
test('new attempts retain earlier failure receipts unchanged', () => {
  const f = fixture('denied'); run(f);
  const first = path.join(attempts(f)[0], 'result.json'), bytes = fs.readFileSync(first);
  run(f); assert.equal(attempts(f).length, 2); assert.deepEqual(fs.readFileSync(first), bytes);
});
test('successful preflight retains intent and gates the database entry', () => {
  const f = fixture('normal');
  const p = run(f, `import {prepareWalkthrough} from ${JSON.stringify(pathToFileURL(helper).href)};
const c=prepareWalkthrough();c.enterRuntime();c.runtimeReached();`);
  assert.equal(p.status, 0, p.stderr);
  const r = result(f); assert.equal(r.ok, true); assert.equal(r.exit, 0);
  assert.equal(r.ownershipChecked, true); assert.equal(r.runtimeReached, false);
  assert(fs.existsSync(path.join(f.session, 'evidence/runtime-intent.json')));
  for (const name of ['runtime-entry.json', 'runtime-reached.json'])
    assert(fs.existsSync(path.join(attempts(f)[0], name)));
  assert.equal(f.calls().length, 2);
});
test('entry receipt storage failure prevents the next database action', () => {
  const f = fixture('normal');
  const p = run(f, `import fs from 'node:fs';
import {prepareWalkthrough} from ${JSON.stringify(pathToFileURL(helper).href)};
const c=prepareWalkthrough();fs.chmodSync(c.attemptDirectory,0o500);
c.enterRuntime();fs.writeFileSync('database-action-must-not-run','bad');`);
  assert.notEqual(p.status, 0); assert.equal(f.calls().length, 2);
  assert(!fs.existsSync(path.join(f.root, 'database-action-must-not-run')));
});

test('failure receipt storage failure retains earlier stages and stops', () => {
  const f = fixture('result-storage'), p = run(f);
  assert.notEqual(p.status, 0); assert.equal(f.calls().length, 1);
  const a = attempts(f); assert.equal(a.length, 1);
  assert(fs.existsSync(path.join(a[0], 'started.json')));
  assert(!fs.existsSync(path.join(a[0], 'result.json')));
  assert(!fs.existsSync(path.join(f.session, 'evidence/runtime-intent.json')));
  assert(!p.stderr.includes('SIMULATED_SECRET_DO_NOT_RETAIN'));
});
