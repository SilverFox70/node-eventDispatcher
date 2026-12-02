# Source-backed node inspection

This optional checkout tool connects explicitly mapped graph nodes to their
implementation source, parameter declarations, call-site arguments, conditions,
SQL templates and business schemas. It reuses the existing graph diagram.
It runs locally with an authored source document; the runtime inventory API
continues to carry graph metadata and recorded diagnostics.

## Consumer integration

The host owns its graph definitions, checkpoint mappings, schemas and source
export policy. The neutral greeting example in example/document.mjs shows a
complete document with real typed graph ports and an actual named handler.

From a consumer that already has an esbuild build function and React:

    import { sourceIndex } from '/checkout/scripts/source-inspector/source-index.mjs';
    import { buildInspector } from '/checkout/scripts/source-inspector/build.mjs';

    const index = sourceIndex(projectRoot, { aliases: { '~/': 'src/' } });
    const handler = index.ref('src/greeting.ts', 'greeting');
    index.expand([handler], 3);
    const data = { version: 1, flows, schemas, ...index.snapshot() };

    await buildInspector({
      data,
      sourceRoot: projectRoot,
      out: outputDirectory,
      bundle: esbuild.build,
      resolve: name => consumerRequire.resolve(name)
    });

The build function accepts esbuild's options. The consumer resolves its own
React, react-dom and event-driven-design/model dependencies, keeping a single
React instance. No packages are installed by this tool. TypeScript is the
checkout's existing development dependency. No core/editor package dependency
or runtime export changes are required.

Serve the explicitly built directory on loopback:

    node scripts/source-inspector/serve.mjs --dir /path/to/output --port 54546

The local server serves only index.html, app.js, style.css and graphs.json.
No host filesystem browsing or provider/workflow execution endpoint is added.

## Source document

Version 1 contains:

- flows: unique id/title, a graph InspectionSource with run:null, and nodes
  keyed by graph node ID. Each node supplies functionIds and optional contracts,
  context/output descriptions, bindings, notes and display label.
- declarations and files: sourceIndex.snapshot() output. Named relative imports
  and explicitly configured aliases are indexed to a bounded depth; file
  locations and SHA-256 accompany each exported declaration.
- schemas: named objects with json and optional declaration/description.
  The host supplies its actual business schema; it can use its validator's
  JSON-schema conversion. The graph's actual in/out descriptors are always
  displayed independently, including genuinely unrestricted {} schemas.
- Optional flow subtitle plus title, caption, initialFlowId, initialNodeId and notice customize the
  presentation. Node contractRoles label schema roles; notes may link additional
  declarations. App-specific names and binding rules belong in the host.

validateInspectionData checks graph topology and references.
verifySourceSnapshot checks current bytes before building; changed source
requires rebuilding the document. No snapshot is silently treated as current.

## Interpretation and scope

The source index reads only explicitly referenced files beneath the chosen root.
Paths and symlinks cannot escape that root. Cyclic imports terminate, ambiguous
lexical names remain unresolved, and identifiers on the same line have distinct
source IDs. Method dispatch, external dependencies and references beyond the
chosen depth remain visible as call expressions without guessed targets.

Call-site lists include conditional alternatives and nested callbacks. They
describe source, not the calls taken by a particular run. Concrete argument
values, packet payloads and secrets from the running process are not captured.
Source exports may contain authored literals: hosts choose and review what
source they expose. This is an opt-in local developer view, separate from live
diagnostic capture and the browser-safe public runtime inventory.

Functions & parameters permits source/type/call navigation with backtracking.
Contracts & schemas separates graph ports from host business validators.
Graph definition retains the authoritative topology metadata. No graph contract
is strengthened to make the display appear more specific.

## Verification

    npm run test:inspector
    npm run lint

Tests use a neutral greeting graph, actual contract constructors and the real
diagram renderer. They cover source/schema fidelity, aliases and SQL arguments,
ambiguity/cycles/path boundaries, stale source refusal, rendering/escaping, the
consumer build adapter and the loopback asset server. A consumer build/browser
check is still needed for its concrete mapping and bundler. The application
retains those checks.

See [the verification receipt](VERIFICATION.md) for checked boundaries and measurement scope.
