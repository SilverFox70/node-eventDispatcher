# AD1 final local review — December 3, 2026

## Review fixes update — December 3, 2026

[AD1-FIX-r1](nodedispatcher-durable-adoption-fixes-execution.md) addresses all five reproduced review findings in a separate local candidate at `/private/tmp/nodedispatcher-ad1-fixes-jj23una2/source/fixtures/durable-adoption-consumer/`: exact response/intent validation, per-resource ordering before claims, per-job refusal isolation and plain live/expired status parity. A reader-send guard is also included. Sixty unique checks across the full run and targeted supplements, strict type/lint and the documented per-file coverage assessment pass. The original candidate, review reproductions, all archives and 2919 evidence remain preserved. The new journal/closeout own recovery and resource disposition. Independent usability remains unverified; no commit, push or publication. Earlier sections below retain their historical state.


**Changes needed before treating the consumer as a complete adoption/comparison baseline.** Five gaps were reproduced using the unchanged accepted subject implementations in a separate review copy. No fixes, commits, pushes or package publications were made. The earlier 42 passing checks remain valid for their tested scenarios; they did not cover these additional conditions. Coverage does not establish the behavior of missing guards.

Reviewed candidate: `/private/tmp/nodedispatcher-ad1-ul1537as/source/fixtures/durable-adoption-consumer/`, base `04c340d961ec8042b1fe4ff7d723ae6deb79377c`, approved AD1-IMP-r1. Review evidence: `/private/tmp/nodedispatcher-ad1-review-oqi2g1qo/evidence/`. The [implementation plan](nodedispatcher-durable-adoption-implementation-plan.md) defines the intended contracts; the [execution journal](nodedispatcher-durable-adoption-execution.md) preserves prior acceptance and recovery history.

## Findings

### R2 · P1 — A normal held job terminates the foreground host

Location: `src/app/worker-loop.ts:10–12`, shared by both subjects. `Promise.all` propagates a per-job refusal out of the entire loop, rather than releasing that job's local slot and continuing other resources.

Reproduction: create `a-held` for s1, let the provider accept but return invalid JSON so the operation is uncertain; admit `b-later` for s1's next revision and `z-independent` for s2. Start the actual foreground CLI with page size 2. The earlier resource fence correctly refuses `b-later`, but the foreground process exits 2 with `EXTERNAL_OPERATION_HELD`; s2 remains queued with **zero initialized steps**. Both subjects reproduce it. Counts: B=3, P=1, E=1, C=0, M=0.

This contradicts the plan's held-job/independent-progress requirement. The existing A04 test processes the unrelated job by launching a separate `worker-once`; the successful foreground test contains only ordinary successes. Neither tests the composed foreground failure path. Classify known per-job holds/refusals locally and continue other resources; preserve/report unknown infrastructure or safety errors rather than blanket-swallowing exceptions.

Evidence: `reproduction-results.json`, entries `R2-foreground-exits-on-held-job`; runner `review-repros.mjs` in the review consumer directory.

### R4 · P1 — Job ID order can strand an earlier valid resource revision

Location: `src/app/worker-loop.ts:10–12`; the claim/prepare boundaries at `src/node-dispatcher/worker.ts:33–38` and `src/plain/worker.ts:36–55` make this permanent under the one-claim budget.

Reproduction: before any worker starts, admit `z-old` for s1 revision 2, then `a-new` for revision 3. Both are valid supported commands; the job ID contract does not require chronological names. With foreground page size 1, job ID sorting sends and confirms revision 3 first. Preparing the earlier revision then refuses `INPUT_CONFLICT`, leaving the earlier obligation pending with no operation ID and a consumed claim. Both subjects reproduce it; the provider ledger contains only revision 3.

The library's ascending registration/resource fence is doing its documented job; the consumer has not scheduled its own saved intents in that order. The current foreground test chooses names a/b/c that happen to agree with revision order. Schedule the earliest outstanding admitted revision per resource and avoid concurrent claims for two revisions of the same resource. This is separate from R2: merely catching the refusal keeps the host alive but does not recover the older obligation or its spent claim. A bounded consumer scheduling amendment is needed; this review does not establish a new library defect/API requirement.

Evidence: `ordering-results.json`, `ordering.log`; runner `review-ordering.mjs`. Both results show old pending/null operation ID, new confirmed and provider revisions `[3]`.

### R1 · P2 — Semantically invalid HTTP replies are durably recorded as success

Locations: `src/node-dispatcher/worker.ts:49–51` and `src/plain/worker.ts:75–83`. They check HTTP status and JSON syntax but do not validate the parsed result's exact shipment identity/revision/contract before recording operation success.

Reproduction: the separate controlled provider commits the correct acceptance/readback but returns HTTP 200 with syntactically valid JSON containing `applied: false`. Both subjects persist operation state `succeeded` and leave the run queued with no outcome/confirmation. A later authorized lookup returns the correct persisted provider result but settlement refuses `INVALID_PROVIDER_EVIDENCE` because it conflicts with the incorrectly retained response. Counts stay B=1, P=1, E=1, C=0, M=0. The ordinary recovery path cannot repair this from correct evidence.

Only the review copy's provider **wire response fixture** was extended for this injection; subject code, ledger logic and the independent persisted acceptance/readback were unchanged. `provider-fixture-only.patch` records it. Existing `invalid-reply` tests use malformed JSON, which throws early and correctly records uncertainty; BAD_RESULT tests alter lookup evidence rather than the initial HTTP reply. Validate the exact response contract and identity inside the send callback before returning it to the store; invalid replies should remain uncertain, with no automatic resend, so exact readback can settle them.

Evidence: `reproduction-results.json`, entries `R1-semantic-response`; `reproductions.log`.

### R3 · P2 — The plain subject does not enforce the same saved-envelope admission boundary

Locations: `src/plain/admission.ts:9–17`, contrasted with `src/node-dispatcher/admission.ts:19`. The common command/value checks do not validate the saved packet envelope; only the NodeDispatcher staging path subsequently does so.

Reproduction: create an otherwise identical valid intent, then change only the saved packet's version from 1 to 2. NodeDispatcher refuses `INVALID_SUBMISSION` before any business mutation or send (B=P=E=C=M=0). The plain subject admits, sends and confirms it (B=P=E=C=M=1). This is a real difference at the exposed `change --intent` boundary, not a TypeScript-only concern.

The comparison's admission/identity parity is therefore incomplete. Validate the complete one-packet intent/envelope before writing for both subjects, keeping the plain validator independent of runtime library imports; add matching malformed-frame/no-write assertions. Preserve the distinction between an invalid frame and a valid conflicting replay. A valid generated intent continues to work; this finding does not claim the normal path duplicates effects.

Evidence: `reproduction-results.json`, entries `R3-envelope-parity`.

### R5 · P2 — The plain progress projection reports a live task as retry-held

Location: `src/plain/ledger.ts:15–25`, especially the stage expression at line 24. The query selects lease expiry, but stage selection treats any noncompleted step with epoch >=1 as `retry-held`, without checking whether its lease is live or an invocation intent has expired.

Reproduction: pause each subject at `send-entry`, after its invocation permit but before POST. A separate DB observer confirms a live lease. NodeDispatcher's public status says `running`; the plain projection says `retry-held` for the equivalent `invocation-intent`, with P=0. Its status is incorrect for an ordinary active operation and can bias the planned diagnosis comparison. Project live/running, expired invoked/uncertain and exhausted prepared/retry-held states using database-time observations; keep inspection read-only.

Evidence: `progress-results.json`, `progress.log`; runner `review-progress.mjs`.

## Scope, proof and disposition

All five were confirmed at real installed PostgreSQL/process boundaries for both applicable subjects. R1/R2/R4 affect both; R3/R5 are concrete comparison differences. The review used ten isolated case fixtures total. No extra provider send or stale app overwrite was observed in these reproductions: existing fences fail closed, but recovery/liveness and parity remain incomplete. These results do not validate independent usability, general market value or a full new-consumer restore; those were already explicitly unverified.

The original candidate, its compiled subject files, final source/coverage receipts, old checks and all sealed archives were preserved. The review copy has identical subject/source files; the only edited existing executable fixture is its separate provider response for R1. New diagnostic drivers are retained alongside the results. No full accepted suite was rerun or relabeled failed: targeted new scenarios demonstrate the specific missing assertions and behavior.

Recommended bounded follow-up, without expanding the product: settle per-resource admission scheduling plus per-job refusal ownership; add exact send-response validation; complete plain admission/status parity; add these cases to the shared matrix and rerun the affected/full final verification before claiming closure. Preserve current archives and create new proof/recovery outputs after fixes. Do not add automatic ambiguous retries, another app, private NodeDispatcher production SQL or a new runtime API to bypass the gaps.

Preservation and review-resource closeout are recorded separately in `coverage/nodedispatcher-ad1-review-20261203-closeout.json`. The original 2919 application and existing stopped experiment container were not used. Review-resource cleanup is limited to the new review container after retaining its diagnostic data.
