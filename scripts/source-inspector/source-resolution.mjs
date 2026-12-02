import ts from 'typescript';

function names(node) {
  if (ts.isIdentifier(node)) return [node.text];
  if (ts.isObjectBindingPattern(node) || ts.isArrayBindingPattern(node))
    return node.elements.flatMap(item => ts.isBindingElement(item) ? names(item.name) : []);
  return [];
}
function scope(node) {
  if (ts.isParameter(node)) return node.parent;
  const functionScoped = ts.isVariableDeclaration(node) && !(node.parent.flags & ts.NodeFlags.BlockScoped);
  for (let at = node.parent; at; at = at.parent) {
    if (ts.isSourceFile(at) || ts.isFunctionLike(at) ||
        (!functionScoped && (ts.isBlock(at) || ts.isForStatement(at) || ts.isForOfStatement(at) || ts.isForInStatement(at)))) return at;
  }
}
export function bindingsFor(source) {
  const bindings = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) {
      if (node.name) for (const name of names(node.name)) bindings.push({name, node, scope: scope(node)});
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return bindings;
}

/** A parameter/destructuring shadow or a declaration outside the caller's lexical scope has no inferred target. */
export function visibleTarget(name, caller, target, bindings) {
  const ancestors = [];
  for (let at = caller; at; at = at.parent) ancestors.push(at);
  const visible = bindings.filter(item => item.name === name && ancestors.includes(item.scope));
  if (!visible.length) return target.getSourceFile() !== caller.getSourceFile();
  const nearest = Math.min(...visible.map(item => ancestors.indexOf(item.scope)));
  const candidates = new Set(visible.filter(item => ancestors.indexOf(item.scope) === nearest).map(item => item.node));
  return candidates.size === 1 && candidates.has(target);
}
