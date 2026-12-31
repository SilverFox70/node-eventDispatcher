const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {equipment} = require('./equipment-paths.cjs');
const {fixture} = require('./equipment-evidence-fixtures.cjs');

test('explicit missing old receipt is not-supplied; a declared unavailable file is an I/O error', async () => {
  const f = await fixture(); f.add('confirmation-result', null, {file: null});
  f.inputs.push({id: 'absent', role: 'view', case: 'case', subject: 'old', file: path.join(f.root, 'absent.json')});
  const result = f.run(); assert.equal(result.exit, 2);
  assert.equal(result.artifacts[0].status, 'not-supplied');
  assert(result.issues.some(i => i.code === 'IO_UNAVAILABLE'));
  assert.equal(result.artifacts[1].source, null);
});

test('refuses traversal, outside roots, forbidden payload kinds and unsafe private inputs before reading', async () => {
  const f = await fixture();
  for (const file of [f.root + '/x/../view.json', '/outside/PRIVATE_FRAGMENT.json',
    f.root + '/private/provider-credentials.json', f.root + '/provider.jsonl', f.root + '/cluster/a.json',
    f.root + '/a.dump', f.root + '/a.mjs', f.root + '/raw.stdout', f.root + '/token.json',
    f.root + '/a.dump.json', f.root + '/stderr.json', f.root + '/a.mjs.json', f.root + '/provider.jsonl.json',
    'relative.json', f.root + '/bad\nPRIVATE_FRAGMENT.json']) {
    const result = f.run({format: 'nodeflow.equipment-evidence-inputs', version: 1,
      inputs: [{id: 'refused', role: 'view', case: 'case', subject: 'subject', file}]});
    assert.equal(result.exit, 1); assert.equal(result.artifacts[0].source, null);
    assert(!JSON.stringify(result).includes('PRIVATE_FRAGMENT'));
  }
});

test('symlinks and directories are refused; no source bytes or modes change', async () => {
  const f = await fixture(); const selected = f.add('runtime-result');
  const originalFile = selected.item.file;
  const before = fs.readFileSync(originalFile), mode = fs.statSync(originalFile).mode;
  const symbolic = path.join(f.root, 'linked.json'); fs.symlinkSync(selected.item.file, symbolic);
  const directory = path.join(f.root, 'directory.json'); fs.mkdirSync(directory);
  const linkedDirectory = path.join(f.root, 'linked-directory'); fs.symlinkSync(f.root, linkedDirectory);
  for (const file of [symbolic, directory, path.join(linkedDirectory, 'item-0.json')]) {
    f.inputs[0].file = file; assert.equal(f.run().exit, 1);
  }
  f.inputs[0].file = originalFile; assert.equal(f.run().exit, 0);
  assert.deepEqual(fs.readFileSync(originalFile), before); assert.equal(fs.statSync(originalFile).mode, mode);
  assert.equal(f.summarizeEvidence({roots: [linkedDirectory], inventory: f.inventory}).exit, 1);
  assert.equal(f.summarizeEvidence({roots: [selected.item.file], inventory: f.inventory}).exit, 1);
});

test('approving a private directory as a root never makes credential-directory inputs eligible', async () => {
  const f = await fixture(); const privateRoot = path.join(f.root, 'private'); fs.mkdirSync(privateRoot);
  fs.writeFileSync(path.join(privateRoot, 'plain.json'), '{"ok":true}');
  assert.throws(() => f.reader([privateRoot])(path.join(privateRoot, 'plain.json')), {code: 'INPUT_KIND_REFUSED'});
});

test('invalid UTF-8 and corrupt/truncated JSON never echo the parse exception or input fragments', async () => {
  for (const bytes of [Buffer.from('{"PRIVATE_JSON_FRAGMENT":'), Buffer.from([255, 254])]) {
    const f = await fixture(); const entry = f.add('runtime-result'); fs.writeFileSync(entry.item.file, bytes);
    const result = f.run(); assert.equal(result.exit, 1); assert(result.issues.some(i => i.code === 'JSON_INVALID'));
    assert(!JSON.stringify(result).includes('PRIVATE_JSON_FRAGMENT')); assert(!f.renderText(result).includes('SyntaxError'));
  }
});

test('duplicate keys, excessive depth and escaped string content are handled without raw-key disclosure', async () => {
  const f = await fixture(); const entry = f.add('runtime-result');
  for (const bytes of ['{"ok":true,"ok":false}', '{"ok":true,"unknown":{"PRIVATE_DUPLICATE":1,"PRIVATE_DUPLICATE":2}}']) {
    fs.writeFileSync(entry.item.file, bytes); const result = f.run();
    assert(result.issues.some(i => i.code === 'JSON_DUPLICATE_KEY')); assert(!JSON.stringify(result).includes('PRIVATE_DUPLICATE'));
  }
  fs.writeFileSync(entry.item.file, '{"ok":true,"unknown":' + '['.repeat(129) + '0' + ']'.repeat(129) + '}');
  assert(f.run().issues.some(i => i.code === 'JSON_DEPTH_REFUSED'));
  fs.writeFileSync(entry.item.file, JSON.stringify({ok: true, unknown: ['escaped " quote \\ slash { [ :', {}]}));
  assert.equal(f.run().exit, 0);
  fs.writeFileSync(entry.item.file, '"root string"   ');
  assert(f.run().issues.some(i => i.code === 'ROLE_INCOMPATIBLE'));
});

test('bounded inventories and artifacts stop before unbounded reads', async () => {
  const f = await fixture(); const entry = f.add('runtime-result');
  fs.writeFileSync(entry.item.file, ' '.repeat(512 * 1024 + 1));
  assert.equal(f.run().issues[0].code, 'INPUT_TOO_LARGE');
  f.write(); fs.appendFileSync(f.inventory, ' '.repeat(64 * 1024));
  assert.equal(f.summarizeEvidence({roots: [f.root], inventory: f.inventory}).exit, 1);
  const total = await fixture();
  for (let i = 0; i < 17; i++) {
    const e = total.add('runtime-result', {ok: true});
    fs.appendFileSync(e.item.file, ' '.repeat(512 * 1024 - fs.statSync(e.item.file).size));
  }
  assert(total.run().issues.some(i => i.code === 'INPUT_TOO_LARGE'));
});

test('roots must be explicit bounded canonical directories; errors never echo supplied paths', async () => {
  const f = await fixture(); f.write();
  for (const roots of [undefined, [], Array(9).fill(f.root), ['/'], ['/private/tmp'],
    [path.parse(f.root).root], [os.homedir()], [path.dirname(os.homedir())], [os.tmpdir()], [f.root + '/absent']]) {
    const result = f.summarizeEvidence({roots, inventory: f.inventory}); assert.notEqual(result.exit, 0);
    assert.equal(result.artifacts.length, 0);
  }
});

test('Windows metadata grammar refuses namespace aliases and private payloads without filesystem access', async () => {
  const {metadataPath} = await import(pathToFileURL(path.join(equipment, 'adoption/evidence/inputs.mjs')).href);
  const win = path.win32, root = 'C:\\nd-owned';
  const originals = Object.fromEntries(['openSync', 'readFileSync', 'realpathSync', 'statSync', 'lstatSync']
    .map(name => [name, fs[name]]));
  for (const name of Object.keys(originals)) fs[name] = () => assert.fail('Grammar must not access a filesystem');
  try {
    assert.doesNotThrow(() => metadataPath(win.join(root, 'view.json'), win));
    assert.doesNotThrow(() => metadataPath('/private/nd-owned/view.json', path.posix));
    for (const file of [null, 'relative.json', 'C:relative.json', '\\view.json',
      '\\\\server\\share\\view.json', '\\\\?\\C:\\view.json', '\\\\.\\C:\\view.json',
      root + '/view.json', root + '\\a\\..\\view.json', root + '\\a\\.\\view.json',
      root + '\\view.json:stream', root + '\\view.json.', root + '\\view.json ',
      root + '\\NUL.json', root + '\\COM1.json', root + '\\LPT9.json', root + '\\PRN.json',
      root + '\\bad\n.json', root + '\\' + 'x'.repeat(2048) + '.json']) {
      assert.throws(() => metadataPath(file, win), {code: 'PATH_REFUSED'});
    }
    for (const file of ['private\\plain.json', 'cluster\\plain.json', 'credentials.json',
      'token.json', 'secret.json', 'a.dump.json', 'a.sql.json', 'a.mjs.json', 'provider.jsonl.json', 'stderr.json']) {
      assert.throws(() => metadataPath(win.join(root, file), win), {code: 'INPUT_KIND_REFUSED'});
    }
    assert.throws(() => metadataPath('C:\\private\\view.json', win), {code: 'INPUT_KIND_REFUSED'});
    assert.throws(() => metadataPath('/private/nd-owned/private/view.json', path.posix), {code: 'INPUT_KIND_REFUSED'});
  } finally { Object.assign(fs, originals); }
});

test('inventory control shape, role, group, ID and relationship errors cannot be silently dropped', async () => {
  const f = await fixture(); const item = {id: 'one', role: 'view', case: 'case', subject: 'subject', file: null};
  const base = {format: 'nodeflow.equipment-evidence-inputs', version: 1, inputs: [item]};
  for (const data of [null, [], {...base, version: 2}, {...base, extra: true}, {...base, inputs: 'bad'},
    {...base, inputs: [item, item]}, {...base, inputs: [{...item, role: 'PRIVATE_UNKNOWN_ROLE'}]},
    {...base, inputs: [{...item, role: {toString: 'PRIVATE_ROLE_FRAGMENT'}}]},
    {...base, inputs: [{...item, group: 'bad group'}]}, {...base, inputs: [{...item, file: 5}]},
    {...base, inputs: [{...item, expected: []}]}, {...base, inputs: Array(129).fill(item)},
    {...base, links: {}}, {...base, links: Array(65).fill({})},
    {...base, links: [{kind: 'unknown', inputs: ['one', 'two']}]},
    {...base, links: [{kind: 'binding', inputs: ['one', 'one']}]},
    {...base, links: [{kind: 'binding', inputs: ['one', 'absent']}]},
    {...base, links: [{kind: 'binding', inputs: ['one']}]},
    {...base, links: [{kind: 'binding', inputs: Array(17).fill('one')}]},
    {...base, links: [{kind: 'binding', inputs: ['one', 'two'], extra: true}]}]) {
    const result = f.run(data); assert.equal(result.exit, 1); assert.equal(result.artifacts.length, 0);
    assert(!JSON.stringify(result).includes('PRIVATE_UNKNOWN_ROLE'));
  }
});

test('opened descriptor identity and bounded bytes are checked even if a file changes at read time', async () => {
  const f = await fixture(); const entry = f.add('runtime-result'); f.write();
  const original = fs.fstatSync;
  fs.fstatSync = fd => { const stat = original(fd); return {...stat, ino: stat.ino + 1, isFile: () => true}; };
  try { assert(f.summarizeEvidence({roots: [f.root], inventory: f.inventory}).issues.some(i => i.code === 'INPUT_CHANGED')); }
  finally { fs.fstatSync = original; }
  fs.writeFileSync(entry.item.file, ' '.repeat(512 * 1024 + 1));
  const lstat = fs.lstatSync;
  fs.lstatSync = (file, ...args) => {
    const stat = lstat(file, ...args);
    return file === entry.item.file ? Object.assign(Object.create(Object.getPrototypeOf(stat)), stat, {size: 0}) : stat;
  };
  try { assert(f.summarizeEvidence({roots: [f.root], inventory: f.inventory}).issues.some(i => i.code === 'INPUT_TOO_LARGE')); }
  finally { fs.lstatSync = lstat; }
});

test('canonical non-macOS namespace uses the same owned descriptor checks without any outside access', async () => {
  const f = await fixture(); const entry = f.add('runtime-result', {ok: true});
  const virtualRoot = path.join(path.parse(f.root).root, 'i02-owned-test'), virtualFile = path.join(virtualRoot, 'view.json');
  const translate = file => file === virtualRoot ? f.root : file === virtualFile ? entry.item.file : file;
  const originals = Object.fromEntries(['realpathSync', 'statSync', 'lstatSync', 'openSync'].map(key => [key, fs[key]]));
  fs.realpathSync = file => file === virtualRoot || file === virtualFile ? file : originals.realpathSync(file);
  for (const name of ['statSync', 'lstatSync', 'openSync']) fs[name] = (file, ...args) => originals[name](translate(file), ...args);
  try { assert.deepEqual(f.reader([virtualRoot])(virtualFile), {ok: true}); }
  finally { for (const [name, original] of Object.entries(originals)) fs[name] = original; }
});
