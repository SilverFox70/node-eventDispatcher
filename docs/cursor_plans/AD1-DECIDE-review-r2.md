# ED1-r2 ordering, recovery and command review

Review RVR2, December 5, 2026. **Report complete; affected design needs amendment before implementation.** This is a documentation-only review using the plan-review workflow. It does not approve or implement ED1-r2, change its contracts, or supersede prior evidence. Two remaining safety/lifecycle contract gaps and one newly explicit product requirement are recorded below.

## Inputs, freshness and authority

Reviewed together: [execution contract ED1-r2](nodedispatcher-durable-demo-execution-contract-r2.md), [view/action protocol ED1-r2](nodedispatcher-durable-demo-view-protocol-r2.md), [task/proof plan ED1-r2](AD1-DECIDE-plan-r2.md) and [amendment record](AD1-DECIDE-r2-amendment.md). Preserved [ED1-r1](AD1-DECIDE-plan.md) and [RVR1](AD1-DECIDE-review-r1.md). Source HEAD remains `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; existing schema12/v1 behavior is distinct from proposed schema13/profile-v2 behavior. No claim below describes a reproduced v2 runtime defect: that runtime does not exist yet.

The r2 L1–L8 → R1–R8 → C01–C26 ledger remains the authoritative existing requirement/proof mapping. This is local/Notion planning, not a Jira ticket; no Jira discovery or Jira requirement coverage is claimed. Current Notion copies and owning tasks were fetched separately from the local plans. Their implementation tasks remain proposed; authoring AD1-DECIDE being Done/Recorded means planning was recorded, not runtime execution authorized.

**New source L9:** the user now explicitly requires assembled graphs to respect Morrison's FBP principles and obtain reusable durable-obligation safety and ordering at the graph/library level, rather than each application building its own scheduler. Record a proposed R9 in a future revision; do not silently insert it into the preserved r2 ledger or claim its detailed API was previously approved. ER11 below is a requirement gap under this new direction, distinguished from ER09/ER10's residual r2 gaps.

Task-owned evidence: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-r2-review-2p9ohxs_`. It retains eight r1/r2 input copies/hashes, 504 source/test/config/example hashes matched to the previous r2 baseline, the existing checkout inventory, source excerpts, static failure traces, Git state and verification receipt. Earlier review/amendment roots, all archives, kits and 2919 evidence remain in place. No cleanup is authorized.

## Findings

| ID | Severity / provenance | Governing requirement and affected owners | Readiness effect |
| --- | --- | --- | --- |
| ER09 | P1, remaining r2 command contract gap | R5/R7; C16/C23/C24; UX-NATIVE-EFFECT T3, F02-UX T6, integrated T8 | Define mutation rollback before a returned native refusal |
| ER10 | P1, remaining r2 lifecycle contract gap | R4/R5; C08/C09/C10/C16; UX-NATIVE-EFFECT T2/T3, UX-RECOVERY T8 | Define linked operation and order-position transitions together, including mixed profiles |
| ER11 | P1, new L9 requirement gap | Proposed R9; C04/C06/C07/C08/C17/C26 extensions; AD1-DECIDE, UX-NATIVE-EFFECT T1–T3, UX-BRANCHES T5, docs T7 | Specify reusable graph/profile declaration and exact guarantee boundary before executor chooses an API |

### ER09 — Returning a refusal needs a command-local rollback boundary

The execution contract's **Atomic command-application interfaces (ER05)** section returns ordinary native refusals as `CommandApplication` values so the host can commit a refused receipt and applicable audit. Parsing/SQL/connection errors abort the whole transaction. The view protocol's **Atomic host receipts and unknown acknowledgment (ER05)** sequence then records that returned refusal in the same host/native transaction. Neither document specifies how already-written native state is undone when a *logical* refusal occurs after a write.

This is reachable in current command structure, not a hypothetical SQL-abort handling problem:

- [`submitSignal`](../../packages/durable/src/commands/submit-signal.ts) inserts the inbox row, calls `consumeWait`, then checks remaining run budget and throws `SIGNAL_CONFLICT` when it has become zero. [`consumeWait`](../../packages/durable/src/operators/wait/consume.ts) can already have consumed the wait/inbox, created a routing commit and materialized continuation.
- [`reconcileExternalOperation`](../../packages/durable/src/postgres/reconcile.ts) saves an outcome and updates step/operation disposition before a second `requireActiveRun`. [`requireActiveRun`](../../packages/durable/src/postgres/run-timing.ts) uses the current database clock, so the deadline can cross between validations.
- Current pool-owned [`inTransaction`](../../packages/durable/src/postgres/transaction.ts) rolls back on those throws. A future transaction helper that merely converts the late logical error into `{status:'refused',code:...}` would allow the caller to commit the writes with a refused host receipt. The r2 document forbids catching an aborted SQL transaction, but this logical refusal need not abort PostgreSQL at all.

**Consequence:** two plausible implementations satisfy the written return type while disagreeing on whether a refused review consumed a signal or a refused recovery saved success/route state. Existing C23/C24 whole-transaction throw injections do not establish the required returned-refusal semantics.

**Smallest proposed amendment:** each transaction-bound native command must establish a private command rollback boundary (for example, a savepoint). Before returning `refused`, undo all tentative command mutations; only explicitly permitted refusal audit and the host refused receipt may then commit. Preserve previously committed accepted-command replay and exact fingerprint matching. Define which refusal audit survives and acquire/revalidate any locks needed after rollback; do not assume locks taken after a rolled-back savepoint remain held. SQL/connection failures still abort the outer transaction. Preserve standalone v1 semantics through the shared command owner; never broadly catch every `FlowError` as a committable refusal.

**Proof amendment:** extend C16/C23/C24 with a valid live wait and valid reconciliation where the database deadline crosses *after* native writes but before the final active-run check. Let the helper return an ordinary refusal, let the host commit its permitted terminal refusal, then assert no new consumed signal/wait, outcome, operation disposition, finalization or continuation survived. Assert only the documented refusal audit/host receipt survives. Contrast accepted replay, outer rollback, transport failure/pending and committed acceptance/lost response. Use the real transaction helper and database paths; do not stub the mutation or equate an outer throw with a returned refusal.

### ER10 — A released v2 position needs a matching linked-operation disposition

The execution contract's **Schema 13 proposal and ordering** releases a never-permitted v2 position on deadline, while explicitly preserving the v1 timed-out prepared-operation policy. It does not freeze the disposition of an already-created *v2* prepared `external_operations` row when its position releases. A no-operation-before-prepare case is covered; the prepared-before-permit terminal case needs its own transition.

Current siblings make that distinction observable:

- [`holdRun` / `terminateRun`](../../packages/durable/src/postgres/run-timing.ts) release prepared operations for cancellation, but not timeout.
- [`releasePreparedOperations`](../../packages/durable/src/postgres/prepared-abandonment.ts) has an existing guarded `prepared` → `abandoned` transition; shared legacy operations require checking other queued links.
- [`invokeExternalOperation`](../../packages/durable/src/postgres/external-invoke.ts) blocks a legacy permit on **any** earlier operation whose state is not `succeeded`, `abandoned` or `mismatch`. It does not infer release from a future order-position row.

**Static failure trace for a permitted implementation choice:** v2 revision2 prepares but never obtains a permit → deadline releases position2 but leaves operation2 `prepared` by the existing timeout rule → later legacy revision3 prepares → its permit still sees earlier prepared operation2 and remains held. The v2 predicate names earlier open positions and unresolved *legacy* operations, so the released v2 row and the legacy permit can disagree. This is an unresolved proposed transition, not proof that existing v1 has regressed.

**Smallest proposed amendment:** specify one atomic lifecycle table for position, linked operation, permit fact, run state and finalization. For never-permitted v2 terminal work, atomically abandon an existing prepared operation and release its position under the resource gate, or define an equivalent shared predicate both profile paths honor. Preserve v1 timeout policy and v1 shared-operation behavior. Possible invocation without validated resolution retains its hold. Known validated success/mismatch release is monotonic: a later cancellation before route finalization cannot reopen that release merely because a historical permit exists. Sweeps must apply the same transition and lock order as foreground writers.

**Proof amendment:** extend C08/C09/C10 with both mixed-profile directions, especially timed-out **prepared v2** followed by legacy prepare/invoke. Assert exact position/operation states and one later permitted effect, rather than only position state. Cover cancellation, deadline and sweep after prepared/no-permit; contrast invocation-intent/uncertain terminal hold; cover success-release followed by cancellation before finalization. Use two real sessions for release/claim/permit races and preserve the three-claim epoch/one-send distinction.

### ER11 — Graph-level ordering reuse needs an explicit declaration and assurance contract

This applies the user's new L9 direction. R2 already puts order registration, resource gates, claim budgets, permits and finalization in the shared library. Those are useful reusable boundaries. However, its `ExternalTaskAdapter.binding` and `profile.effectManifest` do not declare how to obtain the business resource/sequence from the saved admission root. `Submission.effectOrder` is supplied by the host; the equipment key derivation and adapter relation checks are scenario-specific. An executor must still choose the reusable declaration API and the boundary of graph validation.

The current [`assertGraphShape`](../../src/model/graph/structure.ts) accepts only existing graph/node/edge fields; an invented ordering field is rejected. Existing [`prepareDurableProfile`](../../packages/durable/src/profile/index.ts) supports the bounded v1 adapters/operators, not the proposed v2 addition. Neither a new field in an example nor drawing a serial-looking canvas creates a generic runtime guarantee.

**Consequence:** the product can demonstrate equipment ordering while leaving another adopter to reproduce identity extraction, consistency checks and lifecycle assumptions in host code. Calling that assembled-graph safety would overstate the contract. This is a product/design gap under L9, not evidence of a current source defect or a requirement for a second scheduler.

**Smallest proposed amendment:** define a pinned graph/profile effect-order declaration for the supported subset: resource namespace/provider, stable resource selector from the retained admission root, positive sequence selector, exact binding to the accepted effect packet and versioned release policy. Choose one authoritative registration path: library staging derives and registers the position in the admission transaction; if hosts supply expected values, the library checks them against that derivation. Pin declaration/selector semantics with the profile so restart/replay cannot change them. Specify malformed/missing/mismatched declaration errors and when they occur. This is a design recommendation, not an approved public API or permission to change `GraphSpec` now.

The library owns gating, ordering, leases, permit discipline, restart, uncertainty and finalization. Applications supply legitimate business identities/sequence values, authorization, business rules and the provider adapter. They do not implement a scheduler, send-retry loop, alternate reconciliation or order-release algorithm. Resource ordering must span runs and graph instances sharing the same namespace; topology within one run cannot supply that scope by itself.

**Proof amendment:** use two small synthetic SDK graph fixtures with different node IDs/topologies and resource declarations through the same production compiler/stage/worker path, without building another app. Require missing/invalid declarations to fail before any effect; wrong resource/sequence binding to refuse; shared-resource revisions to retain order across the two graphs; independent resources to progress; restarts and changed pins to preserve/refuse exact bindings. Extend existing C04/C06/C07/C08/C17/C26 instead of creating a second acceptance ledger. Keep T5's real equipment recipe proof separate from SDK fixtures.

## Morrison, graph structure and durable ordering

Morrison describes reusable processes connected through named ports and bounded connections. He preserves packet sequence within a connection while allowing the overall timing of concurrent events to vary; packet ownership and lifetime are explicit. This supports graph composition with shared scheduling, rather than application-specific timing logic. See [Morrison, Flow-Based Programming, January 2004](https://jpaulmorrison.com/fbp/2003paper.htm).

Our durable extension has an additional problem: revision3 can finish a fast branch while revision2 is waiting for review, even if each individual connection preserves its own sequence. Crashes and lost provider replies also create states outside ordinary stream order. The graph must declare which effects belong to the same resource sequence, and shared infrastructure must retain/enforce that declaration across runs and restarts. PostgreSQL transaction semantics and provider reconciliation are our engineering additions; they are not guarantees established by Morrison's paper.

The achievable target is **a supported, validated graph/profile with explicit guarantees**. It is not a claim that any arbitrary JavaScript node or arbitrary network is automatically safe. This review does not certify complete Morrison conformance for the repository; a future contract must identify its supported subset and executable evidence.

| Concern | Graph/profile preparation should establish | Shared runtime should enforce | Application remains responsible for |
| --- | --- | --- | --- |
| Components and wiring | Declared ports, representations, explicit connections, eligible operators/topology | Packet admission/ownership transitions and truthful retained provenance | Business transformations; no hidden effects in declared pure nodes |
| Capacity and composition | Supported bounded edges, joins/correlations, effect-delivery limits; reject unsupported shapes | Capacity/backpressure, atomic fan-out/routing/join state, duplicate delivery refusal | Correct business correlation values and rule semantics |
| Business effect order | Pinned resource/sequence declaration and binding rules | Atomic registration and cross-run/cross-profile resource gating before claim/prepare/permit | Which real resource is shared and which revision represents the intent |
| Crash and uncertainty | Exact effect class, adapter/contracts and budget pin | Epoch fencing, one send permit, retained evidence, recovery/finalization and terminal release | Honest provider contract/evidence adapter and authorized recovery choice |
| Commands and observation | Typed targets/commands and result protocol | Atomic native/host receipt composition and consistent saved-state reads | Principal/CSRF checks, domain admission/confirmation and honest presentation |

Preparation can reject structural errors and unsupported operators. It cannot prove arbitrary JavaScript purity, correctness of a supplied business key, arbitrary branch exclusivity or universal deadlock freedom from topology alone. Those require declared restrictions, runtime guards and proofs. Multiple effect nodes, cyclic durable graphs, compensation and production identity integration remain outside ED1; L9 is not approval to expand all of them now.

## What r2 resolved and what stays preserved

R2's lossless `CheckedRequest`, bounded hashed keys with original binding checks, exact detail identity/freshness, review-choice DTO distinction and staged T1/T2/T3 proof availability address the original ER01/ER02/ER06/ER07/ER08 document contradictions. ER03/ER04 gain substantive pre-claim/preparation gating and a bounded never-permitted takeover policy. ER05 gains same-client native/host atomic composition. ER09/ER10 narrow remaining edge semantics in those new mechanisms; they do not undo these improvements. All runtime proof remains pending.

| Boundary / sibling writer | Disposition |
| --- | --- |
| v1 pool-owned signal/cancel/reconcile | Preserve authorization, accepted replay and outer rollback; T3 shared-owner extraction must retain them (ER09) |
| v1 prepare/invoke/recovery and shared links | Preserve existing insertion/timeout/shared-operation behavior; add only the explicit mixed-profile fence compatibility (ER10) |
| v2 stage/initialize/claim/prepare/permit | Proposed; gate all entry points from the same retained declaration/position (ER11) |
| result/finalize/reconcile, cancellation/deadline, pure failure, wait expiry, sweep/retention | Proposed order-state writers already named by r2; all need the common operation/position lifecycle and sorted resource locks (ER10) |
| equipment host command HTTP/CLI | Same native transaction owner; evidence GET outside SQL; no nested pool mutation; refusal mapping needs ER09 |
| equipment domain admission/confirmation | Keep atomic admission and revision-fenced confirmation; no shared-runtime domain writes |
| pure profiles, existing Next fixture, editor/live views | Preserved sibling behavior; no migration to the new profile or alternate scheduler |

An existing no-permit state remains reclaimable only within the pinned three-claim budget. A blocked never-claimed step remains epoch0. A committed or possibly committed permit remains ineligible for another send even if claim allowance remains. Saved successful results finalize without acquiring send claims. No additional gap was established in those central distinctions by this source review; that is contract assessment, not executed crash proof.

## Readiness and proof disposition

| Gate | Review verdict |
| --- | --- |
| G1 exact interfaces | Needs amendment: refusal rollback semantics (ER09), linked release transition (ER10), new reusable declaration (ER11) |
| G2 ownership/handoffs | Existing native/host/provider/UI separation is sound; L9 must move reusable identity derivation/validation into a named library owner |
| G3 concrete conditions | Extend existing C rows with returned-refusal, prepared-timeout mixed-profile and cross-graph declaration cases; no parallel ledger |
| G4 recovery | Needs amendment for command-local rollback and operation/position lifecycle; keep uncertainty held and saved-result finalization |
| G5 bounded tasks | T2/T3/T6 cannot choose these semantics during implementation; ER11 needs T1–T3 scope/API decision; no second app or scheduler |
| G6 commands/measurement | Existing package commands and future coverage owners remain applicable; no runtime build/test/coverage run or waiver in this review |
| G7 integrated proof | Assignment to T8 remains; add these reachable paths to native and host integration proof before closure |

Status is **needs-amendment / blocked-on-design for the affected contract**, not approved-for-execution. Preserve the original proposal/history. T0's environment/baseline design is independent, but this request does not authorize running it. T1–T3 and T6 need the specified amendments; dependent T4/T5/T7/T8 must consume the subsequently reviewed revision. Existing task statuses record planning history, not permission to bypass this gate.

This review checked source and documents, static traces, retained input/source hashes, documentation integrity and Notion planning records. Prior r2 extracted TypeScript/key/dataflow probes remain valid for unchanged input hashes; they are not re-labelled as new runtime evidence. No DB sessions, workers, browser runs, migrations, builds, coverage or provider requests were started. Proposed deadline/concurrency paths above need real DB proof during separately authorized implementation.

Recommended next step: a **documentation-only ED1-r3 amendment**, preserving r1/r2, that resolves ER09/ER10 and specifies the reusable declaration/validation boundary for L9/ER11, then reconciles execution, view/actions and the existing task/proof matrix. Do not start runtime work merely because this review is complete.
