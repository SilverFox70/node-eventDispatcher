import { readFileSync, readdirSync, existsSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { withoutDelimiterCoverage } from './coverage-statements.mjs';
import { mappedFunctions, prepareCoverage } from './coverage-ranges.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const convert = require('v8-to-istanbul');
const ts = require('typescript');
const { createCoverageMap, createFileCoverage } = require('istanbul-lib-coverage');
const { mergeScriptCovs } = require('@bcoe/v8-coverage');
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);

/** Remap actual server/browser V8 ranges to fixture source; no runtime branch exclusions. */
export async function measureFixture(app, evidence, sourceAliases = {}) {
  app = realpathSync(app);
  const editorSource = join(app, 'node_modules/event-driven-design-editor/src');
  const editorDist = join(app, 'node_modules/event-driven-design-editor/dist') + sep;
  const sourceFiles = new Map();
  const expected = [...walk(join(app, 'app')), ...walk(join(app, 'lib')), ...walk(editorSource)].filter(file => {
    const equipment = file.startsWith(join(app, 'lib/equipment-source') + sep) && file.endsWith('.mjs');
    if ((!/\.(ts|tsx)$/.test(file) && !equipment) || file.endsWith('.d.ts')) return false;
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
    assert.equal(source.parseDiagnostics.length, 0, 'Invalid fixture source syntax: ' + file);
    sourceFiles.set(file, source);
    return !source.statements.every(node => ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) ||
      (ts.isImportDeclaration(node) && node.importClause?.isTypeOnly) || (ts.isExportDeclaration(node) && node.isTypeOnly));
  });
  const owned = new Set(expected), coverage = createCoverageMap({});
  const sources = [...walk(join(evidence, 'v8-server')), ...walk(join(evidence, 'v8-test')),
    ...readdirSync(evidence).filter(file => file.startsWith('browser-') && file.endsWith('.json')).map(file => join(evidence, file))];
  const groups = new Map(), aliases = new Map();
  const installedEquipment = join(app, 'node_modules/event-driven-design/examples/durable/equipment') + sep;
  for (const file of sources) {
    for (const script of JSON.parse(readFileSync(file, 'utf8')).result) {
      if (!script.url.startsWith('file:')) continue;
      const path = fileURLToPath(script.url);
      if (!existsSync(path)) continue;
      let canonical = realpathSync(path);
      if (Object.hasOwn(sourceAliases, canonical)) {
        const target = realpathSync(sourceAliases[canonical]);
        assert(owned.has(target), 'Unowned fixture alias: ' + target);
        assert(readFileSync(canonical).equals(readFileSync(target)), 'Fixture alias bytes differ: ' + canonical);
        aliases.set(canonical, target);canonical = target;
      }
      if (canonical.startsWith(installedEquipment)) {
        const target = join(app, 'lib/equipment-source', relative(installedEquipment, canonical));
        assert(owned.has(target), 'Unowned installed equipment source: ' + canonical);
        assert(readFileSync(canonical).equals(readFileSync(target)), 'Installed equipment source differs: ' + canonical);
        aliases.set(canonical, target);
        canonical = target;
      }
      if (!owned.has(canonical) && !canonical.startsWith(join(app, '.next') + sep) && !canonical.startsWith(editorDist)) continue;
      if (!groups.has(canonical)) groups.set(canonical, { scripts: [], captures: [] });
      groups.get(canonical).scripts.push({ ...script, url: canonical });
      groups.get(canonical).captures.push(file);
    }
  }
  const normalizedMaps = new Map(), contributions = [];
  for (const [canonical, group] of groups) {
    const path = canonical, script = mergeScriptCovs(group.scripts);
    let sourceMap;
    if (existsSync(path + '.map')) {
      if (!normalizedMaps.has(canonical)) {
        const map = JSON.parse(readFileSync(path + '.map', 'utf8'));
        map.sources = map.sources.map((source, index) => {
          if (canonical.startsWith(editorDist)) return resolve(dirname(canonical), source);
          const editor = source.match(/^webpack:\/\/[^/]+\/(?:\.\.\/)+src\/(.+)$/);
          if (editor) {
            const target = resolve(editorSource, editor[1]);
            if (owned.has(target) && map.sourcesContent?.[index] === readFileSync(target, 'utf8')) return target;
          }
          const local = source.match(/^webpack:\/\/[^/]+\/\.\/(.+)$/);
          if (!local) return source;
          const target = resolve(app, local[1]);
          return owned.has(target) ? target : source;
        });
        const content = map.sourcesContent ?? [];
        map.sourcesContent = map.sources.map((source, index) => {
          if (owned.has(source)) {
            const original = readFileSync(source, 'utf8');
            if (content[index] != null) assert.equal(content[index], original, 'Stale fixture source map: ' + source);
            return original;
          }
          return content[index] ?? '';
        });
        normalizedMaps.set(canonical, map);
      }
      const map = normalizedMaps.get(canonical);
      if (!map.sources.some(source => owned.has(source))) continue;
      sourceMap = { sourcemap: map };
    } else if (!owned.has(canonical)) continue;
    const generated = readFileSync(path, 'utf8');
    const prepared = sourceMap ? prepareCoverage(script.functions, generated, sourceMap.sourcemap) :
      { source: generated, functions: script.functions };
    const converter = convert(canonical, 0, { source: prepared.source,
      ...('map' in prepared ? { sourceMap: { sourcemap: prepared.map } } : {}) }, path => !owned.has(path));
    await converter.load();
    converter.applyCoverage('map' in prepared ? mappedFunctions(prepared.functions, prepared.source, prepared.map) : prepared.functions);
    const mapped = converter.toIstanbul();
    for (const [source, data] of Object.entries(mapped)) contributions.push({ captures: group.captures, script: canonical, source, coverage: data });
    coverage.merge(mapped);
  }
  for (const file of expected) if (!coverage.files().includes(file)) {
    const source = readFileSync(file, 'utf8'), missing = convert(file, 0, { source });
    await missing.load();
    missing.applyCoverage([{ functionName: '(empty-report)', isBlockCoverage: true, ranges: [{ startOffset: 0, endOffset: source.length, count: 0 }] }]);
    coverage.merge(missing.toIstanbul());
  }
  writeFileSync(join(evidence, 'fixture-source-aliases.json'), JSON.stringify(Object.fromEntries(aliases)));
  writeFileSync(join(evidence, 'fixture-contributions.json'), JSON.stringify(contributions));
  const report = coverage.toJSON();
  writeFileSync(join(evidence, 'fixture-coverage.json'), JSON.stringify(report));
  const failures = [];
  for (const path of expected) {
    if (!report[path]) { failures.push(relative(app, path) + ': missing source coverage'); continue; }
    const gated = withoutDelimiterCoverage(coverage.fileCoverageFor(path).toJSON(), sourceFiles.get(path));
    const summary = createFileCoverage(gated).toSummary();
    console.log(relative(app, path), JSON.stringify(summary.data));
    for (const metric of ['statements', 'lines', 'branches']) if (summary[metric].pct < 95) failures.push(`${relative(app, path)} ${metric} ${summary[metric].pct}%`);
  }
  if (failures.length) throw Error('Fixture coverage below per-file 95%: ' + failures.join('; '));
}
