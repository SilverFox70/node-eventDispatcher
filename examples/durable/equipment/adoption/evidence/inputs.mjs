import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const limits = Object.freeze({roots: 8, inputs: 128, links: 64,
  inventoryBytes: 64 * 1024, fileBytes: 512 * 1024, totalBytes: 8 * 1024 * 1024});

export class InputError extends Error {
  constructor(code, exit = 1) { super(code); this.code = code; this.exit = exit; }
}
export const refuse = code => { throw new InputError(code); };
export const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const identifier = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
export const hasControl = value => /\p{Cc}/u.test(value);

function absolute(file, syntax = path) {
  if (typeof file !== 'string' || file.length > 2048 || !syntax.isAbsolute(file) ||
      file.split(syntax.sep).includes('..') || syntax.normalize(file) !== file || hasControl(file)) refuse('PATH_REFUSED');
  const parts = file.slice(syntax.parse(file).root.length).split(syntax.sep);
  // Only local drive-qualified Windows paths: no UNC/network, device namespace,
  // alternate data streams or names which Windows silently aliases.
  if (syntax.sep === '\\' && (!/^[A-Za-z]:\\/.test(file) || parts.some(part =>
    /[:<>"|?*]|[ .]$/.test(part) || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(part)))) refuse('PATH_REFUSED');
  return parts;
}

/** Native canonical metadata spelling; an optional syntax supports pure grammar checks, never I/O. */
export function metadataPath(file, syntax = path) {
  const parts = absolute(file, syntax);
  // Only the leading POSIX /private prefix is macOS's namespace, not a
  // credential-directory exemption for Windows or a later private component.
  const components = parts.slice(syntax.sep === '/' && parts[0] === 'private' ? 1 : 0).join('/');
  const payloadName = /\.(dump|sql|tar|gz|tgz|mjs|cjs|js|sh|stdout|stderr)(\.|$)|^(stdout|stderr|provider\.jsonl)(\.|$)/i.test(syntax.basename(file));
  if (/(^|\/)(private|cluster)(\/|$)|credential|token|secret/i.test(components) || payloadName || syntax.extname(file) !== '.json') refuse('INPUT_KIND_REFUSED');
}

function canonical(file) {
  absolute(file);
  if (fs.realpathSync(file) !== file) refuse('SYMLINK_REFUSED');
  return file;
}

function json(bytes) {
  let text, parsed;
  try {
    text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    parsed = JSON.parse(text);
  } catch {
    refuse('JSON_INVALID');
  }
  // Grammar is already checked. Scan object keys so duplicate selected fields
  // cannot disappear behind JSON.parse's last-key-wins behavior.
  const stack = [];
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '{' || char === '[') {
      stack.push(char === '{' ? new Set() : null);
      if (stack.length > 128) refuse('JSON_DEPTH_REFUSED');
    } else if (char === '}' || char === ']') stack.pop();
    else if (char === '"') {
      const start = index++;
      while (text[index] !== '"') index += text[index] === '\\' ? 2 : 1;
      let next = index + 1;
      while (next < text.length && /\s/.test(text[next])) next++;
      if (text[next] === ':') {
        const key = JSON.parse(text.slice(start, index + 1)), keys = stack.at(-1);
        if (keys.has(key)) refuse('JSON_DUPLICATE_KEY');
        keys.add(key);
      }
    }
  }
  return parsed;
}

/** Explicit, quiescent caller-owned roots; not a sandbox for a hostile racing filesystem. */
export function reader(approvedRoots) {
  if (!Array.isArray(approvedRoots) || !approvedRoots.length || approvedRoots.length > limits.roots) refuse('ROOTS_REFUSED');
  const roots = approvedRoots.map(root => {
    absolute(root);
    if (root === path.parse(root).root || [os.homedir(), path.dirname(os.homedir()), os.tmpdir(),
      '/', '/private', '/private/tmp', '/tmp', '/Users', '/Users/' + process.env.USER, process.env.HOME].includes(root)) refuse('ROOTS_REFUSED');
    canonical(root);
    if (!fs.statSync(root).isDirectory()) refuse('ROOTS_REFUSED');
    return root;
  });
  let total = 0;
  return (file, maxBytes = limits.fileBytes) => {
    absolute(file);
    const root = roots.find(root => file.startsWith(root + path.sep));
    if (!root) refuse('OUTSIDE_ROOT');
    const relative = path.relative(root, file);
    metadataPath(file);
    let current = root;
    for (const segment of relative.split(path.sep)) {
      current = path.join(current, segment);
      if (fs.lstatSync(current).isSymbolicLink()) refuse('SYMLINK_REFUSED');
    }
    canonical(file);
    const stat = fs.lstatSync(file);
    if (!stat.isFile()) refuse('NONREGULAR_INPUT');
    if (stat.size > maxBytes || total + stat.size > limits.totalBytes) refuse('INPUT_TOO_LARGE');
    const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    let bytes;
    try {
      const opened = fs.fstatSync(fd);
      if (!opened.isFile() || opened.dev !== stat.dev || opened.ino !== stat.ino) refuse('INPUT_CHANGED');
      const buffer = Buffer.alloc(maxBytes + 1);
      const size = fs.readSync(fd, buffer, 0, buffer.length, 0);
      if (size > maxBytes || total + size > limits.totalBytes) refuse('INPUT_TOO_LARGE');
      total += size;
      bytes = buffer.subarray(0, size);
    } finally {
      fs.closeSync(fd);
    }
    return json(bytes);
  };
}

/** Never expose operating-system error messages, paths or JSON fragments in issues. */
export function inputIssue(error) {
  if (error instanceof InputError) return {code: error.code, exit: error.exit};
  return {code: 'IO_UNAVAILABLE', exit: 2};
}

export function inventoryShape(value, roles) {
  const keys = (value, allowed) => object(value) && Object.keys(value).every(key => allowed.includes(key));
  if (!keys(value, ['format', 'version', 'inputs', 'links']) ||
      value.format !== 'nodeflow.equipment-evidence-inputs' || value.version !== 1 ||
      !Array.isArray(value.inputs) || value.inputs.length > limits.inputs ||
      (value.links !== undefined && (!Array.isArray(value.links) || value.links.length > limits.links))) refuse('INVENTORY_INVALID');
  const ids = new Set();
  for (const item of value.inputs) {
    if (!keys(item, ['id', 'role', 'case', 'subject', 'group', 'file', 'expected']) ||
        ![item.id, item.case, item.subject].every(identifier) || ids.has(item.id) ||
        typeof item.role !== 'string' || !Object.hasOwn(roles, item.role) || (item.group !== undefined && !identifier(item.group)) ||
        (item.file !== null && typeof item.file !== 'string')) refuse('INVENTORY_INVALID');
    ids.add(item.id);
    if (item.expected !== undefined) {
      if (!object(item.expected)) refuse('EXPECTED_FIELDS_INVALID');
      for (const [field, expected] of Object.entries(item.expected)) {
        const type = roles[item.role].fields[field];
        if (!Object.hasOwn(roles[item.role].fields, field) || !type ||
            (expected !== null && !['string', 'number', 'boolean'].includes(typeof expected))) refuse('EXPECTED_FIELDS_INVALID');
      }
    }
  }
  for (const link of value.links ?? []) {
    if (!keys(link, ['kind', 'inputs']) || !['confirmation', 'binding', 'review', 'custody'].includes(link.kind) ||
        !Array.isArray(link.inputs) || link.inputs.length < 2 || link.inputs.length > 16 ||
        new Set(link.inputs).size !== link.inputs.length || !link.inputs.every(id => ids.has(id))) refuse('LINK_INVALID');
  }
  return value;
}
