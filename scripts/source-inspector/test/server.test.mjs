import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { URL, fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { setTimeout, clearTimeout } from 'node:timers';
import { createInspectorServer } from '../serve.mjs';
const get = (port, route, method = 'GET') => new Promise((resolve, reject) => {
  const request = http.request({hostname: '127.0.0.1', port, path: route, method}, response => {
    let body = '';response.setEncoding('utf8');response.on('data', chunk => {body += chunk;});
    response.on('end', () => resolve({status: response.statusCode, headers: response.headers, body}));
  });
  request.on('error', reject);request.end();
});
test('preview server serves only the explicit built assets and never arbitrary source paths', {timeout: 20000}, async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'inspector-http-'));
  fs.writeFileSync(path.join(root, 'index.html'), '<h1>Local source preview</h1>');
  fs.writeFileSync(path.join(root, 'graphs.json'), '{"version":1}');
  fs.writeFileSync(path.join(root, 'private.ts'), 'not served');
  const server = createInspectorServer(root);
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const page = await get(port, '/');
    assert.equal(page.status, 200);assert.match(page.body, /Local source preview/);
    assert.equal(page.headers['cache-control'], 'no-store');
    assert.equal((await get(port, '/graphs.json')).headers['content-type'], 'application/json');
    assert.equal((await get(port, '/private.ts')).status, 404);
    assert.equal((await get(port, '/../private.ts')).status, 404);
    assert.equal((await get(port, '/graphs.json', 'POST')).status, 404);
    assert.equal((await get(port, '/app.js')).status, 404);
    const cli = fileURLToPath(new URL('../serve.mjs', import.meta.url));
    const refused = spawnSync(process.execPath, [cli], {encoding: 'utf8'});
    assert.notEqual(refused.status, 0);assert.match(refused.stderr, /Pass --dir/);
    // Flush child V8 reports on test cleanup; HTTP startup and serving are unmodified.
    const preload = 'data:text/javascript,' + encodeURIComponent("import {takeCoverage} from 'node:v8'; process.on('SIGTERM', () => {takeCoverage(); process.exit(0);});");
    const child = spawn(process.execPath, ['--import', preload, cli, '--dir', root, '--port', '0'], {stdio: ['ignore','pipe','pipe']});
    try {
      const childPort = await new Promise((resolve, reject) => {
        let text = '';
        const timer = setTimeout(() => reject(new Error('Preview did not report readiness')), 10000);
        child.stdout.on('data', chunk => {text += chunk; const match = text.match(/127[.]0[.]0[.]1:([0-9]+)/); if (match) {clearTimeout(timer); resolve(Number(match[1]));}});
        child.on('error', error => {clearTimeout(timer); reject(error);});child.on('exit', code => {clearTimeout(timer); reject(new Error('Preview exited before readiness: ' + code));});
      });
      assert.equal((await get(childPort, '/graphs.json')).body, '{"version":1}');
      assert.equal((await get(childPort, '/private.ts')).status, 404);
    } finally {
      if (child.exitCode === null && child.signalCode === null) {const exited = once(child, 'exit');child.kill('SIGTERM');await exited;}
    }

  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(root, {recursive: true, force: true});
  }
});
