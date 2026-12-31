const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {fixture} = require('./equipment-evidence-fixtures.cjs');
const {equipment} = require('./equipment-paths.cjs');
const cli = path.join(equipment, 'cli/summarize-evidence.mjs');

function run(f, args) {
  return spawnSync(process.execPath, [cli, ...args], {cwd: f.root,
    env: {PATH: path.dirname(process.execPath), ...(process.env.NODE_V8_COVERAGE ?
      {NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE} : {})}, encoding: 'utf8', timeout: 10000});
}

test('offline CLI text/JSON contain the same facts with no PG/Docker configuration', async () => {
  const f = await fixture(); f.add('runtime-result'); f.add('runtime-closeout'); f.write();
  const json = run(f, ['--root', f.root, f.inventory, '--json']);
  const text = run(f, ['--root', f.root, f.inventory]);
  assert.equal(json.status, 0, json.stderr); assert.equal(text.status, 0, text.stderr);
  const summary = JSON.parse(json.stdout);
  assert.equal(text.stdout, f.renderText(summary));
  assert.deepEqual(summary, f.summarizeEvidence({roots: [f.root], inventory: f.inventory}));
});

test('CLI usage errors refuse output paths/collisions without modifying sources', async () => {
  const f = await fixture(); f.add('runtime-result'); f.write();
  const bytes = fs.readFileSync(f.inventory);
  for (const args of [[], ['--root'], ['--bad'], [f.inventory, f.inventory],
    ['--root', f.root, f.inventory, '--output', f.inventory]]) {
    const result = run(f, [...args, '--json']); assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stdout).issues[0].code, 'USAGE_INVALID');
  }
  assert.deepEqual(fs.readFileSync(f.inventory), bytes);
  const missing = run(f, ['--root', f.root, path.join(f.root, 'absent.json'), '--json']);
  assert.equal(missing.status, 2); assert.equal(JSON.parse(missing.stdout).exit, 2);
  assert(run(f, []).stdout.includes('USAGE_INVALID -'));
});

test('formatter makes no mutation, command/process dispatch, network or service access', async () => {
  const f = await fixture(); f.add('fixture'); f.add('provider-binding'); f.add('runtime-binding'); f.write();
  const originalFiles = [f.inventory, ...f.inputs.map(i => i.file)].map(file => ({file, bytes: fs.readFileSync(file), mode: fs.statSync(file).mode}));
  const targets = [[fs, ['writeFileSync', 'appendFileSync', 'unlinkSync', 'renameSync', 'mkdirSync']],
    [require('node:child_process'), ['spawn', 'spawnSync', 'exec', 'execFile', 'execFileSync', 'execSync', 'fork']],
    [require('node:net'), ['connect', 'createConnection', 'createServer']],
    [require('node:http'), ['request', 'get', 'createServer']], [globalThis, ['fetch']]];
  const restored = [];
  for (const [owner, keys] of targets) for (const key of keys) {
    const original = owner[key]; restored.push(() => { owner[key] = original; });
    owner[key] = () => { throw new Error('FORBIDDEN_SIDE_EFFECT'); };
  }
  let result;
  try { result = f.summarizeEvidence({roots: [f.root], inventory: f.inventory}); }
  finally { for (const restore of restored.reverse()) restore(); }
  assert.equal(result.exit, 0);
  for (const original of originalFiles) {
    assert.deepEqual(fs.readFileSync(original.file), original.bytes);
    assert.equal(fs.statSync(original.file).mode, original.mode);
  }
  const directory = path.join(equipment, 'adoption/evidence');
  for (const file of fs.readdirSync(directory)) {
    const source = fs.readFileSync(path.join(directory, file), 'utf8');
    assert(!/from ['"](?:.*(?:host|provider)\/|pg|node:(?:child_process|http|https|net))/.test(source));
    assert(!source.includes('import('));
  }
});
