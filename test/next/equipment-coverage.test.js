const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { reserveCapture } = require('./equipment-coverage/capture.cjs');

test('T6 capture refuses collisions, links and escapes; retains failure evidence once', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nd-t6-capture-'));
  const existing = path.join(root, 'browser-existing.json');
  fs.writeFileSync(existing, 'protected witness', { flag: 'wx' });
  assert.throws(() => reserveCapture(root, existing), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(existing, 'utf8'), 'protected witness');
  const link = path.join(root, 'browser-link.json'); fs.symlinkSync(existing, link);
  assert.throws(() => reserveCapture(root, link), { code: 'EEXIST' });
  assert.throws(() => reserveCapture(root, path.join(path.dirname(root), 'browser-outside.json')), /owned directory/);
  const first = reserveCapture(root), second = reserveCapture(root);
  assert.notEqual(first.path, second.path);
  first.finish([{ url: 'file:///synthetic.js', functions: [] }], 'failed', Error('planned assertion failure'));
  second.finish([], 'passed');
  assert.equal(JSON.parse(fs.readFileSync(first.path)).outcome, 'failed');
  assert.equal(JSON.parse(fs.readFileSync(first.path)).failure.message, 'planned assertion failure');
  assert(fs.existsSync(first.path + '.reservation'));
  assert.throws(() => first.finish([], 'passed'), /already finalized/);
  assert.equal(fs.readFileSync(existing, 'utf8'), 'protected witness');
});
