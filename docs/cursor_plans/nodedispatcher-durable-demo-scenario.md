# UX-SCENARIO — equipment request fulfillment

December 4, 2026. Scenario definition completed under the user's instruction to proceed with the recommended UX-SCENARIO task. This is the selected planning scenario for the [five-phase plan](nodedispatcher-usability-and-durable-demo-plan.md). It defines business behavior, named inputs and proof requirements; it does not implement a demo, select a runtime architecture or establish new package support.

## Purpose and scope

A person requests delivery of synthetic equipment kits. Independent policy, stock and delivery-capacity checks run in parallel. Their joined results choose automatic fulfillment, a reasoned rejection, or an authorized review wait. Approved requests are submitted to an owned local dispatch provider; the application confirms the intended request revision only after exact success evidence.

The demo must make useful work, waiting, uncertainty and safe recovery understandable in both CLI and browser. It has enough branches and state transitions to expose actual visual/documentation needs without adding payments, production identity providers, live inventory systems or a separate application product.

The equipment/stock/capacity facts are deterministic planning snapshots. They are **not reservations**, shared stock decrementing or a promise against overselling across requests. The provider records an accepted dispatch instruction in its own local database; it does not ship anything. Independent requests can reuse the same synthetic facts. Ordering protection is per workspace/request, not per SKU.

## Actors and authority

| Actor / capability | Allowed task | Refused task |
| --- | --- | --- |
| Requester | Admit a valid request revision in an authorized workspace; replay its exact retained intent | Supply trusted facts, profile pins or actor identity; mutate another workspace |
| Viewer | Read authorized graph/run/business progress and available details | Admit, approve, cancel, reconcile or confirm |
| Reviewer | Approve or decline the exact authorized review target/generation | Edit the saved request through the signal, choose a different run or settle provider evidence |
| Operator / trusted host | Start/stop owned workers; inspect, cancel and reconcile authorized work; run guarded confirmation | Force success without evidence, resend uncertainty or overwrite a newer business marker |
| Provider fixture | Record a bound dispatch effect and return/lookup its persisted evidence | Decide application authorization or directly advance business confirmation |
| Setup/custody owner | Create a new owned fixture, migrate, snapshot and perform authorized scoped shutdown/cleanup | Reuse, mutate or delete protected earlier fixtures/archives |

These are synthetic local capabilities, not a prescribed production role system. The host authenticates the principal and derives workspace/actor from trusted context; a client-provided role label is not authority. One person may exercise several capabilities through explicit modes, with observed actor/action recorded.

## Deterministic input and saved facts

Each case uses a fresh case-prefixed request/job in a newly owned scenario workspace. Seed its request at business revision **1**, state `draft`, `confirmedRevision: null`. Admission at `expectedRevision: 1` saves revision **2** plus its exact obligation atomically. Later updates to the same request compare the actual current revision. The semantic state labels in this document are proposed application labels, not additions to the durable package's existing status enum.

Base command for case `auto`:

```json
{
  "jobId": "auto-job",
  "requestId": "auto-request",
  "expectedRevision": 1,
  "sku": "starter-kit",
  "units": 2,
  "zone": "north"
}
```

These are proposed demo command fields. Names are prefixed by the fixture's actual workspace/case namespace when prepared; all exact resulting command/intent bytes are saved before admission. The command has exactly these six fields: nonempty bounded job/request identifiers, a supported positive revision, known SKU/zone, and integer units **1–10**. Reject unknown fields or malformed values before any business mutation/obligation/provider call. Exact API/error schemas are finalized in the execution contract.

| Saved trusted fact | Baseline value |
| --- | --- |
| Catalog revision | `catalog-v1` |
| Available units | `starter-kit: 6`, `restricted-kit: 6` |
| Delivery capacity | `north: 6`, `south: 0` |
| Policy v1 | `restricted-kit` denied; otherwise units 1–2 automatic, units 3–10 review if other checks pass |
| Policy v2 for binding scenario only | Same denial; units 1 automatic, units 2–10 review if other checks pass |

The host copies the relevant trusted fact snapshot and exact selected policy/configuration binding into the retained root intent. A pure check reads that saved data, not mutable database facts, a wall clock or a live provider. Clients cannot override the snapshot. Policy thresholds belong to an identified executable/configuration revision; do not edit a saved run to apply the latest rule. UUIDs, digests, step IDs, signal generations and operation IDs are read from actual future execution, not invented here.

## Business journey and proposed nodes

```mermaid
flowchart TD
  Input[Authorized request and saved facts] --> Admit[Atomic revision change and obligation]
  Admit --> Fork[Broadcast the same pinned request]
  Fork --> Policy[Policy result]
  Fork --> Stock[Stock result]
  Fork --> Capacity[Capacity result]
  Policy --> Join[Join all three matching results]
  Stock --> Join
  Capacity --> Join
  Join --> Choice{Classify result}
  Choice -->|Rejected| Reject[Record rejected business outcome]
  Choice -->|Automatic| Accepted[Accepted request]
  Choice -->|Review required| Wait[Persist review wait]
  Wait --> Review{Authorized review decision}
  Review -->|Decline| Decline[Record declined business outcome]
  Review -->|Approve| Accepted
  Accepted --> Boundary[Execution boundary to be chosen in UX-BOUNDARIES]
  Boundary --> Dispatch[Controlled dispatch operation]
  Dispatch --> Result{Exact success evidence available?}
  Result -->|Yes| Confirm[Guarded business confirmation]
  Result -->|Unknown| Held[Retain uncertainty and inspect]
  Held -.->|Authorized exact evidence| Confirm
```

This is a **business journey diagram**, not a runnable GraphSpec or a claim that routed effects are currently supported. Each box's owner and transaction boundary is resolved next. The dashed edge is an operator/evidence path, not an automatic resend or assumed packet transfer. Business writes represented here cannot be hidden inside a declared pure computation adapter.

| Logical step | Input and result | Required behavior |
| --- | --- | --- |
| Policy check | Saved request/facts → allow/deny and automatic/review recommendation | Always emit one result for a valid admitted request; no provider or domain mutation |
| Stock check | Saved units/stock → sufficient/insufficient | Always emit one result; no reservation or stock update |
| Capacity check | Saved units/zone capacity → available/unavailable | Always emit one result; no reservation or remote call |
| Join | Named `policy`, `stock`, `capacity` results for the same job/request/revision | Retain all inputs and lineage; verify matching subject/revision; support either branch completion order |
| Classification | Joined results → exactly one selected route | Reject if any check fails; otherwise review if policy requires it; otherwise automatic |
| Review wait | Exact request plus signal target → approve/decline | Preserve state across stop/restart; consume authorized exact-generation decision once |
| Accepted continuation | Automatic or reviewed approval | Exactly one fulfillment intent; no join that waits for both mutually exclusive paths |
| Dispatch | Bound accepted request → persisted provider receipt or uncertainty | One accepted effect for a normal case; no automatic resend after ambiguity |
| Outcome/confirmation | Evidence plus actual current business revision | Confirm only supported current revision; an older result produces an obsolete outcome without advancing a newer marker |

All three check results reach the join, including failures. Filtering out failed checks before the join is forbidden. Route selection occurs after that join. If several checks fail, choose primary rejection reason deterministically: **policy denial → insufficient stock → unavailable capacity**; retain all check results for explanation. Review approval does not override a failed stock/capacity/policy check because such requests never enter the wait.

Rejection and decline are valid business results with an explicit reason and zero dispatch calls. They may coexist with a successfully completed computation run; they must not be presented as runtime failures or confirmed deliveries. A thrown handler error, invalid output, expired budget or failed infrastructure is a separate runtime condition. The application outcome must not be inferred from the generic run status alone.

The review signal carries the approve/decline decision, not a replacement request or trusted fact snapshot. The execution design must retain/reassociate the original request context across the wait using supported pinned data/graph structure. A wait's signal output must not be assumed to contain its trigger's business payload automatically. This context-carrying detail is an explicit requirement for UX-BOUNDARIES, not an invented operator in this diagram.

## Identities, effect and confirmation

- **Business identity:** workspace + request ID + admitted business revision. Distinct request revisions can have distinct obligations; replay of one exact obligation cannot apply the request mutation again.
- **Submission identity:** workspace + job ID, with original root packet, selected artifact/revision, profile pin and fact snapshot retained. Reusing a job ID with changed content is a conflict, not a new request.
- **Execution identity:** actual run/phase IDs, node/step IDs, packet ancestry and saved execution/adapter digests. Keep multiple run/phase identities explicit if composition is selected; do not pretend they are one runtime run.
- **External identity:** one operation for the accepted revision, bound to provider, business key, workspace/request resource, resource revision, request fingerprint and policy version. Exact formatting/key derivation is a contract task. The resource key must fence different revisions of the same request while allowing unrelated requests to progress.
- **Review identity:** saved run/node/wait generation, actual target revision and bound actor/command key. Request business revision is not the signal or operation resolution revision. Identical authorized command replay returns its existing receipt; a conflicting decision or new command after consumption cannot fulfill twice.

The provider response/readback must match the exact saved dispatch intent and expected result, including request ID, admitted revision and successful acceptance. A provider accepted event is an external effect, not yet a local outcome commit or business confirmation. A read-only GET is evidence, not settlement. Inconclusive/foreign/malformed evidence cannot force success. Reconciliation does not allocate a replacement job or send permit.

Application confirmation compares the actual current request revision. If newer work exists, record the older result as obsolete and preserve the newer marker. Cancellation/deadline fences future authorized work but does not retract a provider effect. Keep any unresolved effect visible independently of the cancelled workflow state; final persistence semantics remain in UX-BOUNDARIES.

## Named business recipes

All unspecified command fields use the base values, with job/request IDs derived from the recipe name. Counts are **per tested request revision**, excluding unrelated jobs; each recipe starts from its own revision-1 seed. Provider fault controls are private test-host configuration, not business command fields.

| Recipe | Override / action | Expected business result | Provider attempts / accepted effects |
| --- | --- | --- | --- |
| `auto` | Base command, policy v1 | Automatic acceptance; revision 2 confirmed | 1 / 1 |
| `policy-reject` | `sku: restricted-kit`, `units: 1` | Rejected: policy denial; no confirmation | 0 / 0 |
| `stock-reject` | `units: 7` | Rejected: insufficient stock (capacity also fails; retain both results) | 0 / 0 |
| `capacity-reject` | `zone: south` | Rejected: unavailable capacity | 0 / 0 |
| `review-approve` | `units: 3`; exact authorized approve signal | Waiting before signal; approved, then revision 2 confirmed | 0 / 0 before signal; 1 / 1 after |
| `review-decline` | `units: 3`; exact authorized decline signal | Waiting, then declined; no confirmation | 0 / 0 |
| `invalid` | `units: 0`, separately unknown field / SKU / zone variants | Ingress refusal; request stays draft revision 1, no obligation | 0 / 0 |
| `forbidden` | Base command under viewer or another workspace's principal | Authority refusal; no admission | 0 / 0 |

Fixtures also exercise a policy-v1/v2 boundary: retain pending `units: 2` under v1, select v2 for a new request, and show old work stays automatic while new work enters review. New v2 `units: 1` remains automatic. Missing old binding refuses without changing its saved intent or calling the provider; restoring the exact implementation resumes according to the configured claim budget.

## E01–E13 controls, expected observations and forbidden effects

These are deterministic **future acceptance recipes**, not executed results. Use observed barriers/state rather than elapsed-time luck. The execution contract chooses compatible timeout/claim budgets and the exact harness/API commands; this scenario does not invent timing defaults or new error codes.

| Requirement | Named recipe/control | Required observation and forbidden effect |
| --- | --- | --- |
| E01 | `invalid`, `forbidden` | No business change, obligation, provider attempt or signal side effect; no valid business rejection falsely reported for unauthorized input |
| E02 | `auto`; replay the exact saved submission | Same run/phase identity and one admission mutation; exact provider effect and receipt, revision 2 confirmation; CLI/browser refer to the same work |
| E03 | `policy-reject`, `stock-reject`, `capacity-reject` | Every check emits, join completes, rejection priority/reasons match, no dispatch; missing route observation is not evidence of no effect |
| E04 | `review-approve`, `review-decline`; stop after wait persisted, restart, signal/replay | Same wait/generation survives; authorized exact decision consumed once; conflicting/foreign/stale signal refuses; decline produces no dispatch |
| E05 | `admission-rollback` before commit; `admission-ack-lost` after commit | Precommit leaves revision 1/no obligation/no effect. Lost acknowledgment replays original retained intent to the committed work; no second mutation or identity |
| E06 | `branch-restart` after first committed check; `join-restart` after partial slot or retained output; `handoff-restart` if composed | Same root/job and retained parents/results; one logical join result and continuation. If allowance is exhausted, show a hold rather than retrying indefinitely. If composed, prove restart discovery and duplicate child staging with the same saved child intent |
| E07 | `provider-uncertain`: persist provider acceptance, withhold usable response; then exact lookup/reconcile. Separate `provider-inconclusive` readback | One attempt/effect for accepted case; local uncertainty before reconciliation. Exact success permits one settlement/confirmation without resend. Inconclusive lookup stays held/unconfirmed; foreign/malformed evidence refuses. Preserve initial diagnosis before state-changing recovery |
| E08 | `parallel-independent`: hold request A uncertain, run independent base request B; then admit newer revision A3 | B confirms with its own effect. A3 can be admitted/checked but must not invoke past unresolved A2 for the same resource. Do not total A/B counters as if per-request |
| E09 | `newer-marker`: old A2 accepted/uncertain, admit A3 with `expectedRevision: 2`, `units: 1`; reconcile A2, attempt old confirmation, then fulfill A3 and replay old confirmation | Old result is retained/obsolete, never advances A3's marker. Only permitted A3 dispatch advances confirmation to revision 3. Stale worker epoch, operation revision or command refuses independently |
| E10 | `cancel-before-send`, `cancel-after-accept`, corresponding deadline variants | Before a permit/effect, cancellation fences new work and yields zero dispatch. After acceptance, retain exactly that effect/uncertainty and perform no resend or implied rollback. Observe deadline by authoritative DB state/barriers, not a UI clock |
| E11 | `policy-version-change` with pending v1 `units: 2` and new v2 `units: 2`; `old-binding-missing` then restoration | Old intent/pins/outcome policy unchanged; new request enters review. Missing exact v1 binding refuses without provider traffic or silent upgrade; restoration preserves identities |
| E12 | `view-disconnected`, `view-paginated`, `view-wrong-origin`, `command-stale` during wait/uncertainty | Last-view freshness and missing/unloaded topology/state are explicit. Reconnect starts from fresh authorized projection. Wrong draft/revision cannot map onto saved nodes; disabled UI is not server authorization. No direct DOM state change represents provider success |
| E13 | `fresh-start` and human/agent walkthroughs | Reproduce named inputs from pinned setup in a new owned fixture; verify public/package boundaries, source-to-graph mapping, actual outputs, safe stop and recovery evidence. Do not reuse old session DBs or modify archives |

## What the user must be able to inspect

The starting screen shows the selected request and intended flow, with a way to run a named scenario and inspect actual work. A selected node/phase shows its purpose, correct saved version, available input/output/decision observations and current state. Approval, provider uncertainty and business rejection should have distinct explanations and authorized next actions. Explain why a path was selected using retained check/decision evidence, without claiming private handler reasoning.

Separate business state (`draft`, checking, review, rejected/declined, awaiting effect, uncertain, confirmed or obsolete) from runtime state (queued/completed/failed/cancelled/timed-out plus step stages) and connection freshness. Those business labels are view requirements until the application schema is selected. A node absent from a paginated projection is **not observed on this page**, not necessarily unexecuted. Counts/actions cannot assume a partial projection is complete.

CLI and browser must expose the same request/phase/run/revision identities and compatible meanings. The visual design is selected in UX-VISUAL-AUDIT; a new renderer or screen layout is not chosen by this scenario.

## Boundary decisions deliberately left for the next task

The user experience is one coherent request journey, with every actual execution phase and handoff visible. UX-BOUNDARIES must choose whether that is one native routed graph with an explicitly supported effect step or an application-composed workflow with separately pinned runs. It must settle atomicity, restartable phase linkage, effect worker ownership, progress aggregation, confirmation and cancellation. Existing non-routed external-operation guards remain in place until an adopted contract explicitly changes them.

This scenario supplies the concrete requirements for that choice. Pure branch/join/wait capabilities and linear provider APIs exist; their complete end-to-end integration is not proved here. The three checks do not grant provider authority. The reviewer signal does not mutate the saved request. The UI does not create execution truth. Provider acceptance does not imply current-revision confirmation.

## Completion and handoff

UX-SCENARIO is complete as a planning artifact: selected neutral domain, actor/capability matrix, deterministic fields/facts and recipes, branch/join/wait rules, business-versus-runtime outcomes, identity model, workflow diagram and E01–E13 coverage. This is an agent-authored planning choice within the user's approved recommendation, not an independently user-reviewed API/schema or a completed runtime implementation.

UX-BOUNDARIES and UX-VISUAL-AUDIT can now begin their scoped planning/audit work from this packet. No services, code, fixture implementation or human/agent trial was started. Original evidence, 2919 work, both frozen sessions and all archives remain unchanged. Local guidance and specification-consistency checks establish document integrity only; executable behavior still needs the later proof tasks.
