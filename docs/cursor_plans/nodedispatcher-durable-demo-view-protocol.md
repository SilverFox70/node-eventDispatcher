# Equipment demo — view and action protocol

ED1-r1 protocol, December 4, 2026. Finalized proposal, not implemented. Owned by [the execution contract](nodedispatcher-durable-demo-execution-contract.md); tasks/proofs live in [AD1-DECIDE-plan](AD1-DECIDE-plan.md). Implements audit VA01/VA03 and constrains VA02/VA04–VA06. The browser and CLI share these meanings; neither is an authority for execution state.

## Host endpoints and transport

Future Next fixture route `/equipment` hosts the demo. Canonical framework-independent domain/graph/provider modules live as `.mjs` under `examples/durable/equipment/`; CLI imports those directly. Server-only `fixtures/next-consumer/lib/equipment/` contains Next request/session wrappers and projection composition. The existing packaged Next preparation script copies the canonical equipment modules into the isolated fixture's generated `lib/equipment/shared/` before build, preserving source hashes; the fixture wrappers import that copy. No second hand-maintained domain implementation, new core public host export or Next dependency in the shared modules. Installed CLI uses the shipped examples and optional durable dependency explicitly. Direct fixture build prerequisites document the same preparation step. Local synthetic roles are explicit host capabilities, not browser-provided role strings.

| Method/path below `/api/equipment` | Input / output | Mutation owner |
| --- | --- | --- |
| POST `/admissions` | ED1 six-field Admission → AdmissionResult | Admission transaction only; no inline provider call |
| GET `/requests/:id/runs/:runId?after=cursor&limit=100` | Authorized saved view page | Read-only; default100, range1–100, opaque scoped cursor |
| GET `/requests/:id/runs/:runId/nodes/:nodeId` | Selected node projection | Read-only bounded details, not arbitrary source/file execution |
| POST `/requests/:id/runs/:runId/commands` | Command below → CommandReceipt | Host reauthorization, durable command owner |
| GET `/requests/:id/runs/:runId/commands/:key` | Command receipt or NOT_FOUND | No dispatch/settlement; exact authorized scope |

All POSTs require same-origin and host-issued session/CSRF protection; loopback host binding for the demo. Trusted principal supplies actor/workspace. Reject JSON over64KiB with `INVALID_COMMAND`; strict shape/enum/ID validation before any command reservation. Unknown fields refuse. Responses are detached JSON with no credentials, provider URL, raw arbitrary evidence or handler source. Request/run/node paths must all relate to the saved admission in that workspace, or return `NOT_FOUND`; never authorize only by run ID. Browser cannot pass an actor, workspace, SQL, source path or provider URL.

HTTP mapping: malformed400; not authenticated401; authorized principal lacking action capability403; missing/foreign resource404; conflicting or stale target409; missing exact server binding503; transient store/provider access503. Body is `{error:{code}}` from the finite host codes below. Do not expose internal stack/DB text. A transport timeout after POST is unknown acknowledgment, not a business rejection. Native errors map deliberately: `INPUT_CONFLICT`→409 INPUT_CONFLICT; `VERSION_UNAVAILABLE`→503 VERSION_UNAVAILABLE; stale signal/CAS→409 STALE_TARGET; lifecycle/held refusal→409 RUN_TERMINATED or OPERATION_HELD; evidence validation→409 INVALID_PROVIDER_EVIDENCE. Unsupported errors produce503 UNAVAILABLE and retain command identity for status/replay.

## Projection v1

The following exact host DTO is versioned separately from the durable package query. Dates are UTC ISO strings; decimal sequence cursors remain opaque; revisions are safe integers and digests64hex. Every listed field exists; unavailable facts use explicit null/status, not omitted truth values.

```ts
type Origin = Readonly<{
  revisionId: string; profileVersion: 1 | 2;
  executionDigest: string; adapterDigest: string; effectDigest: string | null;
}>;
type BusinessState = 'checking' | 'review' | 'rejected' | 'declined' |
  'awaiting-effect' | 'uncertain' | 'confirmed' | 'obsolete' | 'stopped';
type EquipmentView = Readonly<{
  format: 'nodeflow.equipment-view'; version: 1;
  request: Readonly<{
    requestId: string; currentRevision: number; admittedRevision: number;
    confirmedRevision: number | null; outcome: BusinessState;
    reason: string | null; domainReadVersion: string;
  }>;
  execution: Readonly<{
    jobId: string; runId: string; phase: 'equipment'; origin: Origin;
    status: 'queued' | 'completed' | 'failed' | 'cancelled' | 'timed-out';
    lifecycleRevision: string; deadlineAt: string | null;
    readVersion: string; readAt: string;
  }>;
  topology: Readonly<{
    status: 'matched' | 'unavailable' | 'mismatch'; origin: Origin | null;
    graph: GraphSpec | null;
    nodes: readonly Readonly<{
      nodeId: string; component: string;
      execution: 'pure' | 'broadcast' | 'filter' | 'merge' | 'join-by-key' | 'wait' | 'external';
      purpose: string; source: SourceReference;
    }>[];
  }>;
  projection: Readonly<{
    coverage: 'page' | 'complete'; nextCursor: string | null;
    readVersion: string; totalSteps: number | null;
  }>;
  steps: readonly StepView[];
  order: Readonly<{
    positionId: string; state: 'open' | 'released';
    blockedByEarlier: boolean; reason: 'earlier-open' | 'possible-invocation' | null;
  }> | null;
  fulfillment: Readonly<{
    operationId: string; resolutionRevision: number;
    state: 'prepared' | 'abandoned' | 'invocation-intent' | 'uncertain' | 'succeeded' | 'mismatch';
    finalization: 'absent' | 'pending-routing' | 'committed' | 'mismatch';
    resultPacketId: string | null; confirmation: 'pending' | 'confirmed' | 'obsolete' | 'ineligible';
  }> | null;
}>;
type SourceReference = Readonly<{
  status: 'exact' | 'unavailable'; component: string;
  implementationDigest: string; referenceId: string | null;
}>;
type StepView = Readonly<{
  stepId: string; nodeId: string; attempts: number; maxClaims: number;
  stage: 'ready' | 'running' | 'retry-held' | 'retry-delayed' | 'routing' |
    'waiting' | 'uncertain' | 'failed' | 'completed';
  failureCode: string | null;
  wait: Readonly<{generation: string; revision: number;
    state: 'waiting' | 'consumed' | 'closed'}> | null;
  operation: Readonly<{operationId: string; revision: number; state: string}> | null;
  actions: readonly CommandTarget[];
}>;
```

`GraphSpec` is the existing passive core model. `CommandTarget` is one of the command variants below without commandKey/decision; review target adds `choices:['approve','decline']`. Authorization filters action availability, but server authorization remains mandatory. SourceReference resolves only through the explicit host catalog keyed by saved implementationDigest/referenceId; no local path from the client. Missing old code is unavailable, not a link to the current function presented as exact. Payload details are opt-in authorized data with statuses `available`, `uncaptured`, `oversize`, `evicted`, `unavailable`; available value is validated JSON capped16KiB. Do not infer private reasoning. The node GET returns `{nodeId,origin,steps,evidence:[{kind:'input'|'output'|'decision',status,value:Json|null}],source}` with at most100 steps and32 evidence entries; any truncation adds explicit `truncated:true` (always present boolean). No latest-handler source panel in this scope (VA07 deferred).

### Snapshot and partial-data rules

Host query uses a new server `readEquipmentProjection` composition function with one caller-owned Repeatable Read Read Only transaction spanning domain tables, durable page data and exact manifest/origin lookup. Add durable `/postgres` `queryRunInTransaction(query, scope, request, authorize)` that shares the existing query implementation without acquiring a second connection; it requires this isolation for the combined view. Preserve standalone queryRun. This is a read-only transaction API, not arbitrary outcome/domain write integration. `readAt` is transaction timestamp; `readVersion` is an opaque digest of the selected durable projection; `domainReadVersion` hashes request revision/marker/outcome row. They are equality tokens, not monotonic global clocks. Adapter/source resolution outside SQL is checked against saved digests, never used to change observed state.

One page is one consistent read. Cursor pages are independent reads: never concatenate them and call them an atomic complete snapshot. `coverage:'complete'` is returned only when a single first-page query captures the whole bounded run with no next cursor; otherwise page with totalSteps null. UI has a text/list page fallback and labels unobserved nodes “Not loaded”, never “Did not run”. Node detail queries explicitly fetch the selected node under the same exact origin; no missing-page inference. Reconnect clears cursor and obtains the first page; current selected node may then be fetched separately, with its own read version shown. Old pages are discarded when origin or run changes. Wrong origin yields topology mismatch, graph null/nodes empty; list remains readable and all graph overlays disabled. Immutable topology is not evidence of a path execution.

Extend durable progress results with profileVersion/effectDigest and wait generation; keep existing readVersion/jobId/runId in editor view types. Generation must come from saved wait registration, not from its business revision or a fabricated string. Definition metadata, step state and effect binding are all matched before overlay. No transfer animation from polling state.

Client-only freshness is `{connection:'connecting'|'live'|'disconnected',lastSuccessfulReadAt:string|null}` alongside the immutable server DTO. Poll1s, one in-flight request, timeout5s, retry backoff1/2/5s capped5s, stop on unmount/run change. Abort superseded requests; no unbounded history or payload cache. Keep last successful view during disconnect with a conspicuous stale label. A404 clears authorized view data; no cached unauthorized details remain. Failed read cannot become business failure or success. Disable state-changing buttons while disconnected; this is convenience, never the security boundary.

Business outcome is derived from the admitted revision's retained facts plus the current request: obsolete if currentRevision differs; confirmed only from exact confirmation receipt; rejected/declined only from completed typed business output; uncertain only from possible invocation without validated success; stopped for terminal failed/cancelled/timed-out without eligible business result; review from a persisted waiting target; awaiting-effect after accepted route or validated provider result pending confirmation; checking otherwise. A completed generic run does not imply fulfilled. Separate fulfillment/connection dimensions remain visible even when outcome obsolete/stopped. Draft request selection before admission uses a distinct empty/start screen, not a made-up run DTO.

## Strict command variants

```ts
type Command = Readonly<{commandKey: string} & (
  {kind:'review'; nodeId:string; generation:string; expectedRevision:number;
    decision:'approve'|'decline'} |
  {kind:'cancel'; lifecycleRevision:string} |
  {kind:'lookup'; stepId:string; operationId:string; expectedRevision:number} |
  {kind:'reconcile'; stepId:string; operationId:string; expectedRevision:number}
)>;
type WithoutKey<T> = T extends unknown ? Omit<T, 'commandKey'> : never;
type CommandTarget = WithoutKey<Command>;
type CommandReceipt = Readonly<{
  commandKey: string; requestId: string; runId: string;
  state:'pending'|'completed'|'refused';
  result: null | Readonly<{
    code:'REVIEW_RECORDED'|'CANCEL_RECORDED'|'EVIDENCE_OBSERVED'|
      'RECONCILED'|'INCONCLUSIVE'|'MISMATCH'|
      'STALE_TARGET'|'RUN_TERMINATED'|'OPERATION_HELD'|
      'INVALID_PROVIDER_EVIDENCE'|'VERSION_UNAVAILABLE';
    referenceId: string | null;
  }>;
}>;
```

The union is validated per variant, with no extra keys. commandKey uses existing1–128 identifier syntax; all runtime UUIDs validate as actual UUIDs; generation follows the saved signal grammar; numerical revisions use their existing nonnegative operation/positive wait ranges. Request business revision, wait revision, lifecycle token and operation resolution revision are distinct. Browser command target never contains decision payload request/facts. Host translates review to existing SignalCommand with server actor/signal name and only `{decision}` payload, and reauthorizes saved workspace/request/run/node/generation before calling submitSignal. Approve/decline require reviewer, cancel/reconcile require operator, lookup requires operator, viewer cannot mutate. Requester admission is separate. No manual evidence blob or resend command is exposed.

`lookup` performs a provider GET and stores a sanitized host observation reference, **without durable settlement**. It may run on terminal work. `reconcile` independently reads current exact evidence through the trusted saved adapter and uses the durable settlement CAS; it does not trust a client observation reference. Only active work can settle. Inconclusive keeps hold and next-review metadata, mismatch follows ED1 terminal failure, success routes once. Cancel records lifecycle outcome, not external rollback. Confirm is an internal idempotent host reconciler, not a browser force-success command. Disabled/absent actions cannot bypass these checks through direct HTTP.

### Durable host receipts and unknown acknowledgment

New application table `equipment_command_receipts`: PK `(workspace_id,run_id,command_key)`, request_id, actor_id, canonical command fingerprint, state, result_json, created_at; audit/observation refs are sanitized IDs. Role is reauthorized on every replay/read. First structurally valid authorized request reserves pending under that key and commits before invoking any durable API/GET. Same key+actor+bytes resumes/returns original; different actor/command gives INPUT_CONFLICT without applying either. Invalid/unauthorized submissions do not reserve records. Resource target is revalidated inside the durable mutation transaction; no check-then-write authorization assumption.

Host reservation/result transactions are always separate from the existing pool-owned durable APIs. Review repair reads the exact saved signal commandKey/decision. Cancel repair requires a new durable cancellation audit binding the host commandKey/actor to the transition. Add durable `cancelRunCommand(scope,{actorId,commandKey,expectedRevision},authorize)` with an atomic unique scoped cancellation receipt; do not infer cancellation ownership solely from current status. Existing cancelProgress remains supported. Its new sibling uses the same authorization/lifecycle/cancellation owner, not a second cancellation algorithm.

Add `/postgres` store `readCommandOutcome(scope, {kind:'signal'|'cancel'|'reconcile',actorId,commandKey,targetId}, authorize): Promise<{state:'absent'}|{state:'recorded',result:Json}>`. targetId is generation/runId/operationId respectively. It reauthorizes scope and returns only the saved typed signal/cancel/reconciliation result, not arbitrary audit rows. Cancellation stores the complete validated target/fingerprint, actor and outcome atomically in new `cancellation_receipts`; same key+bytes replay returns that outcome, changed payload/actor INPUT_CONFLICT. For reconcile, resolve accepted audit/finalization for the exact run/operation/key/actor. Persist the complete inconclusive revision/reason/nextReviewAt in its accepted audit receipt as well, so repair returns the original response rather than newer operation state. Signal receipt repair uses existing retained fingerprint and generation/command key; no new signal writer.

Replay of a pending host command first checks that receipt, then resumes with original key only if none applied. If another resolution won, record STALE_TARGET and re-read. A completed inconclusive command returns the same host receipt; a later deliberate lookup/reconcile uses a new commandKey and newly observed resolution revision. Duplicate-resolution native semantics are preserved beneath the host's replayable response. No extra send follows a lost response. Host terminal command receipts and native command evidence have the same custody lifetime as the run; no independent TTL deletes evidence needed by a pending host receipt.

Lookup can repeat its read-only GET after a crash; host observation insert is unique by command key. HTTP GET may therefore occur more than once, but never a dispatch. On transient failures leave pending and return503 UNAVAILABLE with the key; bound each request attempt to5s and release connections; the caller explicitly retries/status-checks. No in-process fire-and-forget work is required for correctness. Authorization refusals are audited without disclosing foreign data.

Client creates/saves a key and exact bytes before POST. On response loss show “Outcome not yet known”; GET the receipt and replay the same POST when pending. Never create a new key automatically. A completed command receipt still requires a fresh projection before claiming resulting business confirmation. A receipt can say reconcile succeeded while confirmation remains pending. A new deliberate action requires a fresh target; stale revisions refuse rather than silently retargeting.

## Bounded presentation contract

F02-UX implements read-only saved topology using existing ReactFlow presentation, separate from the mutating editor controller. Keep durable text list/page fallback and existing live SVG/modal. Display edit/live/fresh-scenario/saved-run modes distinctly. Initial equipment layout is authored with graph source; explicit Arrange may replace positions only after user action, never overwrite saved layouts during inspect. Selection must expose a visible details/jump affordance at1280×720 and390×844, plus large1720×1100. Preserve text-node/port keyboard alternatives, Fit View, pan/zoom, pane sliders, Escape/focus-return and reduced motion. No false mobile-overflow fix is claimed from the audit.

Equipment home offers eight named recipes with expected outcomes, explicit fresh admission and saved-work links. Navigation, selection, polling and source references never stage work. An unconfigured page shows safe setup/status help and the exact owned-fixture docs link, no credentials or unauthorized run inventory. Actual commands belong to the implemented environment task before docs copy them. Source view beyond approved reference IDs and sanitized diagnostic copy remain VA07/Later.

## Protocol proof ownership

C20–C25 in the plan own snapshot/pagination/origin, bounded reads, authority, command replay and browser behavior. Runtime receipt assertions precede visual assertions. Human/agent comprehension is not proved by screenshots or passing automation. This protocol freezes behavior, not a final visual mockup or shipped endpoint.
