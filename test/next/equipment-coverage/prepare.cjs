const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');

/** A per-test root and bundle keep concurrent/repeated proofs independent. */
function prepareHook(app, evidence, values) {
  app = fs.realpathSync(app); evidence = fs.realpathSync(evidence);
  assert.equal(path.dirname(app), path.dirname(evidence), 'App and evidence must have one owned session');
  const root = fs.mkdtempSync(path.join(path.dirname(app), 't6-hook-'));
  fs.mkdirSync(path.join(root, 'harness'));
  fs.symlinkSync(app, path.join(root, 'app'), 'dir');
  const bundle = path.join(app, '.next/static/chunks/t6-hook-' + randomUUID() + '.js');
  const failureEvidence=path.join(root,'failed-captures');fs.mkdirSync(failureEvidence);
  const config = { app, evidence, bundle, failureEvidence };
  fs.writeFileSync(path.join(root, 'hook-fixture.json'), JSON.stringify(config), { flag: 'wx' });
  for (const [key, value] of Object.entries(values)) fs.writeFileSync(path.join(root, key + '.json'), JSON.stringify(value), { flag: 'wx' });
  for (const [source, target] of Object.entries({ 'hook-entry.mjs':'entry.mjs', 'hook-build.cjs':'build.cjs', 'hook-test.cjs':'test.cjs', 'hook-source-loader.cjs':'source-loader.cjs', 'capture.cjs':'capture.cjs' })) {
    fs.copyFileSync(path.join(__dirname, source), path.join(root, 'harness', target), fs.constants.COPYFILE_EXCL);
  }
  return root;
}
function runHook(root, captureOverride) {
  let passed;
  for (const name of ['build','test']) {
    const result = spawnSync(process.execPath, [path.join(root, 'harness', name + '.cjs')], { encoding:'utf8', env:{...process.env, ...(captureOverride ? { FBP_T6_HOOK_CAPTURE:captureOverride } : {})} });
    fs.writeFileSync(path.join(root, name + '.log'), result.stdout + result.stderr, { flag:'wx' });
    assert.equal(result.status, 0, result.stdout + result.stderr);if(name==='test')passed=result;
  }
  const config=JSON.parse(fs.readFileSync(path.join(root,'hook-fixture.json')));
  const reservation=fs.readdirSync(config.evidence).filter(name=>name.endsWith('.reservation')).map(name=>JSON.parse(fs.readFileSync(path.join(config.evidence,name)))).find(value=>value.pid===passed.pid);
  assert(reservation,'Positive raw capture reservation must be retained');
  const before=fs.readFileSync(reservation.capture);
  const execute=(label,extra)=>{
    const result=spawnSync(process.execPath,[path.join(root,'harness/test.cjs')],{encoding:'utf8',env:{...process.env,...extra}});
    fs.writeFileSync(path.join(root,label+'.log'),result.stdout+result.stderr,{flag:'wx'});return result;
  };
  const collision=execute('collision',{FBP_T6_HOOK_CAPTURE:reservation.capture});
  assert.notEqual(collision.status,0);assert.match(collision.stderr,/EEXIST/);assert(fs.readFileSync(reservation.capture).equals(before),'Collision must preserve original bytes');
  const failure=execute('planned-failure',{FBP_T6_HOOK_FAIL:'after-assertions'});
  assert.notEqual(failure.status,0);assert.match(failure.stderr,/Planned failure-capture assertion/);
  const captures=fs.readdirSync(config.failureEvidence).filter(name=>name.endsWith('.json'));assert.equal(captures.length,1);
  const retained=JSON.parse(fs.readFileSync(path.join(config.failureEvidence,captures[0])));assert.equal(retained.outcome,'failed');assert(retained.result.length>0,'Assertion failure must retain real browser coverage');
}
module.exports = { prepareHook, runHook };
