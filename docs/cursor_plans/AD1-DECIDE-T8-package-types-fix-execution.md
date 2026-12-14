# T8-PACK-TYPES-01 — installed declaration dependency fix

Date: December 14, 2026. Status: implemented and verified locally; no publication.

## Authorization and bounded contract

User: “Proceed with one bounded package-declaration fix and rerunning the failed package checks.” This releases one metadata fix under ED1-r4/AF1-r2; no API, runtime, schema, application, UI or new design work. The owning boundary is T6's public read declarations. [Original T8 journal](AD1-DECIDE-T8-execution.md) and all earlier revisions remain unchanged. Branch `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; preexisting dirty work preserved.

Fresh task root: `/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-pack-types-kf7qwab9`. Contract/condition ledger and proof journal are inline here; no separate breakdown is needed for this one approved defect. Applicable guidance: agent map, architecture/status, scope/module/verification/readability rules, development guide, isolation procedure, ticket-handler workflow and shared execution contract. Existing T8 red evidence was checked and reproduced before edits. No unresolved product decision or external integration prerequisite.

## Diagnosis and change

The exported declaration chain imports `node:async_hooks` and `pg`. The package supplied `pg`, but its types were dev-only and Node types came from the repository's development environment. Clean installed consumers therefore failed strict tsc with TS2591/TS7016.

`packages/durable/package.json` now declares exact `@types/node` 26.6.6 and `@types/pg` 8.23.1 as ordinary dependencies alongside unchanged `pg` 8.23.1. The workspace lock and Next fixture lock record the same dependencies and their existing transitive types. Versions, package exports, runtime source, generated declaration contents, capability branding and test assertions are unchanged. No type shim, ambient fake or skipLibCheck was added. This is a declaration installation fix, not a behavioral amendment.

## Released task and condition evidence

| Condition | Exact proof | Result |
| --- | --- | --- |
| Before fix, installed public declarations fail without repository ambient types | `evidence/red-packed.log`: existing `packed.cjs` strict nodenext tsc produces TS2591/TS7016 after fresh core/durable builds | Reproduced red |
| Dependencies reach a genuinely installed consumer | `evidence/durable-r2.log`: actual offline pack/install, 15 profile cases, passive model boundary and strict `durable-types.mts` compilation | Passed |
| Independent repeat of the previously shared failed packed stage | `evidence/packed.log`: second clean installed tarball consumer, same unchanged test and strict compiler flags | Passed |
| Existing source/type consumers remain valid | `evidence/types.log`: `npm run typecheck`, including `test/types/tsconfig.json` | Passed |
| Fixture lock agrees with new local durable tarball | `evidence/next-lock-install.json/.log`: fresh Next dependency consumer with four actual local tarballs, offline `npm ci --ignore-scripts` | Passed; no Next build/server/browser run |
| Existing durable profile numeric gate | `evidence/durable-r2.log` and `source/coverage/durable/coverage-final.json`: existing eight-file statements/lines/branches >=95% gate | Passed unchanged |

Commands run with pinned Node 26.13.0/npm 11.20.0 in the isolated source copy, fresh TMPDIR/cache and a constructed environment without database/provider targets. The filesystem retention hook only defers deletion of immediate owned `fbp-installed-*` directories; it changes no product queries or package assertions. All new consumers and attempts remain. No PostgreSQL or container operation was required. The successful Next lock install disabled lifecycle scripts and started no runtime.

The first post-change `test:durable` attempt passed its profile/coverage stage, then installation failed ENOTCACHED for the exact pinned @types/pg archive. Its log is retained as `evidence/durable.log`; this was a cache setup failure, not a declaration pass. Only the locked integrity-addressed cache blob was read and verified from the existing local cache, copied into the owned cache, and used for the successful retry. No registry access or version resolution upgrade occurred. The initial preservation checker used unavailable Python `hashlib.file_digest`; the corrected checker uses streaming SHA256 and makes no data changes.

## Preservation and remaining limits

Original T8 source archive, custody index, evidence, database dumps, stopped fixtures and journals are retained without edits. `evidence/t8-preservation.json` verifies all 3,270 indexed T8 proof files and the original sealed source archive. Additional current primary/protected/archive checks and a supplemental source bundle are recorded in the final receipt. This task does not silently reclassify historical loss as success.

Unresolved: 129 overwritten reports, 114 cleared raw traces, one separate initial unsealed browser capture, unavailable original T0 protected-before map, original T7 startup metadata never recorded, and **21 T8 disposable database states dropped before backup**. The latter states are not recovered by passing package tests; all original disclosures remain. No new custody loss was introduced by this DB-free task. Earlier native/browser/recovery results remain applicable to unchanged executable code; those expensive suites were not repeated. No new full PostgreSQL or browser acceptance claim is made.

## Result and boundary

Implementation: complete metadata/lock fix. Behavioral verification: installed profile/passive-model checks pass; runtime implementation unchanged. Quality: both failed packed/declaration stages, source/type consumers, durable numeric gate and fixture lock installation pass. Coverage: no new executable production code; existing numeric profile gate retained. Custody: previous exceptions remain unresolved. Publication: not requested, no commit/push/package publication. Realberry was not accessed or affected.

Next: assess the existing acceptance result and explicit custody exceptions for a local checkpoint decision; no further design review loop or new implementation is implied.
