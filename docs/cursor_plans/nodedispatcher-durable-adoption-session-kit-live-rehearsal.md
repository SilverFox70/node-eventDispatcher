# Revision-3 live PostgreSQL custody rehearsal — December 4, 2026

**Live capture, archive verification, native restore and revision-3 cleanup passed on a new disposable author fixture.** The restored data remained intact after original source databases/roles were deleted. No participant session, admission implementation, application worker or HTTP provider was started. All kit code remains unchanged; no commit, push, package publication or external synchronization.

This closes the previously declared live SQL custody verification boundary for this bounded fixture. It does not establish independent adoption/usability, a real application integration, arbitrary external-provider recovery, point-in-time recovery or performance guarantees. The [revision-3 review](nodedispatcher-durable-adoption-session-kit-r3-review.md) retains its earlier DB-free acceptance history.

## Inputs and isolation

Root: `/private/tmp/nodedispatcher-ad1-r3-live-icfno_rc`, located through ignored `coverage/nodedispatcher-ad1-participant-kit-r3-live-active-root.txt`. Revision-3 kit input SHA-256 remains `e6d13b7360dbb846e91d88a3111696bec891e0ac41ec95069ba5aa9b2a44fea4`. Exact copied Python toolkit hashes match the sealed kit (`evidence/tool-identity.json`); capture/seal/verify/cleanup ran through the unchanged actual CLI and native Docker, with no resource interceptor.

Retained image: `postgres@sha256:e3d24f6906d0760bf4da0dae872415391ededefad23fd471c47dc53b0ddf3c42`, PostgreSQL client/server **18.6**. Image pulls were disabled. New named volumes and containers have a unique rehearsal nonce/role and session label. No old fixture was started or reused. Source binds only `127.0.0.1:55486`; restore has network `none` and no published ports. Their native PostgreSQL system identifiers differ. Exact IDs, labels/image/mounts and server identities are retained in `fixture-source.json`, `fixture-restore.json` and `plan.json`.

Both subject source/artifact templates were copied into the rehearsal root with fresh Git indexes and no commit/remotes. A fresh offline fixture install/build used the retained cache seed and exact tarballs; both admission bodies stayed incomplete. The unchanged setup script created the two existing subject schemas and separate provider databases. The durable public migration API ran twice and schema version **12** was observed. This is trusted setup and synthetic SQL proof, not another application or participant integration.

## Native proof

| Stage | Observed result |
| --- | --- |
| Setup and author-only sentinels | 4 generated application/provider databases, 4 generated restricted roles, both subject schemas; JSON/Unicode/escape/bytea and identity-sequence probes |
| Baseline permissions | Runtime app/provider DML succeeds inside rolled-back transactions; runtime DDL refuses with SQLSTATE 42501; cross-database connects refuse |
| R3 capture/seal/verify | Quiescent native pg_dumpall with roles; source/index/diffs/configs/manifests and author records sealed; every archive member reread and verified |
| Fresh native restore | Full SQL restored with ON_ERROR_STOP=1 into a second newly initialized server, using a distinct bootstrap role to avoid a duplicate postgres-role collision |
| Restored logical state | All 4 databases, 4 generated roles and **38 application/provider tables** match, including every stored row, column/default, owner, constraint, index, function, trigger, grant, sequence value and is_called state; runtime permission probes also match |
| Invalid receipt parent | Actual cleanup refuses; source remains running with unchanged schemas/rows/sequences/roles; no receipt created |
| Deliberately invalid new backup | Actual cleanup refuses before resource changes; good recovery archive bytes remain unchanged |
| Valid R3 cleanup | Native PostgreSQL logs confirm **4 DROP DATABASE and 4 DROP ROLE** statements; final catalog equals original inventory minus exactly the generated names, receipt/progress persisted, source stopped |
| Independence after cleanup | Read-only reobservation of restored server still matches all original logical data and generated roles after source deletion/stop |

Sentinel provider rows were inserted directly by the author and explicitly marked as rehearsal data, not HTTP attempts or accepted application effects. There were no workflow admissions, worker sends, application receipts or invented participant metrics. Fifteen persisted synthetic rows across the 38 tables include shipped fixture seeds and schema metadata; most runtime ledger tables are intentionally empty. This exercises schema/data/permission transport and custody, not durable business-execution semantics already covered by earlier consumer proof.

Restore compared canonical logical state, not physical OIDs or data-directory bytes. The restore bootstrap role/database are new administrative scaffolding; equality applies to the four archived generated databases/roles. Archived source ownership/config endpoints remain input provenance; they were not retargeted or used as authority against the new restore server. Its separate new identity record controlled all restore/teardown access.

## Backup and cleanup ordering

Source recovery archive: `r3-live-source-recovery.tgz` in the task root, SHA-256 `ad7edb171c60e3a24d76a1f6291df2b44fc4c5b34336791d8c6abc5cb11cd69b`, with **1316 verified members**. Native restore and exact data/permission comparison completed before any source DROP. The intentionally invalid backup is retained separately as a fault artifact and is never cleanup authority.

`evidence/source-cleanup.json` is the actual `ad1.cleanup-receipt.v2` receipt; its sibling progress journal records the seven ordered R3 phases. Both have mode 0600. Native DDL logs, before/after catalogs and CLI output confirm successful deletion of only the newly generated resources. Full combined Docker stdout/stderr was checked: no database/role DROP occurred during negative tests, and exactly eight occurred in successful cleanup.

A second native dump of the restored cluster is retained with its own hash. The full rehearsal recovery bundle retains source recovery archive, restored input files, both SQL snapshots, observer records, exact tooling/harness, command/failure logs and the source cleanup receipt/journal. It is a pre-disposable-teardown snapshot; later teardown progress and final preservation receipts remain separate, so the verified archive is never overwritten. Final teardown removes only the two newly labeled containers and their two newly labeled volumes after this complete bundle is byte-verified. Existing images, containers, kits and every archive are outside that deletion scope.

## Failures retained and observer correction

The first capture exceeded a **90-second outer rehearsal-harness limit** before creating SQL or an archive. It did not delete data. Read-only diagnostics found no lingering rehearsal client/child; subsequent phase timings were about 3.6 seconds for manifest scanning and below 2 seconds for each other inspected phase. Root cause was not established. The unchanged capture/seal/verify CLI succeeded on a bounded retry with a 180-second outer limit. No R3 code was changed or failed data erased. No performance/SLA conclusion follows from this retry.

An early restore preflight was launched before capture had completed; it correctly refused the missing archive without creating a restore container. That orchestration mistake and the capture timeout are retained in `initial-orchestration-failures.json` and the task history.

The first pre-existing-container comparison also failed because three Docker inspect mount arrays changed list order. Read-only inspection showed identical mount entries and all other fields unchanged. The observer was corrected to canonicalize only mount-array order, preserving every mount field and the raw discrepancy/initial helper. All **41 pre-existing containers** then matched IDs, names, images, labels, mount assignments, running/start/finish states and restart counters. No prior container was reset or altered to obtain this result.

## Limits and disposition

Both earlier kits, revision 3, 2919 evidence and all prior archives remain unchanged. Real participant selection/familiarity/order/help policy and measurement remain pending; original participant templates were never used as a live session. Current Git refs and preserved file hashes/modes are checked again at closeout. Keep the new recovery bundle, initial failures, actual receipts and verification history. No publication or external update is authorized or performed.

## Completed disposable teardown and preservation

Both new containers and both new labeled volumes were removed only after live restore and verification of the complete recovery bundle. No owned rehearsal Docker resources remain. All **41 pre-existing containers** retain their recorded identities, labels, mount assignments and run/restart states; all **7974 protected files** match their hashes and modes after teardown. Git refs remain unchanged. No kit, 2919 evidence or archive was deleted.

Recovery bundle: `coverage/nodedispatcher-ad1-r3-live-rehearsal-20261204-evidence.tgz`, SHA-256 `ffdd7aec989bcdf65813b5f4cc9190edb2b1de3de0ee01c78f7f4e20ec69f7b0`; **2710 members** byte/mode-verified and both copies equal. The immutable bundle is pre-disposable-teardown; `coverage/nodedispatcher-ad1-r3-live-rehearsal-20261204-closeout.json` embeds the actual source cleanup and disposable teardown receipts/progress, final container metadata, archive identity, retained failure notes and preservation results. Raw post-snapshot command logs remain in the task root. No participant session, worker/provider, commit, push, publication or external synchronization.
