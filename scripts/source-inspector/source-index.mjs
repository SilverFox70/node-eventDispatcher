import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import { bindingsFor, visibleTarget } from './source-resolution.mjs';

/** Static declarations and call sites, not an observed execution trace. */
export function sourceIndex(root, { aliases = {}, extensions = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs'] } = {}) {
  const files = new Map();
  const declarations = Object.create(null);
  const nodes = new Map();
  const callNodes = new WeakMap();
  function load(file) {
    file = path.relative(path.resolve(root), path.resolve(root, file)).split(path.sep).join('/');
    if (files.has(file)) return files.get(file);
    const absolute = path.resolve(root, file);
    if (!absolute.startsWith(path.resolve(root) + path.sep)) throw new Error('Source outside root');
    if (!fs.realpathSync(absolute).startsWith(fs.realpathSync(root) + path.sep))
      throw new Error('Source outside root');
    const text = fs.readFileSync(absolute, 'utf8');
    const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const record = {
      file,
      sha256: crypto.createHash('sha256').update(text).digest('hex'),
      imports: Object.create(null),
      names: Object.create(null),
      ast,
      bindings: bindingsFor(ast),
    };
    files.set(file, record);
    const line = node => ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    for (const node of ast.statements) {
      if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) continue;
      const target = node.moduleSpecifier.text;
      const alias = Object.keys(aliases).sort((a, b) => b.length - a.length).find(prefix => target.startsWith(prefix));
      const candidate = target.startsWith('.')
        ? path.join(path.dirname(file), target)
        : alias ? path.join(aliases[alias], target.slice(alias.length)) : null;
      const candidates = candidate ? [candidate,
        ...(/\.m?js$/.test(candidate) ? [candidate.replace(/\.js$/, '.ts').replace(/\.mjs$/, '.mts')] : []),
        ...extensions.map(extension => candidate + extension),
        ...extensions.map(extension => candidate + '/index' + extension)] : [];
      const resolved = candidates.find(f => fs.existsSync(path.join(root, f)) && fs.statSync(path.join(root, f)).isFile());
      for (const item of node.importClause?.namedBindings?.elements ?? []) {
        record.imports[item.name.text] = resolved
          ? { file: resolved, name: item.propertyName?.text ?? item.name.text }
          : { dependency: target };
      }
    }
    function visit(node) {
      const named =
        (ts.isFunctionDeclaration(node) ||
          ts.isTypeAliasDeclaration(node) ||
          ts.isInterfaceDeclaration(node) ||
          ts.isEnumDeclaration(node) ||
          ts.isVariableDeclaration(node)) &&
        node.name &&
        ts.isIdentifier(node.name);
      if (named) {
        const name = node.name.text;
        const id = file + '#' + name + ':' + line(node) + ':' + node.getStart(ast);
        const code = node.getText(ast);
        nodes.set(id, node);
        const functionNode = ts.isFunctionDeclaration(node)
          ? node
          : ts.isVariableDeclaration(node) &&
              node.initializer &&
              (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer))
            ? node.initializer
            : null;
        const calls = [];
        const guards = [];
        if (functionNode) {
          function walk(child) {
            if (ts.isCallExpression(child)) {
              const call = {
                expression: child.expression.getText(ast),
                arguments: child.arguments.map(arg => arg.getText(ast)),
                line: line(child),
                identifier: ts.isIdentifier(child.expression) ? child.expression.text : null,
              };
              calls.push(call); callNodes.set(call, child);
            }
            if (ts.isTaggedTemplateExpression(child))
              calls.push({
                expression: child.tag.getText(ast),
                arguments: [child.template.getText(ast)],
                code: child.getText(ast),
                line: line(child),
                identifier: null,
              });
            if (ts.isIfStatement(child))
              guards.push({ condition: child.expression.getText(ast), line: line(child) });
            ts.forEachChild(child, walk);
          }
          walk(functionNode);
        }
        declarations[id] = {
          id,
          file,
          name,
          line: line(node),
          kind: functionNode ? 'function' : ts.SyntaxKind[node.kind],
          code,
          parameters: functionNode?.parameters.map(p => p.getText(ast)) ?? [],
          calls,
          guards,
        };
        (record.names[name] ??= []).push(id);
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    return record;
  }
  function ref(file, name, visited = new Set()) {
    file = path.relative(path.resolve(root), path.resolve(root, file)).split(path.sep).join('/');
    const key = file + '#' + name;
    if (visited.has(key)) return null;
    visited.add(key);
    const record = load(file);
    const own = record.names[name];
    if (own?.length === 1) return own[0];
    if (own?.length > 1) return null; // Ambiguous lexical names are not guessed.
    const imported = record.imports[name];
    return imported?.file ? ref(imported.file, imported.name, visited) : null;
  }
  function expand(ids, depth = 2) {
    const seen = new Map();
    function follow(id, remaining) {
      if (!id || (seen.get(id) ?? -1) >= remaining) return;
      seen.set(id, remaining);
      const item = declarations[id];
      item.types = [...new Set(item.parameters.join(' ').match(/\b[A-Z][A-Za-z0-9_]*\b/g) ?? [])]
        .map(name => ref(item.file, name))
        .filter(Boolean);
      for (const call of item.calls) {
        if (call.identifier && remaining > 0) {
          const target = ref(item.file, call.identifier);
          call.target = target && declarations[target].kind === 'function' &&
            visibleTarget(call.identifier, callNodes.get(call), nodes.get(target), load(item.file).bindings) ? target : null;
        }
        if (call.target && remaining > 0) follow(call.target, remaining - 1);
      }
    }
    ids.forEach(id => follow(id, depth));
  }
  function snapshot() {
    return {
      declarations,
      files: [...files.values()].map(({ file, sha256 }) => ({ file, sha256 })),
    };
  }
  return { load, ref, expand, snapshot };
}
