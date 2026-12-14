# AD1-DECIDE — native durable equipment-request contract

Contract ED1-r1, December 4, 2026. Status: **finalized proposal, ready for review; not approved for runtime implementation**. The current request authorizes finishing this design, not implementing its APIs. Agent-selected interface details below are plan choices for review, not claims of prior user approval or existing support. [Execution/proof plan](AD1-DECIDE-plan.md) owns tasks, conditions and readiness. [View/action protocol](nodedispatcher-durable-demo-view-protocol.md) owns the browser/CLI boundary.

## Sources and selected boundary

The [scenario](nodedispatcher-durable-demo-scenario.md), [native recommendation](nodedispatcher-durable-demo-boundary-recommendation.md) and [visual audit](nodedispatcher-durable-demo-visual-audit.md) are retained as historical inputs. This revision settles their open design items for review. Source baseline is `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; no code has changed. Existing schema is 12 and durable package identity is `1.0.0-next.1`.

Choose one native persisted graph/run, one explicit external node, one selected external input and one result port. Branches, joins and review use existing durable operators. Application admission/confirmation are labeled boundaries outside the runtime graph. No phase orchestrator or second executor. Multiple external nodes, repeated effect deliveries, shared operations in this new profile, cycles, compensation, live inventory reservation, production authentication and terminal-run reopening are excluded. These are bounded initial eligibility limits, not permanent product limits. Pure and existing linear profiles remain supported independently.

### Requirements ledger

This is a Notion/local planning task, not Jira work; no Jira requirement source is claimed. L1–L8 are the source ledger for this amendment. All exact new fields/codes are ED1-r1 plan choices; adoption is distinct from finalizing the proposal.

| Source row | Requirement / authoritative input | Contract owner |
| --- | --- | --- |
| L1 | User: improve visual graphs, human/agent docs and substantial multi-path durable demo; finish AD1-DECIDE without implementation | ED1 scope; plan T0–T8 |
| L2 | Scenario six-field admission, facts, actors, recipes, E01/E02/E05 | Admission below; host |
| L3 | Scenario three checks, reason precedence, review context, E03/E04/E06/E11 | Graph and immutable bindings |
| L4 | Recommendation worker classification and T3–T7; E07 | Profile, worker, finalization |
| L5 | Recommendation admission-time ordering, E08/E09 | Order positions and locking |
| L6 | Recommendation terminal policy; scenario E10 | Lifecycle and retained evidence |
| L7 | Audit VA01–VA03 and scenario E12 | View/action protocol |
| L8 | Audit VA04–VA07, scenario E13 and preservation instructions | Plan UI/docs/acceptance; VA07 deferred |

R1 ← L2: exact-intent admission is atomic and replayable. R2 ← L3: all checks/parents survive; one selected route and review decision. R3 ← L4: external work cannot execute as pure, and a possible send cannot gain a replacement permit. R4 ← L5: admission order fences unprepared earlier work. R5 ← L4/L6: finalization is stable, atomic and terminal-safe. R6 ← L2/L5: confirmation cannot advance a newer request from an old result. R7 ← L7: projections/actions are truthful and authorized. R8 ← L1/L8: owned reproducibility and human/agent navigation preserve all historical artifacts.

## Admission and immutable subject

Existing types referenced here are imported from the core, durable root/model/postgres entry points; snippets describe **future signatures**, not executable code. `Json`, `Packet`, `Registry`, `GraphSpec`, `StepScope`, `ClaimIdentity`, `ExternalOperationRequest`, `ReconciliationCommand` and `ReconciliationEvidence` keep their current meanings unless explicitly amended below.

```ts
type Admission = Readonly<{
  jobId: string; requestId: string; expectedRevision: number;
  sku: 'starter-kit' | 'restricted-kit'; units: number; zone: 'north' | 'south';
}>;
type AdmissionResult = Readonly<{
  kind: 'admitted' | 'replayed'; requestId: string; revision: number;
  jobId: string; runId: string; rootPacketId: string; orderPositionId: string;
}>;
```

Host `admitRequest(principal, input: unknown): Promise<AdmissionResult>` accepts exactly six keys. IDs use existing durable identifier syntax (1–128 characters), expectedRevision is integer 1–2147483646 and units is integer 1–10. Non-object, unknown/missing fields, unknown SKU/zone and malformed values give `INVALID_COMMAND` before writes. After structural validation authorize the principal/workspace/requester capability; missing or foreign request gives non-disclosing `NOT_FOUND`, insufficient capability `FORBIDDEN`. Clients cannot choose facts, pins, actor, workspace, provider or fault mode.

Within `withDurableTransaction(workspaceId, ...)`: lock the application request row; first look for this workspace/job's retained admission. Equal canonical six-field command returns the original admission (even if the current revision/policy changed); different command gives `INPUT_CONFLICT`. No existing admission and expectedRevision mismatch gives `REVISION_CONFLICT`. Copy catalog-v1 facts and selected policy-v1/v2 implementation binding, allocate one root packet and stage one run, register its order position, save the complete admission record and update request revision in that same transaction. Save the root before returning; an aborted transaction rolls it all back. Missing exact selected server profile gives `VERSION_UNAVAILABLE` before mutation. Replay uses retained facts/pins/root, never freshly generated values.

Canonical JSON is the existing sorted-key `canonicalJson` representation, UTF-8 SHA256 where a digest is specified. Accepted values are detached JSON snapshots. The retained root contains `{workspaceId, requestId, revision, sku, units, zone, catalogRevision, availableUnits, deliveryCapacity, policyVersion}`; job identity remains on the packet, with key `requestId + ':' + revision`. Workspace is host-derived. Profile identity and facts are retained in the admission alongside the root. Request change, staging and ordering registration either all commit or none do. A lost acknowledgment is an unknown result until the same command is replayed.

## Profile classification and public additions

Keep v1 pure adapter declarations and exact v1 pins unchanged. Extend `DurableTaskAdapter` with this disjoint v2 declaration; no `replayPolicy: 'pure'` on it:

```ts
type ExternalTaskAdapter = Readonly<{
  component: string; implementationDigest: string; adapterVersion: 2;
  execution: 'external';
  binding: Readonly<{
    provider: string; policyVersion: string;
    requestContractDigest: string; resultContractDigest: string;
    adapterImplementationDigest: string;
  }>;
}>;
type EffectPin = Readonly<{
  format: 'nodeflow.durable-profile'; version: 2;
  executionDigest: string; adapterDigest: string; effectDigest: string;
}>;
```

Digests are 64 lowercase hex characters; provider/policy/component identities are validated by their existing identifier/binding rules. Reject extra keys and mixed pure/external declarations with `PROFILE_INELIGIBLE`. Exactly one graph node may reference the external declaration, with exactly one `in` and one `out`, no operator marker, and the graph node `retry` field absent (the existing graph grammar does not accept maxRetries0). Multiple bindings of the same component still count as multiple external nodes and refuse. All other adapters keep existing eligibility. Adapter/binding digests include execution classification and exact port/configuration contracts. `effectDigest` is SHA256 of canonical `{nodeId,component,execution:'external',binding}`; the digest field itself is excluded. Changing a node, policy, schema or adapter changes the appropriate pin digest. A v2 resume compares all three digests and version; any missing/changed executable refuses `VERSION_UNAVAILABLE`. v1 resolution never substitutes v2.

The external component has ordinary browser-safe descriptor/port schemas and a server-side branded placeholder, created by new durable-root `defineExternalTask({ id, version, title, description, in: Contract<Json>, out: Contract<Json> })`. It returns the existing core `Component<{in: Contract<Json>},{out: Contract<Json>}>` type with single in/out contracts (no configuration), an implementation brand held outside serialized metadata, and a handler that throws `EXTERNAL_EXECUTION_REQUIRED` without a provider callback if used in the in-memory runtime. The v2 profile requires this brand. Graph construction/validation and editor catalog reuse the same descriptor; the passive catalog grants no effect authority. Its exact implementation binding still belongs to `identity.bindings`.

Amend core `/task-profile` `prepareBoundedTasks(graph, operators, externalNodeIds: ReadonlySet<string> = new Set())`: validate every excluded ID exists, exclude only those nodes from computation projections, retain their schema/catalog/spec, and have invoke/invokeOnce/invokeDelivery refuse `EXTERNAL_EXECUTION_REQUIRED` for them. Durable preparation alone supplies the validated set from branded v2 declarations. No new core effect interpreter and no provider callback enters core. Omitted third argument preserves v1 behavior.

`DurableProfileOptions` gains `externalAdapters?: Readonly<Record<string, ExternalAdapter>>`, indexed by component binding. Credentials/callbacks remain server-only. One exact adapter is mandatory for preparing/resuming v2; extra, missing or digest-mismatched entries refuse. The following adapter functions are the **single external request/result mapping owner**; they must be deterministic except send/lookup:

```ts
type ExternalAdapter = Readonly<{
  implementationDigest: string;
  requestContract: Contract<Json>; resultContract: Contract<Json>;
  request(input: Packet): ExternalOperationRequest;
  send(request: ExternalOperationRequest, signal: AbortSignal): Promise<unknown>;
  validateResult(value: unknown, request: ExternalOperationRequest): Json;
  readEvidence(binding: ReconciliationBinding,
    command: ReconciliationCommand): Promise<unknown>;
}>;
```

`request` must reproduce the admission order provider/resource/revision/policy and validate the accepted input. Runtime validates those relations plus the declared request contract before preparation; `validateResult` and the declared result contract validate exact binding/acceptance before successful retention. No adapter-supplied URL, principal or credentials are accepted from packets.

Adapter implementationDigest must equal binding.adapterImplementationDigest. Request/result contract digests hash canonical `{id,representationId,schema}` from the supplied authoritative Contract objects; absent/mismatched contracts refuse profile preparation. Normal and evidence success first validate raw provider result with resultContract, then construct `{operationId,providerResult}` and validate the external component's output contract before saving routed output. Do not validate the raw provider body against the envelope schema or accept a provider-supplied operationId.

## Store and worker interfaces

Add to `DurableTransaction` and export the matching caller-owned transaction helper from `/postgres`:

```ts
type EffectOrder = Readonly<{
  runId: string; nodeId: string; provider: string; resourceKey: string;
  revision: number; businessKey: string; policyVersion: string; effectDigest: string;
}>;
tx.registerEffectOrder(input: EffectOrder): Promise<{ positionId: string }>;
registerEffectOrderInTransaction(query: SubmissionQuery, workspaceId: string,
  input: EffectOrder): Promise<{ positionId: string }>;
```

The helper is awaited in the same Read Committed transaction as stage/domain writes; no nested pool call. Stage must retain a v2 immutable manifest listing external node ID/class/binding and expected order identity, so initialization cannot proceed without exactly one matching order position. Extend v2 `Submission` with mandatory `effectOrder: Omit<EffectOrder, 'runId'>`; this is included in its input fingerprint. Stage registers it internally before returning, via the same helper. `tx.registerEffectOrder` is exposed for exact verification/replay, not as a necessary second call or a way to overwrite the staged order. Standalone helper checks the saved v2 manifest and same workspace/run; mismatches give `INPUT_CONFLICT`, missing mandatory v2 data `INVALID_SUBMISSION`. New v2 root count must be exactly one. At admission, stage already guarantees atomic registration.

The full branded declaration manifest is supplied as v2 Submission `effectManifest: {nodeId,component,execution:'external',binding,effectDigest}` and fingerprinted with effectOrder; the host obtains it from new `profile.effectManifest` (null for v1). Stage verifies effectDigest against the v2 pin, manifest hash and order relation; initialize verifies again against the actual prepared profile before creating any steps. v1 rejects these v2-only fields. Every checkPin caller reads/compares profile version and effectDigest as well as existing digests; updating only the root parser is insufficient.

Select a companion `startExternalWorker(options)` from durable root. It shares the existing worker lifecycle defaults/ranges and returns `{done: Promise<void>, stop(): Promise<void>}`. Options are `StepWorkerOptions` with the store expanded by `prepareRoutedExternalOperation`, `invokeRoutedExternalOperation`, `recoverExternalOperation`, `finalizeExternalStep`; profile carries the trusted adapters. It never starts the pure worker implicitly. The host owns both workers and shutdown. Reuse a private lease/heartbeat/shutdown primitive; no duplicate scheduler policy. External work has bounded concurrency, per-attempt send timeout and zero automatic send retries. On stop, abort local HTTP and await callbacks, leaving any committed permit uncertain. A request abort is not proof of no provider effect.

Extend `ClaimOptions` with `execution?: 'compute' | 'external'`; default compute. Existing `external: true` remains the v1 already-linked-prepared path and cannot be combined with execution. V2 compute queries exclude external classification before link creation. V2 external queries select only the declared class with no permit, or resume already successful-result finalization separately. Operation-linked invocation-intent/uncertain rows never become sendable claims. Store commitStep/commitRoutingStep refuse external class even when no link exists. Persisted class is checked against the exact profile at creation, claim and commit; it is not taken from a client boolean.

Keep existing linear store interfaces and guarded v1 semantics; their raw callback forms still refuse routed v2 work. Add guarded profile-aware routed methods so callers cannot bypass the pinned request/result validators:

```ts
type ExternalFinalization = Readonly<{
  stepId: string; operationId: string; expectedRevision: number;
}>;
type RoutedEffectReceipt = Readonly<{
  stepId: string; operationId: string; outcomeId: string;
  outputPacketId: string | null;
  disposition: 'succeeded' | 'mismatch'; routing: 'pending' | 'committed' | 'none';
}>;
store.prepareRoutedExternalOperation(scope: StepScope, profile: DurableProfile,
  claim: ClaimIdentity): Promise<ExternalOperation>;
store.invokeRoutedExternalOperation(scope: StepScope, profile: DurableProfile,
  claim: ClaimIdentity, operationId: string,
  options: {timeoutMs: number; signal?: AbortSignal}): Promise<ExternalOperation>;
store.finalizeExternalStep(scope: StepScope, profile: DurableProfile,
  command: ExternalFinalization): Promise<RoutedEffectReceipt>;
```

The two routed operation methods read the retained input, resolve the exact server adapter and derive/validate the request under manifest/order guards; invoke alone may call send after the permit commit. `finalizeExternalStep` never accepts invented output JSON or sends HTTP. It finalizes only the saved validated successful result. Identical replays after commit return the stable receipt even with the original expectedRevision; a different target/result gives `OUTCOME_CONFLICT`, unfinalized stale revision `STALE_RECONCILIATION`, terminal run `RUN_TERMINATED`, missing exact pin `VERSION_UNAVAILABLE`. Existing receipt replay is read-only, including after later cancellation. Before a receipt exists, no terminal continuation is permitted. The external worker scans at most 100 pending saved-result steps per sweep and calls this API without acquiring a new send lease. Pure workers never do this.

Receipt IDs/disposition/output are immutable; routing is the current materialization status of that saved batch, so it may advance pending→committed without a new receipt identity. Invoke timeout is a positive integer capped by the pinned external node taskTimeoutMs, worker timeoutMs and remaining run budget; a nonpositive remainder refuses before permit. Read existing saved result first on restart. Missing adapter/pin never falls back to raw send. Normal-result validation failure becomes uncertainty, never an output-contract-only failure that releases possible invocation.

Both normal completion and `reconcileExternalOperation` call **one private transaction-bound finalizer**. Extend `ReconciliationResult` for routed profiles to return the routed receipt; linear results retain `CommittedStep`. Do not pass routed results through `saveStepOutcome`'s linear successor path. Evidence success/mismatch audit, operation CAS and finalization/route intent commit atomically; inconclusive evidence updates hold/review metadata only. Existing v1 duplicate-resolution semantics stay unchanged; host receipts provide client replay (see protocol).

## Schema 13 proposal and ordering

Append `013-routed-external.sql`; do not edit migrations 001–012 or rewrite historical DBs. New fresh schema becomes 13; an owned copy of schema12 is tested for additive migration only. No customer upgrade, downgrade-support or old archive conversion project is required. The unpublished candidate becomes `1.0.0-next.2` when implemented, with workspace/fixture lock identities updated together and locally packed proof. Nothing is published now. Older package schema13 refusal remains appropriate.

Schema additions (exact logical columns/constraints; index names are implementation mechanics):

| Owner/table | Added data and required uniqueness |
| --- | --- |
| workflow_runs | profile_version integer default1, effect_digest nullable64hex, effect_manifest canonical text; v1 null effect fields, v2 both nonnull; immutable after stage |
| steps | execution_class `compute`/`external` default compute; initialized and every routed child copied from validated manifest; v2 external unique `(run_id,node_id)` partial index, refusing a second delivery with `EXTERNAL_DELIVERY_CONFLICT` |
| effect_order_positions | UUID position_id PK; workspace/provider/resource/revision/business_key/run_id/node_id/policy_version/effect_digest; state `open`/`released`; nullable release_reason; unique workspace/provider/resource/revision, workspace/provider/business_key and run_id/node_id; foreign keys to run and resource, positive revision; no deletes/reinsertion |
| external_operations | nullable order_position_id unique FK for v2; v1 null; one v2 step link per operation, checked in guarded writers; result validation belongs to saved exact pin |
| external_finalizations | operation_id PK FK, step_id unique FK, outcome_id unique UUID, result_fingerprint, output_packet_id nullable, disposition, immutable receipt; success requires output, mismatch forbids output |

The immutable v2 manifest contains `{nodeId, component, execution:'external', binding, effectDigest, order: effectOrder}`. `effectOrder` excludes runId until staging; it is canonicalized and stored with the run. All identifiers/digests match the prepared pin. SQL and public readers enforce version/nullable combinations; malformed manifests refuse, never default to pure.

Resource key is `equipment:` + requestId. Provider is `equipment-dispatch-v1`. Business key is requestId + `:` + admitted revision. Workspace is a separate scoped column. Revision orders dispatch for one request, not stock or unrelated requests. Provider request fingerprint remains the existing hash over all seven `ExternalOperationRequest` fields. Stage rejects a lower/equal new order revision when a different later/equal position/legacy operation already exists, with `INPUT_CONFLICT`; exact retained replay returns its old position. Admission never creates a replacement position on response loss.

Prepare and permit check **all earlier open positions**, including those with no external step yet, plus unresolved legacy operations. A newer run may compute and prepare but cannot acquire a send permit past an earlier open position. No new legacy prepare may insert an older/equal revision behind a registered later v2 position. This cross-profile guard is a deliberate shared-writer amendment; legacy dedup/shared-operation behavior otherwise remains intact. A v2 position never shares an operation with another run.

Release once under the resource lock: completed rejected/declined/failed-before-permit work, cancelled/expired never-permitted v2 work, validated success, or attributable active-run mismatch. Terminal failure/cancellation with any possible invocation retains the fence. Deadline can release a never-permitted **v2 order position**, but does not rewrite the existing v1 timed-out prepared-operation policy. Release reasons: `no-invocation`, `success`, `mismatch`. No evidence-absence release. A failed pure run must also close its never-invoked position; do not require a future external step to exist. A bounded sweep repairs a missed release using retained terminal/permit facts; it never deletes positions or sends. Retention must keep open positions and their bindings until explicit future policy resolves them; no age-based automatic deletion.

### Lock and writer discipline

Application admission: application request row → newly staged run → resource. Host command reservation: application command row, release its transaction before calling durable APIs. Domain confirmation: application request row only, using immutable durable completion evidence. Library writers never acquire application locks.

All durable mutation paths: own run row → all relevant external resource rows sorted `(workspace,provider,resource)` → own steps sorted UUID → operation/order/finalization rows → routing/join/wait rows in existing stable order. Discover resource identities from immutable run manifest and legacy links before locking steps; revalidate under locks. Never lock another run while holding a resource. Earlier order/legacy states are read under the shared resource lock; their transitions must use that lock, so no earlier run-row lock is needed. Initialization, pure/routed completion/failure, wait expiry/signal, cancellation/deadline, abandon, prepare/permit/result/finalize/reconcile and retention must obey this when they touch order state. Read-only projections use no mutation locks. Heartbeat may update only its own leased row and acquires no resource afterwards.

This explicitly changes the current prepare step-before-resource sequence. Audit every caller, including v1 and caller-owned transaction helpers. Deadlock/atomicity tests use two database sessions paused inside transactions. A new mutating writer outside this order is a return-to-planning condition, not permission for a broad refactor. Do not wrap external HTTP in an open SQL transaction to simplify locks.

## Effect, crash and terminal semantics

T1 atomic admission/order; T2 existing pure/routing/join/wait commits; T3 bind operation; T4 commit one permit; HTTP outside transaction; T5 validate and retain normal result or uncertainty; T6 shared finalizer; T7 route materialization; T8 separate guarded business confirmation. Keep these distinct even when T6/T7 can share one transaction.

| Interruption/state | Allowed recovery | Forbidden effect |
| --- | --- | --- |
| Before T1 commit / lost T1 acknowledgment | Rollback all; or replay saved six-field command to same root/run/position | Second domain mutation or regenerated intent on replay |
| Pure/join/wait interruption | Existing exact-pin replay/claim policy; review-only context join survives either delivery order | Replacing old facts or waiting on both exclusive routes |
| Prepared, permit absent | Eligible bounded external claim; explicit no-invocation abandonment/cancel | Calling pure projection or treating prepare as send |
| Permit committed, callback not known started | Retain invocation-intent; expiry/recovery makes uncertain, zero sends allowed thereafter | Automatic resend even if provider lookup says ABSENT |
| Provider accepted, response lost/malformed | Uncertain; exact provider evidence lookup and authorized settlement | Inferring success from valid JSON or local timeout |
| Validated T5 result retained, process/lease lost | Trusted finalizer uses exact saved result; no new claim/send required | Recompute provider request under latest policy |
| T6 acknowledgment lost / edge capacity full | Replay stable receipt; flush retained batch after capacity frees | New output UUID/permit/send on flush/replay |
| Completion before T8 | Host scans retained completed business output and retries confirmation | Rerun graph or send again to obtain confirmation |
| Cancel/deadline before permit | Fence new work; v2 position releases only under never-invoked proof | Treating lease loss as no-invocation proof |
| Cancel/deadline after possible effect | No new output/delivery/confirmation; retain unresolved fence and host evidence observation | Reopen run, success-route continuation or automatic queue release |

The normal send path validates exact intended request/revision/accepted result before storing `succeeded`; malformed/foreign responses become uncertainty. Result writes require live epoch and active lifecycle; stale callbacks cannot save success. Later lookup may recover only while active. A saved validated successful result releases the invocation fence even if route finalization/confirmation is pending; release and saved result commit together. A stale callback after terminal lifecycle cannot release it.

For attributable mismatch while active, atomically save operation mismatch, failed external outcome `PROVIDER_MISMATCH`, reconciliation audit and finalization receipt with null output / routing none; fail/fence the run and close waits/partial joins. No success packet. Invalid/foreign evidence is `INVALID_PROVIDER_EVIDENCE`, no disposition/route/release. Already retained success cannot be replaced by mismatch. Inconclusive updates the review metadata and resolution revision, with no output or send. A terminal run permits provider GET and host observation references, not durable success settlement. An unresolved terminal effect can indefinitely hold later work on that request; unrelated requests progress. That is the selected initial safety limit.

## Graph and domain confirmation

Pure fork → policy/stock/capacity checks → three-slot keyed join → classify → filtered rejected/automatic/review paths. Each check emits once even on failure; rejection priority is policy, stock, capacity. The review-only path broadcasts context into a join slot and triggers `durableWait('equipment-review')`; its output is strictly `{decision:'approve'|'decline'}`. A keyed two-slot join restores the original context, then filters approval/decline. Automatic and approved packets pass through existing merge (not a join waiting on both routes) into the single external node. Rejection/decline and successful dispatch produce exactly one exposed `result` packet via mutually exclusive routes. This uses actual existing filter/merge contracts, not a new conditional runtime interpreter.

Each check value is `{subject:{workspaceId,requestId,revision},check:'policy'|'stock'|'capacity',passed:boolean,reviewRequired:boolean,reason:null|'policy-denied'|'insufficient-stock'|'unavailable-capacity'}`. Only policy may set reviewRequired, and only on a passing policy check; stock/capacity always false. Failure reason is the matching check's code, pass reason null. Join validates identical subject/key/job and retains all values plus immediate parents. It rejects mixed subjects instead of selecting a winner. `checks` in the business result is the object `{policy:CheckResult,stock:CheckResult,capacity:CheckResult}`. Accepted context retains the saved root and all checks; reviewer approval does not replace them. Base policy-v1 units2 is automatic, v1 units3 review; v2 units1 automatic, units2 review. Stock/capacity pass iff units≤saved available/capacity. Restricted SKU fails policy at every units value.

Provider payload is exactly `{workspaceId,requestId,revision,sku,units,zone,businessKey}` from accepted saved context. Success value is exactly `{accepted:true,workspaceId,requestId,revision,businessKey,receiptId}`; receiptId is a provider-generated valid identifier. Adapter verifies every subject field against the saved operation and accepts only `accepted:true`. The provider fixture persists an effect keyed by workspace/businessKey, returns the original receipt on identical payload replay and rejects changed payload. This fixture deduplication is not permission for the runtime to resend uncertainty. Fixture fault controls stay private to the test host.

Exposed business result is `{requestId,revision,kind:'rejected',reason:'policy-denied'|'insufficient-stock'|'unavailable-capacity',checks}` or `{requestId,revision,kind:'declined',checks}` or `{requestId,revision,kind:'fulfilled',operationId,receiptId}`; `checks` retains all three typed check results. A pure post-effect summarizer attaches retained exact operation/receipt identity, supplied by the external output's safe envelope; the provider body remains separate from that envelope. External routed output value is `{operationId,providerResult: SuccessValue}`. Request contract digest describes provider payload; result contract digest describes SuccessValue; component output contract describes the envelope. No operation UUID is invented by a pure handler.

Host `confirmResult(scope, resultPacketId)` reads the immutable completed exposed output with exact run/pin/operation finalization, then locks application request. Fulfilled current revision writes confirmedRevision once; older revision writes an obsolete receipt only, never newer markers. Rejected/declined current revision writes that business outcome, no confirmedRevision advance. Failed/cancelled/timed-out runs cannot confirm even if provider evidence exists. Unique receipt `(workspace,runId,resultPacketId)` gives identical replay. A crash between completion and this application transaction is repaired by a bounded host reconciler scanning unfinished admissions. There is no domain SQL inside pure nodes.

## Success and refusal walkthroughs

Base auto command: host validates/authorizes → request1 locked → root/revision2/run/order committed → three results join → automatic path reaches external class → external worker binds exact revision2 operation → permit commits → one loopback effect → validated result retained → stable routed envelope → fulfilled output and run completion → host confirms revision2. View displays both provider accepted and business confirmed. Pure worker attempted external claim would return no such claim; direct compute commit refuses.

Review decline: units3 is structurally valid → checks all succeed → policy requires review → context and wait persist → exact reviewer sends decline → join restores saved context → declined result completes with zero provider calls → host records declined and releases the never-invoked order position. Signal replay returns same host receipt; opposite payload on its command key conflicts. Wrong generation refuses before consuming or mutating the request. No selected path waits on an absent automatic branch.

No new semantics above are asserted passing. Implementation, measured coverage, packed acceptance, browser proof and human comprehension retain separate statuses in the plan.

## Execution defaults and lock-prefix detail

The equipment demo pins a 120000ms run budget. Ordinary pure function nodes use taskTimeoutMs1000 and retry `{maxRetries:1,codes:['NODE_TIMEOUT'],delayMs:0,idempotent:true,settleTimeoutMs:250}` (two claims total); stateful operators keep their supported default claim policy. The external node uses taskTimeoutMs5000 with retry omitted, so there is one send-capable claim and no automatic send retry. Worker options are timeoutMs5000/leaseMs30000/heartbeatMs10000/pollMs50/concurrency4. These values are saved policy, not application input. Timeout-specific tests use a separately pinned short-budget profile and DB-observed deadline/transaction barriers; they never rewrite an admitted run or depend on an arbitrary sleep. A missing exact binding is checked before consuming a claim. Exhausted pure/external claim allowance is a visible hold, not an unlimited retry loop.

The existing signal-inbox workspace advisory lock remains a prefix before its own run lock for signal-capacity serialization. No path may acquire that advisory lock after holding a run/resource/step lock. All remaining locks follow the ED1 durable order; non-signal writers never wait for the signal advisory lock. Migration advisory locking is setup-only with workers stopped. Include both prefixes and caller-owned helper paths in C10. Application confirmation never acquires a durable resource lock behind its domain lock.
