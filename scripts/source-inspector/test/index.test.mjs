import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { sourceIndex } from '../source-index.mjs';
import { exampleDocument } from '../example/document.mjs';
import { validateInspectionData, verifySourceSnapshot } from '../data.mjs';

test('neutral graph exposes its real typed ports, transitive source and exact call arguments without invoking the handler', () => {
  const data = validateInspectionData(exampleDocument());
  const flow = data.flows[0], fn = data.declarations[flow.nodes.greet.functionIds[0]];
  assert.equal(flow.source.catalog.components[0].in.in.schema.properties.name.type, 'string');
  assert.equal(flow.source.catalog.components[0].out.out.schema.properties.message.type, 'string');
  const call = fn.calls.find(c => c.expression === 'normalizedName');
  assert.deepEqual(call.arguments, ['input.name']);
  assert.equal(data.declarations[call.target].name, 'normalizedName');
  assert.match(data.declarations[call.target].code, /Name is required/);
  assert.equal(flow.source.run, null);
});
test('source aliases, JavaScript specifiers for TypeScript files, SQL tags and parameter types are retained', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'source-index-'));
  try {
    fs.mkdirSync(path.join(root, 'lib'));
    fs.writeFileSync(path.join(root, 'lib/types.ts'), 'export type Input = { id: string }; export function parse(x: Input) { return x; }');
    fs.writeFileSync(path.join(root, 'main.ts'), 'import {parse, Input} from "~lib/types.js"; export function query(x: Input) { if (!x.id) throw Error("missing"); db.sql' + String.fromCharCode(96) + 'SELECT id FROM rows WHERE id = ' + '$' + '{x.id}' + String.fromCharCode(96) + '; return parse(x); }');
    const index = sourceIndex(root, { aliases: { '~': '' } }), id = index.ref('./main.ts', 'query');
    index.expand([id]);
    const data = index.snapshot(), fn = data.declarations[id];
    assert.ok(fn.types.some(t => data.declarations[t].name === 'Input'));
    assert.ok(fn.calls.find(c => c.expression === 'parse').target);
    assert.match(fn.calls.find(c => c.expression === 'db.sql').code, /SELECT id FROM rows/);
    assert.equal(fn.guards[0].condition, '!x.id');
    verifySourceSnapshot(root, data.files);
    fs.appendFileSync(path.join(root, 'main.ts'), '\n// changed');
    assert.throws(() => verifySourceSnapshot(root, data.files), /Stale source snapshot/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
test('ambiguous lexical names, cyclic imports and out-of-root paths never become invented links', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'source-boundary-'));
  try {
    fs.writeFileSync(path.join(root, 'a.ts'), 'import {cycle} from "./b"; function repeated(){} function other(){function repeated(){}} function constructor(){}');
    fs.writeFileSync(path.join(root, 'b.ts'), 'import {cycle} from "./a";');
    const index = sourceIndex(root);
    assert.equal(index.ref('a.ts', 'repeated'), null);
    assert.equal(Object.values(index.snapshot().declarations).filter(item => item.name === 'repeated').length, 2);
    assert.equal(index.ref('a.ts', 'cycle'), null);
    assert.ok(index.ref('a.ts', 'constructor'));
    assert.throws(() => index.load('../outside.ts'), /Source outside root/);
    fs.symlinkSync(process.execPath, path.join(root, 'external.ts'));
    assert.throws(() => index.load('external.ts'), /Source outside root/);
    assert.throws(() => verifySourceSnapshot(root, [{file: 'external.ts', sha256: ''}]), /Source outside root/);
    assert.throws(() => verifySourceSnapshot(root, [{file: '../outside.ts', sha256: ''}]), /Source outside root/);
    for (const item of index.snapshot().files) assert.equal(item.sha256, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, item.file))).digest('hex'));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
test('document validation rejects dangling mappings, duplicate graphs and mismatched topology', () => {
  for (const mutate of [
    d => {d.flows[0].nodes.greet.functionIds = ['unknown'];},
    d => {d.flows.push(d.flows[0]);},
    d => {d.flows[0].source.spec.nodes[0].component = 'missing@1';},
    d => {d.flows[0].nodes.greet.contracts = ['missing'];},
    d => {d.flows[0].nodes.greet.notes = [{title: 'note', declaration: 'missing'}];},
    d => {d.flows[0].nodes.greet.functionIds = [];},
  ]) {
    const data = exampleDocument(); mutate(data); assert.throws(() => validateInspectionData(data));
  }
  assert.throws(() => validateInspectionData({ version: 2, flows: [] }));
  const accepted = exampleDocument(), entry = accepted.flows[0].nodes.greet.functionIds[0];
  accepted.flows[0].pollDeclaration = entry;
  accepted.flows[0].nodes.greet.notes = [{title: 'Source', declaration: entry}, {title: 'Description only'}];
  accepted.schemas.GreetingInput.declaration = entry;
  assert.equal(validateInspectionData(accepted), accepted);
  const data = exampleDocument();data.schemas.GreetingInput.json = false;
  assert.equal(validateInspectionData(data).schemas.GreetingInput.json, false);
});
test('parameter and destructuring shadows and out-of-scope nested helpers are unresolved', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'source-scope-'));
  try {
    fs.writeFileSync(path.join(root, 'local.ts'), 'function imported(x) { return x; } function parameter(imported) { return imported(1); } function destructured(service) { const {imported} = service; return imported(2); } function outer(){ function hidden(){} hidden(); } function unrelated(){hidden();}');
    const index = sourceIndex(root);
    const ids = ['parameter', 'destructured', 'outer', 'unrelated'].map(name => index.ref('local.ts', name));
    index.expand(ids);
    const data = index.snapshot();
    assert.equal(data.declarations[ids[0]].calls[0].target, null);
    assert.equal(data.declarations[ids[1]].calls[0].target, null);
    assert.equal(data.declarations[data.declarations[ids[2]].calls[0].target].name, 'hidden');
    assert.equal(data.declarations[ids[3]].calls[0].target, null);
  } finally { fs.rmSync(root, {recursive: true, force: true}); }
});
