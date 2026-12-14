# ED1 T2 fixes — readiness review

December 8, 2026. Local review of [T2-R01–R03 fixes](AD1-DECIDE-T2-fixes-execution.md) against the [original findings](AD1-DECIDE-T2-review.md), [ED1-r4 T2/C09/C10](AD1-DECIDE-plan-r4.md) and [execution/lock contract](nodedispatcher-durable-demo-execution-contract-r4.md). No runtime/test/schema/UI changes, service startup, commits, pushes, publication or external synchronization. V2 external execution stays closed. Evidence root: `/private/tmp/nodedispatcher-ed1-t2-readiness-qmt3pfci/evidence/`.

## Decision

**PASS for the bounded T2 follow-up. No additional actionable findings or T2 blockers were identified.** T2-R01–R03 are closed by the implementation and actual retained database proofs. T2 is ready as the prerequisite for separately authorized T3 execution. This review does not authorize or claim native v2 execution, finalization, recovery or business-app readiness.

Original T2, review and fix journals remain unchanged historical evidence. This later review supplies the readiness conclusion rather than rewriting their original status.

## Findings closure

| Finding | Reviewed implementation and proof | Disposition |
| --- | --- | --- |
| T2-R01 | Private lockRunInTransaction is shared by pool-owned and standalone caller-owned paths. It validates stored metadata and locks resources before sorted steps; v2 operation/position locks precede terminal wait cleanup. Standalone missing/terminal/expired/invoked outcomes and caller connection are retained; the deadline is rechecked after waiting. The real-wait regression fails on old code at the intended wait NOWAIT55P03 assertion, then passes on final source and installed package. | Closed |
| T2-R02 | Failed-send uncertainty now runs after the callback inside the shared run/resource/step mutation prefix. It has no active-run/live-claim gate and retains invocation-intent CAS, so terminal/lease-loss observation is recorded while already retained dispositions are preserved. Actual DB races cover cancellation, recovery and real lease expiry, one callback, revision2 and no resend. Resource NOWAIT succeeds while callback is paused, demonstrating no library resource lock across it. Pre-fix code fails at the intended missing transaction wait. | Closed |
| T2-R03 | The timeout proof uses a valid short-budget profile and database-clock observation, without rewriting the admitted deadline; repeated observation preserves position xmin/terminal timestamp, and later legacy/v2 work progresses. Family/resource barrier tests compose real staging with pool/caller-owned cancellation, retain correct committed position states and show unrelated resource progress. These tests honestly passed on pre-fix code as characterization. | Closed |

Reviewed sibling calls include initialization, compute claims/retry, outcome/routing, wait/signal, cancellation/timing, legacy prepare/invoke/recover/reconcile and the existing transaction owner. Own-run serialization and sorted resource acquisition remain; no cross-run lock is added behind a resource and no second cancellation/effect scheduler was introduced. Heartbeat retains its own-row-only exception. V1 shared-operation and timed-out prepared-hold policies remain covered by existing suites. Both production files stay below200 lines; the bounded private prefix is cohesive. Named test helpers reuse the existing graph/store/contention machinery.

## Evidence and verification

Before writing this review, all840 source/document inputs matched the fix execution's final-source hashes. HEAD remains04c340d961ec8042b1fe4ff7d723ae6deb79377c on codex/ed1-t0-setup. The review read the exact four-file fix diff, production callers, actual test assertions, raw intended-red failures and final green/gate receipts. It did not rely on journal PASS labels alone.

Unchanged-source receipts remain applicable: full build/type/lint check, PostgreSQL source71/71 and installed public69/69, profile14/14, packed model/declarations and existing per-file95% coverage gates. Changed production coverage is statements/lines100% in both files; run-timing branches100%, external-invoke branches95.65%. The latter's sole unexercised missing-operation refusal is unchanged and likewise uncovered in the exact pre-fix baseline. No threshold/exclusion was weakened.

This review freshly reran the two private lifecycle/metadata unit specifications with pinned Node26.13.0 and the owning resolve-core loader:2/2 passed. Those remain unit specifications, not real prepared-v2/permit execution. No fresh live database run or browser test was needed because production/tests/config/lock identities still match the verified candidate. All historical fixtures were left stopped; no new service was created.

Final review receipt verifies the existing840 inputs except the intentional documentation-map pointer, original evidence files captured at review entry, protected archive/evidence hashes and modes, retained dump/snapshot hashes, generated/source candidate parity, documentation integrity and whitespace. Original journals, receipts, archives and2919 evidence are preserved.

## Boundary for T3

V2 external claims still return PROFILE_INELIGIBLE; compute claims select compute class; raw legacy prepare/invoke reject v2 before callback; ordinary outcome/routing refuse the external node. No companion external worker or new permit capability is enabled by these fixes or this review.

T3 remains responsible for the real SDK worker/claim/preparation/permit/finalizer/reconciliation paths, prepared/possible-permit v2 lifecycle proof, retained pre-permit failure receipts, native transaction exclusion/savepoint atomicity, and local next.2/schema013 checkpoint identity. Its implementation preflight should map those already assigned behaviors to the existing owners, including leases.ts for the currently closed external-claim branch, rather than create a second scheduler. No T3 production changes are made here.

The original migration proof limits remain unchanged: matching column inventories and schema13 dump listing are not full catalog equivalence or populated native schema13 restore acceptance. These informational limits do not reopen the three T2 findings; a later recovery rehearsal must state its actual restored-data boundary. T3's own future runtime proofs cannot be borrowed from T2's green tests.

Recommended next step: authorize T3 only under its ED1-r4 contract and fresh disposable-fixture proof plan, preserving all earlier evidence, before starting any business app/UI work. Until that separate instruction, native v2 execution remains closed and T4 onward remains unreleased.
