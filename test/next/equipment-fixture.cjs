const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, writeFileSync, existsSync, readFileSync, realpathSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { tmpdir } = require('node:os');
const cli = resolve('examples/durable/equipment/environment/cli.mjs');

// No resource is provisioned by these refusal tests. Docker is a tripwire.
for (const [name, args, prepare, expected] of [
  ['missing explicit manifest', ['status'], () => {}, 'EXPLICIT_MANIFEST_REQUIRED'],
  ['relative manifest', ['setup', '--manifest', 'relative.json'], () => {}, 'EXPLICIT_MANIFEST_REQUIRED'],
  ['cleanup is default deny', ['cleanup', '--manifest', 'MANIFEST'], () => {}, 'COMMAND_REFUSED'],
  ['unknown manifest', ['stop', '--manifest', 'MANIFEST'], () => {}, 'MANIFEST_UNAVAILABLE'],
  ['existing setup receipt', ['setup', '--manifest', 'MANIFEST'], p => writeFileSync(p, '{}'), 'MANIFEST_EXISTS'],
  ['forged custody', ['restore', '--manifest', 'MANIFEST'], p => writeFileSync(p, '{}'), 'MANIFEST_INVALID'],
]) test(name, () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'equipment-refusal-')));
  const manifest = join(root, 'manifest.json'), audit = join(root, 'docker-called');
  writeFileSync(join(root, 'docker'), '#!/bin/sh\ntouch "' + audit + '"\nexit 99\n', { mode: 0o700 });
  prepare(manifest);
  const before = existsSync(manifest) ? readFileSync(manifest, 'utf8') : null;
  const result = spawnSync(process.execPath, [cli, ...args.map(a => a === 'MANIFEST' ? manifest : a)],
    { encoding: 'utf8', env: { ...process.env, PATH: root + ':' + process.env.PATH } });
  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp(expected));
  assert.equal(existsSync(audit), false, 'refusal must precede Docker/resource mutation');
  assert.equal(existsSync(manifest) ? readFileSync(manifest, 'utf8') : null, before);
});

test('manifest identity, path and ownership checks refuse mismatches', async () => {
  const fs = require('node:fs');
  const { pathToFileURL } = require('node:url');
  const { load, manifestPath, save, journal, owned } = await import(pathToFileURL(resolve('examples/durable/equipment/environment/custody.mjs')));
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'equipment-ownership-')));
  const path = join(root, 'manifest.json'), id = 'a'.repeat(24), resources = join(root, 'resources-' + id);
  fs.mkdirSync(resources);
  const m = { format: 'equipment-environment-v1', id, manifest: path, name: 'nd-t0-' + id,
    database: 'equipment_' + id, resources, snapshots: [], restores: [], container: 'b'.repeat(64) };
  fs.writeFileSync(path, JSON.stringify(m));
  assert.deepEqual(load(path), m);
  assert.equal(manifestPath(path), path);
  for (const [key, value] of [['format', 'other'], ['id', 'bad'], ['name', 'other'], ['database', 'postgres'],
    ['resources', root], ['snapshots', null], ['restores', null], ['manifest', path + '-other']]) {
    fs.writeFileSync(path, JSON.stringify({ ...m, [key]: value }));
    assert.throws(() => load(path), /MANIFEST_INVALID/, key);
  }
  fs.writeFileSync(path, JSON.stringify(m));
  const alias = join(root, 'alias.json'); fs.symlinkSync(path, alias);
  assert.throws(() => manifestPath(alias), /MANIFEST_PATH_REFUSED/);
  save(m); assert.deepEqual(load(path), m);
  journal(m, 'test-reservation'); assert.match(fs.readFileSync(join(resources, 'events.jsonl'), 'utf8'), /test-reservation/);
  assert.throws(() => owned({ ...m, container: 'invalid' }), /RESOURCE_ID_UNAVAILABLE/);
  // Docker is replaced only for ownership refusals, never for live restore proof.
  const binary = join(root, 'docker'), oldPath = process.env.PATH;
  const info = { Id: m.container, Name: '/' + m.name, Config: { Labels: {
    'nodedispatcher.t0.owner': id, 'nodedispatcher.t0.manifest': path } } };
  const reply = value => fs.writeFileSync(binary, '#!/bin/sh\nprintf %s ' + JSON.stringify(JSON.stringify([value])) + '\n', { mode: 0o700 });
  process.env.PATH = root + ':' + oldPath;
  try {
    reply(info); assert.equal(owned(m).Id, m.container);
    reply({ ...info, Name: '/someone-else' }); assert.throws(() => owned(m), /RESOURCE_NOT_OWNED/);
    reply({ ...info, Config: { Labels: {} } }); assert.throws(() => owned(m), /RESOURCE_NOT_OWNED/);
    fs.writeFileSync(binary, '#!/bin/sh\nexit 3\n', { mode: 0o700 });
    assert.throws(() => owned(m), /DOCKER_COMMAND_FAILED/);
  } finally { process.env.PATH = oldPath; }
});

test('remaining custody rejection and interrupted-create recovery guards', async () => {
  const fs = require('node:fs'), { pathToFileURL } = require('node:url');
  const c = await import(pathToFileURL(resolve('examples/durable/equipment/environment/custody.mjs')));
  const root = fs.realpathSync(mkdtempSync(join(tmpdir(), 'equipment-guards-'))), id = 'c'.repeat(24);
  const resources = join(root, 'resources-' + id), manifest = join(root, 'manifest.json'); fs.mkdirSync(resources);
  const m = { format: 'equipment-environment-v1', id, resources, manifest, name: 'nd-t0-' + id,
    database: 'equipment_' + id, container: null, snapshots: [], restores: [] };
  fs.writeFileSync(manifest, JSON.stringify(m));
  assert.throws(() => c.owned({ ...m, container: undefined }), /RESOURCE_ID_UNAVAILABLE/);
  assert.throws(() => c.sql(m, 'postgres', 'SELECT 1'), /DATABASE_NOT_OWNED/);
  fs.renameSync(resources, resources + '-real'); fs.symlinkSync(resources + '-real', resources);
  assert.throws(() => c.load(manifest), /MANIFEST_INVALID/);
  fs.unlinkSync(resources); fs.renameSync(resources + '-real', resources);
  const oldPath = process.env.PATH;
  const info = { Id: 'd'.repeat(64), Name: '/' + m.name, Config: { Labels: {
    'nodedispatcher.t0.owner': id, 'nodedispatcher.t0.manifest': manifest } } };
  fs.writeFileSync(join(root, 'docker'), '#!/bin/sh\nprintf %s ' + JSON.stringify(JSON.stringify([info])) + '\n', { mode: 0o700 });
  process.env.PATH = root;
  try {
    assert.equal(c.owned(m).Id, info.Id); assert.equal(c.load(manifest).container, info.Id);
    fs.unlinkSync(join(root, 'docker'));
    assert.throws(() => c.owned(m), /DOCKER_COMMAND_FAILED/);
  } finally { process.env.PATH = oldPath; }
});
