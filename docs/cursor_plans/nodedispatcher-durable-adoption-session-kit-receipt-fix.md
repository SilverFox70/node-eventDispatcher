# Participant kit revision 3 — cleanup receipt fix, December 4, 2026

**RK1 is fixed in a separate local kit revision and verified without a participant or services.** User authorized fixing the [revision-2 review finding](nodedispatcher-durable-adoption-session-kit-r2-review.md), preserving both earlier kits, 2919 evidence and all archives. No commit, push, publication, Notion update or external synchronization. No real database/container cleanup or restore was performed.

## Candidate and unchanged inputs

New root: `/private/tmp/nodedispatcher-ad1-kit-r3-q6uuab7q`, recorded in ignored `coverage/nodedispatcher-ad1-participant-kit-r3-active-root.txt`. It copies revision 2 into an owned new location, excluding generated installs/caches/Git internals. Both prior kit roots and the two review roots remain unchanged. Their archives are not replaced. Reference remains local checkpoint `58f2ec6a54c2c825e204a3250c3853b29e12839d`.

All **621 participant files** match revision 2 byte-for-byte and mode-for-mode, including both missing admission bodies, fixed tests, rule sources, package tarballs and locks. No application/product code, task, allowed reading or comparison boundary changed. Exact-source revision-2 type/lint/unit/activation and full-starter-copy proofs remain applicable; they were not rerun or counted as participant work. Participant records remain blank and independent usability remains unverified.

## Receipt contract and implementation

`facilitator/cleanup_receipt.py` owns a private JSON receipt plus a sibling `<receipt>.progress.jsonl` journal. `custody.py` retains archive/current-tree/manifest checks, then exclusively reserves and syncs both outputs **before creating or contacting the resource boundary**. The parent directory must already exist and be writable. Missing/non-directory/unwritable parents, occupied outputs and initial write/sync failures permit zero resource calls. The tool never overwrites another run's receipt or journal. A partial reservation is retained, not silently recycled.

The JSON format is `ad1.cleanup-receipt.v2`. It begins as `cleanup-in-progress`, identifying the verified archive, owner, before inventory and journal. Sequenced journal events are appended/synced before DROP and stop and after observed stages. JSON snapshots are written/synced in a temporary file, then atomically replace only this invocation's reserved JSON path, preserving a previous valid snapshot if a new write fails.

A successful return/stdout requires final JSON persistence with `status: cleaned-owned-session`, verified final inventory and verified container stop. The journal's `cleanup-actions-completed` event describes actions only; it does not prove the final receipt write. A failed final write, sync or progress-handle close does not return success. A primary resource failure is not masked by a secondary close/storage error.

On failure the tool stops further actions, propagates the original error and, where storage permits, records `cleanup-failed`, failed phase, error type and the latest observed inventory. An unverified stop remains `containerStopped: null`. If the server is no longer queryable, the last verified inventory remains and failure-inventory unavailability is explicit. If storage also prevents failure recording, the previous valid JSON and complete journal prefix remain evidence; no infallible storage/power-failure guarantee is claimed. Retain both outputs, original error output and the already verified archive. Do not automatically retry partial cleanup or reseal evidence to hide it.

`facilitator/CUSTODY.md`, `SESSION_GUIDE.md`, the root start page and recovery instructions describe the new outputs and recovery limits. The module is 111 lines and custody remains below 150 lines. The longer receipt regression file keeps related output/failure-order scenarios together. This is facilitator tooling; participant guidance and library contracts are unchanged.

## Behavioral verification

The original missing-parent regression failed against the copied revision-2 code for the intended reason: resource creation/drop/stop occurred before the FileNotFoundError. That red output and prior review probe are retained. The same scenario now refuses before any resource factory/call, and its verified archive bytes remain unchanged (`receipt-green.json`).

**47 distinct automated checks passed:** a full 46-test toolkit run plus one additional focused late-storage/close-failure combination on unchanged source. They include the 23 prior regressions, receipt reservation and permissions, existing-output preservation, write/zero-write/partial-write/fsync failures, checkpoints before effects, partial DROP, wrong final inventory, stop failure, final snapshot partial-write failure, unavailable post-stop inventory, late journal/storage/close failures and preservation of the primary exception. The one old facilitator assertion expecting no receipt after failed final inventory now requires a persisted failed receipt instead. Participant tests were not modified.

Two checks execute the actual CLI and production Resources subprocess boundary against a synthetic Docker executable in a child-only PATH. The shim verifies persisted JSON and journal state before each intercepted DROP/stop. Missing output parents cause zero resource subprocess calls; successful flow records four intercepted generated-name drops and verified modeled inventory/stop. There is no Docker daemon/client invocation, PostgreSQL server, provider or actual SQL deletion in these tests.

Condition evidence:

| Condition | Evidence |
| --- | --- |
| Missing/non-directory/unwritable parent; existing receipt/journal | `test_cleanup_receipt.py` reservation cases; original red test; green probe |
| Output is synced before first destructive effect | Observed-drop/stop API test and actual CLI shim assertions |
| Initial/progress/final write or fsync failure | Storage-fault tests; no effect before reservation; no false success afterward |
| Partial DROP, bad final inventory or failed stop | Failed JSON/journal, observed inventory and halted later actions |
| Server unavailable after stop; concurrent storage/close failures | Known-state/unknown-inventory tests; original exception and valid prior evidence retained |
| Previous safeguards and starter isolation | 23 prior toolkit regressions; unchanged 621-file template identity |

Stdlib trace measured **100% line coverage of the new receipt module (89/89)** and **all 40 changed executable custody lines**. Full custody-file parent-process line coverage is 81.06%; uncovered lines are unchanged guards/CLI entry statements, with subprocess CLI behavior separately verified. This is not a branch-coverage measurement, a full product coverage gate or a live SQL backup/restore proof. Raw line lists and exact run aggregation are in `verification/toolkit-final-line-coverage.json`.

## Disposition

Use revision 3 for subsequent preparation. Both original kits, their archives and review evidence remain preserved. Session selection/order/familiarity/help agreement and actual measurement remain pending. This request did not start the participant, create a server, implement the admission task or authorize publication. A real DB custody/restore rehearsal remains outside the DB-free acceptance claim.

## Recovery and final preservation receipt

Archive: `coverage/nodedispatcher-ad1-participant-kit-r3-20261204.tgz`; SHA-256 `e6d13b7360dbb846e91d88a3111696bec891e0ac41ec95069ba5aa9b2a44fea4`. All 907 archived members were byte/mode-verified; both copies match. Passive extraction into a new owned root also verified all extracted bytes/modes, without preparing or starting a participant session. Exact receipt: `coverage/nodedispatcher-ad1-participant-kit-r3-20261204-closeout.json`. All **7034 protected files** and recorded modes match, covering both earlier kits/reviews, 2919 evidence and all prior archives. Primary/checkpoint/reference/2919 refs remain unchanged. No participant/timer/services, real SQL deletion, commit, push, publication or external synchronization.
