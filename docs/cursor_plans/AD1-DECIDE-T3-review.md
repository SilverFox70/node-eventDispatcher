# ED1 T3 — safety, ordering, transaction and proof review

December 9, 2026. Report-only review of [T3 execution](AD1-DECIDE-T3-execution.md) against [ED1-r4](AD1-DECIDE-plan-r4.md), its [native contract](nodedispatcher-durable-demo-execution-contract-r4.md), [view/action handoff](nodedispatcher-durable-demo-view-protocol-r4.md) and the user's C14 proof amendment. All earlier revisions and the T3 execution report remain unchanged historical evidence. No implementation/test/configuration changes, commits, pushes, publication or external synchronization are authorized or performed.

**Result: three reproduced findings require correction before T4.** The original 124 source / 120 installed / 14 profile greens remain valid for their exact assertions; they do not cover these counterexamples. This review supersedes the earlier readiness conclusion for the T3→T4 prerequisite, without erasing that execution or its user approval. Fix implementation is not released by this review.

Review root: `/private/tmp/nodedispatcher-ed1-t3-review-yk4b4t9g`. Raw diagnostic code, output and structured observations: `probes.mjs`, `evidence/probes.log`, `evidence/reproduction-results.json`. The probes run the unchanged candidate's real public store and PostgreSQL transactions. They assert observed defects, not passing contractual acceptance. Production source was never bypassed or edited.

## Freshness and authority

At review entry every one of the T3 final-source hashes matched the current checkout. Branch remains `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; the full dirty candidate, including untracked T3 modules/tests, is in scope. T3 is a local unmerged candidate, not released master or a published package. The reviewer captured the source inventory and hashes of the original T3 evidence/candidate/artifacts before new proof work.

This is ED1's local/Notion-origin product work, not a Jira ticket. The native contract's L1–L10 and C05/native C07–C17/C23/C24 ledger, prior amendments and explicit user approvals are the applicable sources. No remote ticket freshness or Notion synchronization is claimed or required for this local request. Plan-review and its live shared execution contract were read; the prior T2 readiness/fix receipts and targeted T3 feedback were inspected. Earlier design documents' original no-implementation labels remain historical; later bounded T0–T3 approvals supply execution authority. T4 onward remains unreleased.

## Findings

### T3-R01 — P1: normal finalization lacks the last deadline fence

**Contract:** T3 / C13/C16, B6, no new post-deadline output; the native contract requires lifecycle/deadline revalidation after tentative writes. Existing receipt replay must remain read-only even after later terminal closure.

**Source:** `finalizeExternalInTransaction` in `packages/durable/src/postgres/external-finalize.ts:89` calls `activeTarget`, then awaits `finishRunIfDone`, then returns a new succeeded receipt. There is no deadline recheck after that awaited completion/position work. The pool-owned normal finalizer commits immediately afterward. `nativeReconcile` has a later budget check after its accepted audit; the normal path does not receive that protection.

**Reproduction:** Stage/claim/prepare/invoke through the real SDK with a short admitted budget and one validated saved success. Pause the real `finishRunIfDone` run-update transaction at an advisory barrier using an AFTER UPDATE fixture trigger. Observe the admitted deadline pass with `clock_timestamp()` from another session, release the barrier, then await `finalizeExternalStep`. Observed: succeeded receipt, completed run and one routed output committed after the observed deadline. There was one synthetic provider callback. No admitted timing value or runtime lifecycle fact was rewritten. The trigger is transaction instrumentation, not a replacement finalizer.

**Consequence:** A slow final completion query can let a new normal-result finalization commit beyond the run budget. A cancellation observer/sweep cannot repair the now-completed run into the intended no-new-output outcome. This is a normal-versus-evidence finalization parity gap, not another-send behavior.

**Smallest correction/proof:** Recheck the database budget after the last awaited completion/settlement write before accepting a new normal finalization, so the transaction rolls back the tentative receipt, routing and output. Preserve the already-saved validated operation/result and monotonic success release, and preserve existing receipt replay. Extend the existing finalizer deadline tests at this exact last statement; assert RUN_TERMINATED, no new finalization/route/output, and unchanged saved operation/result. Keep native reconciliation's all-or-none audit behavior. Owner: bounded T3 finalizer follow-up; no T4 host code needed.

### T3-R02 — P1: accepted-outcome read can change identity after authorization

**Contract:** T3 / C23/C24 and ER05/ER12: exact accepted reads reauthorize the actor/target and compare the same kind, scope, target, key and canonical fingerprint. Readonly TypeScript fields do not create runtime input ownership.

**Source:** `readCommandOutcome` in `packages/durable/src/postgres/command-outcome.ts:45` checks the caller's `CommandIdentity`, awaits `authorizeProgress(scope, command.actorId, authorize)`, then passes the same caller-owned object to `acceptedCommandOutcome`. `transaction-session.ts` snapshots the scope, but its read closure retains the original command object. Unlike native signal/cancel/reconcile commands, this identity is not detached before its asynchronous authorization boundary.

**Reproduction:** Save a genuine cancellation receipt for actor `victim`. Begin a public `tx.readCommandOutcome` with actor `reader` and a different key/fingerprint. The asynchronous authorizer captures and approves only `reader`, then pauses. Change the caller-owned identity to the existing victim actor/key/fingerprint and resume authorization. Observed: authorizer saw `reader`, while the read returned the recorded victim receipt. The full reproduction uses the real store/receipt, not a mocked accepted-row oracle.

**Consequence:** Authorization and exact receipt lookup refer to different commands/actors. Ordinary JS callers or host code retaining mutable request objects can cross the intended identity boundary while waiting. This is a concrete ownership check gap, not a claim that the host's arbitrary SQL is sandboxed.

**Smallest correction/proof:** Validate and detach the complete CommandIdentity before the first async boundary, and use that single immutable snapshot for authorization and lookup. Preserve scope/mode exclusion, accepted-only lookup and fingerprint conflict semantics. Extend the existing command-read tests with a deferred authorizer and mutations of actor/key/target/fingerprint: the lookup must remain bound to the originally authorized identity and must never return the replacement actor's receipt. Owner: bounded T3 command-outcome follow-up.

### T3-R03 — P1, retained-fact defense: partial intent markers can be erased by a new permit

**Contract:** T3 / C09/C10/C17 and ER10: prepared takeover/permanent failure requires all four retained intent fields null. Any possible permit or contradictory disposition/permit/position facts must hold with EXTERNAL_OPERATION_HELD, without a guessed release or send.

**Source:** Native external claim eligibility in `postgres/leases.ts`, preparation's existing-operation check in `postgres/routed-prepare.ts:68`, and the permit CAS in `postgres/routed-invoke.ts:31` test `intent_step_id` only. The CAS overwrites epoch/worker/time. In contrast, `settleEffectPositions` checks all four intent fields and refuses contradictory prepared facts. Migration004/013 permits a prepared row with null intent_step_id and non-null intent_epoch; no SQL constraint supplies the missing full guard.

**Reproduction and limit:** First stage/claim/prepare normally. In the new disposable database only, explicitly inject `intent_epoch=99` into the genuinely prepared row, leaving intent_step_id/worker/time null. This is a schema-valid retained-fact corruption fixture; it is **not produced by correct SDK history**, and it does not fabricate proof that a provider was previously invoked. Reprepare then invoke through the unchanged public SDK. Observed: preparation returns prepared; invoke overwrites the marker, commits a permit and performs one synthetic provider callback successfully. The source shows the same partial check in claim eligibility; that claim-after-expiry variant was not separately executed here.

**Consequence:** The normal lifecycle's conservative contradiction policy is inconsistent at the send boundary. If contradictory retained metadata is encountered during recovery, preparation/permit can replace the warning fact instead of stopping. No ordinary supported-input double send was demonstrated or claimed.

**Smallest correction/proof:** Apply one consistent no-retained-intent rule to v2 external claim/preparation/permit and preserve all contradictory facts on refusal. Establish EXTERNAL_OPERATION_HELD before permit/send for non-null epoch, worker or time even with null step ID; blocked claims must not consume another epoch. Reuse the existing corruption/lifecycle controls, label the fixture accurately, and add actual DB assertions for unchanged row/position, zero permit/send and no fabricated failure receipt. Preserve v1 policy, legitimate three-claim prepared takeover and the one-permit allowance. Owner: bounded T3 eligibility/preparation/permit follow-up; no schema redesign or application work is required to settle the existing contract.

## Boundary provenance and sibling parity

| Boundary / writers inspected | Disposition and evidence |
| --- | --- |
| Admission/root/family/position: `stageRoutedInTransaction`, `registerOrder`, legacy `stageInTransaction` | Preserved. Live profile/root derivation, immutable family and monotonic registration remain T2-owned; no host-supplied manifest or later-first allocation was opened. Existing cross-graph and mixed-order assertions remain applicable. |
| Step classification/claims/retry: `initializeSteps`, `addReady`, `claimSteps`, `heartbeatStep`, `scheduleStepRetry` | Normal class separation and bounded budgets preserved. R03 identifies missing complete retained-intent defense in the v2 claim predicate; heartbeat still acquires no resource afterward. |
| Pure outcomes/routes/waits/joins: `commitStep`, `commitRoutingStep`, `flushRouting`, `materializeRoute`, `acceptJoinSlot`, `registerWait`, `consumeWait`, signal expiry/closure | Preserved normal behavior. Pure commits explicitly refuse the profile's external node, even before linkage; stateful operators keep their existing owners. Pure-worker error/deadline assertions and C14's labeled exception are retained. No business graph is implemented. |
| Legacy effects: `prepareExternalOperation`, `invokeExternalOperation`, `recoverExternalOperation`, v1 `reconcileExternalOperation` | Intentionally different legacy policy preserved. Raw v1 callback routes still reject v2; prepared sharing and v1 timeout policy remain distinct. Actual T3 mixed legacy/native races and ordering assertions inspected. R03 correction must stay bounded to the new v2 guarantee. |
| Native effects: routed prepare/invoke, shared finalizer, pending-result list, companion worker | One permit/send owner and shared finalizer remain coherent. R01 is a missing last check in new normal settlement; R03 is missing full contradictory-intent validation. Saved-result restart, uncertainty/no-resend and stop/process proofs retain their stated scope. |
| Terminal/order writers: `runTiming`, `holdRun`, `finishRunIfDone`, `settleEffectPositions`, `releasePreparedOperations`, caller-owned `abandonPreparedRunInTransaction` | Shared prefix/paired release preserved for supported states. R01 traces the last awaited completion caller; R03 contrasts its complete contradiction guard with incomplete pre-permit callers. No new release algorithm proposed. |
| Native command writers: `nativeSignal`/pool wrapper, `nativeCancel`/`cancelProgress`, `nativeReconcile`/v2 pool wrapper, accepted/refusal audit writers | Existing body ownership/savepoint/poisoning and host/native atomicity tests remain valid. Signal and evidence/cancel late checks distinguish R01's unguarded normal tail. Authorization/refusal audits remain separate from accepted receipts. |
| Outcome projections: `readCommandOutcome`/`acceptedCommandOutcome`, `queryRun`/`getReconciliationTarget` | R02 is established for the newly added accepted-outcome read. Existing projections retain their scoped role; no generic source/SQL capability or cross-run read is introduced. |
| Schema/setup/retention: `migrate`, migration013 triggers, earlier retained-evidence guards | Earlier migrations unchanged. R03's injected marker is permitted by current SQL, so the API cannot rely on a nonexistent null-all-intent constraint. Historical backup/restore proof remains actual full schema/table/sequence acceptance, not universal corruption validation. No destructive retained-evidence writer was added. |

The writer search covered durable `src/`, migrations and repository scripts, including caller-owned transaction helpers. No equipment host/API/UI writer exists in this T3 scope to borrow as proof. The original rule/identity/provider application meaning remains host-owned. Namespaces cannot be used to make the library infer physical-resource equivalence. No universal graph deadlock/purity/provider-truth claim is added.

## Proof audit and readiness

The reviewer inspected actual T3 source/test assertions, gate output, guard-sensitivity receipts and native restore observations. C14's approved capacity fixture remains correctly limited to an unreachable supported-SDK occupancy state; it is not reopened as a product policy decision. Initial setup/unique-constraint masks remain excluded from meaningful red evidence. Private lifecycle/protocol tests remain unit specifications, not native DB execution. No guard bypass or implementation mutation was performed during this review.

The original 124/120/14 suites and per-file coverage receipts still match the unchanged candidate. They were not rerun merely to reconfirm those greens. Fresh evidence consists of three real-database diagnostic counterexamples; it does not replace a future failing-regression/fixed-green run. Existing broad type/lint/build/package/coverage status remains **passed for its recorded scope**; behavioral readiness is **partial because of R01–R03**. UI/browser and the actual equipment host are later-task proof, not missing T3 UI work.

| Gate | Review verdict |
| --- | --- |
| G1 interfaces settled | Contract PASS; delivered authorization/retained-intent relations have R02/R03 gaps. No new product decision is needed to specify their required outcome. |
| G2 coherent ownership | PASS for the bounded T3 module/task graph. Shared command bodies/finalizer/scheduler exist; fixes stay with those owners. |
| G3 executable conditions | GAP: existing assertions omit the exact final completion deadline, mutable accepted-read identity and partial retained-intent cases. Fresh probes establish the omissions. |
| G4 commitment/recovery | GAP: R01 permits late new normal finalization; R03 defeats the stated conservative contradictory-fact hold. Normal no-resend/order/rollback proofs otherwise retain their bounded meaning. |
| G5 bounded work | PASS: correction can remain inside T3 native owners/tests and local evidence. T4 onward stays unreleased. |
| G6 runnable verification | PASS for existing commands/config/coverage measurement and reproducible probes. Required new contractual regressions are not yet fixed-green; numerical coverage does not close them. |
| G7 whole-flow handoff | GAP for T3→T4 until R01–R03 close with actual owner-boundary assertions. Later host/API/application composition remains explicitly assigned to T4/T6/T8. |

Readiness: **T3 requires bounded fixes before T4**; the original implementation approval/history is preserved. Implementation is unchanged; behavioral verification is partial; existing quality gates passed their actual scope; publication is not requested or performed. This report is not a new execution approval and does not amend the product contract. No uncertainty is inflated into a proven supported-history double send, cross-graph ordering break or arbitrary-host-SQL guarantee.

## Custody and next action

Only a new separately manifested review fixture was used. All earlier fixtures stayed stopped. The new baseline remains schema12 and only a newly reserved review database received schema13/probe data. The review database, raw observations and listed/hashed native dump are retained; the dump was not independently restore-tested in this review. The owned health-only service has no business effects. The new provider/container are stopped and retained, with closed-port status in the review evidence. No original archive, 2919 evidence, kit, T3 backup or earlier verification file was deleted or rewritten.

Final review receipt verifies original source inputs except the intentional documentation-map link, unchanged T3 evidence/artifacts captured at entry, all 1284 protected hash/mode pairs, backup/artifact hashes, unchanged branch/HEAD and review-only file additions. The original T3 execution report remains byte-for-byte preserved.

Recommended next prompt: “Resolve T3-R01–R03 and verify the fixes on fresh disposable fixtures. Preserve all evidence and archives; keep everything local, with no business app/UI, commits, pushes or publication.”
