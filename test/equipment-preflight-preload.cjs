// Loaded only in the fresh synthetic preflight child; never calls Docker or a shell.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const child = require('node:child_process');
const {syncBuiltinESMExports} = require('node:module');
const config = JSON.parse(fs.readFileSync(process.env.ND_PREFLIGHT_OFFLINE_CONFIG, 'utf8'));
const fd = fs.openSync(path.join(config.root, 'io-calls.jsonl'), 'a', 0o600);
const log = value => fs.writeSync(fd, JSON.stringify(value) + '\n');
const denied = () => { const error = new Error('SYNTHETIC_STORAGE_UNAVAILABLE'); error.code = 'EACCES'; throw error; };
const open = fs.openSync, mkdtemp = fs.mkdtempSync, chmod = fs.chmodSync;
fs.mkdtempSync = (prefix, ...args) => {
  if (config.mode === 'attempt-storage' && prefix === path.join(config.session, 'preflight-')) denied();
  return mkdtemp(prefix, ...args);
};
fs.chmodSync = (file, mode) => { log({operation: 'chmod', file, mode}); return chmod(file, mode); };
fs.openSync = (file, flags, mode) => {
  log({operation: 'open', file, flags, mode});
  if (flags === 'wx' && ((config.mode === 'intent-storage' && file === path.join(config.session, 'evidence/runtime-intent.json')) ||
      (config.mode === 'entry-storage' && path.basename(file) === 'runtime-entry.json') ||
      (config.mode === 'result-storage' && path.basename(file) === 'result.json'))) denied();
  return open(file, flags, mode);
};
child.execFileSync = (command, args, options) => {
  assert.equal(command, 'docker');
  assert.deepEqual(args, args[0] === 'volume' ? ['volume', 'inspect', 'nd-t7-1234567890abcdef12345678-pg'] : ['inspect', 'a'.repeat(64)]);
  assert.deepEqual(options.env, {PATH: config.root, HOME: config.root, DOCKER_HOST: 'unix:///owned/test-only.sock'});
  fs.appendFileSync(path.join(config.root, 'docker-calls.jsonl'), JSON.stringify(args) + '\n');
  if (['denied', 'result-storage'].includes(config.mode)) {
    const error = new Error('SIMULATED_SECRET_DO_NOT_RETAIN'); error.status = 13; throw error;
  }
  return Buffer.from(JSON.stringify([args[0] === 'volume' ? config.volume : config.info]));
};
syncBuiltinESMExports();
process.on('exit', () => fs.closeSync(fd));
