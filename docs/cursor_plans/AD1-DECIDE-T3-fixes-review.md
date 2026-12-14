# ED1 T3 fixes — readiness review

December 9, 2026. Report-only review of [T3-FIX-r1](AD1-DECIDE-T3-fixes-execution.md), the [original T3 findings](AD1-DECIDE-T3-review.md), [ED1-r4](AD1-DECIDE-plan-r4.md) and its [native contract](nodedispatcher-durable-demo-execution-contract-r4.md). No implementation, test, schema or configuration changes; no service startup, commits, pushes, publication or external synchronization.

**PASS for the bounded T3 follow-up. R01–R03 are closed; no additional actionable findings or T3 blockers were identified.** T3 is ready as the native prerequisite for separately authorized T4. This is not T4 execution approval, an assertion that the equipment application exists, a merge or package publication.

Evidence root: `/private/tmp/nodedispatcher-ed1-t3-readiness-wlr9nw_8/evidence/`. The earlier execution, review, fix journal, failed attempts and raw evidence remain unchanged historical records. This later review supplies the readiness conclusion rather than rewriting their earlier status.

## Provenance and review method

At entry all871 source/document inputs matched the fix execution's final-source hashes. Branch remains `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. Review scope includes the untracked native owners and dirty candidate, not just the committed diff. The reviewer captured source inputs, original map/feedback bytes, Git state and hashes of the fix evidence/candidate/artifacts before writing this report.

This is local ED1 product work, not a Jira ticket. The applicable sources are the ED1 L1–L10/C-condition ledger, original findings, user-approved bounded follow-up and actual producer/consumer signatures. No remote Jira/Notion freshness or hosted CI result is claimed. Plan-review/shared execution guidance, repository map/architecture/rules/development guide, current package commands and targeted prior feedback were read. Original design-only revision labels remain historical; later user approvals supply the bounded T0–T3 execution authority.

The review independently traced the five-owner production delta, actual test assertions, intended-red/green output, final same-case guard sensitivity, coverage denominator, restored-data checks and package identities. It did not adopt the journal's PASS labels as proof. No guard bypass, fixture mutation or production edit was performed during this review. Existing exact-source database/build/package evidence was reused rather than restarting stopped services or rerunning unchanged gates without an invalidating change.

## Findings closure

| Finding / condition | Source and assertion evidence | Disposition |
| --- | --- | --- |
| T3-R01 / C13/C16 | `finalizeExternalInTransaction` now checks remainingBudget after the last awaited finishRunIfDone call and before returning new success. Existing receipt replay remains an earlier read-only return. The named final-completion test pauses the real completion UPDATE inside a transaction, observes the actual admitted DB deadline, then asserts RUN_TERMINATED, unchanged saved operation/position and zero new receipt/routes/output/outcome; run/step changes roll back. Raw old-guard output instead returns succeeded/committed at that exact assertion; restored output passes. Existing later-cancellation replay and native reconciliation/audit deadline tests remain passing. | Closed |
| T3-R02 / C23/C24 | `readCommandOutcome` canonically detaches and freezes CommandIdentity before its asynchronous authorization, and uses that same snapshot for lookup. Primitive target/fingerprint checks prevent coercion. The deferred-authorizer test independently mutates actor/key/target/fingerprint/kind and includes the original reader→owner exploit with literal absent expectation. Authorization captures the original actor; lookup remains bound to the original absent/recorded identity. The old guard returns the replacement actor's receipt at the intended failing assertion. Malformed scalar, forbidden, changed fingerprint, accepted-only and transaction-mode tests remain explicit. | Closed |
| T3-R03 / C09/C10/C17 | The v2 claim predicate, prepared-operation check and permit CAS all require null step/epoch/worker/time facts. Separate claim/preparation/permit tests exercise partial epoch, worker and time markers, asserting no new claim or send and unchanged operation/position/step facts with no invented failure/finalization/outcome. Claim tests observe real lease expiry. Each path fails independently with old guards; fixed tests pass all marker variants. Full-suite and restored-data proofs retain legitimate same-operation takeover and one permitted send. | Closed |

R03's partial-marker fixtures remain explicitly schema-valid retained-data corruption, not history created by a correct SDK or proof of an earlier provider invocation. Their scope is conservative refusal of contradictory facts. C14's previously approved injected capacity proof is likewise retained with its separate reachability limitation. Neither amendment introduces multiple delivery or an ordinary supported-history double-send claim.

The R01 deadline rule is a last guarded database boundary, not a universal real-time guarantee that no clock tick can occur between a final check and COMMIT. The new check closes the observed missing awaited-write boundary without changing saved-result release policy. R02 binds authorization to the identity snapshot before its authorization await; it does not promise to sandbox trusted host SQL or callback code.

## Boundary provenance and sibling parity

The [original review's writer inventory](AD1-DECIDE-T3-review.md#boundary-provenance-and-sibling-parity) remains applicable; its owners were checked against the bounded delta rather than copied into a new requirements ledger.

| Boundary / sibling owners | Review verdict |
| --- | --- |
| New normal finalization / evidence success and mismatch | PASS. The same private finalizer remains the owner. New normal success now has its last budget fence; mismatch and native reconciliation retain their existing last checks and all-or-none audit/savepoint behavior. Existing receipt replay still precedes new-write lifecycle checks. No output JSON or send authority is added. |
| V2 claim / preparation / permit / terminal settlement | PASS. Null-all-four intent policy now agrees with `settleEffectPositions`' conservative prepared-fact guard. Resource-before-step locking, order-before-epoch eligibility, three pre-permit claims and the separate one-permit CAS remain. The new SQL predicates do not acquire new locks or another run. |
| V1 legacy effects, compute claims, heartbeat/retry | Preserved, intentionally distinct where specified. Only the v2 external claim arm changes. Existing v1 sharing/timeout/raw-callback and pure external-node exclusion assertions remain in the full suite; heartbeat keeps its own-row-only discipline. |
| Accepted receipt read / native signal, cancel, reconcile identities | PASS. The new read snapshot follows the existing detached native-command ownership pattern. Internal accepted lookup still compares actor/fingerprint and excludes refusal audits; no new mutation is introduced. Scoped mode/pending/poisoning rules and foreign-run refusal remain unchanged. |
| Admission/family/order, ordinary routing/waits/joins, terminal release and caller-owned helpers | Preserved. No new writer or alternate scheduler/cancellation/settlement body is introduced. Earlier real cross-graph/mixed-order/two-session/process proofs retain their actual scope. |
| Schema, public types, package/model boundary | Preserved. Migration SQL and dependencies are byte-identical; public shapes are unchanged. Installed profile/passive-model/declaration checks still pass. The local artifact changed digest; the Next fixture lock changes only that durable artifact's integrity. |

Production changes stay in five cohesive existing modules under150 lines. Keeping related real store regressions in the existing test suites is reasonable; the added cases prove distinct missing boundaries and reuse authentic fixtures. No source/test/configuration refactor or application work was needed for this review.

## Proof, quality and recovery assessment

Retained output was inspected for intended assertion failures, not just nonzero exits. The first pre-fix run has five valid failures: wrong succeeded receipt, wrong accepted identity, an extra claim and two missing HELD refusals. The final exact test cases also fail5/5 with the five old compiled owners substituted in the new candidate, then pass5/5 after exact-byte restoration. The saved restoration hashes still match the fixed candidate. Setup failures and earlier unrelated capacity masks are not counted as these reds.

The first full-suite takeover failure is honestly retained: a250ms fixture lease expired before preparation under concurrent load, correctly producing STALE_CLAIM. Increasing the test lease to1000ms preserves every actual expiry/takeover/budget assertion. The final full gate passes, and the final same-case old-guard control also uses the longer lease, so that fixture correction does not mask the guards under review.

Applicable unchanged-source results:

- PostgreSQL source **129/129**, installed public **125/125**, offline profile **14/14**, installed passive-model and TypeScript declarations pass. Four source-only private specifications remain distinguished from native integration cases.
- Full check passes build, strict source/declaration-consumer type checks, lint and editor/artifact/durable builds. Current package scripts agree with the retained commands and pinned Node26.13.0/npm11.20.0.
- All five changed files have100% statements/lines; three have100% branches, external-finalize98.36% and routed-invoke97.44%. Every owning file meets the existing95% gate. The two unchanged defensive branches retain their prior invariant-based exceptions; no instrumentation, threshold or exclusion was weakened.
- The fixed store read five accepted receipts and replayed three saved finalizations from a new native restore without changing durable rows/sequences or sending. A distinct never-permitted prepared operation reclaimed epoch2 and retained its operationId before one permitted send. The original schema12 baseline remained12. The new post-check dump is listed/hashed; a second independent restore of that new dump is not claimed or needed for this unchanged-schema correction.
- The retained fixed next.2 package SHA256 is `bec94c0b93684768620956c428edae45451ae8c15ee54b39ba2a350938e85069`. Archive entries, source/generated candidate parity and the fixture lock integrity are checked against that artifact. The original tarball remains preserved.

No fresh live DB/HTTP/browser run or full build was performed in this report-only review because the production/test/config/tool/dependency identities still match those verified receipts. Fresh checks cover source/evidence preservation, generated/package parity, backup hashes, documentation links/whitespace and closed fixture ports. There is no new remote CI or application acceptance claim.

## Readiness and T4 boundary

| Gate | Bounded T3 follow-up verdict |
| --- | --- |
| G1 interfaces/identity | PASS: the specified final deadline, one authorized identity and complete retained-intent relations are now enforced without new policy or public interface. |
| G2 ownership/dependencies | PASS: existing finalizer, transaction/read owner and native claim/permit owners remain single and acyclic; no later application helper was borrowed. |
| G3 executable conditions | PASS: each finding maps to real valid setup, exact assertions/forbidden effects and independently discriminating old-guard failures. Corruption and unit proof limits remain explicit. |
| G4 commitment/recovery | PASS: tentative late finalization rolls back; accepted-read identity is stable; contradictory intent is held; saved receipt/result and never-permitted takeover policies remain intact. |
| G5 bounded scope | PASS: five-owner fix and owning tests/package integrity only; original history remains unchanged and no later task is released. |
| G6 runnable verification | PASS: actual scripts/logs, measured per-file coverage, installed boundaries, corrected fixture evidence and exact-source applicability inspected. |
| G7 handoff acceptance | PASS for the T3→T4 native prerequisite. Actual application admission/confirmation, trusted loader/index, graph recipes, host/API/UI and composed proof remain with their assigned T4–T8 owners. |

No unresolved decision or additional actionable finding blocks this bounded prerequisite. T3 implementation and native behavioral proof are verified locally; quality/coverage retain their passing recorded scope; publication remains not requested/not performed. T4 is a proposed task ready for separate user release, **not approved-for-execution by this review**.

T4 still begins with its AF1-r2 trusted descriptor/index and strict bundle/scenario loader before host integration, then the single automatic equipment-request path, atomic tx.stageRouted admission and separate guarded confirmation. It reuses these native APIs and shared CLI/Next server-only host functions; it must not add another scheduler or borrow T6/T7 application/view/instruction proof. Source/index/package-copy parity and C26 offline refusal checks precede actual C01–C03/C18/C19 admission/confirmation acceptance. T5 branching, T6 UI/actions/read snapshots and T8 composed acceptance remain later scope. Those are existing assignments, not newly invented T3 blockers or implementation permission.

## Preservation and next action

No fixture was started or adopted. All existing fixtures remain stopped; all backups, archives, 2919 evidence, kits, prior reviews and failed/successful verification history remain retained. Final review evidence verifies the captured fix-root files and earlier T3/review hashes, all1284 protected hash/mode pairs, original source inputs except the intentional map link/append-only feedback, source/generated/package identity, unchanged branch/HEAD, backup hashes and closed ports64988/65004. The original fix journal and original review are byte-for-byte preserved.

Recommended next prompt: “Execute T4 only under ED1-r4 and AF1-r2. Preserve all evidence and archives; keep it local, with no UI work, commits, pushes or publication.”
