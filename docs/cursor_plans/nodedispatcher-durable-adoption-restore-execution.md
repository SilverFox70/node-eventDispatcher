# AD1 full consumer restore — December 3, 2026

User explicitly approved the next full consumer restore exercise after local checkpoint `58f2ec6a54c2c825e204a3250c3853b29e12839d`. This is a bounded local verification of the existing neutral consumer and matched plain TypeScript subject, not another app, a package publication or an independent usability trial. No commit/push is included in this phase.

## Bounded protocol and proof obligations

Restore source/artifacts/evidence from the retained AD1-FIX-r1 recovery archive, whose SHA-256 is `168f34d03d256d4eca7a3df5a664e2938b199a63289c529d8bd5ddec67755dbe`, and use the exact committed consumer on branch `codex/ad1-restore-proof`. Verify all archived seal members before executing the owned SQL dump. Install into an isolated checkout using the copied exact tarballs and a new owned offline cache; preserve all original candidates/caches/configs.

Create one new PostgreSQL 18 container from the retained image, on owned loopback 55486, with a distinct bootstrap role so the original postgres role can restore without a duplicate-role exception. The new server identity must differ from the archived/original one. The original and earlier fixture containers remain stopped. Restore the complete retained cluster SQL dump with `ON_ERROR_STOP=1`; do not reseed or regenerate old identities. Check all 88 archived case manifests against the restored database/role catalog before any worker starts. Their original generated names are restored only on this newly owned server.

For each subject, use independently observed archived scenarios:

| Case | Observable restore proof | Forbidden effects |
| --- | --- | --- |
| A04 | Preserve run/step/operation IDs, packet identity/pins, provider acceptance and app/ledger state. Restart held work without send; allow new unrelated shipment work to complete; settle the original accepted operation from exact persisted readback; old receipt is obsolete before newer revision runs | No resend of lost operation, later revision claim before predecessor resolution, stale marker overwrite, duplicate business update/outcome/receipt |
| A08 | Restore old v1 intent/binding alongside current v2; unavailable old implementation refuses before effects, while exact retained implementation resumes pending v1 | No guessed binding/profile upgrade, re-admission or send while missing implementation |
| A06 | Replay a completed worker and confirmation using restored terminal metadata and immutable receipt | No new provider attempt, business/marker update, outcome or receipt |
| Prepare gap | Restore prepared/claimed crash state and report the existing one-claim-budget hold | No implicit retry entitlement or provider send |

Privileged SQL is confined to the proof observer and restore/ownership tooling; the production consumer remains unchanged and uses supported public APIs. Provider acceptance/readback is restored into its separate fixture database, not inferred from an HTTP reply or rolled back to undo an effect. This proves a coordinated quiescent local backup and explicitly retained synthetic provider evidence, not arbitrary external-provider restore or point-in-time recovery.

R1–R5 fixed source and previous 60-unique-case/27-file coverage acceptance are reused only after exact file/config/lock/artifact checks. New restore assertions run through actual installed CLI/worker/provider processes and independent DB connections. Fresh consumer install/build/type/lint/unit checks establish the restored source environment; no unrelated library/Next suite rerun or fabricated coverage measurement.

## Custody and cleanup

Preflight verified 3,989 historical/sealed/checkpoint files and backed up primary dirty documents. Original 2919/reference/primary/checkpoint refs are recorded. Local-only task root is located through `coverage/nodedispatcher-ad1-restore-active-root.txt`. Raw configs, SQL, observer output and logs stay in the new owned root, not Git or Notion.

After proof, stop all owned child processes, retain a new full SQL dump and exact source/test/tool/ownership evidence, seal it and byte-verify a new unique recovery archive before any resource deletion. Cleanup must validate the new container label/ID, new server identifier and the exact 88 restored manifest database/role names; check no owned AD1 databases/roles remain, then stop only the new container. Keep original archives and the task root.

## Current state

Preflight/archive input checks passed. Fresh restore and composed assertions are pending. The actual outcomes, failures, cleanup and archive identity will be appended here; no restore acceptance is claimed yet. Independent usability remains unverified.

## First restore attempt — observer correction

The full retained SQL dump restored successfully with `ON_ERROR_STOP=1` onto the newly owned server; all 88 manifest database/role pairs were present. Fresh root/consumer offline installs, strict typecheck/lint and six unit checks passed; all 54 compiled production JS/source maps match the accepted build.

`restore-proof-r1.log` records four passing and four failed cases. All four failures stopped in the proof observer’s SQL-identifier assertion, which incorrectly excluded the digit in the existing schema name `ad1_app`. This is a newly written proof-harness bug, not a consumer/schema defect. The observer now uses a fixed allowed-schema list and a standard identifier check permitting digits after the first character; none of the application/effect assertions is weakened. Original r1 driver/configs/results and a complete r1 SQL dump are retained before stopping its owned container.

Because the successful r1 v1 cases legitimately changed their restored state, the corrected suite runs only after restoring the original unchanged backup into a second new server. It does not rerun against already completed work or erase the failed result. Neither original evidence nor checkpoint source is modified.

## Accepted restore proof — r2

The unchanged original SQL backup restored successfully a second time with `ON_ERROR_STOP=1` into a new empty server. Before any worker, the observer matched all 88 archived manifests to exactly 176 restored application/provider databases and 176 generated roles, verified a new server identifier, schema 012 for the NodeDispatcher subject and restricted-runtime DDL refusal.

`restore-proof-r2.log`: **8/8 passed**, zero failures/skips. Four real CLI/provider/DB cases ran per subject. A04 retained old run/step/operation, packet and profile identities; duplicate admission returned the old run without another business update; repeated worker held without send or persisted-table change. A fresh unrelated shipment obligation then completed while the old resource and its later revision stayed held. Foreign provider evidence refused. Exact restored provider acceptance settled the old operation, whose app receipt was obsolete; it could not overwrite shipment revision 3. The later revision then sent/confirmed once, and completed replay returned the same immutable receipt. Counts per subject moved from B3/M1/P2/E2/C1 to B4/M3/P4/E4/C4; the original lost operation still has exactly one provider acceptance.

A08 retained pending v1 intent/pins while current rule=2: missing v1 implementation refused before initialization/send, then the exact retained implementation resumed v1 once with no re-admission (B3/M2/P2/E2/C2 to B3/M3/P3/E3/C3). A06 worker/confirmation replay left every persisted app/ledger/provider table hash and receipt unchanged at B1/M1/P1/E1/C1. Prepared-gap replay retained its existing safe claim-budget hold at B1/M0/P0/E0/C0; no retry was invented. Per-case safe identity/counter/hash records are retained.

The six fresh unit/public-runtime checks, strict type/lint and source/artifact/build identity checks also passed. R1's observer error remains a failed proof attempt; it is not relabeled as a product red/green fix. Neither checkpoint production code nor original evidence was altered. Full 60-case acceptance and per-file coverage were not rerun; their exact unchanged source/config/lock/artifact scope was revalidated.

## Recovery scope and limitations

This establishes recovery of the complete retained synthetic consumer cluster, its exact installed artifacts and separately persisted provider evidence from a coordinated quiescent backup. It does not establish arbitrary provider rollback/recovery, concurrent online backup consistency, external point-in-time recovery, hosted operations, an independent developer journey or comparative preference. Inspection/lookup is not provider retry. The independent participant exercise remains unrun.

Before cleanup, preserve full r1 and r2 cluster dumps, the failed and passing drivers/logs, source/tool/config identities and both server/container identities in a new byte-verified archive. The next receipt owns actual deletion/postconditions; proof success alone does not authorize deleting unverified evidence.

## Final custody and cleanup — December 3, 2026

Restore acceptance is complete for the bounded archived consumer: corrected r2 **8/8 cases passed**, plus six fresh unit checks and strict type/lint. The complete input cluster restored twice with PostgreSQL client/server 18.6, distinct from the original server; all 88 manifests/176 application-provider databases/176 roles matched before execution. The first observer-only failure, original drivers and complete r1 state remain retained.

New local recovery archive: `coverage/nodedispatcher-ad1-restore-20261203-evidence.tgz`, SHA-256 `69126b622b7519c5a751ddc19902d30f09bacd003bde1936403fa421db16bd2b`. All **261 archived files**, including **257 sealed source/proof/evidence entries** and the embedded unchanged original input archive, were byte-verified before deletion. The pre-cleanup archive snapshot and its seal remain unchanged; the current primary journal and separate closeout receipt own post-cleanup disposition.

Both newly owned instances were cleaned only after all seal/backup/container-label/ID/server-ID/manifest checks passed. Each had exactly 88 manifest resource sets removed (176 databases and 176 generated roles); each postcondition was only `postgres` and zero AD1 roles. Both new containers are stopped. Original fixed/review/AD1 containers remained stopped and untouched. Full SQL dumps of both attempt states are preserved.

After cleanup, all **3,989 historical/sealed/checkpoint files** rechecked with zero hash or recorded-mode mismatches, all **257 new seal hashes** reverified, both new archive copies matched, and primary/checkpoint/reference/2919 refs and unrelated user files were unchanged. No new Git commit, push, package publication, additional app or independent participant session.

Actual local closeout: `coverage/nodedispatcher-ad1-restore-20261203-closeout.json`; raw evidence is located through the ignored active-root pointer. Independent usability is the next proposed learning exercise and still requires a real participant.
