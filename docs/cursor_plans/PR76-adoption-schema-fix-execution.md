# PR #76 — adoption/restore schema qualification fix

Date: December 14, 2026. Status: implemented and verified locally; authorized push to PR #76, manual merge only. Parent checkpoint: `921a459132605538d4a7eff08bf21dee25bc1ace`, existing branch `codex/ed1-t0-setup`.

## Approved bounded contract and baseline

User authorized fixing the adoption/restore check's schema-version assumptions, verification in fresh isolated fixtures, and pushing to existing PR #76. No product migration, API, UI, dependency, threshold or schema contract changes. Test harness plus this journal/map are the only committed delta. Applicable ED1-r4/AF1-r2 contracts remain unchanged. Ticket-handler/shared execution contract and repository isolation/preservation rules were applied. This inline contract/ledger covers the one released test task; no new product decision or roadmap review is required.

CI run `49367403375`, job `151930728475`, failed in `scripts/test-durable-adoption.cjs:106` with `13 !== 12`. PostgreSQL tests and crash qualification passed before that failure; all four other original CI jobs subsequently passed. Original logs and disclosures remain unchanged. Fresh task root: `/private/tmp/nodedispatcher-pr76-schema-fix-pfsbuiet`; raw red/green, exact commands/exits and retention/backup receipts live there.

## Fix and condition proof

One named explicit `supportedSchemaVersion = 13` replaces the legacy schema12 assumptions. Keeping the expectation explicit makes a future schema bump require deliberate restore qualification. The future-version guard now uses supported+1, version14; supported13 is no longer incorrectly treated as unsupported.

| Condition | Actual assertion / retained proof | Result |
| --- | --- | --- |
| Old harness fails against the actual current installed package | Fresh owned source build, fresh installed tarballs and newly created DB; `evidence/red.log`, line106, actual13/expected12 | Reproduced red |
| Migration accepts current version | Source DB and separate fresh DB both assert version13 after real installed migration | Passed in `evidence/green.log` |
| Native restore preserves schema/history | Real PostgreSQL18.6 pg_dump/custom archive and pg_restore/single transaction; restored marker13, retained history fingerprint equality | Passed |
| Future version is rejected without resetting marker/history | Set marker14, actual migrate subprocess must exit1 with UNSUPPORTED_DURABLE_SCHEMA; marker remains14 and retained history equals pre-refusal snapshot; fixture reset to13 afterward | Passed |
| Existing adoption safeguards continue | Retention DELETE/TRUNCATE refusals, missing archive/evidence, approval replay/single signal+delivery, independent source remains queued, new packed approval, workspace registry mismatch holds work, corrected workspace resumes | Entire unchanged surrounding check passed |
| Isolation retention is effective | Probe creates a new DB, attempts routine DROP, verifies DB still exists; parent and actual installed `pg` modules are patched as loaded, with each deferred DROP verified in pg_database | Probe/red/green retention logs retained |
| Scoped quality | Existing ESLint configuration on changed harness; no declaration/runtime changes or new production coverage denominator | Passed, `evidence/lint.json` |

The original full script ran unchanged for red before the code edit. Green ran the complete corrected adoption/restore script, not just a version assertion. Core/artifacts/durable were built from an isolated Git source export with copied pinned dependencies and owned offline cache. No old output path was rebuilt or reused as new evidence.

## Fixture custody and preservation

New labeled PostgreSQL18 container, exact manifest/container/volume checks, loopback-only dynamic port, no host bind mounts, constructed environment and no inherited application credentials. The only permitted database names are newly created s51 test databases and the retention probe. A temporary Node preload patches each actual CJS `require('pg')` Pool and defers only teardown DROP statements for DBs created by that same process on that exact fixture. It does not mock migrations, assertions, transactions, restore or business queries. This avoids the earlier T8 wrong-pg-instance failure. Immediate owned installed-consumer and adoption-output directories are also retained. The preload/provisioning tools remain local proof orchestration, not product changes.

All created databases must remain present in the final inventory and receive SHA256-verified native dumps plus successful pg_restore --list before stopping the exact owned container. The final fixture/dump receipt is under `/private/tmp/nodedispatcher-pr76-schema-fix-pfsbuiet/recovery/databases/receipt.json`; the container, volume, source DBs, restored DB and raw archive remain retained. No cleanup or deletion is performed. Existing archive/protected-file identities are verified before commit/push; final commit/remote/preservation identities are recorded separately in `/private/tmp/nodedispatcher-pr76-schema-fix-pfsbuiet/evidence/final-receipt.json`.

## Loss disclosures remain unresolved

129 overwritten reports; 114 cleared raw traces; one separate unsealed raw browser capture; unavailable original T0 protected-before map; original T7 provider startup metadata never recorded; **21 T8 disposable database states dropped before native backup**. Passing this check and new native backups do not recover any earlier state, waive a custody failure or establish a replacement preservation baseline. Original [T8 journal](AD1-DECIDE-T8-execution.md), [package fix](AD1-DECIDE-T8-package-types-fix-execution.md) and [checkpoint](AD1-DECIDE-local-checkpoint-execution.md) are preserved unchanged. All four sealed archives and 2919 evidence remain untouched.

## Result and publication boundary

Implementation: test assumptions corrected with stronger restore/refusal assertions. Behavioral proof: full installed migration/native restore/adoption/workspace check passed on newly created DBs. Quality: scoped lint passed; guidance/whitespace and custody/commit checks recorded separately. Coverage: no production code changed; existing production numeric receipts remain applicable. CI: original failure recorded; pushed revision needs its own hosted result and is not declared passing in advance. Publication: only this bounded commit/push to existing PR #76 is authorized; merge belongs to the user, auto-merge stays disabled, no package publication or Realberry operation.
