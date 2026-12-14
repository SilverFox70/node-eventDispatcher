# Participant kit revision 2 final review — December 4, 2026

**One P2 custody finding remains before the participant exercise.** Review only: no fixes applied to either kit, no participant/timer/services started, and no commit, push, publication or external synchronization. The original four task/protocol findings remain addressed within their declared scope. This review does not reopen the activation task as a source-rule implementation exercise.

Reviewed revision: `/private/tmp/nodedispatcher-ad1-kit-r2-bqghc6g_`, archive SHA-256 `ca9982a6c19d8940aa91c6e94db262ba3ece43ccd05fb93e9722db4179ef7bda`. [Revision-2 execution](nodedispatcher-durable-adoption-session-kit-fixes.md) owns the earlier acceptance and limitations. New review root is recorded in ignored `coverage/nodedispatcher-ad1-participant-kit-r2-review-active-root.txt`. The toolkit was copied to that review root before execution; original/revised kits and existing archives were not modified.

## RK1 · P2 — Reserve a writable cleanup receipt before deleting resources

Location: revision-2 `facilitator/custody.py:69–71` and `:91–102`. The initial receipt guard checks only that the path does not already exist, is outside the session and differs from the archive. It does not establish that the parent directory exists or that a new receipt can actually be opened. The first attempt to create it occurs after all resource drops, the final inventory check and container stop.

A normal new path such as `<review-temp>/missing-output-directory/cleanup.json` passes the initial guard. In the separate review copy, the real capture/seal/verify/cleanup control flow reached the modeled drop and stop operations, then `write_new` raised FileNotFoundError. No cleanup receipt was created. The modeled final inventory contained only the baseline postgres database/role, while the verified recovery archive remained intact. A real run following this path could therefore complete its destructive steps without recording the promised final ownership/inventory receipt. The same ordering also leaves no durable progress record for partial DROP/stop failures.

**The probe intercepted resource operations through FakeResources.** It performed real local source/index capture, archive creation/verification and receipt-path filesystem handling; there was no Docker container, database, real SQL deletion, participant or session outcome. Evidence: review `receipt-probe.py`, `evidence/receipt-probe.json`, `evidence/synthetic-session-backup.tgz` and the retained `evidence/receipt-failure/` source/capture records.

Reserve a new exclusive external progress/receipt file before the first destructive action, validating its parent/output location and preserving existing receipts. Record the intended owner/archive and update progress/final or failure status as cleanup proceeds; do not manufacture success when a drop, inventory check, stop or final write fails. Add regression cases for missing/non-directory/unwritable receipt parents and for failures during DROP/stop. A failure to establish the output should produce zero destructive resource calls. Output preflight cannot guarantee later storage availability, so preserve the already verified recovery archive and useful failure/progress state rather than claiming an infallible final write.

## Checks that passed

- The 23 existing custody regressions passed unchanged in the review copy. They cover other receipt guards but not the missing-parent case above; a green suite therefore does not refute RK1.
- The revision archive verifier passed all 965 members and matched the recorded archive SHA-256.
- The allowed-reading link check passed all five local links. Evaluation/history and legacy custody commands remain outside the participant reading surface; the symptom prompt does not reveal the injected mode. Participant metadata/outcomes/order/times are null, events empty and observation records header-only.
- Source/index baseline checks, separate copies and the supplied v2=80/v1=120 activation contract remain consistent in code and instructions. The earlier exact-source unit/type/lint/activation receipts remain applicable because those sealed inputs are unchanged; no unnecessary product build or DB acceptance was run during this review.

## Boundaries and disposition

No additional actionable issue was found in the reviewed task, reading, starter-isolation or other custody paths. This is not proof that every runtime failure is covered. The new custody tools still have DB-free verification only; a real PostgreSQL cleanup/restore rehearsal is not claimed. That boundary was already disclosed by revision 2 and is retained here, rather than relabeled as a new reproduced defect.

Recommended next step: a separate local custody-only revision for RK1, retaining both kits, all archives and this review, followed by focused output/failure-order checks. Do not start the participant to discover the receipt failure during measured work. Participant selection and session authorization remain outside this review.

## Review preservation closeout

All **6998 protected files** and recorded modes matched, including both kits, prior review, 2919 evidence and every existing archive. Primary/checkpoint/reference/2919 refs remain unchanged. Review evidence archive: `coverage/nodedispatcher-ad1-participant-kit-r2-review-20261204.tgz`, SHA-256 `f47b8579fb09b3299a60556fef844ba425ab4c36b5f0f5d9d714fc2265da71d6`; all 31 archived members byte/mode-verified, both archive copies equal. Exact receipt: `coverage/nodedispatcher-ad1-participant-kit-r2-review-20261204-closeout.json`. No kit fixes, participant/timer/services, actual SQL deletion, commit, push, publication or external synchronization.
