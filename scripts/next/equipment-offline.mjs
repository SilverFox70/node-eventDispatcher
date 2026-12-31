import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {command} from './process.mjs';

export const equipmentOfflineTests = [
  'equipment-walkthrough-preflight', 'equipment-walkthrough-confirmation',
  'equipment-evidence-inputs', 'equipment-evidence-projection',
  'equipment-evidence-relations', 'equipment-evidence-cli', 'equipment-evidence-integration'
];

/** Add real offline V8 captures for the copied modules to the unchanged Next gate. */
export async function runEquipmentOfflineTests(root, app, evidence) {
  const attempt = mkdtempSync(join(evidence, 'equipment-offline-'));
  const fixtures = join(attempt, 'fixtures');
  mkdirSync(fixtures);
  const tests = equipmentOfflineTests.map(name => join(root, 'test', name + '.test.js'));
  const result = await command(process.execPath, ['--test', ...tests], {
    cwd: root,
    env: {FBP_NEXT_APP: app, NODE_V8_COVERAGE: join(evidence, 'v8-test'),
      ND_PREFLIGHT_TEST_ROOT: fixtures, ND_CONFIRMATION_TEST_ROOT: fixtures,
      ND_EVIDENCE_TEST_ROOT: fixtures},
    log: join(attempt, 'tests.log')
  });
  writeFileSync(join(attempt, 'result.json'), JSON.stringify({code: result.code,
    signal: result.signal, app, tests}) + '\n', {flag: 'wx', mode: 0o600});
  assert.equal(result.code, 0, 'Offline equipment tests failed; retain ' + attempt);
  return attempt;
}
