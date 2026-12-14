# AD1 execution journal

## Review fixes update — December 3, 2026

[AD1-FIX-r1](nodedispatcher-durable-adoption-fixes-execution.md) addresses all five reproduced review findings in a separate local candidate at `/private/tmp/nodedispatcher-ad1-fixes-jj23una2/source/fixtures/durable-adoption-consumer/`: exact response/intent validation, per-resource ordering before claims, per-job refusal isolation and plain live/expired status parity. A reader-send guard is also included. Sixty unique checks across the full run and targeted supplements, strict type/lint and the documented per-file coverage assessment pass. The original candidate, review reproductions, all archives and 2919 evidence remain preserved. The new journal/closeout own recovery and resource disposition. Independent usability remains unverified; no commit, push or publication. Earlier sections below retain their historical state.


Approved revision: AD1-IMP-r1. User authorized execution December 3, 2026, local only, preserving all 2919 evidence/archives, no push/publication. This is an isolated source clone on `codex/ad1-neutral-consumer`, base `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; no commits are authorized or created. Primary dirty planning documents were copied as a documented overlay, never stashed/reset.

Root: `/private/tmp/nodedispatcher-ad1-ul1537as`. Consumer: `source/fixtures/durable-adoption-consumer/`. Evidence: `evidence/`. Primary checkout remains unchanged apart from a new ignored root locator. Container: `nodedispatcher-ad1-ul1537as-pg`, newly owned, PostgreSQL 18, loopback 55486. Original containers/services are excluded.

## Preflight/release

G1–G7 source walkthrough: exact consumer contracts/proofs are in the approved plan; no Jira ticket or Atlassian requirements apply to this synthetic exercise. User request and AD1-r1/AD1-IMP-r1 are the requirement sources. Admission/worker/settlement/confirmation producer and consumer owners are assigned, with T7 harness accepting composition. New consumer commands do not yet exist; T1–T3 create them before use. New code has no old behavioral baseline; unchanged core/durable SC12 receipts apply only to library source, not consumer correctness. UI/Figma/browser/Sentry gates are N/A for synthetic CLI. All T0–T8 are released under this approval, prerequisite ordered; independent usability requires a participant and will remain unverified if none is available.

Preservation preflight: all 1,571 historical file SHA-256s matched, including six root archives. Exact full inventory copied to `evidence/preservation-before.json`. Original primary/app/reference refs are protected. Original npm cache is read-only; isolated cache seeded only for locked artifacts. Prior workflow lesson: retain original failing commands and distinguish setup from behavioral proof; no resumed success erases a failed initial command.

Sibling writers: admission alone increments shipment revision/instruction; confirmation alone updates the confirmation marker; setup alone seeds fixture shipments. Both alternate subject admissions share domain/authorization and app write policy, with intentionally separate ledgers. No other application writer exists on the source base. Provider mutation is owned solely by each subject worker's send callback; lookup/inspection/confirmation cannot send.

## Task state

| Task | State | Evidence |
| --- | --- | --- |
| T0 | In progress | Isolated root/branch, preservation inventory, new container; setup identity checks pending |
| T1–T8 | Not started | Prerequisite work pending |

## Condition evidence

A01–A08 not run. No runtime/coverage/usability acceptance claimed. Retain exact command outputs and supplement rows here as tests execute.

## Milestone 1 — initial NodeDispatcher integration

T0/T1 setup accepted: identified packages built/packed from isolated unchanged source, installed with own lock/cache, explicit schema 012 migration twice and restricted runtime DDL refusal. Initial install cache misses and sandbox localhost denial are retained as setup failures; a complete isolated lock/cache correction and reviewed loopback access enabled the successful command. No library workaround/API change.

T2–T5 first integrated run: `evidence/acceptance-r2.log`, 10/10 native test cases passed, including real process kill after provider acceptance, lease expiry/restart without resend, independent resource progress, exact refusal/inconclusive evidence, both confirmation windows, concurrent settlement/confirmation, stale business revision and v1/v2 binding retention. `acceptance-r1.log` retains an initial contract-ID fixture error (`@version` suffix missing), corrected only in consumer profile IDs. These are initial results; final-source coverage, strengthened contention/guard proofs and matched subject acceptance remain pending.

T6 in progress: a bounded plain SQL subject now owns its own run/step/resource/permit/outcome/decision tables and native binding registry. Shared app confirmation uses a subject boundary; plain execution has no runtime NodeDispatcher import. Shared provider/domain/counters and A02–A08 scenario assertions are reused, with explicit observer table-name mapping only in the test harness. Direct Zod 4.6.7 dependency is declared because authoring narrow public contracts requires the supported core contract API; no new dependency version or framework.

## Strengthened composed proofs

Both subjects also exercise: true admission contention with both callbacks entered before first commit; lost commit acknowledgment; prepare-to-locator and claim-only crash windows; provider-succeeded-before-settlement restart; foreground pagination and clean/active shutdown; heartbeat permission loss and stale late-result fencing; same-resource blocking versus unrelated progress; invalid reply/provider evidence fields; stale revision after paired evidence lookup; IPC pre-commit rollback; ordinary terminal startup; malformed command and identity/refusal guards. Provider attempts and acceptances are independently persisted; trigger-based business/marker write counts distinguish obsolete receipts from actual app writes.

The exact stale-confirmation bypass in an owned mutation copy failed A07 with M=1 versus expected M=0; restoration passed (`sensitivity-db-red.log`, `sensitivity-db-restored-green.log`). Scope/strict-field bypass receipts are in `sensitivity.json`. An actual v2 module edit changed only v2 pins while old v1 resume succeeded in both subjects (`rule-source-change-proof.json`). These are engineering sensitivity results, not an independent adoption session.

Evidence custody correction: an initial cwd-relative path put some newly owned case configs in `/private/tmp/evidence`. Only manifests for this newly created server (loopback 55486) and their exact companion files were copied into this run's evidence root; originals were retained. `evidence-path-correction.json` records the correction. No historical/foreign evidence was deleted or reused. All future cases use the corrected owned root.

The local consumer has its own strict typecheck and repository-pinned recommended TypeScript ESLint configuration. An unused destructuring variable found by lint was replaced with explicit command fields; no rule was suppressed. Invalid JSON maps to consumer INVALID_COMMAND/exit 2; invalid trusted configuration remains an infrastructure failure. Intent payloads go only to the mode-0600 intent file, with IDs/path/rule metadata on stdout.

Current remaining work: accepted final run/coverage receipt, checksum-verified recovery bundle, sealed evidence verification before dropping only owned databases/roles, stopping the owned container, final original-file/ref preservation check and local handoff. Independent usability remains unverified; no participant was available or simulated.

## Accepted final candidate — before resource cleanup

`evidence/accepted-final.log`: **42 checks passed** (4 unit/public-runtime checks, 19 real DB/process cases per subject), zero failed/skipped. Both subjects use the same final A01–A08 acceptance source. `typecheck-closed.log` and `lint-closed.log` passed against final source; `npm run coverage` also builds/typechecks source and tests. No library/source-root/Next/config/lock changes outside the new consumer. Primary checkout remains on its original HEAD with original user changes intact.

All 24 consumer production TS files are included in all-files coverage. Raw per-file statements/lines are at least 95.83%; all executable branches are covered. One raw V8 mapping artifact is accepted explicitly: `src/app/database.ts` reports 88.89% raw branches because V8 counts the whitespace after `throw e` and before `finally` as an unexecuted branch (negative source column). The underlying range contains only whitespace; rollback, commit and release behavior have actual DB assertions. No exclusion/ignore pragma or metric was changed. `coverage-assessment.json` preserves raw and assessed metrics plus raw range evidence. Every other file has 100% branch coverage. Function percentages are reported separately; the approved target is statements/lines/branches.

Final source/hash receipt: `evidence/final-source.json`. Final guard sensitivity: `sensitivity-final.json`; exact stale-confirmation code still matches the restored DB mutation proof. Final actual rule edit/resume proof: `rule-source-change-proof-final.json`. Existing SC12 source/packed/restore receipts are reused for unchanged library behavior, without claiming they prove this consumer. The new installed fixture owns its real process and forbidden-effect acceptance.

| Condition group | Final proof |
| --- | --- |
| A01 | Installed identities/schema 012, explicit repeated migrate, restricted DDL, native CLI/provider startup, invalid input/config separation |
| A02 | Observer-before-commit, actual contention/replay/conflict, rollback, lost acknowledgment, wrong workspace/job envelope, IPC-loss rollback; zero sends |
| A03 | Fresh catalog-only host, exactly one terminal outcome/no successor, normal confirmation, prepare/claim crash holds, locator repair, completed replay, foreground pagination/stop |
| A04 | Accepted/lost reply kill, no resend, earlier resource fence/unrelated progress, invalid reply, lease failure/late commit fence, active HTTP abort on SIGTERM |
| A05 | Read-only inspect, unauthorized/stale/foreign/malformed evidence, ABSENT/PENDING/UNAVAILABLE holds, paired-readback stale commit recheck |
| A06 | One exact settlement/confirmation, both confirmation crash windows, concurrent commands, duplicate resolution, operator-versus-restarted-host race |
| A07 | Newer business revision produces obsolete receipt C=1 with marker writes M=0; bypass fails this exact assertion |
| A08 | v1 pending binding retained, v2 rule applied to new input, unavailable binding refuses before effects; real v2 source edit changes only its pin |

T0–T7 accepted. T8 engineering findings and participant brief/starter patch are prepared; independent usability/adoption time/value remain unverified. The starter patch applies cleanly and was not applied in the accepted candidate. Recommendation: use the prepared independent session to assess recipe/integration cost; do not infer product preference or broaden the runtime from these safety results. Source modules remain cohesive; the larger acceptance test file intentionally owns the shared scenario matrix rather than duplicating subjects' tests.

Backup preparation: complete new-fixture PostgreSQL SQL dump retained before cleanup, plus exact package tarballs, base Git bundle, source/lock/commands/coverage/raw logs. Archive/checksum verification must precede any resource deletion. The recovery archive captures this pre-cleanup verified state; the final closeout receipt records deletion/stopped-resource outcome separately. No commit, push or publication.

## Final closeout — local only

T8 engineering closeout completed. The main recovery archive is `coverage/nodedispatcher-ad1-20261203-evidence.tgz`, SHA-256 `fb876ac87f68014bc2a8e1c0c056ab72f24637caf8a92a7d432f3acdc6d15b1c` (89,685,304 bytes). All 1,708 sealed members were read from the archive and compared to their expected hashes before resource deletion. It includes the full owned PostgreSQL dump, raw V8/results, exact tarballs, isolated dependency cache, base Git bundle and verified consumer source. This is byte-verified recovery evidence; a new full consumer restore acceptance was not run or claimed.

The first cleanup verified every seal hash/server identity, then removed 255 owned namespaces. Its postcondition check correctly detected nine additional early case namespaces whose manifests were created by an already-running harness after the first path-correction copy. No false clean result was accepted. Their data was already in the full cluster dump; all 60 exact manifest/companion files plus the unchanged cleanup script were recovered and sealed in the small `coverage/nodedispatcher-ad1-20261203-cleanup-supplement.tgz`, SHA-256 `5120a6343e4a0ee087cdf3b4e056f14d3306ea72d7426aea5e5a13adad9b0e15`. All 61 members were byte-verified before the remaining nine namespaces were deleted. Initial misplaced task files were retained, not blindly removed.

Final postcondition: only the default `postgres` database remains (besides templates), zero AD1 roles, and the sole owned container is stopped. Existing containers/services were not used or changed. Source, installed dependencies, tarballs, evidence and archives remain available. No commit/push/publication occurred.

Final preservation: all 1,571 original protected hashes and modes matched, including all 27 historical archive/pack assets and six existing root archives. Primary/source HEAD, preserved reference branch and original 2919 HEAD are unchanged. No library runtime, primary build output or original app file was edited. Primary user documentation/notes remain preserved with these authorized discovery status additions.

Authoritative post-cleanup receipt: `coverage/nodedispatcher-ad1-20261203-closeout.json` in primary; raw closeout and original/second resource checks remain under `/private/tmp/nodedispatcher-ad1-ul1537as`. The recovery archive is the immutable pre-cleanup snapshot; this journal and companion receipt record the final state. All T0–T8 engineering tasks are complete. Independent participant usability/value remains unverified, with a prepared brief and unapplied starter patch rather than fabricated observations.

## Subsequent final review — December 3, 2026

The [local final review](nodedispatcher-durable-adoption-review.md) reproduced five additional gaps beyond the original 42 accepted cases: R2 foreground per-job refusal isolation, R4 resource-revision scheduling, R1 semantic HTTP reply validation, R3 plain saved-envelope validation parity and R5 plain live-progress projection. Treat AD1's complete adoption/comparison readiness as **changes needed** until bounded fixes and their new proofs close these findings. Earlier passing results, source, receipts and archives remain unchanged; this adds missing conditions rather than relabeling old commands.

Review scope was diagnostic only. Candidate subject code was not edited. A separate copy/container held ten real case variants; its evidence was archived/verified before owned resource cleanup. All 3,342 original protected/sealed file hashes were rechecked unchanged; primary/reference/2919 refs and the existing stopped experiment container remained unchanged. See `coverage/nodedispatcher-ad1-review-20261203-closeout.json` for the review archive checksum and cleanup. No commit/push/publication.
