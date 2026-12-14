# ED1 T0 — owned setup and baseline execution

December 6, 2026. Approved scope: the user's explicit request to execute **T0 only**, keeping everything local and preserving all prior evidence/archives. Contract: [ED1-r4 T0](AD1-DECIDE-plan-r4.md#t0--owned-setup-preservation-and-missing-baseline-ux-environment), with the [ER17-A1 addendum](AD1-DECIDE-T6-read-snapshot-addendum.md) retained for later T6. Product implementation, commits, pushes and publication are excluded.

## Release and provenance

| Task | Release / prerequisite | Current disposition |
| --- | --- | --- |
| T0 | RVR4 independently reviewed setup; explicit user execution request; G1–G7 scoped setup ownership/proof walkthrough | Complete locally; setup/baseline proof verified |
| T1–T8 | No execution request for these tasks | Not released; no profile/runtime/schema13/business graph/UI work |

Branch `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. Branch creation carried all dirty documents intact; no commits. Node26.13.0/npm11.20.0 match the pins. This is an unnumbered local setup task, not an FBP slice or Jira ticket; existing source/requirements and RVR4/ER17-A1 are its freshness record. No remote source verification or Notion status update is claimed for this local-only execution.

Owned root: `/private/tmp/nodedispatcher-ed1-t0-ql3y_tjg`. The pre-edit inventory records 818 checkout files and 1284 existing coverage/evidence files with hashes/modes. `baseline/` is a copied checkout with copied dependency installation and a task-owned cache cloned from the prior audit cache. It preserves the prior runtime source/config/lock bytes, with isolated Git metadata and a local core package link needed by existing tests/direct durable imports. It is a dirty-checkout source snapshot, not a pristine commit checkout. Primary build outputs are not used for testing or modified.

## Setup contract and custody proof

[Lifecycle README](../../examples/durable/equipment/environment/README.md) owns the exact supported commands. New environment scripts expose setup/status/stop/snapshot/restore with an explicit canonical manifest path. Setup reserves a private receipt/resource directory and append-only event log before Docker/service mutation; container ID/name/image/ownership labels, loopback ports, database, input digests and provider PID/URL are retained. Stop is scoped and retains all resources. Cleanup is not implemented and defaults to refusal. No old Docker/Supabase service is reused or deleted.

C26 T0 custody assertions are in `test/next/equipment-fixture.cjs`: missing/relative manifest, cleanup, unknown receipt, existing setup receipt and forged receipt all refuse before the Docker tripwire. Tests were authored before resource creation. The initial absent-CLI failure is retained as **scaffolding absence**, not a behavioral red. Initial canonical-path fixture errors were corrected to use realpath before the six checks passed. No artificial runtime regression was manufactured.

New PostgreSQL18 fixtures use an already-cached immutable image and dynamic 127.0.0.1 mappings. The provider is a health/stop-only lifecycle process, with zero equipment effects and no business endpoints. Schema12 comes from the unchanged existing store.migrate, not hand-written application schema or future migration13. Native custom-format pg_dump/pg_restore verify backups and restore only to newly reserved database names. Restore comparison covers version, table/column inventory, row counts and the fixture marker; actual application recovery is out of scope.

## Preparation failures and bounded corrections

All initial exits/logs remain in evidence:

- Sandboxed core/package/coverage localhost servers failed EPERM. Corrected runs need local execution outside that socket restriction; this is not established product debt.
- Guidance characterization requires Git enumeration; the initial snapshot lacked Git metadata. Initialized a new isolated repository without commits, preserving source bytes.
- Direct durable imports require the optional package's peer core resolution; added a core package symlink only inside the isolated copy. The first container was stopped and retained after the failed import; its manifest remains.
- Two initial baseline runners overlapped rebuilds in the same copy. Missing-dist/pack results from that overlap are invalid preparation evidence, not product regressions or passes. Subsequent affected gates must run sequentially after both runners finish.

The exact baseline logs and results live under `evidence/`; accepted runs are listed at closeout. No failure is silently converted to a passing baseline.

## Verification and closeout

**T0 complete locally.** T1–T8 remain unreleased. No product implementation, commits, pushes, package publication or Notion writes occurred.

Accepted baseline ID: **ED1-T0-baseline-20261206**, `evidence/accepted-baseline.json`. All eight existing quality commands passed against unchanged product source in the isolated snapshot:

| Command | Accepted raw log | Exit |
| --- | --- | --- |
| npm run check | baseline-check.log | 0 |
| npm test | final-baseline-test.log | 0 |
| npm run coverage | final-baseline-coverage.log | 0 |
| npm run test:package | final-baseline-test-package.log | 0 |
| npm run test:durable | baseline-test-durable.log | 0 |
| npm run test:artifacts | final-baseline-test-artifacts.log | 0 |
| npm run test:postgres | runtime-baseline-test-postgres.log | 0 |
| npm run test:next | runtime-baseline-test-next.log | 0 |

PostgreSQL/Next acceptance used the owned live fixture, not any old participant/2919 database. Next's 56 checks passed; its retained evidence is `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/fbp-next-40x6rT/evidence`. No future-native conditions are closed by these current-runtime baseline greens.

New setup code: targeted ESLint passed; eight offline custody/ownership tests passed. Twelve distinct boundary fault cases cover provider receipt/health/stop, missing backup, table-name guard, restore content mismatch, unsupported baseline version, nonloopback binding, database-not-ready, schema mismatch and default runtime-root behavior. Their deterministic doubles create no Docker resources or real databases. Controllers and assertion outputs remain in the owned root (`fault-guards.py`, `fault-guards-extra.py`, `evidence/fault-guards*.json`). The system Python/Xcode-license preparation failure is retained; tests switched to the already installed interpreter, with no global configuration change.

Actual live proof is separate: `live-assertions.py`, `evidence/live-assertions.json`, `verified-snapshot.json`, `verified-restore.json` and `corrupt-backup-refusal.json`. A verified native dump restored into a newly reserved database; schema12, table/column inventory, row counts and custody marker matched. The corrupt test used a separate new file; the verified original dump stayed unchanged, and refusal preceded createdb. The revised table inventory guard was tested after correcting its rejection of the valid digit in t0_custody_probe. Earlier partial fixture and lower-strength marker-only rehearsal receipts remain preserved.

All three new environment modules are measured at **100% statements, lines and branches per file** in `environment-coverage/coverage-final.json`; the existing 95% threshold checker passed. All-files c8 includes every new .mjs module, including the separate provider child. Captures older than the final source revision were retained but excluded from merging. This is focused T0 measurement using the existing c8/threshold tools, not a hidden relaxed gate or a replacement for T6/T8's planned Next-copy/all-files integration.

Final resources: **four new T0 containers stopped and retained**, including the two partial setup attempts; both health-only provider ports and every recorded PostgreSQL port refuse connections. All four manifests, all databases/restored copies, volumes, verified dumps, corrupt negative fixture, journals, initial failures and raw logs remain retained. `evidence/resources-retained.json` is the inventory; there is no deletion authorization. The final reusable receipt is `verified-manifest.json`; another setup must use a new manifest, since stopped resources are retained rather than implicitly restarted.

Primary preservation: final receipt compares the 818 original checkout hashes and the 1284 pre-existing coverage/evidence hashes/modes. Only the documentation map changes among existing checkout files; additions are the T0 environment, its test, journal and append-only workflow log. Existing runtime/source/tests/config, all earlier ED1/AF1/AI1 revisions/reviews, 2919 work and archives remain untouched. HEAD is unchanged. Guidance integrity and tracked/untracked whitespace checks pass. Exact final comparison: `evidence/verification-receipt.json`.

Completion dimensions: setup implementation **complete**; scoped custody/live backup-restore proof **verified**; baseline and new-tool quality gates **passed**; publication **not requested / not performed**. T0 closes its C26 custody/baseline portion only, not native C01–C25 or final C26 application/adoption acceptance. No human/agent usability or future API verification is claimed.

Next bounded task is T1 profile classification/exact pins, only after separate user authorization. Do not begin T2 migration13, native effects, business graph or UI from this setup receipt.
