# AD1-DECIDE — native durable equipment-request contract

Revision history: [ED1-r1](nodedispatcher-durable-demo-execution-contract.md) and [RVR1 findings](AD1-DECIDE-review-r1.md) are preserved unchanged. ED1-r2 is the docs-only amendment requested on December 5, 2026. [Amendment/verification record](AD1-DECIDE-r2-amendment.md) maps ER01–ER08 to the corrections and planned proofs. No implementation is released.

Contract ED1-r2, December 5, 2026. Status: **finalized proposal, ready for review; not approved for runtime implementation**. The current request authorizes finishing this design, not implementing its APIs. Agent-selected interface details below are plan choices for review, not claims of prior user approval or existing support. [Execution/proof plan](AD1-DECIDE-plan-r2.md) owns tasks, conditions and readiness. [View/action protocol](nodedispatcher-durable-demo-view-protocol-r2.md) owns the browser/CLI boundary.

## Sources and selected boundary

The [scenario](nodedispatcher-durable-demo-scenario.md), [native recommendation](nodedispatcher-durable-demo-boundary-recommendation.md) and [visual audit](nodedispatcher-durable-demo-visual-audit.md) are retained as historical inputs. This revision settles their open design items for review. Source baseline is `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; no code has changed. Existing schema is 12 and durable package identity is `1.0.0-next.1`.

Choose one native persisted graph/run, one explicit external node, one selected external input and one result port. Branches, joins and review use existing durable operators. Application admission/confirmation are labeled boundaries outside the runtime graph. No phase orchestrator or second executor. Multiple external nodes, repeated effect deliveries, shared operations in this new profile, cycles, compensation, live inventory reservation, production authentication and terminal-run reopening are excluded. These are bounded initial eligibility limits, not permanent product limits. Pure and existing linear profiles remain supported independently.

### Requirements ledger

This is a Notion/local planning task, not Jira work; no Jira requirement source is claimed. L1–L8 are the source ledger for this amendment. All exact new fields/codes are ED1-r2 plan choices; adoption is distinct from finalizing the proposal.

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

Canonical JSON is the existing sorted-key `canonicalJson` representation, UTF-8 SHA256 where a digest is specified. Accepted values are detached JSON snapshots. The retained root contains `{workspaceId, requestId, revision, sku, units, zone, catalogRevision, availableUnits, deliveryCapacity, policyVersion}`; job identity remains on the packet, with the bounded `eqp1:` key defined below. Workspace is host-derived. Profile identity and facts are retained in the admission alongside the root. Request change, staging and ordering registration either all commit or none do. A lost acknowledgment is an unknown result until the same command is replayed.

## Profile classification and public additions

Keep v1 pure adapter declarations and exact v1 pins unchanged. Extend `DurableTaskAdapter` with this disjoint v2 declaration; no `replayPolicy: 'pure'` on it:

```ts
type ExternalTaskAdapter = Readonly<{
  component: string; implementationDigest: string; adapterVersion: 2;
  execution: 'external';
  binding: Readonly<{
    provider: string; policyVersion: string;
    requestContractDigest: string; resultContractDigest: string;
    adapterImplementationDigest: string; prePermitClaimLimit: 3;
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

Select a companion `startExternalWorker(options)` from durable root. It shares the existing worker lifecycle defaults/ranges and returns `{done: Promise<void>, stop(): Promise<void>}`. Options are `StepWorkerOptions` with the store expanded by `prepareRoutedExternalOperation`, `invokeRoutedExternalOperation`, `recoverExternalOperation`, `listPendingExternalFinalizations`, `finalizeExternalStep`; profile carries the trusted adapters. It never starts the pure worker implicitly. The host owns both workers and shutdown. Reuse a private lease/heartbeat/shutdown primitive; no duplicate scheduler policy. External work has bounded concurrency, per-attempt send timeout and zero automatic send retries. On stop, abort local HTTP and await callbacks, leaving any committed permit uncertain. A request abort is not proof of no provider effect.

Extend `ClaimOptions` with `execution?: 'compute' | 'external'`; default compute. Existing `external: true` remains the v1 already-linked-prepared path and cannot be combined with execution. V2 compute queries exclude external classification before link creation. V2 external queries require order eligibility **before** incrementing epoch, select only the declared class with no invocation intent, and never claim a successful-result step merely to finalize it. Operation-linked invocation-intent/uncertain rows never become sendable claims. Store commitStep/commitRoutingStep refuse external class even when no link exists. Persisted class is checked against the exact profile at creation, claim and commit; it is not taken from a client boolean.

For this initial v2 binding, `prePermitClaimLimit:3` is pinned inside binding and therefore effectDigest. `claimBudget` uses3 for this external class, independent of the omitted graph retry policy; pure and v1 budgets remain unchanged. Reclaim the **same step and prepared operation** after a lease loss only when active, order-eligible and durable intent fields prove no permit was committed, with epoch<3. The step may have no operation yet or the same never-permitted prepared operation. A blocked step consumes no new claim and requires no heartbeat. After3 spent pre-permit claims it is visibly retry-held, even if provider calls are zero; no implicit reset or infinite takeover. Exactly one prepared→invocation-intent CAS remains the separate send allowance. Once a permit possibly committed, no remaining lease allowance can permit another send. Lost permit acknowledgment is resolved from authoritative state; uncertainty stays held. A successful saved result finalizes without consuming this budget.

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
store.listPendingExternalFinalizations(scope: StepScope, profile: DurableProfile,
  limit?: number): Promise<readonly ExternalFinalization[]>;
store.finalizeExternalStep(scope: StepScope, profile: DurableProfile,
  command: ExternalFinalization): Promise<RoutedEffectReceipt>;
```

The two routed operation methods read the retained input, resolve the exact server adapter and derive/validate the request under manifest/order guards; invoke alone may call send after the permit commit. `finalizeExternalStep` never accepts invented output JSON or sends HTTP. It finalizes only the saved validated successful result. Identical replays after commit return the stable receipt even with the original expectedRevision; a different target/result gives `OUTCOME_CONFLICT`, unfinalized stale revision `STALE_RECONCILIATION`, terminal run `RUN_TERMINATED`, missing exact pin `VERSION_UNAVAILABLE`. Existing receipt replay is read-only, including after later cancellation. Before a receipt exists, no terminal continuation is permitted. The external worker uses listPendingExternalFinalizations (default100, integer1–100) to read saved succeeded results without a finalization receipt for this exact active run/pin, ordered by step ID, then calls finalizeExternalStep without acquiring a new send lease. Missing/mismatched pin refuses before returning candidates; no arbitrary cross-workspace scan or invocation permission is granted. Pure workers never do this.

Receipt IDs/disposition/output are immutable; routing is the current materialization status of that saved batch, so it may advance pending→committed without a new receipt identity. Invoke timeout is a positive integer capped by the pinned external node taskTimeoutMs, worker timeoutMs and remaining run budget; a nonpositive remainder refuses before permit. Read existing saved result first on restart. Missing adapter/pin never falls back to raw send. Normal-result validation failure becomes uncertainty, never an output-contract-only failure that releases possible invocation.

Both normal completion and `reconcileExternalOperation` call **one private transaction-bound finalizer**. Extend `ReconciliationResult` for routed profiles to return the routed receipt; linear results retain `CommittedStep`. Do not pass routed results through `saveStepOutcome`'s linear successor path. Evidence success/mismatch audit, operation CAS and finalization/route intent commit atomically; inconclusive evidence updates hold/review metadata only. Existing v1 duplicate-resolution semantics stay unchanged; host receipts provide client replay (see protocol).

## Atomic command-application interfaces (ER05)

Add the following fixed methods to the existing workspace-bound `DurableTransaction`. Each uses the callback's checked-out connection and the same private transaction-bound native command owners as the pool-owned APIs. They perform no send/lookup callback and never acquire a nested pool connection. They cannot escape the callback or target a different workspace. Existing standalone/pool-owned v1 APIs and their refusal/duplicate semantics remain supported.

```ts
type NativeCommandRefusal = 'SIGNAL_CONFLICT' | 'SIGNAL_FORBIDDEN' |
  'SIGNAL_CAPACITY' | 'PROGRESS_CONFLICT' | 'RUN_TERMINATED' |
  'ALREADY_RESOLVED' | 'STALE_RECONCILIATION' | 'DUPLICATE_RESOLUTION' |
  'EXTERNAL_OPERATION_HELD' | 'INVALID_PROVIDER_EVIDENCE' |
  'VERSION_UNAVAILABLE' | 'RECONCILIATION_FORBIDDEN' | 'PROFILE_INELIGIBLE';
type CommandApplication<T> = Readonly<
  {status:'applied'; receipt:T} | {status:'refused'; code:NativeCommandRefusal}>;
type RoutedReconciliationResult = Readonly<
  {status:'succeeded'; revision:number; receipt:RoutedEffectReceipt} |
  {status:'mismatch'; revision:number; receipt:RoutedEffectReceipt} |
  {status:'inconclusive'; revision:number;
    reason:'ABSENT'|'UNAVAILABLE'|'PENDING'; nextReviewAt:string}>;
type CommandIdentity = Readonly<{
  kind:'signal'|'cancel'|'reconcile'; actorId:string; commandKey:string; targetId:string;
  fingerprint:string;
}>;
interface EquipmentCommandTransaction {
  submitSignal(scope:StepScope, profile:DurableProfile, command:SignalCommand,
    authorize:SignalAuthorization):Promise<CommandApplication<SignalReceipt>>;
  cancelRunCommand(scope:StepScope,
    command:{actorId:string;commandKey:string;expectedRevision:string},
    authorize:ProgressAuthorization):Promise<CommandApplication<{status:'cancelled'}>>;
  reconcileExternalOperation(scope:StepScope, profile:DurableProfile,
    command:ReconciliationCommand, evidence:unknown,
    authorize:(scope:StepScope, command:ReconciliationCommand)=>boolean
  ):Promise<CommandApplication<RoutedReconciliationResult>>;
  readCommandOutcome(scope:StepScope, command:CommandIdentity,
    authorize:ProgressAuthorization):Promise<
      {state:'absent'}|{state:'recorded';result:Json}>;
}
```

The interface describes methods added to DurableTransaction, not a second transaction object. Reconciliation here is for v2 routed effects; reject an unsupported profile explicitly. The host fetches exact evidence using the pinned profile adapter **before entering this transaction**. The native helper reauthorizes, reads current target/binding/revision, validates the server-owned evidence with the existing evidence reader and pinned result contract, then uses the shared finalizer. It never calls adapter.readEvidence inside SQL. Raw browser evidence is never accepted. For pool-owned v2 reconciliation, use that same pinned evidence reader/finalizer; v1 retains its registered adapter behavior.

Return ordinary native refusals as `CommandApplication` values so the caller can persist a refused host receipt and applicable audit in this same commit. Parsing/SQL/connection failures throw and roll back the complete host/native transaction; never catch an aborted SQL transaction and manufacture a terminal response. SIGNAL_CAPACITY is transient: host leaves pending, not permanently refused. All same-key native receipt lookups reauthorize actor/target and compare CommandIdentity.fingerprint with the saved SHA256 of the full canonical native command (including its server-derived actor/target/decision/mode and expected revision). Scope and command kind are checked separately. A different fingerprint yields INPUT_CONFLICT with no mutation, never another command's result. The retained original outcome includes inconclusive revision/reason/nextReviewAt. New accepted reconciliation audit records retain this command fingerprint as well as the complete response. No generic arbitrary step-outcome/domain write API is added.

The host algorithm and native/host atomicity assertions are fixed in the protocol and C23/C24. It supersedes r1's native-commit→host-receipt repair gap. Business confirmation still remains a separate B8 application boundary; command-receipt atomicity does not imply graph completion/domain confirmation atomicity.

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
| cancellation_receipts / accepted reconciliation audit | Unique workspace/run/command key cancellation target+actor+fingerprint+outcome; accepted resolution rows retain the exact response including inconclusive revision/reason/nextReviewAt. They participate in the caller-owned command transaction, not a later host repair write |

The immutable v2 manifest contains `{nodeId, component, execution:'external', binding, effectDigest, order: effectOrder}`. `effectOrder` excludes runId until staging; it is canonicalized and stored with the run. All identifiers/digests match the prepared pin. SQL and public readers enforce version/nullable combinations; malformed manifests refuse, never default to pure.

Provider is `equipment-dispatch-v1`. Preserve the full 1–128-character ingress request-ID range and core limits. Define `H(x) = lowercaseHex(SHA256(UTF8(canonicalJson(x))))`, with no Unicode normalization or truncation. Resource key is `eqr1:` + H({workspaceId,requestId}); business key is `eqb1:` + H({workspaceId,requestId,revision}); packet correlation key is `eqp1:` + H({workspaceId,requestId,revision}). Every derived key is exactly69 ASCII characters. The workspace is host-derived and revision is the admitted revision, not expectedRevision. All producers, saved root/intent, order registration, adapter request, provider lookup and replay use this one derivation. Retain original IDs/revision in the payload and compare exact saved bindings/fingerprints; a digest is never the sole authority for accepting conflicting content. Workspace is a separate scoped column. Revision orders dispatch for one request, not stock or unrelated requests. Provider request fingerprint remains the existing hash over all seven `ExternalOperationRequest` fields. Stage rejects a lower/equal new order revision when a different later/equal position/legacy operation already exists, with `INPUT_CONFLICT`; exact retained replay returns its old position. Admission never creates a replacement position on response loss.

Before a v2 external **claim or preparation**, hold the resource lock and require no earlier open position and no earlier unresolved legacy operation. A newer run may compute and reach an external ready step, but it cannot consume a claim, allocate a prepared operation or request a permit while blocked. The claim query returns no such step; epoch remains0 for never-claimed blocked work. Preparation and permit revalidate the same predicate, returning `EFFECT_ORDER_BLOCKED` with no operation/permit mutation if it fails. Order releases are monotonic and earlier-position insertion behind an existing later position is forbidden, so eligibility cannot legitimately become blocked again by newly admitted older work. No runtime path waits while holding a resource lock.

Keep the current monotonic operation-insertion guard for **both** v1 and v2. A3 cannot create operation3 before position2 releases; if review approves A2, operation2 can prepare normally, then validated success releases position2 and A3 becomes eligible. If A2 declines or is proven never-invoked on terminal closure, its position releases without an operation and A3 may prepare. A3 cannot silently reserve the later operation first. No new legacy prepare may insert an older/equal revision behind a registered later v2 position. This cross-profile guard is deliberate; legacy shared-operation behavior otherwise remains intact, and a v2 position never shares an operation with another run.

Release once under the resource lock: completed rejected/declined/failed-before-permit work, cancelled/expired never-permitted v2 work, validated success, or attributable active-run mismatch. Terminal failure/cancellation with any possible invocation retains the fence. Deadline can release a never-permitted **v2 order position**, but does not rewrite the existing v1 timed-out prepared-operation policy. Release reasons: `no-invocation`, `success`, `mismatch`. No evidence-absence release. A failed pure run must also close its never-invoked position; do not require a future external step to exist. A bounded sweep repairs a missed release using retained terminal/permit facts; it never deletes positions or sends. Retention must keep open positions and their bindings until explicit future policy resolves them; no age-based automatic deletion.

### Lock and writer discipline

Application admission: application request row → newly staged run → resource. Host pending reservation commits separately; native command application and terminal host receipt then share one caller-owned transaction, locking the host command row before native locks. Provider evidence reads remain outside that transaction. Domain confirmation: application request row only, using immutable durable completion evidence. Library writers never acquire application locks.

All durable mutation paths: own run row → all relevant external resource rows sorted `(workspace,provider,resource)` → own steps sorted UUID → operation/order/finalization rows → routing/join/wait rows in existing stable order. Discover resource identities from immutable run manifest and legacy links before locking steps; revalidate under locks. Never lock another run while holding a resource. Earlier order/legacy states are read under the shared resource lock; their transitions must use that lock, so no earlier run-row lock is needed. Initialization, pure/routed completion/failure, wait expiry/signal, cancellation/deadline, abandon, prepare/permit/result/finalize/reconcile and retention must obey this when they touch order state. Read-only projections use no mutation locks. Heartbeat may update only its own leased row and acquires no resource afterwards.

This explicitly changes the current prepare step-before-resource sequence. Audit every caller, including v1 and caller-owned transaction helpers. Deadlock/atomicity tests use two database sessions paused inside transactions. A new mutating writer outside this order is a return-to-planning condition, not permission for a broad refactor. Do not wrap external HTTP in an open SQL transaction to simplify locks.

## Effect, crash and terminal semantics

B1 atomic admission/order; B2 existing pure/routing/join/wait commits; B3 bind operation; B4 commit one permit; HTTP outside transaction; B5 validate and retain normal result or uncertainty; B6 shared finalizer; B7 route materialization; B8 separate guarded business confirmation. Keep these distinct even when B6/B7 can share one transaction. B labels name transaction/effect boundaries; T0–T8 in the plan name implementation tasks.

| Interruption/state | Allowed recovery | Forbidden effect |
| --- | --- | --- |
| Before B1 commit / lost B1 acknowledgment | Rollback all; or replay saved six-field command to same root/run/position | Second domain mutation or regenerated intent on replay |
| Pure/join/wait interruption | Existing exact-pin replay/claim policy; review-only context join survives either delivery order | Replacing old facts or waiting on both exclusive routes |
| Order blocked / prepared without permit | Blocked work keeps its claim count; after release claim normally. Never-permitted leased work may take over the same step/operation within pinned3-claim allowance | Claim while blocked, reset budget, or treat preparation as a send |
| Permit committed, callback not known started | Retain invocation-intent; expiry/recovery makes uncertain, zero sends allowed thereafter | Automatic resend even if provider lookup says ABSENT |
| Provider accepted, response lost/malformed | Uncertain; exact provider evidence lookup and authorized settlement | Inferring success from valid JSON or local timeout |
| Validated B5 result retained, process/lease lost | Trusted finalizer uses exact saved result; no new claim/send required | Recompute provider request under latest policy |
| B6 acknowledgment lost / edge capacity full | Replay stable receipt; flush retained batch after capacity frees | New output UUID/permit/send on flush/replay |
| Completion before B8 | Host scans retained completed business output and retries confirmation | Rerun graph or send again to obtain confirmation |
| Cancel/deadline before permit | Fence new work; v2 position releases only under never-invoked proof | Treating lease loss as no-invocation proof |
| Cancel/deadline after possible effect | No new output/delivery/confirmation; retain unresolved fence and host evidence observation | Reopen run, success-route continuation or automatic queue release |

The normal send path validates exact intended request/revision/accepted result before storing `succeeded`; malformed/foreign responses become uncertainty. Result writes require live epoch and active lifecycle; stale callbacks cannot save success. Later lookup may recover only while active. A saved validated successful result releases the invocation fence even if route finalization/confirmation is pending; release and saved result commit together. A stale callback after terminal lifecycle cannot release it.

For attributable mismatch while active, atomically save operation mismatch, failed external outcome `PROVIDER_MISMATCH`, reconciliation audit and finalization receipt with null output / routing none; fail/fence the run and close waits/partial joins. No success packet. Invalid/foreign evidence is `INVALID_PROVIDER_EVIDENCE`, no disposition/route/release. Already retained success cannot be replaced by mismatch. Inconclusive updates the review metadata and resolution revision, with no output or send. A terminal run permits provider GET and host observation references, not durable success settlement. An unresolved terminal effect can indefinitely hold later work on that request; unrelated requests progress. That is the selected initial safety limit.

## Graph and domain confirmation

Freeze these value contracts (ER01). Use detached JSON snapshots; each branch carries the original saved request, not only identifiers. `Admission` is the six-field ingress type above.

```ts
type SavedRequest = Readonly<{
  workspaceId:string; requestId:string; revision:number;
  sku:Admission['sku']; units:number; zone:Admission['zone'];
  catalogRevision:'catalog-v1'; availableUnits:number; deliveryCapacity:number;
  policyVersion:'policy-v1'|'policy-v2';
}>;
type CheckResult = Readonly<{
  subject:Readonly<{workspaceId:string;requestId:string;revision:number}>;
  check:'policy'|'stock'|'capacity'; passed:boolean; reviewRequired:boolean;
  reason:null|'policy-denied'|'insufficient-stock'|'unavailable-capacity';
}>;
type CheckedRequest = Readonly<{request:SavedRequest; result:CheckResult}>;
type CheckedContext = Readonly<{
  request:SavedRequest;
  checks:Readonly<{policy:CheckResult;stock:CheckResult;capacity:CheckResult}>;
}>;
type AcceptedContext = Readonly<CheckedContext & {
  route:'automatic'|'review-approved';
}>;
```

Pure fork → policy/stock/capacity checks, each emitting one CheckedRequest → three-slot keyed join producing `{policy:CheckedRequest,stock:CheckedRequest,capacity:CheckedRequest}` → context/classification mapper. Require canonical equality of all three complete request snapshots; use policy.request only **after** equality. Require each CheckResult.subject to equal that snapshot and each named slot's check label to match. Existing join enforces job/key grouping and immediate-parent lineage; the mapper enforces these additional value relations. On mismatch produce no accepted/rejected/declined business output: the pure function fails, the run records COMPONENT_FAILED, provider calls stay0 and its never-invoked position releases through the failure policy. No lookup of current facts or parent payloads is permitted.

Build one CheckedContext and choose exactly one rejected/automatic/review route. Every check emits including failures; rejection priority is policy, stock, capacity. Only a passing policy check may set reviewRequired; stock/capacity always false. Pass reason is null; failure reason matches its check. Stock/capacity pass iff units≤saved available/capacity. Restricted SKU always fails policy. Policy-v1 units2 is automatic/units3 review; policy-v2 units1 automatic/units2 review.

On the review-only path broadcast the complete CheckedContext into a context join slot and a `durableWait('equipment-review')` trigger. Wait output is exactly `{decision:'approve'|'decline'}`. A keyed two-slot join combines retained CheckedContext with that decision under the original job/key. Approval mapper emits AcceptedContext route review-approved; decline emits the typed declined result. Automatic mapper emits the **same** AcceptedContext shape with route automatic. Existing merge accepts exactly one mutually exclusive accepted input; it never waits for both. No context join is created for automatic/rejected routes. Reviewer signal cannot replace request/facts/checks.

External adapter consumes AcceptedContext. Validate all checks passed, root/subject equality and consistency of route with the saved policy decision; reviewed authority comes from the exact persisted wait/signal path under the pinned graph, never a client role. Provider payload is exactly `{workspaceId,requestId,revision,sku,units,zone,businessKey}` from context.request and the shared key derivation. Success value is exactly `{accepted:true,workspaceId,requestId,revision,businessKey,receiptId}`; receiptId is a provider-generated valid identifier. Verify every field against the saved operation and require accepted:true. The owned provider stores one effect per workspace/businessKey, replays the same receipt only for equal payload, and refuses conflicting payload. Its deduplication is never permission for the runtime to resend uncertainty. Fault controls are private host configuration.

External routed output is `{operationId,providerResult:SuccessValue}`, with operationId assigned by the guarded store. A pure summarizer produces `{requestId,revision,kind:'fulfilled',operationId,receiptId}`. Rejected result is `{requestId,revision,kind:'rejected',reason:'policy-denied'|'insufficient-stock'|'unavailable-capacity',checks}`; declined result is `{requestId,revision,kind:'declined',checks}`. Route these three mutually exclusive result types through an explicit final merge with one common business-result contract, then expose **that one node's** `out` as graph output `result`. Request/result contract digests describe provider payload/SuccessValue; the external component output contract describes the envelope. No pure handler invents an operation ID or writes a domain table.

Host `confirmResult(scope,resultPacketId)` reads the immutable completed exposed result with exact run/pin/operation finalization, then locks the application request. Fulfilled current revision writes confirmedRevision once; older result gets an obsolete receipt only, never newer markers. Rejected/declined current revision records that business outcome, no confirmedRevision advance. Failed/cancelled/timed-out runs cannot confirm. Unique receipt `(workspace,runId,resultPacketId)` gives identical replay. A bounded host reconciler scans unfinished admissions to repair the completion→confirmation gap without graph replay or a new provider send.

## Success and refusal walkthroughs

Base auto command: host validates/authorizes → request1 locked → root/revision2/run/order committed → three results join → automatic path reaches external class → external worker binds exact revision2 operation → permit commits → one loopback effect → validated result retained → stable routed envelope → fulfilled output and run completion → host confirms revision2. View displays both provider accepted and business confirmed. Pure worker attempted external claim would return no such claim; direct compute commit refuses.

Review decline: units3 is structurally valid → checks all succeed → policy requires review → context and wait persist → exact reviewer sends decline → join restores saved context → declined result completes with zero provider calls → host records declined and releases the never-invoked order position. Signal replay returns same host receipt; opposite payload on its command key conflicts. Wrong generation refuses before consuming or mutating the request. No selected path waits on an absent automatic branch.

No new semantics above are asserted passing. Implementation, measured coverage, packed acceptance, browser proof and human comprehension retain separate statuses in the plan.

## Execution defaults and lock-prefix detail

The equipment demo pins a 120000ms run budget. Ordinary pure function nodes use taskTimeoutMs1000 and retry `{maxRetries:1,codes:['NODE_TIMEOUT'],delayMs:0,idempotent:true,settleTimeoutMs:250}` (two claims total); stateful operators keep their supported default claim policy. The external node uses taskTimeoutMs5000 with graph retry omitted and pinned prePermitClaimLimit3. Up to3 eligible never-permitted lease claims may recover the same step, but only one operation permit CAS can authorize a send; possible invocation is never retried. Worker options are timeoutMs5000/leaseMs30000/heartbeatMs10000/pollMs50/concurrency4. These values are saved policy, not application input. Timeout-specific tests use a separately pinned short-budget profile and DB-observed deadline/transaction barriers; they never rewrite an admitted run or depend on an arbitrary sleep. A missing exact binding and order eligibility are checked before consuming a claim. Exhausted pure/pre-permit claim allowance is a visible hold, not an unlimited retry loop; blocked-order waiting consumes no allowance.

The existing signal-inbox workspace advisory lock remains a prefix before its own run lock for signal-capacity serialization. No path may acquire that advisory lock after holding a run/resource/step lock. All remaining locks follow the ED1 durable order; non-signal writers never wait for the signal advisory lock. Migration advisory locking is setup-only with workers stopped. Include both prefixes and caller-owned helper paths in C10. Application confirmation never acquires a durable resource lock behind its domain lock.

## Amendment scope

ER01–ER08 are addressed as design/protocol amendments in ED1-r2 and its linked plan. The original review and ED1-r1 bytes remain preserved. New behavior is still proposed and unimplemented; document/type/static witnesses do not establish runtime, DB, browser or coverage acceptance.
