import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { URL, pathToFileURL, fileURLToPath } from 'node:url';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { exampleDocument } from '../example/document.mjs';

const modules = new Map();
async function loadComponent(file) {
  if (!fs.existsSync(file)) file = [file + '.ts', file + '.tsx', file + '.jsx'].find(candidate => fs.existsSync(candidate));
  if (modules.has(file)) return modules.get(file);
  const source = fs.readFileSync(file, 'utf8');
  let code = ts.transpileModule(source, { fileName: file, compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText;
  for (const match of [...code.matchAll(/from ['"]([^'"]+)['"]/g)]) {
    const name = match[1];
    const url = name.startsWith('.') ? await loadComponent(fileURLToPath(new URL(name, pathToFileURL(file)))) : import.meta.resolve(name);
    code = code.replace(match[0], 'from ' + JSON.stringify(url));
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  modules.set(file, url);
  return url;
}
const url = await loadComponent(fileURLToPath(new URL('../viewer.jsx', import.meta.url)));
const { SourceInspector } = await import(url);
test('reusable React view renders neutral function parameters, argument expressions and conditional source', () => {
  const data = exampleDocument();
  const html = renderToStaticMarkup(React.createElement(SourceInspector, { data }));
  assert.match(html, /Greeting implementation/);
  assert.match(html, /normalizedName/);
  assert.match(html, /input\.name/);
  assert.match(html, /Parameters as declared/);
  assert.doesNotMatch(html, /documentCount=|Open entry point/);
});
test('contracts panel preserves actual typed graph ports and supplied business schemas', () => {
  const data = exampleDocument();
  const html = renderToStaticMarkup(React.createElement(SourceInspector, {data, initialSection: 'contracts'}));
  assert.match(html, /greeting-input@1/);
  assert.match(html, /greeting-output@1/);
  assert.match(html, /GreetingInput/);
  assert.match(html, /message/);
  assert.match(html, /Declared graph ports/);
});
test('implementation text is escaped instead of interpreted as markup', () => {
  const data = exampleDocument(), id = data.flows[0].nodes.greet.functionIds[0];
  data.declarations[id].code = '<script>alert("source")</script>';
  const html = renderToStaticMarkup(React.createElement(SourceInspector, {data}));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
});
