const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const samples = require('./equipment-evidence-samples.cjs');
const {equipment} = require('./equipment-paths.cjs');
const base = path.join(equipment, 'adoption/evidence');
let registeredRoles;
const modules = Promise.all(['roles', 'summary', 'projection', 'inputs', 'render'].map(name =>
  import(pathToFileURL(path.join(base, name + '.mjs')).href)))
  .then(([{roles}, {summarizeEvidence}, {project, scalar}, {reader}, {renderJson, renderText}]) => {
    registeredRoles = roles;
    return {roles, summarizeEvidence, project, scalar, reader, renderJson, renderText};
  });

function set(object, field, value) {
  const keys = field.split('.'), last = keys.pop();
  for (const key of keys) object = object[key] ??= {};
  object[last] = value;
}
function value(type) {
  if (Array.isArray(type)) return type[0];
  return {id: 'identity', component: 'equipment.dispatch@1', bool: true, int: 2, port: 12345,
    'nullable-int': null, revision: 2, 'nullable-revision': null, 'nullable-id': null, digest: 'a'.repeat(64), time: '2026-12-16T12:00:00.000Z',
    'runtime-reached': false, ref: '/unopened/reference.json', origin: 'http://127.0.0.1:12345',
    endpoint: 'unix:///unopened/owned.sock', 'authorization-recorded': 'ACTUAL_AUTHORIZATION_TEXT_MUST_NOT_PRINT',
    count: [], capabilities: [{kind: 'lookup', payload: 'UNKNOWN_PAYLOAD_MUST_NOT_PRINT'}], ints: [2, 3]}[type];
}
function document(schema) {
  const role = Object.keys(registeredRoles).find(role => registeredRoles[role] === schema);
  if (!Object.hasOwn(samples, role)) throw new Error('No independently authored synthetic sample');
  const result = structuredClone(samples[role]);
  if (Array.isArray(result)) result[0].unknownSecret = 'UNKNOWN_EXTENSION_MUST_NOT_PRINT';
  else result.unknownSecret = 'UNKNOWN_EXTENSION_MUST_NOT_PRINT';
  return result;
}

async function fixture() {
  const api = await modules;
  const root = fs.realpathSync(fs.mkdtempSync(path.join(process.env.ND_EVIDENCE_TEST_ROOT ?? os.tmpdir(), 'nd-evidence-')));
  const inventory = path.join(root, 'inventory.json');
  const inputs = [], links = [];
  const add = (role, data = document(api.roles[role]), options = {}) => {
    const id = options.id ?? 'item-' + inputs.length;
    const file = options.file === null ? null : path.join(root, id + '.json');
    if (file) fs.writeFileSync(file, JSON.stringify(data), {flag: 'wx', mode: 0o600});
    const item = {id, role, case: 'case', subject: 'subject', group: 'automatic', file, ...options};
    inputs.push(item);
    return {item, data};
  };
  const manifest = () => ({format: 'nodeflow.equipment-evidence-inputs', version: 1, inputs, links});
  const write = (data = manifest()) => fs.writeFileSync(inventory, JSON.stringify(data));
  const run = (data = manifest()) => { write(data); return api.summarizeEvidence({roots: [root], inventory}); };
  return {...api, root, inventory, inputs, links, add, manifest, write, run};
}
module.exports = {fixture, document, value, set, modules};
