import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validateGraph } from 'event-driven-design/model';

/** This opt-in source document is separate from the public runtime inventory. */
export function validateInspectionData(data) {
  if (data?.version !== 1 || !Array.isArray(data.flows) || !data.flows.length)
    throw new Error('Expected a version 1 source document with graphs');
  const ids = new Set();
  const declaration = id => {
    if (typeof id !== 'string' || !Object.hasOwn(data.declarations ?? {}, id))
      throw new Error('Unknown source declaration: ' + id);
  };
  for (const flow of data.flows) {
    if (!flow.id || ids.has(flow.id)) throw new Error('Duplicate or missing flow id');
    ids.add(flow.id);
    if (flow.source?.kind !== 'graph' || flow.source.run !== null || !validateGraph(flow.source.spec, flow.source.catalog).ok)
      throw new Error('Invalid graph definition');
    if (flow.pollDeclaration) declaration(flow.pollDeclaration);
    for (const node of flow.source.spec.nodes) {
      const info = flow.nodes?.[node.id];
      if (!Array.isArray(info?.functionIds) || !info.functionIds.length) throw new Error('Missing implementation mapping: ' + node.id);
      info.functionIds.forEach(declaration);
      for (const name of info.contracts ?? []) {
        const schema = data.schemas?.[name];
        if (!schema || !Object.hasOwn(schema, 'json')) throw new Error('Unknown business schema: ' + name);
        if (schema.declaration) declaration(schema.declaration);
      }
      for (const note of info.notes ?? []) if (note.declaration) declaration(note.declaration);
    }
  }
  for (const item of Object.values(data.declarations ?? {})) {
    for (const id of item.types ?? []) declaration(id);
    for (const call of item.calls ?? []) if (call.target) declaration(call.target);
  }
  return data;
}

export function verifySourceSnapshot(root, files) {
  const realRoot = fs.realpathSync(root);
  for (const item of files) {
    const file = path.resolve(root, item.file);
    if (!file.startsWith(path.resolve(root) + path.sep) ||
        !fs.realpathSync(file).startsWith(realRoot + path.sep)) throw new Error('Source outside root');
    const sha256 = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    if (sha256 !== item.sha256) throw new Error('Stale source snapshot: ' + item.file);
  }
}
