# AD1-DECIDE — native durable equipment-request contract

Revision history: [ED1-r1](AD1-DECIDE-plan.md), [r2](AD1-DECIDE-plan-r2.md), [r3](AD1-DECIDE-plan-r3.md) and [RVR3](AD1-DECIDE-review-r3.md) remain unchanged. ED1-r4 is the December 6, 2026 documentation-only ER12–ER16 amendment. [Amendment record](AD1-DECIDE-r4-amendment.md) owns design closure and verification limits. No implementation is released.

Contract ED1-r4, December 6, 2026. Status: **finalized proposal, ready for review; not approved for runtime implementation**. The current request authorizes finishing this design, not implementing its APIs. Agent-selected interface details below are plan choices for review, not claims of prior user approval or existing support. [Execution/proof plan](AD1-DECIDE-plan-r4.md) owns tasks, conditions and readiness. [View/action protocol](nodedispatcher-durable-demo-view-protocol-r4.md) owns the browser/CLI boundary.

## Sources and selected boundary

The [scenario](nodedispatcher-durable-demo-scenario.md), [native recommendation](nodedispatcher-durable-demo-boundary-recommendation.md) and [visual audit](nodedispatcher-durable-demo-visual-audit.md) are retained as historical inputs. This revision settles their open design items for review. Source baseline is `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; no code has changed. Existing schema is 12 and durable package identity is `1.0.0-next.1`.

Choose one native persisted graph/run, one explicit external node, one selected external input and one result port. Branches, joins and review use existing durable operators. Application admission/confirmation are labeled boundaries outside the runtime graph. No phase orchestrator or second executor. Multiple external nodes, repeated effect deliveries, shared operations in this new profile, cycles, compensation, live inventory reservation, production authentication and terminal-run reopening are excluded. These are bounded initial eligibility limits, not permanent product limits. Pure and existing linear profiles remain supported independently.

### Requirements ledger

This is a Notion/local planning task, not Jira work; no Jira requirement source is claimed. L1–L10 are the source ledger for this amendment. All exact new fields/codes are ED1-r4 plan choices; adoption is distinct from finalizing the proposal.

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
| L9 | User: reusable graph-level durable safety/ordering aligned with Morrison; RVR2 ER09–ER11 | Ordering declaration, lifecycle and native rollback below |
| L10 | User: opinionated structured files for rules/identities/provider adapters and shared human/agent instructions | AF1 framework; T1/T4/T5/T7/T8 |

R1 ← L2: exact-intent admission is atomic and replayable. R2 ← L3: all checks/parents survive; one selected route and review decision. R3 ← L4: external work cannot execute as pure, and a possible send cannot gain a replacement permit. R4 ← L5: admission order fences unprepared earlier work. R5 ← L4/L6: finalization is stable, atomic and terminal-safe. R6 ← L2/L5: confirmation cannot advance a newer request from an old result. R7 ← L7: projections/actions are truthful and authorized. R8 ← L1/L8: owned reproducibility and human/agent navigation preserve all historical artifacts. R9 ← L9: supported graph declarations and shared library enforcement own resource ordering across runs, with explicit validation/proof limits. R10 ← L10: one strict structured bundle and shared instruction file align rules/identities/providers with the existing graph runtime. Exact API/schema choices are complete proposals for review, not implementation approval.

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
  order: EffectOrderDeclaration;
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

Digests are 64 lowercase hex characters; provider/policy/component identities are validated by their existing identifier/binding rules. Reject extra keys and mixed pure/external declarations with `PROFILE_INELIGIBLE`. Exactly one graph node may reference the external declaration, with exactly one `in` and one `out`, no operator marker, and the graph node `retry` field absent (the existing graph grammar does not accept maxRetries0). Multiple bindings of the same component still count as multiple external nodes and refuse. All other adapters keep existing eligibility. Adapter/binding digests include execution classification, the complete order declaration and exact port/configuration contracts. `effectDigest` is SHA256 of canonical `{nodeId,component,execution:'external',binding,order}`; the digest field itself is excluded. Changing a node, policy, schema or adapter changes the appropriate pin digest. A v2 resume compares all three digests and version; any missing/changed executable refuses `VERSION_UNAVAILABLE`. v1 resolution never substitutes v2.

The external component has ordinary browser-safe descriptor/port schemas and a server-side branded placeholder, created by new durable-root `defineExternalTask({ id, version, title, description, in: Contract<Json>, out: Contract<Json> })`. It returns the existing core `Component<{in: Contract<Json>},{out: Contract<Json>}>` type with single in/out contracts (no configuration), an implementation brand held outside serialized metadata, and a handler that throws `EXTERNAL_EXECUTION_REQUIRED` without a provider callback if used in the in-memory runtime. The v2 profile requires this brand. Graph construction/validation and editor catalog reuse the same descriptor; the passive catalog grants no effect authority. Its exact implementation binding still belongs to `identity.bindings`.

Amend core `/task-profile` `prepareBoundedTasks(graph, operators, externalNodeIds: ReadonlySet<string> = new Set())`: validate every excluded ID exists, exclude only those nodes from computation projections, retain their schema/catalog/spec, and have invoke/invokeOnce/invokeDelivery refuse `EXTERNAL_EXECUTION_REQUIRED` for them. Durable preparation alone supplies the validated set from branded v2 declarations. No new core effect interpreter and no provider callback enters core. Omitted third argument preserves v1 behavior.

`DurableProfileOptions` gains `externalAdapters?: Readonly<Record<string, ExternalAdapter>>`, indexed by component binding. Credentials/callbacks remain server-only. One exact adapter is mandatory for preparing/resuming v2; extra, missing or digest-mismatched entries refuse. The following adapter functions are the **single external request/result mapping owner**; they must be deterministic except send/lookup:

```ts
type ExternalAdapter = Readonly<{
  implementationDigest: string;
  requestContract: Contract<Json>; resultContract: Contract<Json>;
  request(input: Packet, identity: EffectRequestIdentity): ExternalOperationRequest;
  send(request: ExternalOperationRequest, signal: AbortSignal): Promise<unknown>;
  validateResult(value: unknown, request: ExternalOperationRequest): Json;
  readEvidence(binding: ReconciliationBinding,
    command: ReconciliationCommand): Promise<unknown>;
}>;
```

`request` must copy the library-supplied EffectRequestIdentity provider/businessKey/resourceKey/revision/policyVersion, set policy reconcile-required, and validate the accepted input. It does not derive its own order keys. Runtime validates those relations plus the declared request contract before preparation; `validateResult` and the declared result contract validate exact binding/acceptance before successful retention. No adapter-supplied URL, principal or credentials are accepted from packets.

Adapter implementationDigest must equal binding.adapterImplementationDigest. Request/result contract digests hash canonical `{id,representationId,schema}` from the supplied authoritative Contract objects; absent/mismatched contracts refuse profile preparation. Normal and evidence success first validate raw provider result with resultContract, then construct `{operationId,providerResult}` and validate the external component's output contract before saving routed output. Do not validate the raw provider body against the envelope schema or accept a provider-supplied operationId.

## Reusable effect-order declaration (ER11 / R9)

Keep GraphSpec unchanged: its existing node grammar does not accept arbitrary effect fields. The server-prepared durable adapter declaration supplies `order`, keyed to its one graph effect node. Thus ordering is attached to graph/profile assembly without adding a second compiler or interpreter. The browser sees passive declaration metadata only.

```ts
type OrderPath = readonly string[];
type OrderSelection = Readonly<{
  workspace:OrderPath; resource:Readonly<Record<string,OrderPath>>;
  revision:OrderPath;
}>;
type EffectOrderDeclaration = Readonly<{
  format:'nodeflow.effect-order'; version:1; namespace:string;
  root:OrderSelection; effect:OrderSelection;
  releasePolicy:'never-permitted-or-validated-v1';
}>;
```

Every field is required; unknown keys refuse. namespace uses existing durable identifier syntax. A path has1–8 nonempty string segments, each1–128 characters; no empty/prototype (`__proto__`, `prototype`, `constructor`) segments. Paths traverse own properties of JSON objects only, never arrays, inherited properties, expressions, callbacks or coercion. resource has1–32 fields named by `[a-z][A-Za-z0-9]{0,63}`, excluding prototype names. Root and effect have exactly the same sorted resource-field names. Each selected resource value and workspace value uses the existing1–128 identifier grammar; revision is integer1–2147483647. Missing/null/array/number resource or string revision refuses; no Unicode normalization/truncation. Paths select packet.payload; workspace must exactly equal trusted scope.

Library derivation is fixed: let resource be the canonical object of named selected resource values. Let H be the existing UTF-8 canonicalJson/SHA256/lowercase-hex function. resourceKey = `dor1:` + H({workspaceId,namespace,resource}); businessKey = `dob1:` + H({workspaceId,namespace,resource,revision}). Both are69 ASCII characters. Provider and policyVersion come from the pinned adapter binding. Root selection at stage freezes identity; effect selection during guarded preparation must reproduce all original workspace/resource fields/revision and derived keys. A runtime-owned deterministic mismatch commits the failed-before-permit receipt below with failureCode INPUT_CONFLICT and zero permit/send. Compare retained full values, not only digests. The runtime then supplies EffectRequestIdentity to adapter.request; changing any returned identity field, or a runtime-owned request-contract validation failure, commits failed-before-permit with failureCode INVALID_EXTERNAL_OPERATION. Core packet correlation remains separate.

A pure durable-root `deriveEffectOrder(profile, workspaceId, rootPacket)` returns `Omit<EffectOrder,'runId'>` using the same validated derivation, with no writes or provider calls. This is a preview/legacy-test bridge, not a second registration step. Invalid declaration/profile gives PROFILE_INELIGIBLE; invalid root/binding gives INVALID_SUBMISSION. Native tests feed these derived resource/business keys into unchanged v1 operation input when proving mixed-profile behavior; the library does not infer semantic equivalence between arbitrary old legacy keys and new derived keys. No old archive or run is rewritten.

Ordering-family definition is canonical `{provider,namespace,keyFormat:'canonical-sha256-v1',resourceFields:sortedNames,resourceType:'identifier-string',revisionType:'positive-int32',releasePolicy}`. Its SHA256 definition_digest is immutable per `(workspace,provider,namespace)`. Selectors and graph/node IDs are excluded from this family digest, allowing different payload layouts/graphs to identify the same resource; the full declaration including selectors is included in effectDigest/adapterDigest. A namespace/family with a different definition refuses INPUT_CONFLICT during atomic stage. Authors must select the same canonical field meanings across graphs; the library cannot determine whether two unrelated IDs represent one physical object. Choosing a different namespace deliberately creates a different order domain and must never be used to bypass a hold.

Preparation uses the existing core compiler for graph/port/schema/DAG/bounded-edge validation, then durable eligibility: single root/input/effect/delivery/result, exact operators and branded effect, no graph retries on the effect, valid order paths against declared root/effect schemas. Restrict selector schema traversal to required object properties, identifier-valued string properties and integer-valued revision properties; runtime range/grammar checks still apply. Unsupported optional/union/array selector shapes reject PROFILE_INELIGIBLE rather than claiming static safety. Other business nodes may retain their existing schemas. For equipment root is SavedRequest and effect is AcceptedContext, with identical resource field requestId and effect paths under request.

Add browser-safe durable `/model` `validateRoutedProfileDefinition(spec:unknown, catalog:Catalog, adapters:readonly DurableTaskAdapter[]):ValidationResult`. It calls existing core `/model` validateGraph, then the same passive declaration/operator/selector eligibility validator used by prepareDurableProfile. Invalid durable eligibility returns `{ok:false,issues:[{code:'PROFILE_INELIGIBLE',path:...}]}` using the existing ValidationResult shape; core wiring issues keep their codes. It never resolves modules, invokes factories or validates an executable brand. Live prepare additionally requires trusted registry brand/code/adapter contracts and exact digests. T1 owns shared validation, public type/model exports and packed browser-import proof. Passive validation success grants no executable profile, staging or provider capability.

Runtime, not topology alone, enforces actual selected identity, order registration, capacity, join correlation, the unique effect delivery guard, epochs, permit discipline and lifecycle transitions. A second effect delivery fails EXTERNAL_DELIVERY_CONFLICT without another operation. Preparation does not prove arbitrary JavaScript purity, arbitrary branch exclusivity, business meaning or universal deadlock freedom; supported operators, pure-node obligations and actual tests establish the bounded claim. Existing FIFO connections, explicit ports, detached JSON/lineage and readiness-ordered merges are preserved. Same-resource effects across graph instances share durable ordering; independent resources progress concurrently. The guarantee is admitted revision order, not an obligation to wait for every possible numerical gap or future backdated revision.

See [AF1 structured adoption framework](nodedispatcher-adoption-framework-r2.md) and its [shared human/agent instructions](nodedispatcher-adoption-instructions-r2.md). Data files prescribe business meanings/parameters and resolve trusted registrations; they cannot run code or confer execution authority. R10 does not add a rule interpreter, scheduler, general app generator or multiple effects.

## Store and worker interfaces

Use the exact prepared profile at staging; do not accept caller-supplied effectOrder/effectManifest as authority. R3 replaces r2's proposed registration API and mandatory effectOrder field; neither was implemented. Existing v1 Submission/stage retain their grammar and reject v2 pins with PROFILE_INELIGIBLE. Add these fixed `/postgres` methods/types:

```ts
type EffectRequestIdentity = Readonly<{
  provider:string; resourceKey:string; businessKey:string;
  revision:number; policyVersion:string;
}>;
type EffectOrder = Readonly<EffectRequestIdentity & {
  runId:string; nodeId:string; effectDigest:string;
}>;
type RoutedSubmission = Omit<Submission, 'profilePin'>;
// Methods/signatures below describe future APIs, not currently callable exports.
tx.stageRouted(input:RoutedSubmission, profile:DurableProfile):
  Promise<StagedRun & {orderPositionId:string}>;
stageRoutedInTransaction(query:SubmissionQuery, workspaceId:string,
  input:RoutedSubmission, profile:DurableProfile):
  Promise<StagedRun & {orderPositionId:string}>;
```

`Submission` above is the existing v1 type: jobId, revisionId, optional timing, inputs, profilePin. RoutedSubmission accepts exactly the same fields minus profilePin. Exactly one saved root packet on the single declared graph input is required; root jobId must equal submission.jobId. The live prepared v2 profile supplies pin, immutable effect declaration and branded binding. Passive JSON metadata cannot supply a live profile. Host admission awaits tx.stageRouted in its own Read Committed transaction. The standalone helper accepts the same live profile on the caller's connection; no pool-owned mutation is used within that transaction.

Stage validates the root and declaration, derives order identity, includes root/pin/full declaration/derived order in its fingerprint, registers the ordering family and position, and retains the manifest before returning. Domain change, run, family/position and saved root commit together. The immutable manifest is `{nodeId,component,execution:'external',binding,orderDeclaration,effectDigest,order:derivedEffectOrder}`; runId is supplied by stage, not the input. Derive using the same library implementation at stage and verify again at initialization/prepare/permit/reconcile. New public tx.registerEffectOrder and its raw standalone export from r2 are removed from this proposal; registration is private to guarded staging. Exact replay returns the same root/run/position; conflicting retained input or identity gives INPUT_CONFLICT. Missing root/invalid root selectors or wrong workspace gives INVALID_SUBMISSION before writes; absent/wrong profile gives PROFILE_INELIGIBLE or VERSION_UNAVAILABLE as appropriate. No direct stage path can create a v2 run without a validated declaration and position.

Select a companion `startExternalWorker(options)` from durable root. It shares the existing worker lifecycle defaults/ranges and returns `{done: Promise<void>, stop(): Promise<void>}`. Options are `StepWorkerOptions` with the store expanded by `prepareRoutedExternalOperation`, `invokeRoutedExternalOperation`, `recoverExternalOperation`, `listPendingExternalFinalizations`, `finalizeExternalStep`; profile carries the trusted adapters. It never starts the pure worker implicitly. The host owns both workers and shutdown. Reuse a private lease/heartbeat/shutdown primitive; no duplicate scheduler policy. External work has bounded concurrency, per-attempt send timeout and zero automatic send retries. On stop, abort local HTTP and await callbacks, leaving any committed permit uncertain. A request abort is not proof of no provider effect.

Extend `ClaimOptions` with `execution?: 'compute' | 'external'`; default compute. Existing `external: true` remains the v1 already-linked-prepared path and cannot be combined with execution. V2 compute queries exclude external classification before link creation. V2 external queries require order eligibility **before** incrementing epoch, select only the declared class with no invocation intent, and never claim a successful-result step merely to finalize it. Operation-linked invocation-intent/uncertain rows never become sendable claims. Store commitStep/commitRoutingStep refuse external class even when no link exists. Persisted class is checked against the exact profile at creation, claim and commit; it is not taken from a client boolean.

For this initial v2 binding, `prePermitClaimLimit:3` is pinned inside binding and therefore effectDigest. `claimBudget` uses3 for this external class, independent of the omitted graph retry policy; pure and v1 budgets remain unchanged. Reclaim the **same step and prepared operation** after a lease loss only when active, order-eligible and durable intent fields prove no permit was committed, with epoch<3. The step may have no operation yet or the same never-permitted prepared operation. A blocked step consumes no new claim and requires no heartbeat. After3 spent pre-permit claims it is visibly retry-held, even if provider calls are zero; no implicit reset or infinite takeover. Exactly one prepared→invocation-intent CAS remains the separate send allowance. Once a permit possibly committed, no remaining lease allowance can permit another send. Lost permit acknowledgment is resolved from authoritative state; uncertainty stays held. A successful saved result finalizes without consuming this budget.

Keep existing linear store interfaces and guarded v1 semantics; their raw callback forms still refuse routed v2 work. Add guarded profile-aware routed methods so callers cannot bypass the pinned request/result validators:

```ts
type PrePermitFailureReceipt = Readonly<{
  stepId:string; nodeId:string; outcomeId:string;
  failureCode:'INPUT_CONFLICT'|'INVALID_EXTERNAL_OPERATION';
  outputPacketId:null;
}>;
type RoutedPreparation = Readonly<
  {status:'prepared'; operation:ExternalOperation & {state:'prepared'}} |
  {status:'failed-before-permit'; receipt:PrePermitFailureReceipt}>;
type ExternalFinalization = Readonly<{
  stepId: string; operationId: string; expectedRevision: number;
}>;
type RoutedEffectReceipt = Readonly<{
  stepId: string; operationId: string; outcomeId: string;
  outputPacketId: string | null;
  disposition: 'succeeded' | 'mismatch'; routing: 'pending' | 'committed' | 'none';
}>;
store.prepareRoutedExternalOperation(scope: StepScope, profile: DurableProfile,
  claim: ClaimIdentity): Promise<RoutedPreparation>;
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

## Guarded pre-permit failure disposition (ER13)

The sole owner is **prepareRoutedExternalOperation** and its private transaction-bound preparation body, not a new arbitrary failure method. It returns RoutedPreparation: the worker invokes only status prepared; status failed-before-permit is a committed terminal receipt and ends that claim without invoking, retrying or throwing a synthetic post-commit error. This replaces r3's proposed direct INPUT_CONFLICT/INVALID_EXTERNAL_OPERATION exception for the deterministic validation cases below. Existing v1 prepare interfaces remain unchanged.

Under own run → resource → step → operation/order locks, first replay an existing pre-permit-failure receipt for the exact scope/step/pin/original worker+epoch and retained input fingerprint, read-only even after terminal closure. Other claims do not gain a new failure receipt. Otherwise require exact live pin, active run/deadline, current claim/lease, external class and order eligibility. Re-derive selected root/effect identity and validate adapter.request's returned identity and payload with the pinned contract. The adapter callback is the deterministic request mapper only; no send/lookup occurs here.

| Detection | Outcome |
| --- | --- |
| Runtime-owned selected input path/value or saved-root identity disagreement | Atomically persist failed-before-permit / INPUT_CONFLICT |
| Runtime-owned validation of returned request shape/identity/payload fails | Atomically persist failed-before-permit / INVALID_EXTERNAL_OPERATION |
| Unknown exception from adapter.request, SQL or connection | Abort preparation transaction; no failure receipt or release; bounded error reporting and existing lease/claim budget apply |
| Missing exact code/pin | VERSION_UNAVAILABLE before a new claim where possible; if discovered after claim, no outcome/release; restore code and obey existing lease budget |
| Earlier resource order open | No claim when initially blocked; preparation recheck EFFECT_ORDER_BLOCKED without mutation |
| Stale claim / terminal run / any possible committed permit | STALE_CLAIM / RUN_TERMINATED / EXTERNAL_OPERATION_HELD respectively; no pre-permit failure mutation |

A permanent failure is allowed only when no linked operation exists, or its sole v2 operation is prepared with all retained intent fields null. Recheck lease/deadline and absence of permit at the final write boundary. If those facts cease to hold, roll back all tentative failure writes and return the appropriate stale/lifecycle/held error. Never label provider uncertainty as malformed input. Unknown adapter exceptions are not silently classified from an arbitrary error-code string.

After successful preparation, unchanged retained input/pin and deterministic request mapping must reproduce the prepared binding. A disagreement detected only at invoke's pre-permit revalidation is an invariant breach: EXTERNAL_OPERATION_HELD, no permit/send or guessed failure disposition, bounded diagnostic, and existing terminal/sweep policy. Invoke does not expose an arbitrary second failure writer. C17 separately distinguishes first-preparation validation failure from this post-preparation invariant guard.

In one commit: retain input/validation fingerprint and one stable outcomeId; mark the external step failed with the exact failureCode and null output; mark its run failed/terminal; close waits/partial joins; abandon any linked never-permitted prepared operation exactly once; release its position no-invocation; retain a pre-permit-failure receipt. No external finalization receipt, routed success, business-result packet, native accepted command audit or provider call is produced. Other active steps observe the terminal fence; do not mutate their input history. Pure StepResult/commitStep remain unchanged and cannot manufacture this external-class outcome.

Add schema13 **external_prepermit_failures**: step_id PK FK, run_id/node_id, original worker_id/epoch, input_fingerprint64hex (canonical saved input plus saved order identity plus failureCode), outcome_id unique FK to the retained step outcome, failure_code constrained to the two codes, output_packet_id fixed null, execution/adapter/effect digests matching the run. Receipt and failed outcome commit together and remain immutable. No client supplies failureCode, fingerprint or output; guarded preparation computes them. On acknowledgment loss replay the same preparation claim to return the same receipt, not another claim or send. A worker restart sees terminal failed work, no new sendable step; diagnostics can read the retained failure normally.

This is the terminal event that feeds ER10's no-invocation lifecycle row. Saved validated success/possible permit always takes precedence over this failure path. The host reports stopped with failure detail; it never confirms a failed run. T3 owns migration013 receipt addition before the feature checkpoint freezes, the private native writer/worker branch and C05/C09/C17 failure/replay/stale controls. T8 repeats it through actual composed runtime paths.

## Atomic command-application interfaces (ER05)

Add the following fixed methods to the existing workspace-bound `DurableTransaction`. Each uses the callback's checked-out connection and the same private transaction-bound native command owners as the pool-owned APIs. They perform no send/lookup callback and never acquire a nested pool connection. They cannot escape the callback or target a different workspace. Existing standalone/pool-owned v1 APIs and their refusal/duplicate semantics remain supported.

```ts
type NativeCommandRefusal = 'INPUT_CONFLICT' | 'SIGNAL_CONFLICT' | 'SIGNAL_FORBIDDEN' |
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

### Caller-owned native-command mode and exclusion (ER12)

One callback may perform **at most one** mutating native command (submitSignal, cancelRunCommand or reconcileExternalOperation), targeting one run in the transaction workspace. Exact-outcome reads are not mutating commands. This is an explicit initial composition limit, not a permanent restriction on future multi-command designs. Host receipt handling already uses this one-command pattern. Admission/staging and native action composition are separate callbacks.

| Call / state | Required behavior before starting SQL |
| --- | --- |
| First native mutator, no operation pending, no stage/stageRouted used | Synchronously reserve native-command mode and its workspace/run, then start one tracked command body |
| Native mutator while any public operation is pending | Reject TRANSACTION_COMMAND_CONFLICT, mark transaction failed; no second command SQL/savepoint starts |
| Second native mutator after the first resolved, even exact same key | Reject TRANSACTION_COMMAND_CONFLICT, mark failed; replay belongs in a new callback |
| Public query/readCommandOutcome while native body pending | Reject TRANSACTION_COMMAND_CONFLICT and mark failed before its SQL |
| query/readCommandOutcome after mode entered, another public operation pending | Same rejection/poisoning; no interleaving with host receipt writes |
| stage/stageRouted after mode entered, or native mutator after staging was used | Same rejection/poisoning; no late run/resource lock acquisition |
| Exact-outcome read after mode entered, different workspace/run | Same rejection/poisoning; no foreign-run locks/read through this mode |
| Sequential scoped outcome read, or host receipt query before/after the awaited native body | Allowed on the same client; host query must follow the documented host-row-first lock discipline |
| Callback returns with pending work; any operation rejected | Existing TRANSACTION_WORK_PENDING / TRANSACTION_ABORTED rollback behavior remains |

Reserve mode/check exclusions synchronously at API invocation, before scheduling the underlying promise, so two immediate calls cannot both pass. A violation poisons the transaction even if user code catches its exception; no terminal host receipt can commit afterwards. Expected domain CommandApplication refusals remain resolved values and do not poison mode. The private command may execute its own statements/savepoint on the client without reentering the public-operation guard. No implicit queue, nested callback, nested savepoint owner or second native mutation is introduced.

After a command-mode violation, further public operations reject TRANSACTION_ABORTED before SQL; drain the already-owned pending body before outer rollback/release as the transaction owner requires. A private body's resolved result is never a commit acknowledgment. No second public body may run to repair a poisoned callback.

Before the first mutator, scoped readCommandOutcome establishes no mutation locks; pending reads must be awaited. Arbitrary tx.query SQL is trusted host code, not parsed into a capability system: only documented pre-command timeout/receipt locking and post-command same-row receipt reads/writes are used in the equipment path. It must not acquire another run/resource or signal prefix. Mode prevents second native/stage operations; it cannot make arbitrary caller SQL safe. Public transaction-control SQL remains rejected. Outside native-command mode existing v1 query/stage semantics, workspace checks and pool APIs remain supported. T3 adds the finite infrastructure code TRANSACTION_COMMAND_CONFLICT (not NativeCommandRefusal); T6 maps it as an aborted transaction to503 UNAVAILABLE with the reserved host receipt pending.

Extend C23/C24 with both command-vs-command and command-vs-query/read/stage overlap, immediate Promise.all, sequential second mutator, caught violation and no-native v1 preservation. Pause the first body inside its savepoint, prove no second body/SQL begins and outer rollback removes all tentative native/host writes. These same-client tests complement, not replace, the two-session same-key receipt tests.

### Returned refusal rollback protocol (ER09)

Use a private command savepoint on the checked-out PoolClient, never public tx.query (whose statement filter still rejects transaction-control SQL). The explicit ER12 command-mode exclusion below is new behavior for transaction-bound native commands. The existing pending set alone does not reject fully awaited overlap. Preserve v1 query/stage concurrency when no native-command mode is used; do not claim it already supplies command-body isolation. Expected domain refusals resolve as CommandApplication **inside** the operation wrapper, so they do not incorrectly set its failed flag. Any rejected SQL/connection/parsing/unknown error still poisons/aborts the outer transaction even if the caller tries to catch it.

Acquire authorization, signal workspace advisory prefix if applicable, own run and relevant resource/step/operation locks in the documented order **before** the savepoint. Perform accepted exact-key lookup under those serialization locks. Enter a private unique savepoint before the first tentative command write. After applying mutations, repeat lifecycle/deadline/CAS validation while still under those locks. On applied result release the savepoint; native accepted outcome/audit and host terminal receipt remain uncommitted until the outer commit.

For an explicitly enumerated ordinary logical refusal at any point after tentative writes: ROLLBACK TO SAVEPOINT, RELEASE SAVEPOINT, then re-read any accepted exact-key/fingerprint outcome under the retained pre-savepoint serialization locks. Return that accepted result if it exists; otherwise return refused. Never convert an SQL exception into a refusal. Locks acquired after the savepoint are not assumed to survive rollback; newly created routing/continuation rows disappear. Any later operation needing a released lock must acquire/revalidate it in canonical order or fail the outer transaction, never continue from stale data.

Refusal persistence is fixed: v2 signal/cancel return no native refusal receipt/audit; the host's sanitized refused receipt is their refusal record. For an authorized, existing exact v2 reconciliation target, write only a sanitized native refusal audit after rollback, containing actor/key/target/fingerprint and refusal code/current observed revision; no evidence payload, accepted-command outcome or finalization. Accepted-outcome lookup excludes refusal audits. Forbidden/foreign/missing targets create no new privileged audit. SQL/audit failure aborts the outer transaction. Existing pool-owned v1 reconciliation refusal-audit behavior is preserved; use the same mutation owner with explicit wrapper audit policy, not a second settlement algorithm.

A returned refusal must leave inbox/wait/steps/outcomes/operations/order/finalizations/routes/accepted audit exactly as they were at command entry, except the specified refusal audit. Domain lifecycle sweeps are separate transactions; returning a command refusal does not itself commit a deadline transition. Native+host acceptance is all-or-none. Host may commit a permitted refusal receipt with only that documented refusal audit. Whole-transaction rollback still removes both. Private savepoint names and PostgreSQL control statements are library-owned and not exposed to bundle/host SQL.

The host algorithm and native/host atomicity assertions are fixed in the protocol and C23/C24. It supersedes r1's native-commit→host-receipt repair gap. Business confirmation still remains a separate B8 application boundary; command-receipt atomicity does not imply graph completion/domain confirmation atomicity.

## Schema 13 proposal and ordering

Append `013-routed-external.sql`; do not edit migrations 001–012 or rewrite historical DBs. New fresh schema becomes 13; an owned copy of schema12 is tested for additive migration only. No customer upgrade, downgrade-support or old archive conversion project is required. The unpublished candidate becomes `1.0.0-next.2` when implemented, with workspace/fixture lock identities updated together and locally packed proof. Nothing is published now. Older package schema13 refusal remains appropriate.

Schema additions (exact logical columns/constraints; index names are implementation mechanics):

| Owner/table | Added data and required uniqueness |
| --- | --- |
| workflow_runs | profile_version integer default1, effect_digest nullable64hex, effect_manifest canonical text including full orderDeclaration and derived identity; v1 null effect fields, v2 both nonnull; immutable after stage |
| steps | execution_class `compute`/`external` default compute; initialized and every routed child copied from validated manifest; v2 external unique `(run_id,node_id)` partial index, refusing a second delivery with `EXTERNAL_DELIVERY_CONFLICT` |
| effect_order_families | workspace/provider/namespace composite PK, immutable definition_digest64hex; retained while any related order/operation evidence remains; registration checks same family semantics |
| effect_order_positions | UUID position_id PK; workspace/provider/namespace/resource/revision/business_key/run_id/node_id/policy_version/effect_digest; state `open`/`released`; nullable release_reason; unique workspace/provider/resource/revision, workspace/provider/business_key and run_id/node_id; foreign keys to run, resource and composite workspace/provider/namespace family, positive revision; no deletes/reinsertion |
| external_operations | nullable order_position_id unique FK for v2; v1 null; one v2 step link per operation, checked in guarded writers; result validation belongs to saved exact pin |
| external_prepermit_failures | Exact private failed-before-permit receipt described above; stable step/outcome/claim/input/pin, constrained failure codes, no output |
| external_finalizations | operation_id PK FK, step_id unique FK, outcome_id unique UUID, result_fingerprint, output_packet_id nullable, disposition, immutable receipt; success requires output, mismatch forbids output |
| cancellation_receipts / accepted reconciliation audit | Unique workspace/run/command key cancellation target+actor+fingerprint+outcome; accepted resolution rows retain the exact response including inconclusive revision/reason/nextReviewAt. They participate in the caller-owned command transaction, not a later host repair write |

The immutable v2 manifest is the stageRouted manifest above, including orderDeclaration and library-derived order. Family identity and full original resource values are retained with it; the order position references its family. Derived order is canonicalized and stored with the run. All identifiers/digests match the prepared pin. SQL and public readers enforce version/nullable combinations; malformed manifests refuse, never default to pure.

Provider is `equipment-dispatch-v1`; ordering namespace is `equipment-request-v1` and canonical resource is `{requestId}`. Preserve full1–128-character ingress IDs and core limits. R3 replaces the unimplemented equipment-specific eqr1/eqb1 keys with the library's dor1/dob1 derivation above; no old run/package/archive is converted. Equipment packet correlation remains `eqp1:` + H({workspaceId,requestId,revision}),69 ASCII characters. Revision is admitted revision, never expectedRevision. All order/request/provider bindings retain full originals; provider request fingerprint remains the existing hash over all seven ExternalOperationRequest fields. Revision orders dispatch per request, not shared stock. Stage rejects a lower/equal new revision behind any retained later/equal position/legacy operation with INPUT_CONFLICT; exact job replay returns its old position. No replacement position on response loss.

Before a v2 external **claim or preparation**, hold the resource lock and require no earlier open position and no earlier unresolved legacy operation. A newer run may compute and reach an external ready step, but it cannot consume a claim, allocate a prepared operation or request a permit while blocked. The claim query returns no such step; epoch remains0 for never-claimed blocked work. Preparation and permit revalidate the same predicate, returning `EFFECT_ORDER_BLOCKED` with no operation/permit mutation if it fails. Order releases are monotonic and earlier-position insertion behind an existing later position is forbidden, so eligibility cannot legitimately become blocked again by newly admitted older work. No runtime path waits while holding a resource lock.

Keep the current monotonic operation-insertion guard for **both** v1 and v2. A3 cannot create operation3 before position2 releases; if review approves A2, operation2 can prepare normally, then validated success releases position2 and A3 becomes eligible. If A2 declines or is proven never-invoked on terminal closure, its position releases without an operation and A3 may prepare. A3 cannot silently reserve the later operation first. No new legacy prepare may insert an older/equal revision behind a registered later v2 position. This cross-profile guard is deliberate; legacy shared-operation behavior otherwise remains intact, and a v2 position never shares an operation with another run.

### Atomic position/operation lifecycle (ER10)

All rows below change in one transaction under own run → resource → step → operation/position locks. The first matching row wins; released states are immutable. No DELETE/reinsertion, success→uncertain rewrite or evidence-absence release. The same private transition owner is used by foreground writers and bounded sweep; a sweep repairs retained facts, never sends. Retain open positions/bindings/families until explicit future policy; no age-based deletion.

| Authoritative facts / event | Operation action | Position action | Continuation |
| --- | --- | --- | --- |
| Already released success/mismatch/no-invocation | Preserve saved disposition/result/reason, even after later cancellation | Preserve release monotonically | Existing receipt replay read-only; no new terminal output |
| Validated normal/evidence success while active | Save succeeded+exact validated result | Release success in same commit | Finalize once while active; may wait for capacity |
| Attributable mismatch while active | Save mismatch+failed outcome/audit/finalization, no success output | Release mismatch in same commit | Fail run/close waits and joins |
| Terminal rejected/declined/failed/cancelled/timed-out, no committed permit, no operation | None | Release no-invocation | No later effect claim/prepare |
| Same terminal facts, linked v2 operation prepared and intent_step_id/intent_epoch/intent_worker/intent_at all null | prepared→abandoned, advance resolution revision exactly once | Release no-invocation atomically | No future send; later eligible resource revision may proceed |
| Terminal with invocation-intent or any retained permit fact, no validated success/mismatch | invocation-intent→uncertain when recovery/terminal transition requires; preserve uncertain | Keep open | Observation GET only; no reopen/new send/terminal settlement |
| Active, no-permit pre-permit budget exhausted | Preserve prepared/no operation and visible retry hold | Keep open until terminal transition | No automatic reset; later resource revisions stay blocked |
| Contradictory disposition/permit/position facts | No mutation; error EXTERNAL_OPERATION_HELD and bounded diagnostic | No guessed release | Return to planning/investigation; never send |

`abandoned` must imply no permit ever committed. A v2 prepared operation has only its own run link, so abandonment does not depend on another queued run. v1 shared-operation and timed-out prepared policy remains unchanged. Every v1/v2 permit checks earlier unresolved operations *and* earlier open declared positions under the resource lock. Thus released prepared-v2 timeout means abandoned operation2 and released position2; a later v1 revision3 does not remain blocked by a dangling prepared row. A valid success saved before a later terminal transition retains succeeded/released even if finalization had not occurred. Late success after terminal/epoch loss cannot establish that disposition.

### Lock and writer discipline

Application admission: application request row → newly staged run → resource. Host pending reservation commits separately; native command application and terminal host receipt then share one caller-owned transaction, locking the host command row before native locks. Provider evidence reads remain outside that transaction. Domain confirmation: application request row only, using immutable durable completion evidence. Library writers never acquire application locks.

All durable mutation paths: own run row → ordering-family row when staging (immutable thereafter) → all relevant external resource rows sorted `(workspace,provider,resource)` → own steps sorted UUID → operation/order/finalization rows → routing/join/wait rows in existing stable order. Discover resource identities from immutable run manifest and legacy links before locking steps; revalidate under locks. Never lock another run while holding a resource. Earlier order/legacy states are read under the shared resource lock; their transitions must use that lock, so no earlier run-row lock is needed. Initialization, pure/routed completion/failure, wait expiry/signal, cancellation/deadline, abandon, prepare/permit/result/finalize/reconcile and retention must obey this when they touch order state. Read-only projections use no mutation locks. Heartbeat may update only its own leased row and acquires no resource afterwards.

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
| Cancel/deadline before permit | Fence new work; abandon linked prepared v2 operation and release position atomically under never-invoked proof | Treating lease loss as no-invocation proof |
| Cancel/deadline after possible effect | No new output/delivery/confirmation; unresolved stays held; previously validated success/release remains monotonic | Reopen run, success-route continuation or automatic queue release |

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

Build one CheckedContext and choose exactly one rejected/automatic/review route. Every check emits including failures; rejection priority is policy, stock, capacity. Only a passing policy check may set reviewRequired; stock/capacity always false. Pass reason is null; failure reason matches its check. Stock/capacity pass iff units≤saved available/capacity. Restricted SKU always fails policy. Policy-v1 uses automaticUnitsMax2; policy-v2 uses1. Both use deniedSkus exactly [restricted-kit] and rejectionPrecedence exactly [policy,stock,capacity]. Thus policy-v1 units2 is automatic/units3 review; policy-v2 units1 automatic/units2 review. AF1-r2 validates canonical equality with the chosen trusted preset and equality of rule policyId, provider.policyVersion, selected binding policyVersion and SavedRequest.policyVersion before profile preparation or staging. Other individually well-shaped values give POLICY_CONFLICT in alignment; they are not silently ignored or allowed to redefine these named policies. Future apps may register different policy/schema identities.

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

ER12–ER16 are addressed in the ED1-r4/AF1-r2/AI1-r2 proposed design: explicit one-native-command exclusion/poisoning, guarded preparation's retained failure outcome, named-policy compatibility, trusted passive descriptor production/parity, and fixture-scoped ordered/forbidden observations. [Amendment record](AD1-DECIDE-r4-amendment.md) maps decisions and proof owners. Earlier declarations, paired lifecycle, one-permit rule, receipt atomicity and exact view identity remain. All prior documents/evidence/archives are preserved; this design does not implement the APIs or release any task.
