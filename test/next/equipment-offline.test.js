const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const repository = path.resolve(__dirname, '../..');
const sources = ['adoption/walkthrough-preflight.mjs', 'adoption/walkthrough-confirmation.mjs',
  ...['inputs', 'roles', 'projection', 'relations', 'summary', 'render'].map(name => 'adoption/evidence/' + name + '.mjs'),
  'cli/summarize-evidence.mjs'];

function fixture() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(
    process.env.FBP_EQUIPMENT_OFFLINE_TEST_ROOT ?? os.tmpdir(), 'nd-next-equipment-offline-')));
  const app = path.join(root, 'app'), evidence = path.join(root, 'evidence');
  for (const directory of ['app', 'lib', 'node_modules/event-driven-design-editor/src']) {
    fs.mkdirSync(path.join(app, directory), {recursive: true});
  }
  for (const directory of ['v8-server', 'v8-test']) fs.mkdirSync(path.join(evidence, directory), {recursive: true});
  for (const file of [...sources, 'adoption/WALKTHROUGH.md']) {
    const target = path.join(app, 'lib/equipment-source', file);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.copyFileSync(path.join(repository, 'examples/durable/equipment', file), target, fs.constants.COPYFILE_EXCL);
  }
  return {root, app, evidence};
}

test('offline suites cover the actual copied Next sources; unchanged gate still refuses unexecuted sources', async () => {
  const f = fixture();
  const {runEquipmentOfflineTests} = await import('../../scripts/next/equipment-offline.mjs');
  const {measureFixture} = await import('../../scripts/next/coverage.mjs');
  const {copyCaptures} = await import('../../scripts/next/capture-files.mjs');
  const attempt = await runEquipmentOfflineTests(repository, f.app, f.evidence);
  assert.equal(JSON.parse(fs.readFileSync(path.join(attempt, 'result.json'))).code, 0);
  assert.match(fs.readFileSync(path.join(attempt, 'tests.log'), 'utf8'), /(?:pass 75|# pass 75)/);
  await measureFixture(f.app, f.evidence);
  const reportFile = path.join(f.evidence, 'fixture-coverage.json'), positive = fs.readFileSync(reportFile);
  const report = JSON.parse(positive);
  assert.equal(Object.keys(report).length, sources.length);
  for (const file of sources) assert(report[path.join(f.app, 'lib/equipment-source', file)], file);
  const contributions = JSON.parse(fs.readFileSync(path.join(f.evidence, 'fixture-contributions.json')));
  for (const file of sources) {
    const target = path.join(f.app, 'lib/equipment-source', file);
    assert(contributions.some(item => item.source === target && item.script === target), file);
  }
  const negative = path.join(f.root, 'negative'); fs.mkdirSync(negative);
  copyCaptures(f.evidence, negative);
  fs.writeFileSync(path.join(f.app, 'lib/equipment-source/adoption/unexecuted-canary.mjs'),
    'export function untouched() { return 1; }\n', {flag: 'wx'});
  fs.writeFileSync(path.join(f.app, 'lib/unexecuted-canary.ts'),
    'export function untouched() { return 1; }\n', {flag: 'wx'});
  await assert.rejects(measureFixture(f.app, negative), error => {
    assert.match(error.message, /equipment-source[\\/].*unexecuted-canary.*0%/);
    assert.match(error.message, /lib[\\/]unexecuted-canary\.ts.*0%/);
    return true;
  });
  assert.deepEqual(fs.readFileSync(reportFile), positive, 'Negative report must not replace positive evidence');
});

test('a real offline assertion failure remains nonzero with retained logs and its own attempt', async () => {
  const f = fixture();
  const {runEquipmentOfflineTests, equipmentOfflineTests} = await import('../../scripts/next/equipment-offline.mjs');
  const stub = path.join(f.root, 'assertion-fixture'); fs.mkdirSync(path.join(stub, 'test'), {recursive: true});
  for (const [index, name] of equipmentOfflineTests.entries()) {
    const code = index === 0 ? "require('node:assert/strict').fail('SYNTHETIC_OFFLINE_ASSERTION');" : '';
    fs.writeFileSync(path.join(stub, 'test', name + '.test.js'), code, {flag: 'wx'});
  }
  await assert.rejects(runEquipmentOfflineTests(stub, f.app, f.evidence), /Offline equipment tests failed/);
  const attempts = fs.readdirSync(f.evidence).filter(name => name.startsWith('equipment-offline-'));
  assert.equal(attempts.length, 1);
  const attempt = path.join(f.evidence, attempts[0]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(attempt, 'result.json'))).code, 1);
  assert.match(fs.readFileSync(path.join(attempt, 'tests.log'), 'utf8'), /SYNTHETIC_OFFLINE_ASSERTION/);
});
