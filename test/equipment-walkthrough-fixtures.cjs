const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {equipment} = require('./equipment-paths.cjs');

function walkthroughCode(text) {
  const block = /^```js\r?\n([\s\S]*?)\r?\n```/m.exec(text);
  assert(block, 'Missing shipped JavaScript block');
  return block[1].replace(/\r\n/g, '\n') + '\n';
}

/** Fresh synthetic files and mocked I/O only; this manifest grants no runtime authority. */
function preflightFixture(mode) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(
    process.env.ND_PREFLIGHT_TEST_ROOT ?? os.tmpdir(), 'nd-preflight-')));
  const session = path.join(root, 'session');
  fs.mkdirSync(session, {mode: 0o700});
  for (const name of ['bundle', 'evidence']) fs.mkdirSync(path.join(session, name));
  const manifest = path.join(session, 'fixture.json'), id = '1234567890abcdef12345678';
  const m = {format: 'nodedispatcher-t7-fixture-v1', id, manifest, session,
    consumer: root, container: 'a'.repeat(64), name: 'nd-t7-' + id,
    volume: 'nd-t7-' + id + '-pg', dockerEndpoint: 'unix:///owned/test-only.sock',
    database: 'nd_preflight_test', port: 12345, runtimeAuthorized: mode !== 'unauthorized',
    authorization: 'Synthetic isolated preflight test only; no runtime authority', state: 'ready'};
  fs.writeFileSync(path.join(root, 'package.json'), '{}', {flag: 'wx'});
  fs.mkdirSync(path.join(root, 'node_modules/pg'), {recursive: true});
  fs.writeFileSync(path.join(root, 'node_modules/pg/index.js'),
    'exports.Pool=class {constructor(){throw new Error("DATABASE_BOUNDARY_MUST_NOT_BE_REACHED")}};', {flag: 'wx'});
  const copied = path.join(session, 'walkthrough.mjs');
  fs.writeFileSync(copied, walkthroughCode(fs.readFileSync(path.join(equipment, 'adoption/WALKTHROUGH.md'), 'utf8')), {flag: 'wx'});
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
  fs.writeFileSync(manifest, JSON.stringify(m), {flag: 'wx'});
  if (mode === 'not-running') info.State.Running = false;
  if (mode === 'host-bind') info.HostConfig.Binds = ['/unowned:/data'];
  if (mode === 'wrong-mount') info.Mounts[0].Destination = '/wrong';
  if (mode === 'foreign') info.Config.Labels['nodedispatcher.t7.owner'] = 'foreign';
  if (mode === 'public-port') info.NetworkSettings.Ports['5432/tcp'][0].HostIp = '0.0.0.0';
  const volume = {Labels: {...labels}};
  if (mode === 'foreign-volume') volume.Labels['nodedispatcher.t7.owner'] = 'foreign';
  if (mode === 'used') fs.writeFileSync(path.join(session, 'evidence/runtime-result.json'), 'retained-original', {flag: 'wx'});
  const config = path.join(root, 'offline-io.json');
  fs.writeFileSync(config, JSON.stringify({root, session, mode, info, volume}), {flag: 'wx'});
  const preload = path.join(root, 'offline-preload.cjs');
  fs.copyFileSync(path.join(__dirname, 'equipment-preflight-preload.cjs'), preload, fs.constants.COPYFILE_EXCL);
  const records = name => {
    const file = path.join(root, name);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse) : [];
  };
  return {root, session, copied, preload, env: {PATH: root, HOME: root, ND_PACKAGE: equipment,
    ND_SESSION: session, ND_FIXTURE: mode === 'missing-fixture' ? path.join(session, 'absent.json') : manifest,
    ND_PREFLIGHT_OFFLINE_CONFIG: config}, calls: () => records('docker-calls.jsonl'), io: () => records('io-calls.jsonl')};
}

module.exports = {walkthroughCode, preflightFixture};
