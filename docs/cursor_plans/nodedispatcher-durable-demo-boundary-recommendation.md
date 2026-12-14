# UX-BOUNDARIES — native graph recommendation and safety contract

December 4, 2026. Decision/design deliverable for [UX-BOUNDARIES](https://app.notion.com/p/42d34ac7a2f0817ca315f7fd114c5ec0), using the selected [equipment-request scenario](nodedispatcher-durable-demo-scenario.md) and [current-source boundary map](nodedispatcher-durable-demo-boundaries.md). Baseline source remains `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. No runtime code, migration, services, live experiment or browser audit was changed/run.

**Recommendation:** target one native persisted graph/run with an explicitly declared external-effect node. Preserve the application ownership of admission, provider evidence/authentication and business confirmation. Treat this as a **proposed capability amendment**, not currently supported behavior or an accepted public API. Detailed signatures, schema and implementation allowlist are finalized in AD1-DECIDE after the visual audit. Do not start demo implementation merely because this recommendation exists.

## Why this option fits the product direction

The user wants a meaningful graph that people and agents can understand, change, test, inspect and recover. In the selected journey, approval and dispatch are steps of the same request. One native graph keeps their topology, saved revision, waits, effects and continuation under one run identity. It avoids requiring every adopting application to implement its own phase orchestrator before it can demonstrate an understandable obligation.

This is a product-fit recommendation, not a cost claim. The extension touches important safety owners and has not been proved feasible or small by source review. Both earlier AI recipes passed with supplied infrastructure; neither proves that this option is superior or safe to implement without further checks.

| Criterion | A: explicit effect support in one routed graph | B: separately pinned routed/linear phases |
| --- | --- | --- |
| Author/inspect the selected end-to-end request | One graph and one run; best match to the requested experience | One business workflow, multiple graphs/runs and visible host links |
| Existing support | Requires a deliberate eligibility/worker/store/reconciliation extension | Profiles exist, but durable cross-run coordination is application work |
| Crash gaps | Provider boundary and separate business confirmation remain; internal continuation can share a transaction | Also includes source completion → child staging and phase aggregation gaps |
| Identity/versioning | One saved graph/profile plus node-specific operation binding | Parent/child pins, linkage, retained child intent and aggregate identity |
| Cancellation | One run lifecycle; still cannot roll back a provider effect | Must coordinate multiple run lifecycles and retained handoff intent |
| Visual truth | Effect is an actual node; app admission/confirmation remain visibly outside the graph | Must label each run and non-runtime handoff edge; never imply one atomic graph |
| Main cost/risk | Changes library safety-critical paths and package proof | Smaller library change, more application-owned restart/ordering/cancel logic |
| Future options | Keep effects explicit/optional; no requirement that pure graphs become durable | Remains useful for genuinely separate workflows/services |

Choose A as the planning target. Retain B as a documented alternative if the bounded design/proof cannot preserve the invariants below. Switching to B must explicitly revise the agreed experience and proof; it must not silently substitute multiple runs behind a single-run picture. No generic cross-run orchestration framework, arbitrary DAG effects or saga/compensation engine is part of this recommendation.

## Current code facts that shape the amendment

| Current owner | Source fact | Required consequence |
| --- | --- | --- |
| [Profile preparation](../../packages/durable/src/profile/index.ts), [bounded projections](../../src/runtime/task-profile.ts) | Durable adapters declare `replayPolicy: 'pure'`; ordinary nodes are projected into core computation | Introduce an explicit execution classification for an external node; never invoke its send callback through the pure task projection |
| [Claims](../../packages/durable/src/postgres/leases.ts) | Ordinary claims exclude steps already linked to an operation, not an external node that has not been linked yet | Persist/derive trusted execution classification from the exact pin and filter claims **before** first preparation. A race between compute and external workers must not allow false completion |
| [Prepare](../../packages/durable/src/postgres/external-prepare.ts) | Live claim guard requires `NOT r.routing_enabled`; resource ordering uses recorded operations | Add a deliberate eligible routed-effect path; retain linear checks. Also fence older admitted requests not yet represented by a prepared operation |
| [Invocation](../../packages/durable/src/postgres/external-invoke.ts) | Durable permit precedes HTTP; result can be persisted before continuation; failure becomes uncertain | No HTTP inside a DB transaction. Recover success without a new send; uncertain invocation cannot receive an automatic replacement permit |
| [Outcome](../../packages/durable/src/postgres/outcome.ts) | Normal routed computed commits refuse; external-linked steps refuse ordinary outcome commit; linear `saveStepOutcome` selects a single successor | Do not reuse the linear single-successor writer as routed continuation. Guard external completion and use routed delivery/materialization semantics |
| [Routing](../../packages/durable/src/postgres/routing.ts), [materialization](../../packages/durable/src/postgres/routing-materialize.ts) | Outputs can be retained pending downstream capacity, then admitted without recomputation | External success must produce one stable retained output batch/receipt; backpressure must never cause another send |
| [Reconciliation](../../packages/durable/src/postgres/reconcile.ts) | Success/mismatch settlement rejects routed profiles; it currently couples the linear outcome/audit to settlement | Share one guarded external finalization owner for normal success and evidence-backed recovery, rather than a demo-only SQL bypass |
| [Wait consumption](../../packages/durable/src/operators/wait/consume.ts) | Wait output is derived from the **signal payload**, with the trigger as parent; it does not copy the request value | Preserve original request context through graph structure; do not trust a replacement request inside a client approval signal |
| [Lifecycle](../../packages/durable/src/postgres/run-timing.ts) | Terminal run fences continuation; cancellation retains invocation uncertainty; active-run checks gate successful settlement | Define a terminal evidence policy explicitly. Do not reopen a cancelled/timed-out run to make a successful graph path appear |

## Proposed initial capability boundary

For this first amendment, support **one declared external node per eligible demo graph, one selected input delivery per request, and one result output**. The preceding graph may branch, join and wait. The result can feed a pure summarizer or exposed output. This is a bounded first capability, not a permanent product limit. Refuse unsupported multiple-operation/shared-operation or repeated-effect deliveries explicitly; do not let a second packet accidentally allocate another business effect.

The external descriptor must be distinguishable from pure computation and pinned with the executable profile. Its semantics include provider/policy identity, request/result contract identities, trusted adapter implementation and execution classification. Exact TypeScript field names, exports and serialized pin version are **not settled here**; introducing a new node kind may require work in core catalog/task preparation as well as durable code. Do not disguise the classification as a UI-only label or a pure replay declaration.

The host injects the trusted provider adapter and credentials server-side. The adapter constructs the exact operation request from the retained accepted packet and saved root identity/facts, validates normal responses and independently attributes lookup evidence. Arbitrary user URLs, credentials and actor IDs are not graph values that grant authority. The provider remains an owned loopback fixture in the demo.

The durable worker protocol owns dispatch by execution class. Existing pure workers must skip declared external steps even before operation preparation; the external path claims only declared external steps and never falls back to invoking their compute handler when an adapter is missing. Whether this is an extension to `startStepWorker` or a separately exported companion worker is a signature/module decision in AD1-DECIDE; both must share the same lease/permit/finalization owners, not duplicate scheduling semantics.

## Ownership and transaction sequence

| Boundary | Durable data / atomic action | Outside that transaction / forbidden inference |
| --- | --- | --- |
| T1 admission | Host-authorized expected-revision mutation, saved root intent/profile and staged run; register this request revision's effect-order position atomically | No provider call. A new UUID on retry is not recovery |
| T2 compute/routing | Leased pure results, branch deliveries, join slots and wait registration/consumption use existing durable transactions | No inventory reservation, business confirmation or HTTP hidden in pure handlers |
| T3 prepare | Under the run/step/resource gates, validate the accepted input and bind one operation/fingerprint to this declared external delivery | Preparing does not mean sending or provider acceptance |
| T4 permit | Active lifecycle, exact live lease/epoch, operation state and admission-order preconditions authorize one invocation intent | Do not start HTTP before commit confirms. A lost permit acknowledgment is uncertain permission, not permission to allocate another identity |
| External call | Adapter sends outside the SQL transaction under the persisted permit and bounded local request budget | No distributed atomicity or universal exactly-once guarantee. A crash after permit but before send may leave a hold with zero provider effects |
| T5 result retention | Persist a validated normal result or uncertainty under the guarded operation identity | A retained provider result is not yet routed continuation or business confirmation |
| T6 finalization | Validate saved result/evidence and exact pin; persist one operation disposition, stable output/receipt and routed continuation intent. Reconciliation additionally persists its accepted audit in this transaction | Do not insert a linear successor or call independent pool-owning store APIs from an internal transaction. No success route for inconclusive/mismatched evidence |
| T7 delivery | Admit all destinations when capacity allows, or retain the already computed batch pending capacity | Pending routing is not a reason to send/recompute. Retry reads the same committed receipt/output identities |
| T8 business confirmation | After durable completed fulfillment evidence, host locks/checks current request and records confirmed/obsolete receipt idempotently in an application transaction | This is separate from graph finalization. Crash in the gap is repaired by scanning retained results and reapplying the guarded confirmation, never by rerunning the effect |

T6/T7 may execute in one DB transaction when capacity is available, but must preserve the pending-batch case. T5/T6 may be combined for a normal response if the final contract preserves the same recovery behavior; this proposal does not require duplicate commits. Durable finalization and application confirmation remain explicitly separate because current public APIs do not offer a shared arbitrary outcome/domain transaction capability.

Confirmation is an application-owned boundary shown alongside the graph, not a falsely pure graph node that writes domain tables. A completed rejected/declined graph produces the corresponding business outcome without provider confirmation. Host confirmation requires the exact completed fulfillment result, saved revision and appropriate current application state; it does not infer success from the run's generic `completed` status. A cancelled/timed-out run cannot be used to fabricate that completion proof.

## Admission-time ordering: the less visible gap

The selected E08/E09 scenarios require A3 not to invoke ahead of older admitted unresolved A2 for the same request. Merely checking existing `external_operations` is insufficient: A3 can finish its checks while A2 is still waiting for review and has not prepared an operation.

Require a persisted ordering position keyed by workspace/provider/request resource and business revision, registered with T1. The exact store API/table/index and pin association are a mandatory design item. Preparation/invocation must check earlier registered positions, not only prepared operations; resource gating must remain valid for mixed old/new work and concurrent admission/cancellation.

An earlier rejected/declined/cancelled-before-invocation workflow can release its position only through a durable guarded transition proving it never invoked. An earlier uncertain invocation retains the fence. A succeeded operation or attributable terminal mismatch may release the invocation fence according to the existing ordering policy even while separate business confirmation is pending. Lost acknowledgments and duplicate registration return the original position; no delete/reinsert shortcut is allowed.

This is required semantics, not an implemented reservation API. It orders dispatch instructions for one request; it does not reserve inventory or globally serialize unrelated requests. If the needed admission reservation cannot be introduced safely within the bounded extension, revisit the design explicitly rather than weakening E08/E09.

## Preserving context through review

Use an existing pure broadcast on the review-only branch: one copy retains request context in a named join slot, the other triggers the wait. The wait emits only the typed approve/decline signal. A two-input keyed join combines the retained request with that decision; a pure mapper validates/constructs the accepted or declined result. Correlate by the original job/request revision key and retain immediate-parent lineage.

This extra join exists **only on the selected review route**; automatic and rejected routes never create slots that can wait forever. After approval, a merge can accept the one selected automatic-or-reviewed input. The exact decision actor/generation remains host-authorized. Do not accept request/fact replacements from the signal payload. This uses supported broadcast/join/wait semantics; its particular graph and cancellation/expiry behavior still require E04/E06 tests.

## Identity, retry and crash rules

| Interruption / replay | Required safe continuation |
| --- | --- |
| Before T1 commit | No admitted revision/run/order position; exact retry may create them once |
| T1 acknowledgment lost | Original saved intent resolves the same job/run/order position; no repeat domain update |
| Pure branch/join/wait interruption | Retain packets/slots/wait generation; recompute only within the pinned pure retry/claim budget; exhausted budget stays visible |
| External step claimed but not prepared | Another eligible external claim may proceed only within the saved budget; ordinary compute worker still cannot claim it |
| Operation prepared, never permitted | Bounded takeover/abandonment follows guarded no-invocation proof; do not classify prepared as sent |
| Permit committed, callback not known to have started | Retain possible invocation; no automatic second send. An absent provider lookup remains inconclusive under reconcile-required policy |
| Provider accepted, response unavailable | Preserve operation binding/fingerprint, query exact evidence and reconcile; never allocate a new job/packet/operation as a retry |
| Result retained, output not finalized | Use the saved validated result to finalize without HTTP; one stable receipt/batch |
| Output retained, edge full | Materialize later from the same batch, preserving delivery ordering/identity; no provider callback |
| Graph complete, confirmation missing | Application reconciler scans retained fulfillment output and retries only guarded domain confirmation |
| Old graph/rule unavailable | Exact-pin refusal before new execution; never substitute current config. Restore the intended executable to proceed |

Provider response validation happens **before** claiming successful provider state in the proposed normal path. Result identity includes the intended request/revision and pinned contract, not only valid JSON. A stale worker response cannot commit against a changed epoch or terminal lifecycle; authoritative lookup can later support the allowed evidence path. Claim renewal does not create a new invocation allowance for an uncertain operation. Persisted decisions must distinguish retry-safe pure work from held effects.

For an exact attributable mismatch established through the supported evidence path while the run is active, require one atomic mismatch operation disposition, failed external-step outcome (`PROVIDER_MISMATCH`) and audit, with **no success output/continuation**. Fail/fence the routed run and close its waits/partial joins under the same terminal policy used for routed failures; retain invocation history. Release the resource invocation fence only as allowed for this terminal attributable mismatch, not for malformed/foreign evidence. A malformed normal response first creates uncertainty; it is not sufficient by itself to manufacture attributable mismatch evidence. Final receipt fields and the shared implementation owner remain an AD1-DECIDE signature/module item.

## Cancellation, deadline and terminal evidence

Before an invocation permit, cancellation/deadline fences claims and a guarded never-invoked position can close without dispatch. Preserve the existing distinction between explicit prepared abandonment, ordinary cancellation and deadline expiry; do not assume their release behavior is interchangeable.

After invocation is possible, retain that history and any unresolved uncertainty. No graph success output, new branch delivery or automatic business confirmation may be created after terminal cancellation/deadline. A provider effect may still have happened. For the initial scope, allow read-only provider evidence investigation and retain a host observation/audit reference; **do not add an automatic terminal success/reopen command**. If a later terminal evidence-settlement API is desired, it needs a separately defined no-continuation contract. Existing active-run settlement must not be bypassed to produce a success picture.

An unresolved terminal effect can therefore keep a later same-resource request held. The UI must show why, and unrelated resources must continue. This is an intentional safety limit, not a hidden promise that cancelling always frees the queue. If this limit is unacceptable for the demo's chosen cancellation journey, AD1-DECIDE must resolve a bounded terminal-evidence amendment before implementation.

Declare and test a consistent lock order across admission, claim/prepare/invoke/finalize, cancellation and ordering-position release. Do not infer deadlock freedom from the existing single-run examples. The exact lock/query sequence is part of the final implementation contract.

## UI truth and application/library boundary

The runtime graph shows actual pure, join, wait and declared external nodes. The viewer binds to the immutable saved definition and execution identity, with operation/policy binding available in details. Application admission and confirmation appear as labeled application boundaries; they are not fake persisted runtime edges. A draft edit opens a different definition and cannot recolor the old run against new node IDs.

Expose provider `prepared`, possible invocation/uncertain, accepted-success evidence, pending output routing and business confirmed/obsolete as distinct facts. Add no business state to the core run enum merely for display convenience. Not observed, not loaded, unavailable and not executed are different labels. Polling/progress pagination is not a durable event log or a global atomic snapshot. The existing origin match checks revision/execution identity; the implementation contract must specify any additional effect-binding provenance required.

The browser sends scoped commands; the host reauthorizes actor/workspace/run/node/generation/operation/revision, regardless of disabled UI controls. It does not receive DB/provider credentials. Payload/source inspection remains explicit and bounded. Synthetic local demo roles are not a production authentication product.

## Change and proof handoff

Likely change owners: durable profile/model and worker dispatch; creation/claim classification; prepare/invoke and unified external finalization; routed commit/materialization; admission-time ordering lifecycle; authorized command/progress projection; public package exports and eligibility checks; then application host/graph and existing visual surfaces. Some core bounded-task/catalog work may be needed to represent a non-pure external node without executing it as pure. No exact API signature, migration number or schema shape is approved by this list. Preserve the optional package boundary and existing linear/pure behavior.

AD1-DECIDE must finish the signatures/serialization/pin rules, any migration, query/lock order, bounded modules and failure assertions before UX-ENVIRONMENT or runtime implementation. Give the native capability its own focused implementation/proof unit before the demo relies on it; UX-FIRST-PATH must not conceal this substantial prerequisite as application glue. If it warrants a distinct ticket, create it with that bounded contract rather than an unscoped engine-rewrite task now.

Required proof additions to E01–E13:

1. Pure and external workers racing before/after link creation; only the intended execution owner can claim/complete the node.
2. Newer admitted revision reaches dispatch before older work has even prepared; cancellation/rejection releases only a never-invoked earlier position; uncertainty retains the fence.
3. Response/result retained but process dies before finalization; repeated finalize/reconcile yields one stable routed output/receipt, including full-edge pending routing.
4. Approval-context join survives partial completion, signal replay/decline, expiry/cancellation and both delivery orders; no abandoned join on automatic/rejected paths.
5. All relevant crash points, no replacement send permit, exact evidence conflicts, stale worker/command and terminal lifecycle races; no assertion of universal exactly-once external delivery.
6. Changed public-model/package/eligibility boundaries, existing linear and pure regressions, exact old/new profile availability and fresh schema setup.
7. Runtime/browser/application state agree without claiming confirmation or delivery from an incomplete projection; completed business rejection is distinct from failed execution.

Use the existing [routing](../../packages/durable/test/routing.test.js), [operations](../../packages/durable/test/operations.test.js), [reconciliation](../../packages/durable/test/reconciliation.test.js), [signals](../../packages/durable/test/signals.test.js), [joins](../../packages/durable/test/joins.test.js), [leases](../../packages/durable/test/leases.test.js), [progress](../../packages/durable/test/progress.test.js) and packed-consumer proof owners; add the composed demo's application and browser proofs. Source inspection and documentation integrity do not satisfy these tests.

## Completion and remaining decisions

UX-BOUNDARIES is complete as an **authored recommendation and semantic design handoff**: options compared, recommended native experience, current gaps traced, ownership/transactions/identity/recovery/cancel/visual truth specified and consequential uncertainties explicit. It is not a passing feasibility experiment or user adoption of new public APIs. No existing guard was removed.

Still to settle in AD1-DECIDE: exact external classification/worker interface, admission-order registration API/schema, finalized routed receipt and terminal mismatch behavior, pin/version evolution and lock order. The initial policy above deliberately retains terminal uncertainty rather than reopening cancelled work. UX-VISUAL-AUDIT remains Ready and unrun; it is the other predecessor of the final execution contract. Do not mark that contract Ready or the new runtime implemented solely from this packet.

All archives, both frozen AI sessions, 2919 evidence and unrelated working changes remain preserved. No code, service startup, commit, push, publication or deletion occurred.
