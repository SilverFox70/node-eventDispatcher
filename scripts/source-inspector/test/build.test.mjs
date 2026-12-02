import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { buildInspector } from '../build.mjs';
import { exampleDocument } from '../example/document.mjs';
const root = fileURLToPath(new URL('../../../', import.meta.url));
test('builder writes a neutral static document and configures consumer-owned dependencies', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'source-build-'));
  try {
    let captured;
    const resolve = name => '/consumer/' + name;
    await buildInspector({data: exampleDocument(), out, sourceRoot: root, resolve, bundle: async options => {
      captured = options;
      const hooks = [];
      options.plugins[0].setup({ onResolve(filter, handler) { hooks.push({ filter, handler }); } });
      assert.equal(hooks[0].handler({path: 'react'}).path, '/consumer/react');
      assert.equal(hooks[0].handler({path: 'event-driven-design/model'}).path, '/consumer/event-driven-design/model');
      fs.writeFileSync(options.outfile, '// bundler fixture');
    }});
    assert.equal(captured.platform, 'browser');assert.equal(captured.jsx, 'automatic');
    assert.ok(fs.readFileSync(path.join(out, 'index.html'), 'utf8').includes('/app.js'));
    assert.ok(fs.existsSync(path.join(out, 'style.css')));
    const doc = JSON.parse(fs.readFileSync(path.join(out, 'graphs.json'), 'utf8'));
    assert.equal(doc.flows[0].id, 'greeting');
    assert.equal(doc.flows[0].source.catalog.components[0].in.in.schema.properties.name.type, 'string');
  } finally { fs.rmSync(out, {recursive: true, force: true}); }
});
test('invalid or stale documents fail before calling the consumer bundler', async () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'source-build-refusal-'));
  let called = false;
  try {
    const data = exampleDocument();
    data.files[0].sha256 = 'stale';
    await assert.rejects(buildInspector({data, out: path.join(parent, 'out'), sourceRoot: root, bundle: async () => { called = true; }}), /Stale source snapshot/);
    assert.equal(called, false);
    assert.ok(!fs.existsSync(path.join(parent, 'out')));
    await assert.rejects(buildInspector({data: {}, out: parent, sourceRoot: root}), /version 1/);
  } finally { fs.rmSync(parent, {recursive: true, force: true}); }
});
