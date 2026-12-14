# ED1-r1 review — contract, safety and proof gaps

December 5, 2026. Review RVR1 of ED1-r1, report only. **Eight findings: six P1 and two P2. The affected implementation scope is not ready to execute.** Preserve ED1-r1 as reviewed history; prepare an ED1-r2 amendment before releasing affected tasks. No new product/runtime behavior, API adoption, implementation permission or test pass follows from this report.

Reviewed together: [execution contract](nodedispatcher-durable-demo-execution-contract.md), [view/action protocol](nodedispatcher-durable-demo-view-protocol.md) and [task/proof plan](AD1-DECIDE-plan.md). Predecessors: [scenario](nodedispatcher-durable-demo-scenario.md), [boundary recommendation](nodedispatcher-durable-demo-boundary-recommendation.md) and [visual audit](nodedispatcher-durable-demo-visual-audit.md). This report is the current readiness assessment; the earlier all-PASS proposal table remains historical, not this review's verdict.

## Provenance and limits

Current master HEAD is still `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. Existing modified/untracked discovery documents, original kits, both frozen AI runs, all archives and 2919 evidence are preserved. Reviewed local source, current public types, production writers, existing test assertions, package scripts/coverage configs and live Notion specification/task pages. The six source/specification SHA256 properties matched local input snapshots; no changed source requirement was discovered during this review. AD1-DECIDE is a Notion planning item, not a Jira ticket; no Jira/Confluence/Figma source was claimed or required.

Inputs and review evidence: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-review-fh1w9c5r`. This is a new task-owned directory. It retains the three original ED1-r1 files, their hashes, pre-review Git state, 504 source/test/config/example hashes, static counterexamples and the TypeScript probe/diagnostic. No original archive or fixture was opened for mutation. Historical schema12 and visual-audit evidence remain historical; no new DB/process/browser/recovery experiment was performed.

Applied the plan-review workflow, repository scope/module/verification/readability rules and Notion spec-to-implementation. Current schema12 code was reconstructed independently rather than trusting ED1's readiness labels: submission → initialized delivery/claim → pure/join/wait → operation prepare/permit/result → reconciliation/outcome/routing → progress and host command receipt proposal. Static source compatibility findings below are not claims that an unimplemented v2 runtime was executed.

## Findings

### ER01 — P1: the three-check join drops the request needed by dispatch

**Affects:** R2/R3, L3/L4, C17/C26 and E02–E04; UX-BRANCHES/T5, then the external adapter and F02 details.

The contract's “Graph and domain confirmation” declares each check value to contain only subject, check, passed, reviewRequired and reason, then sends those values through a three-slot keyed join. It later requires accepted context to retain the saved root and requires provider payload sku/units/zone. Those fields are absent from every declared check output. Neither [joinValue](../../src/components/join-by-key/collate.ts) nor [acceptJoinSlot](../../packages/durable/src/postgres/join-slots.ts) reloads the root: they collate the parent **values** and derive lineage. Parent IDs are not a payload lookup API for a pure handler. The review-only context branch is downstream of this loss.

For the valid base auto request, the joined value cannot supply sku, units, zone, availableUnits, deliveryCapacity or policyVersion to the accepted-context mapper. An executor would have to invent a side channel, change the value contract/topology, or perform a forbidden live lookup in pure computation. This breaks the normal success walkthrough, not merely a diagnostic feature.

**Smallest amendment:** choose and freeze a lossless checked-request representation through the three-check join (or explicitly revise the topology to carry root context). Specify which saved root is authoritative and validate all joined subject/root identities before classification. Do not infer missing values from current application state.

**Proof addition:** extend C17 with actual base automatic and approved-review paths, asserting the provider request exactly matches the retained original root after both joins and after restart. Existing check/reason assertions alone cannot prove this information survived. The retained `static-counterexamples.json` demonstrates the missing fields from the declared shape; it is a static witness, not a runtime test.

### ER02 — P1: legal request identifiers exceed packet and operation key limits

**Affects:** R1/R3, L2/L4, C01/C02 and E01/E02; UX-FIRST-PATH/T4 and native request validation.

“Admission and immutable subject” permits request IDs of 1–128 ASCII identifier characters. It derives packet key `requestId + ':' + revision`; “Schema 13 proposal and ordering” derives resource key `equipment:` plus requestId and the same concatenated business key. A legal 128-character request ID at admitted revision2147483647 produces a 139-character packet/business key and a 138-character resource key.

The production [packet key reader](../../src/packet/metadata.ts) caps keys at128 characters; [validIdentifier](../../packages/durable/src/submission/input.ts) caps identifiers at128; [readOperation](../../packages/durable/src/operations/model.ts) applies that cap to businessKey/resourceKey. A valid documented command therefore fails during root creation or downstream preparation. The lower boundary is already broken at revision2: packet/business key length130.

**Smallest amendment:** freeze bounded, deterministic key encodings that preserve the accepted request-ID range, or deliberately narrow the ingress contract with an explicit refusal mapping. Keep replay/identity derivation identical in packet, order, provider binding and evidence lookup. Do not silently truncate keys or widen a core limit incidentally.

**Proof addition:** extend C01/C02 with exact maximum-length legal request IDs and minimum/maximum admitted revisions, asserting either the chosen valid bounded keys and one effect or the expressly amended pre-write refusal. Include distinct long IDs to prove they cannot collide. The arithmetic witness is retained; no application runtime was invoked.

### ER03 — P1: allowing newer preparation leaves the older revision's preparation rule unsettled

**Affects:** R4, L5, C07/C08/C10 and E08/E09; UX-NATIVE-EFFECT/T2–T3 and UX-BRANCHES/T5.

The ordering paragraph says a newer run may compute **and prepare** while an earlier admitted position is open, with only the send permit held. The current [prepareExternalOperation](../../packages/durable/src/postgres/external-prepare.ts) inserts an operation only when no same-resource operation has `resource_revision >= requestedRevision`. ED1 requires guarded profile-aware preparation but never specifies how this particular guard changes for already registered v2 positions.

Reachable trace: A2 waits for review without an operation; A3 registers its later order and prepares operation3; reviewer approves A2. If the existing monotonic-insertion guard is reused, operation2 cannot be prepared. Position2 remains open and operation3 cannot invoke past it. This is a source-grounded design gap, not a claim that the future routed method already contains the wrong guard. C07's only release action is **decline**, so its current recipe does not expose approval of this earlier unprepared work.

**Smallest amendment:** settle exactly when a blocked revision may allocate a prepared operation, and specify the v2 guard for preparing an older registered revision after a newer operation exists. Preserve the deliberately different legacy guard. No executor should choose between preparation-time blocking and relaxed v2 insertion as an incidental SQL detail.

**Proof addition:** extend C07 with **approve A2 after A3 reaches dispatch/preparation**; require provider effects in revision order2 then3, exactly once each. Keep the existing decline release and mixed-legacy C08 assertions separately. Assert operation/order state at each barrier, not only final counts.

### ER04 — P1: order blocking can consume the only claim without a defined resume path

**Affects:** R3/R4, L4/L5, C07/C09 and E06/E08; UX-NATIVE-EFFECT/T2–T3.

ED1 gives the external node no retry policy, hence one claim, yet requires newer A3 work to proceed after an earlier position releases. Current [claimBudget](../../packages/durable/src/steps/model.ts) returns1 without retries; [claimSteps](../../packages/durable/src/postgres/leases.ts) increments epoch at claim and requires `epoch < max_claims` for the next claim. The existing [worker](../../packages/durable/src/workers/index.ts) ends its heartbeat on exit/error. ED1 permits the external worker to claim an unlinked external step, but does not define an order-blocked wait/lease transition, a pre-claim order filter, or how this never-permitted work resumes after stop/expiry.

A companion worker reusing the described lease lifecycle can claim A3, find the earlier position open, return without a permit, and leave A3 at epoch1/maxClaims1. After A2 releases, polling cannot claim A3 again. Keeping a heartbeat alive while waiting would be a different observable policy, especially across restart. The invariant “no resend after a possible permit” does not itself define safe scheduling before a permit.

**Smallest amendment:** separate order waiting/claim accounting from the single invocation allowance and freeze the pre-permit blocked/resume transition. State how definitely-not-permitted work survives resource release, worker stop and lease expiry, while ambiguous permit acknowledgment still cannot authorize another send.

**Proof addition:** extend C07/C09 with a blocked A3 worker stop/restart before A2 releases, then release A2 and prove A3 can invoke once under the declared default budget. Contrast with C12, where a committed/possibly committed permit must stay held. No new worker was run in this review.

### ER05 — P1: concurrent retries can record a refusal for their own successful command

**Affects:** R7, L7, C23/C24 and E07/E12; UX-NATIVE-EFFECT/T3 native receipt lookup and F02-UX/T6 host receipts.

The protocol's “Durable host receipts and unknown acknowledgment” makes a command key unique, but lets an identical pending command resume. It checks the native receipt before calling the native API; it does not define pending execution ownership, a post-conflict exact-key reread, or a monotonic CAS for terminal host receipt writes. Native v1 reconciliation semantics are explicitly preserved. Current [refusal/reconcile ordering](../../packages/durable/src/postgres/reconcile.ts) checks step state/revision before accepted-command duplication, so a competing call may return ALREADY_RESOLVED/STALE_RECONCILIATION after its identical peer committed.

Trace: two identical pending POST attempts both observe no native receipt; A commits reconciliation; B gets a stale/already-resolved refusal and records STALE_TARGET; A crashes before updating the host row. A successful action can then be reported as refused. This is the **same command**, not the protocol's “another resolution won” case. A unique key alone does not choose which terminal result wins.

**Smallest amendment:** define atomic pending/terminal receipt transitions and the exact-key native outcome reread after a duplicate/CAS/lifecycle refusal. Only a genuinely different command winning may become STALE_TARGET. Successful same-key evidence must repair the original result and must not be overwritten by a concurrent loser. Keep retries bounded and provider sends absent.

**Proof addition:** extend C24 with two simultaneous identical reconcile POSTs paused after both receipt misses; commit one native action, crash its host write, let the loser finish and recover. Both responses/status replay must converge on the accepted original result with one native disposition and zero extra sends. Existing [competing CAS test](../../packages/durable/test/reconciliation.test.js) uses different command keys and verifies one native winner; it does not prove this host-receipt property. No production concurrency test was executed now.

### ER06 — P1: selected-node responses omit the version/freshness data the UI must display

**Affects:** R7, L7, C20/C21 and E12; F02-UX/T6.

The protocol correctly states that selected-node queries are separate reads with their own read version shown. Its node GET response, however, is exactly `{nodeId,origin,steps,evidence,source}` plus truncation: it has no readVersion/readAt and no request/job/run identifiers. Origin identifies a definition/pin, not one live read or one run; distinct runs can share it. The top-level view's version/time cannot accurately label a later independently queried node response. Node selection/out-of-order responses cannot be correlated from this DTO alone without inventing a new envelope or borrowing unrelated list freshness.

**Smallest amendment:** define the selected-node response envelope with the exact saved subject/run identity and its own snapshot version/time, then define stale-response rejection on selection/run change. Preserve the existing principle that separate reads must not be presented as one atomic snapshot.

**Proof addition:** extend C20/C21 with page and node reads from different state versions, two runs sharing one origin, and delayed detail responses after switching runs/selection. Assert the visible data keeps its own identity/freshness and cannot overwrite the new selection. No browser behavior is inferred from this missing DTO field.

### ER07 — P2: T2's requested behavioral red cannot use a guard-closed v2 path as written

**Affects:** C07–C10 and G3/G5 task handoffs; UX-NATIVE-EFFECT/T2–T3, later T5.

T1 keeps v2 production submission eligibility closed until T2/T3 capability completion. T2 then requires C06–C10 first on production paths and explicitly asks for an unsafe permit on a registered-position fixture **while eligibility remains closed**. The profile-aware routed invocation method is T3, and the full application review/decline recipe is T5. A refusal at the eligibility guard or a missing method cannot establish the named missing ordering guard. The plan partly acknowledges later integration ownership, but does not define the executable subset that closes T2 without borrowing or bypassing later code.

**Smallest amendment:** assign T2's valid public/store-level characterization and negative-fence assertions separately from T3's first reachable routed permit proof and T5's full business recipe; define exactly when eligibility opens inside the native capability milestone. Retain one canonical condition ledger with staged evidence, not a second copied matrix or a test-only bypass of the production guard.

**Proof expectation:** an executor must be able to name the valid API/fixture, earlier satisfied guards and intended failing assertion for each T2 proof using only T2 prerequisites. This is a task-readiness gap, not evidence of a dependency cycle in the Notion graph.

### ER08 — P2: CommandTarget's type contradicts the advertised review action

**Affects:** R7, L7, C22/C25; F02-UX/T6.

The protocol says review targets omit commandKey/**decision** and supply `choices:['approve','decline']`. The declared `WithoutKey<Command>` omits only commandKey, leaving decision required and allowing no choices property. A server response/client producer cannot satisfy both exact contracts.

**Smallest amendment:** define an explicit discriminated action-target union, separate from submitted commands. Review targets carry choices and target revision/generation; the client supplies decision only when constructing the submitted command. Other action targets retain their own required fields.

**Observed proof:** extracted the unchanged Command/CommandTarget code block into a new temporary TypeScript file and assigned the review target promised by the prose. Pinned Node26.13.0 and repository TypeScript produced exit2 / TS2353 at the `choices` field. The temporary diagnostic is retained. This is a real **document type-contract** failure, not an application build failure or product-runtime test. Add a public DTO/type assertion under T6 after amendment.

## Boundary provenance and sibling parity verdict

| Boundary | Review verdict | Evidence / preserved sibling |
| --- | --- | --- |
| Saved root → check/join → accepted dispatch context | FAIL, ER01 | joinValue only collates values; no root lookup in acceptJoinSlot. Review-only wait context technique remains sound once its upstream input is lossless |
| Admission IDs → packet/order/provider keys | FAIL, ER02 | packet validKey and operation validIdentifier caps; no core limit change or compatibility project is authorized |
| Registered order → prepare/claim/permit | GAP, ER03/ER04 | current monotonic operation insertion and claim budget must be deliberately reconciled; v1 shared/prepared/deadline policies remain preservation requirements |
| Native disposition → replayable host response | GAP, ER05 | native one-winner CAS is present; same-key host outcome convergence is not yet specified/proved |
| Projection/node read → displayed identity/freshness/action | FAIL, ER06/ER08 | page-read truth rules are appropriate; detail envelope and review target type disagree with them |
| Task prerequisite → reachable behavioral assertion | GAP, ER07 | graph is acyclic, but T2 cannot count guard-closed v2 permit rejection as the intended red |

Affected writer inventory independently inspected: stage; ready/addReady/sweepReady; claim/heartbeat/retry; ordinary outcome/wake; routing/materialization; join slots; wait registration/consumption/signal expiry; timing/abandonment; external prepare/invoke/recover; reconcile and target read; query/progress/cancel; migration lists and constraints. ED1 names these shared owners and preserves current pure/linear paths, which is appropriate. New equipment tables/host writers do not exist yet; their unimplemented behavior is not reported as a current production defect. No separate domain wizard writer was found in this scenario's proposed module area.

## Requirement coverage and readiness

The L1–L8 ledger is sourced to the user/scenario/recommendation/audit, and ED1 labels new API choices as proposals. No new requirement is introduced merely to fill a checklist. R1–R8 all have assigned C rows, but assignment is not proof completeness: ER01/ER02 contradict normal valid-input paths; ER03–ER05 leave reachable recovery outcomes open; ER06/ER08 leave consumer representations inconsistent. Proposed proof additions extend existing C rows rather than creating a competing acceptance matrix.

| Gate | Review verdict | Reason |
| --- | --- | --- |
| G1 interfaces settled | GAP | ER01/ER02/ER03/ER06/ER08: data, key, preparation and response contracts must agree |
| G2 ownership/handoffs coherent | PARTIAL | Core/host/adapter ownership and acyclic task graph are sound; ER05/ER07 need precise host-result and phase-proof handoffs |
| G3 executable conditions | GAP | Add valid boundary IDs, older approval, blocked restart, concurrent same-key receipt and independent-node freshness assertions to existing C rows |
| G4 commitment/recovery | GAP | Permit-before-HTTP and terminal uncertainty policy are explicit; ER03–ER05 still leave reachable pre-permit/receipt recovery outcomes unsettled |
| G5 tasks bounded | PARTIAL | File/symbol allowlists and stop rules exist; T2 proof release/eligibility needs ER07 amendment |
| G6 verification executable | PASS for planning assignment | Package scripts/configs and T0 missing-baseline capture are real; per-file95% plus condition coverage and never-imported scope are explicit. Metrics remain unmeasured, correctly not claimed passing |
| G7 whole-flow acceptance | PARTIAL | T8 owns integration, but the affected C rows cannot yet demonstrate the full declared journey without the amendments |

**Readiness:** `blocked-on-decision` for the affected ED1-r1 implementation contract, pending a concrete ED1-r2 proposal settling ER01–ER06 and corresponding task/type amendments. This is the review verdict, not a retroactive edit to ED1-r1's authored status or a claim that a user accepted a new policy. T2–T6 are directly affected; T7/T8 depend on them. T1 must consume the revised eligibility/budget interfaces before release. T0 preservation/setup/baseline work is independently separable; no execution is authorized by this review, and no need to discard its useful plan.

The correct next step is a docs-only ED1-r2 amendment and targeted consistency review, not runtime implementation. Keep the native single-run direction, explicit effect classification, no automatic uncertain resend, immutable old pins, terminal no-reopen policy, separate confirmation, read-only saved graph and controlled local fixture boundary. None of these findings establishes that multi-run composition is required or that current schema12 behavior should be replaced wholesale.

## Verification, evidence and requested scope

Observed checks: source/contract traces; maximum-key arithmetic and declared-value dataflow counterexamples; actual temporary TypeScript target probe with its expected nonzero diagnostic; live Notion source hashes/status/dependencies; documentation link/order and whitespace checks at closeout; preservation hashes. The three ED1-r1 input bytes and source baseline are checked unchanged at closeout. Runtime/DB/browser/coverage acceptance is **not run** because this request is review/documentation only.

Report-only disposition: this new report and its navigation/Notion review pointers are the deliverables. No ED1-r1 contract/protocol/task amendment, production/test/configuration change, migration, service, participant session, commit, push, package publication, deletion or old-archive rewrite. Previously sealed evidence and historical task completion remain preserved; the review's readiness caveat is linked alongside them.
