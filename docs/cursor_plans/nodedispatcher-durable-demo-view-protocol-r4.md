# Equipment demo — view and action protocol

Revision history: [ED1-r1](AD1-DECIDE-plan.md), [r2](AD1-DECIDE-plan-r2.md), [r3](AD1-DECIDE-plan-r3.md) and [RVR3](AD1-DECIDE-review-r3.md) remain unchanged. ED1-r4 is the December 6, 2026 documentation-only ER12–ER16 amendment. [Amendment record](AD1-DECIDE-r4-amendment.md) owns design closure and verification limits. No implementation is released.

ED1-r4 protocol, December 6, 2026. Finalized proposal, not implemented. Owned by [the execution contract](nodedispatcher-durable-demo-execution-contract-r4.md); tasks/proofs live in [AD1-DECIDE-plan](AD1-DECIDE-plan-r4.md). Implements audit VA01/VA03 and constrains VA02/VA04–VA06. The browser and CLI share these meanings; neither is an authority for execution state.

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

## Native-command result mapping

This applies after exact-key accepted-outcome lookup/relookup; it never turns an identical command's accepted result into a refusal. Accepted signal/cancel outcomes map to completed REVIEW_RECORDED/CANCEL_RECORDED; successful/inconclusive/mismatch reconciliation maps to completed RECONCILED/INCONCLUSIVE/MISMATCH. referenceId is the wait generation for review, runId for cancel, finalization outcomeId for successful/mismatch reconciliation, the saved observation ID for lookup, and null for inconclusive or refused outcomes. Full native inconclusive results remain retained under the command key; the browser response intentionally exposes only the sanitized code/reference.

| Native refusal | Host result |
| --- | --- |
| SIGNAL_CONFLICT, PROGRESS_CONFLICT, ALREADY_RESOLVED, STALE_RECONCILIATION, DUPLICATE_RESOLUTION | refused STALE_TARGET, HTTP409, only if no accepted exact-key/fingerprint outcome exists |
| RUN_TERMINATED | refused RUN_TERMINATED, HTTP409 |
| EXTERNAL_OPERATION_HELD | refused OPERATION_HELD, HTTP409 |
| INVALID_PROVIDER_EVIDENCE | refused INVALID_PROVIDER_EVIDENCE, HTTP409 |
| SIGNAL_FORBIDDEN, RECONCILIATION_FORBIDDEN | HTTP403 FORBIDDEN; do not expose or overwrite a privileged receipt; retain pending if it was previously reserved |
| SIGNAL_CAPACITY | pending, HTTP503 UNAVAILABLE; no native accepted decision |
| VERSION_UNAVAILABLE, PROFILE_INELIGIBLE | pending, HTTP503 VERSION_UNAVAILABLE; restored exact binding may retry the original command |
| INPUT_CONFLICT | HTTP409 INPUT_CONFLICT; leave original host receipt unchanged/pending, never substitute another native command result |
| TRANSACTION_COMMAND_CONFLICT | outer rollback, reserved receipt pending, HTTP503 UNAVAILABLE; caller programming error, never a committable native refusal |
| SQL/connection/unknown exception | rollback all native/host work, pending, HTTP503 UNAVAILABLE |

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

`GraphSpec` is the existing passive core model. `CommandTarget` is one of the command variants below without commandKey/decision; review target adds `choices:['approve','decline']`. Authorization filters action availability, but server authorization remains mandatory. SourceReference resolves only through the explicit host catalog keyed by saved implementationDigest/referenceId; no local path from the client. Missing old code is unavailable, not a link to the current function presented as exact. Payload details are opt-in authorized data with statuses `available`, `uncaptured`, `oversize`, `evicted`, `unavailable`; available value is validated JSON capped16KiB. Do not infer private reasoning. The node GET returns the independently versioned NodeDetailView below with at most100 steps and32 evidence entries. Its truncated field is always present and true exactly when either bound omitted data. Unavailable evidence has value:null; available evidence may itself contain the JSON value null, distinguished by status. No latest-handler source panel in this scope (VA07 deferred).

### Selected-node response (ER06)

```ts
type NodeEvidence = Readonly<{
  kind:'input'|'output'|'decision';
  status:'available'|'uncaptured'|'oversize'|'evicted'|'unavailable';
  value:Json|null;
}>;
type NodeDetailView = Readonly<{
  format:'nodeflow.equipment-node-view';version:1;
  requestId:string;admittedRevision:number;jobId:string;runId:string;nodeId:string;
  origin:Origin;readVersion:string;readAt:string;
  steps:readonly StepView[];evidence:readonly NodeEvidence[];
  source:SourceReference;truncated:boolean;
}>;
```

Node detail identity comes from the authorized saved admission, not only its definition origin. It is one fresh Repeatable Read Read Only transaction for that selected subject/node; readAt is that transaction's UTC timestamp and readVersion fingerprints its own selected projection/evidence. Never copy version/time from an independently read list page. Separate node and list reads need not have equal readVersion and are never combined into a claimed atomic snapshot. Explicitly show the node read's own freshness and partial/truncated status.

Client selectionEpoch increments on request/run/node selection, run origin replacement, reconnect reset and view disposal. Capture epoch and full expected request/admittedRevision/job/run/node/origin before each detail request. Accept the response only if both captured epoch still matches and all returned identity/origin fields equal that expected target. Abort superseded requests as well, but abort alone is not the stale-response guard. Ignore late mismatched data; clear obsolete detail on switch. Equality tokens are not ordered clocks. List and detail GETs use one shared bounded scheduler (one in-flight read total); detail selection may replace a queued poll, and normal polling resumes afterwards. No unbounded query queue/cache is introduced.

### Snapshot and partial-data rules

Host query uses a new server `readEquipmentProjection` composition function with one caller-owned Repeatable Read Read Only transaction spanning domain tables, durable page data and exact manifest/origin lookup. Add durable `/postgres` `queryRunInTransaction(query, scope, request, authorize)` that shares the existing query implementation without acquiring a second connection; it requires this isolation for the combined view. Preserve standalone queryRun. This projection interface is read-only. Separately, the fixed command helpers below add scoped native-command/host-receipt atomicity; they do not expose arbitrary step-outcome/domain write integration or merge business confirmation with graph completion. `readAt` is transaction timestamp; `readVersion` is an opaque digest of the selected durable projection; `domainReadVersion` hashes request revision/marker/outcome row. They are equality tokens, not monotonic global clocks. Adapter/source resolution outside SQL is checked against saved digests, never used to change observed state.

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
type CommandTarget = Readonly<
  {kind:'review';nodeId:string;generation:string;expectedRevision:number;
    choices:readonly ['approve','decline']} |
  {kind:'cancel';lifecycleRevision:string} |
  {kind:'lookup';stepId:string;operationId:string;expectedRevision:number} |
  {kind:'reconcile';stepId:string;operationId:string;expectedRevision:number}>;
type CommandReceipt = Readonly<{
  commandKey: string; requestId: string; runId: string;
  state:'pending'|'completed'|'refused';
  result: null | Readonly<{
    code:'REVIEW_RECORDED'|'CANCEL_RECORDED'|'EVIDENCE_OBSERVED'|
      'RECONCILED'|'INCONCLUSIVE'|'MISMATCH'|
      'STALE_TARGET'|'RUN_TERMINATED'|'OPERATION_HELD'|
      'INVALID_PROVIDER_EVIDENCE';
    referenceId: string | null;
  }>;
}>;
```

The union is validated per variant, with no extra keys. commandKey uses existing1–128 identifier syntax; all runtime UUIDs validate as actual UUIDs; generation follows the saved signal grammar; numerical revisions use their existing nonnegative operation/positive wait ranges. Request business revision, wait revision, lifecycle token and operation resolution revision are distinct. Browser command target never contains decision payload request/facts. Host translates review to existing SignalCommand with server actor/signal name and only `{decision}` payload, and reauthorizes saved workspace/request/run/node/generation before calling submitSignal. Approve/decline require reviewer, cancel/reconcile require operator, lookup requires operator, viewer cannot mutate. Requester admission is separate. No manual evidence blob or resend command is exposed.

`lookup` performs a provider GET and stores a sanitized host observation reference, **without durable settlement**. It may run on terminal work. `reconcile` independently reads current exact evidence through the trusted saved adapter and uses the durable settlement CAS; it does not trust a client observation reference. Only active work can settle. Inconclusive keeps hold and next-review metadata, mismatch follows ED1 terminal failure, success routes once. Cancel records lifecycle outcome, not external rollback. Confirm is an internal idempotent host reconciler, not a browser force-success command. Disabled/absent actions cannot bypass these checks through direct HTTP.

### Atomic host receipts and unknown acknowledgment (ER05)

New application table `equipment_command_receipts`: PK `(workspace_id,run_id,command_key)`, request_id, actor_id, canonical command fingerprint, state `pending`/`completed`/`refused`, result_json nullable, created_at. Pending requires null result; terminal states require their immutable typed result. Target/principal authorization happens before initial reservation; structurally invalid/unauthorized requests create no receipt. Same key+actor+bytes identifies the same command; any actor/body difference gives INPUT_CONFLICT. Reauthorize on every request/replay/status read, including after revocation.

Reserve pending in a short transaction, then release it. If lookup/reconciliation needs provider evidence, do the bounded pinned-adapter GET **outside any SQL transaction** after authorization and binding preflight. Duplicate requests may both do a GET, but never dispatch. A provider transport error leaves pending and returns503 UNAVAILABLE with the same key. Only the host supplies server-owned evidence; no evidence body/reference is accepted as settlement authority from the browser.

For review/cancel/reconcile, call `withDurableTransaction` with exactly one mutating native command for this run, and using its single connection with every public call awaited sequentially:

1. Set transaction-local lock/statement timeouts to5000ms through `tx.query("SELECT set_config('lock_timeout','5000',true), set_config('statement_timeout','5000',true)",[])`. This changes no global machine/database setting.
2. Lock this exact host receipt row FOR UPDATE; compare actor/command fingerprint and reauthorize request/run/action. If already terminal, return that original result **before** applying any native command or interpreting newly prefetched evidence. A concurrent same-key attempt waits or times out here, not inside a second native mutation.
3. If pending, construct the full server-derived native command, compute its canonical SHA256 fingerprint, and check `tx.readCommandOutcome` for an already accepted exact key/target/actor/fingerprint. If found, map that original result into the host terminal receipt. Otherwise invoke the corresponding `tx.submitSignal`, `tx.cancelRunCommand` or `tx.reconcileExternalOperation` from the execution contract. Do not call any pool-owned mutation from this callback, stage another run, invoke a second native command or overlap tx.query/readCommandOutcome with the command body. ER12 command-mode violations poison and abort this transaction even if caught.
4. Native validation, reauthorization, target/version CAS, private command-savepoint rollback on any returned logical refusal, audit/finalization and the terminal host receipt update occur in this **same commit**. After a stale/duplicate/lifecycle refusal, reread the exact native command outcome on this same client before recording refusal; a matching accepted key/fingerprint returns its original result, including when an authorized standalone SDK command committed first. A different fingerprint gives INPUT_CONFLICT. After rollback, only the specified authorized reconciliation refusal audit may persist; signal/cancel have no native refusal record. Host row and native serialization locks acquired before the private savepoint remain held. Normal refused variants then follow the mapping above; capacity/unavailable failures leave pending. Host transition is conditional pending→terminal with unchanged fingerprint/actor; a terminal result is never overwritten. On a concurrent terminal result, return it; never invent STALE_TARGET for an identical accepted command. A genuinely different command may receive STALE_TARGET after authoritative target checks.

Host row precedes native locks; signal workspace advisory lock, when used, precedes its own run/resource/step locks. Library command helpers never acquire host rows; no path takes a host row after native locks. SQL/connection failures abort the whole transaction and leave the reserved row pending. Never catch an aborted statement and commit a synthetic refusal. No HTTP callback runs while these locks are held. The execution contract owns savepoint/operation-wrapper semantics: public tx.query still rejects transaction-control SQL; handled domain refusals resolve without poisoning the transaction, SQL/parsing/connection failures still abort it. Host code must not add its own broad catch/rollback or second command algorithm.

Crash before this commit leaves no newly accepted native mutation and no terminal host receipt; replay the same pending key. Crash/lost response after commit leaves both; status/replay returns the original accepted/refused outcome. **Native commit followed by a separate host-receipt write is removed in r2.** This closes the concurrent-loser race without a hidden queue, command-owner lease or new send permit. Lookup-only commands use a host-row transaction to save the observation and receipt atomically after the read-only GET; repeat GETs remain permitted.

Retain native cancellation/resolution/signal receipts with full actor/key/target/fingerprint and the exact result, including inconclusive revision/reason/nextReviewAt. The read-only store/transaction `readCommandOutcome` reauthorizes and returns only that scoped typed outcome. For cancellation, never infer command ownership merely from run status. Existing pool-owned v1 duplicate-resolution/refusal behavior stays unchanged; the equipment host/CLI exclusively use the common transaction-aware path. Host/native evidence custody lasts with the run, with no independent TTL deleting pending-command recovery evidence.

Client saves one key and exact bytes before POST. On response loss show “Outcome not yet known”; GET receipt and replay the same POST while pending. Never allocate a new key automatically. A new deliberate review/reconcile uses a new key and a fresh target revision. A completed native command still requires a refreshed projection before claiming application confirmation. Reconciliation INCONCLUSIVE is a completed command outcome that keeps the operation held, not a failed send to retry.

## Declaration and release observation (ER10/ER11)

The graph remains existing GraphSpec; orderDeclaration belongs to its pinned durable profile/manifest. No new browser mutation field or editor-only ordering authority is introduced. Host projection reads order/fulfillment from one snapshot and uses the atomic lifecycle table: no-invocation release with linked operation means abandoned; possible invocation without validated resolution means open; a previously succeeded/released operation stays released when its run is later cancelled. Never infer no-invocation solely from a missing current lease or an empty list page. A missing/contradictory binding gives unavailable/mismatch, not a fabricated release. Pre-permit deterministic failure is step failed/run failed with retained failure detail and no-invocation release; fulfillment is null if no operation existed, or abandoned if one had been prepared. Business outcome is stopped, never fulfilled/rejected/declined from this native failure. Existing DTO shape suffices; no arbitrary structured-file editor/source browser is added.

AF1 bundle/instructions are server/local authoring inputs. Browser POSTs cannot choose bundle paths, adapters, rule documents, identities, namespaces, provider URLs or runtime authorization. T7's offline alignment report is distinct from saved-run state and cannot make action buttons available. Human/agent instructions use the same authorized command and recovery protocol. All native/host/DB assertions remain in C08–C10/C16/C23/C24/C26 of the single plan ledger.

## Bounded presentation contract

F02-UX implements read-only saved topology using existing ReactFlow presentation, separate from the mutating editor controller. Keep durable text list/page fallback and existing live SVG/modal. Display edit/live/fresh-scenario/saved-run modes distinctly. Initial equipment layout is authored with graph source; explicit Arrange may replace positions only after user action, never overwrite saved layouts during inspect. Selection must expose a visible details/jump affordance at1280×720 and390×844, plus large1720×1100. Preserve text-node/port keyboard alternatives, Fit View, pan/zoom, pane sliders, Escape/focus-return and reduced motion. No false mobile-overflow fix is claimed from the audit.

Equipment home offers eight named recipes with expected outcomes, explicit fresh admission and saved-work links. Navigation, selection, polling and source references never stage work. An unconfigured page shows safe setup/status help and the exact owned-fixture docs link, no credentials or unauthorized run inventory. Actual commands belong to the implemented environment task before docs copy them. Source view beyond approved reference IDs and sanitized diagnostic copy remain VA07/Later.

## Protocol proof ownership

C20–C25 in the plan own snapshot/pagination/origin, bounded reads, authority, command replay and browser behavior. Runtime receipt assertions precede visual assertions. Human/agent comprehension is not proved by screenshots or passing automation. This protocol freezes behavior, not a final visual mockup or shipped endpoint.

## Amendment scope

ED1-r4 consumes the exact ER12 command-mode guard and ER13 failed-before-permit projection. AF1-r2 data/index/scenario validation precedes runtime host preparation; it is never browser authority. Existing DTO identity/freshness, one-commit host/native receipt behavior and ER10 operation/position observations remain. All earlier revisions/evidence are preserved; this protocol is proposed and unimplemented.
