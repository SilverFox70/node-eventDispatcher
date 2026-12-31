const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {equipment} = require('./equipment-paths.cjs');
const helper = path.join(equipment, 'adoption/walkthrough-preflight.mjs');
const {walkthroughCode, preflightFixture: fixture} = require('./equipment-walkthrough-fixtures.cjs');

function run(f, code) {
  return spawnSync(process.execPath, ['--import', pathToFileURL(f.preload).href, ...(code ? ['--input-type=module', '-e', code] : [f.copied])],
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
    assert(f.io().some(call => call.operation === 'chmod' && call.file === attempts(f)[0] && call.mode === 0o700));
    assert(f.io().some(call => call.operation === 'open' && call.file === path.join(attempts(f)[0], 'result.json') && call.flags === 'wx' && call.mode === 0o600));
    if (process.platform !== 'win32') {
      assert.equal(fs.statSync(attempts(f)[0]).mode & 0o777, 0o700);
      assert.equal(fs.statSync(path.join(attempts(f)[0], 'result.json')).mode & 0o777, 0o600);
    }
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
  const f = fixture('entry-storage');
  const p = run(f, `import fs from 'node:fs';
import {prepareWalkthrough} from ${JSON.stringify(pathToFileURL(helper).href)};
const c=prepareWalkthrough();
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

test('shipped JavaScript extraction preserves commands across LF and CRLF without a silent empty block', () => {
  const text = fs.readFileSync(path.join(equipment, 'adoption/WALKTHROUGH.md'), 'utf8');
  const lf = text.replace(/\r\n/g, '\n'), crlf = lf.replace(/\n/g, '\r\n');
  const code = walkthroughCode(lf);
  assert.equal(walkthroughCode(crlf), code);
  assert(code.startsWith("import assert from 'node:assert/strict';\n"));
  assert(code.includes('const preflight=prepareWalkthrough();'));
  assert.throws(() => walkthroughCode('```sh\nnode unrelated\n```'), /Missing shipped JavaScript block/);
});
