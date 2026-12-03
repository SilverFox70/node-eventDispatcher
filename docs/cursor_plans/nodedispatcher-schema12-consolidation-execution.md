# Schema 12 consolidation — execution journal

Approved contract: SC12-r1, T0–T6, explicit user execution request December 2, 2026. Local only; no commit, push, PR, merge, publication or new app.

## Candidate and preservation

- Worktree `/private/tmp/nodedispatcher-sc12`, branch `feature/schema12-consolidation`, base `7012bf358100db04af0de2ef7a20c57975c62f0c`.
- Original checkout stays on master. Reference branch remains `da295aaa56b74ea27254620707e5ad3f503efdb2`; app remains `889da1159ab96c8519529f1d69601d277425933a`.
- Evidence root `/private/tmp/nodedispatcher-sc12-evidence`; 928-file preservation inventory `preservation-before.json` includes original dist, local assets/logs, app packs/archives and installed durable dependency.
- Disposable loopback PostgreSQL 18 container `nodedispatcher-sc12-pg`, port 55482. No existing container used or changed. Owned fixture will stop on closeout.
- Planning documents copied without reset/stash. No app environment files needed; no credentials copied. The temp checkout shell omitted nvm PATH; first npm invocation did not execute. Setup uses command-local pinned PATH, never global configuration.

## Release and task state

G1–G7 checked against SC12-r1 and unchanged source refs; T0–T6 authorized. Jira freshness N/A: user-defined library work. One runtime, raw transaction executor preconditions and effect ownership unchanged.

| Task | State | Evidence / next action |
| --- | --- | --- |
| T0 | complete | 928 protected files; offline dependencies; baseline `schema12-master-20261202`, check and PostgreSQL exit 0. |
| T1 | complete | C01–C04 source/packed commit, rollback, disconnect and racing submission assertions; public declarations pass. |
| T2 | complete | C05–C08 source/packed cleanup and races; shared-reservation sensitivity passed and restored. |
| T3 | complete | C09–C16/C21 source/packed evidence, atomicity, concurrency and ownership; exact-binding/single-link sensitivity passed/restored. |
| T4 | complete | C17 durable next.1 matches source/lock/installed package/generated consumer. Four tested tarballs retained with SHA-256. |
| T5 | complete | C18–C20 fresh setup, constraints, current-schema restore and three-process composition; 54 source +54 installed DB and 56 Next cases pass. |
| T6 | complete | Scoped docs/evidence review; 13-file coverage accepted; all 928 protected files/ref pins unchanged. Next dependency advisory retained separately. |

The authoritative condition ledger is C01–C21 in the plan. Journal records assertion/evidence dispositions, not a duplicate condition matrix. No current behavioral/coverage pass claimed yet.


## Implementation and scoped evidence

Extracted only durable-package deltas from `14d245b` and `da295aa` as reviewed patches, no cherry-pick/commit/branch merge. Shared staging algorithm is a characterization/extraction of the already-correct internal primitive; new direct caller-owned tests prove the exported boundary without claiming a missing-module failure as behavioral red.

- C01–C04: `postgres.test.js` caller-owned commit/rollback/disconnect case and racing same/conflicting/rolled-back winner case; both transactions open and `pg_blocking_pids` observed. Existing store-owned scope/caught-error/invalid-input assertions preserved.
- C05–C08: U abandonment case extended for absent/expired/invalid scope; `operations.test.js` general cancel/cancelProgress case failed on master at actual `prepared` versus expected `abandoned`, then passed. Explicit lock/race case covers abandon-before-permit, committed permit while response pending, shared prepare serializing before/after abandonment. `signals.test.js` and `joins.test.js` exercise populated cleanup via the public prepared-abandonment command.
- C09–C15/C21: U exact mismatch case failed on schema 011 at `INVALID_PROVIDER_EVIDENCE`, then passed on 012. Added DB-trigger failure before audit commit demonstrates complete settlement rollback and safe retry after reopen; same/distinct-key concurrent commands settle one failure; foreign evidence and ABSENT/PENDING/UNAVAILABLE preserve hold. Progress reads show mismatch/abandoned states and remain read-only.
- Focused outputs: `staging-abandon-green.log` 12/12; `schema12-focused.log` 41/41 across postgres/operations/reconciliation/timing/signals/joins/progress. These are intermediate receipts, not final acceptance.
- C20 source proof: `process-composition.log` 1/1. Separate admission process stages with direct pg plus one business row; a distinct provider worker is killed after actual HTTP acceptance; a fresh resolution process validates captured provider binding and records mismatch; later revision sends once. One original send, no old success packet/continuation, one business admission and one run; no app action resubmission. Final installed repetition pending.

### SC12-E1 — mechanical current-consumer metadata amendment

Source inspection found `scripts/test-next.mjs` retained durable `1.0.0` tarball filename/version in generated fixture metadata. R5 requires coherent current consumers, so T4's allowed implementation scope includes this harness's generated package/lock metadata. It now derives names/version/filename/integrity from actual packed artifacts for core/editor/artifacts/durable. No UI/API/provider semantics change or new app. Existing checked-in fixture dependency policy remains a harness input; the generated isolated consumer installs the actual candidate. This is a necessary internal consumer update under the approved R5 scope, not customer compatibility work.


## Sensitivity and package identity

Three approved guard bypasses were applied only in the candidate, compiled, tested, then source-hash restored and rebuilt (`sensitivity-results.json`). Each selected test exited 1 at a behavioral assertion:

- Shared-live-link predicate bypass: U's prepared abandonment test observed premature `abandoned` instead of `prepared` while another linked run remained live.
- Single-link restriction bypass: “mismatch cannot replace a successful result or settle an operation shared by two steps” detected the missing required rejection.
- Exact-binding equality bypass: “an attributable mismatch…” detected acceptance of foreign revision evidence instead of `INVALID_PROVIDER_EVIDENCE`.

Final untouched-source suites run after restoration. No mutant output counts as accepted coverage or a product change. The shared staging extraction uses characterization rather than manufactured red; the cancellation and mismatch behaviors have actual pre-change failures retained separately.

T4 sets durable `1.0.0-next.1` and its lock entry, derives generated workspace dependencies from manifests, and declares/tests new public API types in the packed consumer. T5 replaces the schema-9 manual seed with current-schema `seedCurrent`, using the existing authoritative approval SQL. The historical seed export/path has no alias. Clean setup/retained identity/current backup-restore remains; customer upgrade/coexistence testing was removed from the adoption drill. New SQL constraint proof asserts state/intent/abandoned checks on actual persisted prepared operations.


## Final condition and quality acceptance

C01–C21 are closed by the named assertions above and final `final-postgres-accepted.log` (54 source cases plus the same 54 from actual installed tarballs). C15 explicitly includes rejection of preparing the old mismatch identity in a fresh run (`EXTERNAL_OPERATION_HELD`) and a late valid computed result (`OUTCOME_CONFLICT`), with the retained sole `PROVIDER_MISMATCH` outcome/null packet/null successor asserted. `commitStep` deliberately checks an existing conflicting receipt before run termination; its existing ordering was preserved rather than changing production to fit the initial test's guessed code.

C16 disposition: the routed external-prepare refusal is executable through the current routing test. Confirmed routed settlement's `PROFILE_INELIGIBLE` branch cannot be reached by a legal public setup: preparation requires `NOT routing_enabled`, and profile pins are checked before reconciliation. No impossible/corrupt persisted fixture was fabricated. The retained defensive guard is source-classified; it accounts for the unhit branch at `postgres/reconcile.ts:83`. All new reachable changed guards have behavioral assertions. Migration 011's historical reservation backfill is inert during a fresh 001–012 transaction before tables become available to runtime writers; it is preserved SQL history, not a customer-upgrade acceptance promise. Fresh setup and actual constraint rejection are DB-proven.

Final gates:

| Gate | Actual result / retained output |
| --- | --- |
| `npm run check` | PASS, `final-check.log`; final SQL/late-commit assertion edits additionally pass scoped ESLint, with no production/type change since this check. |
| `npm test` | PASS with isolated verification index, 314 core +11 source-inspector; `final-core-rerun.log`. Initial guidance-copy failure on deleted legacy seed is retained, not a runtime failure. Real candidate/original indexes are unchanged. |
| `npm run test:durable` | PASS, 6 profile cases, profile per-file gate and installed public declaration/model checks; `final-durable-rerun.log`. Initial overlapping-build setup error corrected by running after completed core declarations. |
| `npm run test:postgres` | PASS, 54 source +54 installed cases, per-file gate and type/model checks; `final-postgres-accepted.log`. Prior constraint-fixture and late-error expectation failures are retained and excluded from acceptance. |
| Current-candidate adoption/restore | PASS, `final-adoption.log`; clean schema 12, synthetic newer-schema refusal, retained evidence/identities, exact binding resume, native pg_dump/pg_restore 18.6, real workspace builds. |
| Next consumer | Composed acceptance PASS, 56 browser/HTTP cases, zero skips, per-file fixture coverage and deliberate unexecuted-canary rejection. Original `npm run test:next` exited 1 for the existing framework dependency advisory after successful compile/typecheck. Its normal unchanged retry completed the build, then the existing browser/HTTP/coverage tail completed (exit 0). |

Next evidence remains at `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/fbp-next-FlBfaC/evidence`, with resume driver/output under the main evidence root. Initial advisory and temporary resume-driver helper-import failures are kept; fresh V8 directories were used for accepted build/browser measurement. No dependency version, framework source, security flag or application setting was changed to obtain the result. The resumed steps use the same installed candidate/artifacts and existing test/coverage helpers; no shortened assertion suite. The original aggregate command's nonzero advisory exit is not relabeled zero.

The unchanged fixture pin Next 16.4.3 has a documented dependency advisory ([upstream advisory](https://github.com/vercel/next.js/security/advisories/GHSA-f3mh-rxg3-f5g2), affected through 16.4.4). This is a separate fixture-dependency follow-up before publication, not a schema-12 runtime change or a claim that the isolated fixture exercises the advisory's Edge-cookie path. No upgrade agent/background app was started. Schema-12 functionality is accepted locally; no security/release waiver is inferred.

### Coverage, structure and artifact provenance

- `changed-file-coverage.json`: all 13 changed durable source files have 100% statements/lines, minimum branches 98.1481%; every file exceeds 95%. All-files source mapping includes new `prepared-abandonment.ts`. Type-only changes are conservatively included at whole-file scope.
- `coverage/schema12-adoption`: real workspace generator measures 100% statements/lines/branches/functions. Seed/drill/test-next/packed worker code is verification-only and not shipped as durable runtime; its assertion/consumer proof is retained, with no invented runtime percentage.
- Runtime/migration contents across all 50 files match U's reviewed source exactly; the feature was extracted onto master without merging the reference branch's unrelated history. Product source files remain small/cohesive. The larger operations/reconciliation test files intentionally retain their single owning DB fixture and visible protocol assertions; shared contention logic is a focused test fixture, not a runtime framework.
- `artifact-hashes.json` and `next-artifact-metadata.json` retain four tarballs actually installed in the accepted Next consumer, including durable `1.0.0-next.1`. Source/lock/installed manifest identity was checked separately. Core remains `1.0.0` and independently installable.
- `preservation-after.json`: 928/928 protected files unchanged, zero missing; original master, U and app refs unchanged. No app installed dependency/pack/archive or original ignored dist replacement. No commit/push/PR/merge/publication and no new app.

The machine-readable rollup is `acceptance-summary.json`. Source/config identity is base HEAD plus the final local candidate patch; raw outputs include exact executed failures and accepted reruns. Future broader APIs/composition, raw-executor lifetime enforcement and independent usability remain outside this consolidation. The next app requires separate user direction.


## Local recovery bundle and closeout

Recovery/evidence archive (local-only archive: `../../coverage/nodedispatcher-schema12-20261202-evidence.tgz`) · SHA-256 `66920d7902feb8284e09504a32eb9ca9e29f50adfa9bfd28b17dbedfc808c82b` · runtime patch SHA-256 `29dae9a22d6b942306489eedbbb39cfde1fbddd8f69a1a45a6a0fea1e05c0d0d`. The archive contains the exact uncommitted runtime/config/test patch against `7012bf3`, approved plan, journal snapshot, tested tarballs, coverage, raw failure/accepted logs and preservation receipts. It excludes dependency caches and original 2919 payload/evidence contents. The archive's journal snapshot precedes this hash-pointer paragraph; its runtime patch and proof are final. No original archive was replaced.

PostgreSQL cleanup observed zero remaining test databases; the task-owned container `nodedispatcher-sc12-pg` is stopped (image `sha256:e3d24f6906d0760bf4da0dae872415391ededefad23fd471c47dc53b0ddf3c42`). Other containers were untouched. Final documentation checks passed: 210 Markdown files/1317 local links, 24 slices/99 condition owners in the candidate before this archive pointer; final rerun follows closeout. Runtime test/build results above are not invalidated by this documentation-only pointer.

Implementation: complete locally. Behavioral proof: verified at the stated consumer boundaries. Coverage: passed for changed runtime files and the planned workspace tool. Publication: not requested/not performed. Independent application/usability work: not started. The existing Next dependency advisory remains explicitly recorded, not suppressed or automatically upgraded.
