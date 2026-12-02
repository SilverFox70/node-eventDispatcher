# Reusable source-inspector verification

Recorded December 2, 2026. Candidate is the source-inspector feature over public
base aa18c6b1d609ca1fdbe4fe14f042537bde201816.

The reusable viewer, source index, preview builder/server and neutral greeting
example live in this repository. Consumer-specific graph mappings, schemas and
binding descriptions remain in the consumer. Runtime source, graph contracts,
package exports and dependency versions are unchanged.

## Checks

- Pinned Node 26.13.0: npm run check passes (build, core/type-consumer checks,
  repository lint, editor/artifact/durable builds).
- npm test passes in an isolated source snapshot: 314 core tests and 11
  inspector tests. Final inspector assertions additionally exercise the real
  preview CLI, its missing-directory refusal and bounded child cleanup.
- Final repository lint and guidance integrity checks pass.
- Existing consumer mapping checks pass: five tests, real esbuild bundle and
  six graph views verified in-browser. A separate neutral greeting bundle
  verifies reusable source navigation and actual typed port schemas.
- Browser checks verify nested calls/SQL, provider argument construction,
  independent business schemas and optional generic header fields, with no
  console errors. No workflow or provider is invoked by these definition views.
- An explicit MJS V8 scope measures the shared backend helpers through neutral
  tests and a real consumer build: 99.66% statements/lines, 96.74% branches and
  100% functions. This scope excludes JSX and example/test modules; UI behavior
  has separate React rendering and browser evidence. These percentages are not
  whole-project or application acceptance coverage.

Tests cover stale-source refusal, graph/reference consistency, same-line
declaration identities, aliases, lexical shadows, cyclic imports, root/path
boundaries, schema roles, source escaping and loopback asset restrictions.
Unresolved dynamic calls remain visible without guessed implementation targets.

## Verification environment and preservation

Broad builds/tests run in a source copy to retain the existing generated
worktree artifacts and packed archives. The guidance fixture requires a Git
index; the isolated dependency symlink is excluded from it. Initial isolation
setup failures were superseded by the clean passing run. A preview test port
parser was corrected and its wait bounded before accepted CLI measurement.

The previous development branch and unpublished runtime commits remain intact.
This feature is based on the public revision above, so pushing it does not
publish that unrelated work. Consumer changes are committed locally only.
Both existing worktrees and original packs/assets are retained; no pack or
dependency replacement is needed to use the extracted tool.
