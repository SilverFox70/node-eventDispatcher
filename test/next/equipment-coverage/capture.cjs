const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');

/** Reserve once before browser work. Existing files and links are never replaced. */
function reserveCapture(directory, override) {
  directory = fs.realpathSync(directory);
  const target = override ?? path.join(directory, 'browser-hook-' + randomUUID() + '.json');
  assert(path.isAbsolute(target), 'Capture path must be absolute');
  assert.equal(fs.realpathSync(path.dirname(target)), directory, 'Capture must remain in its owned directory');
  assert(/^browser-.*\.json$/.test(path.basename(target)), 'Capture needs the coverage-owner filename prefix');
  const fd = fs.openSync(target, 'wx', 0o600);
  try {
    fs.writeFileSync(target + '.reservation', JSON.stringify({ capture: target, state: 'reserved', pid: process.pid }) + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) { fs.closeSync(fd); throw error; }
  let finished = false;
  return {
    path: target,
    finish(result, outcome, error) {
      assert(!finished, 'Capture already finalized');
      finished = true;
      try {
        fs.writeFileSync(fd, JSON.stringify({ result, outcome, ...(error ? { failure: { name: error.name, message: String(error.message).slice(0, 1000) } } : {}) }));
        fs.fsyncSync(fd);
      } finally { fs.closeSync(fd); }
    },
  };
}
module.exports = { reserveCapture };
