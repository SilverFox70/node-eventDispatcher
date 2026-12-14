# Durable demo boundaries — source-backed planning baseline

December 4, 2026. This is a current-source assessment and a decision guide for the [product plan](nodedispatcher-usability-and-durable-demo-plan.md), not an accepted new runtime contract. Baseline: primary HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`, with existing local documentation changes preserved. No services, runtime tests or browser session were started for this assessment. Existing tests below are proof owners to reuse or extend, not fresh passes.

Subsequent UX-SCENARIO planning selected the [equipment-request journey and deterministic recipes](nodedispatcher-durable-demo-scenario.md). Use that concrete packet for the next boundary decision; earlier references below to a proposed/default domain retain their assessment-time context. Composition versus extension remains unselected, and wait-context preservation is an explicit requirement.

Subsequent UX-BOUNDARIES work now [recommends a native graph with an explicit external node](nodedispatcher-durable-demo-boundary-recommendation.md). This is an authored proposed capability amendment, not implemented support or user adoption of exact APIs/schema. The current-source facts and assessment-time option wording below remain preserved; detailed contract adoption follows the visual audit in AD1-DECIDE.

## The distinction in plain English

The library can remember a branching calculation, collect its results and pause for approval. It can also protect an external action whose answer might get lost. Those capabilities currently have different execution paths. Drawing an external action after a join does not by itself connect them safely.

The application owns business meaning, permission, provider evidence and the final business marker. The durable package owns retained work and guarded transitions. The browser shows evidence and submits authorized commands; it does not decide that a business effect happened.

## Ownership map

| Boundary | Current owner and capability | Limit / implication for the demo | Source |
| --- | --- | --- | --- |
| Graph shape and ordinary execution | Core compiler/runtime, typed contracts and packet lineage | Current profile is JSON and acyclic. An in-memory run is not a persisted business obligation; no cycles or second executor are needed for this demo. | [System boundaries](../architecture/system-boundaries.md), [graph compiler](../architecture/graphs.md) |
| Definition, code and binding | Application registry plus artifacts; durable execution/adapter digests identify the saved executable profile | A graph picture or edited draft is not the executable for an old run. Retain exact graph/handler/configuration binding; unavailable old bindings refuse instead of silently upgrading. | [Profile preparation](../../packages/durable/src/profile/index.ts), [artifact guide](../artifact-storage.md) |
| Business admission | Trusted application authorization and `withDurableTransaction` / `stageInTransaction` | Domain mutation and initial obligation can share one PostgreSQL transaction. Caller-owned staging requires the same open Read Committed transaction. Provider HTTP is outside that transaction. | [Public store API](../../packages/durable/src/postgres/index.ts), [submission](../../packages/durable/src/postgres/stage.ts) |
| Pure routed work | Durable worker, routing commits, persisted slots/waits | Built-in broadcast/filter/merge/join/wait and eligible pure functions can be retained. Declaring a handler pure is the application's assurance, not a detector of hidden side effects. | [Profile](../../packages/durable/src/profile/index.ts), [worker](../../packages/durable/src/workers/index.ts), [routing](../../packages/durable/src/postgres/routing.ts) |
| Claims, time and restart | PostgreSQL leases/epochs, bounded claims, timing policy | Restart recovery is budgeted; a crash is not permission for endless retries. Stale workers cannot commit. Distinguish recoverable work, exhausted claims, timeouts and uncertain external operations. | [Claims](../../packages/durable/src/postgres/leases.ts), [timing](../../packages/durable/src/postgres/run-timing.ts) |
| External operation | Application-controlled send callback through durable prepare/invoke; persisted permit and exact provider binding | Preparation requires a non-routed run (`NOT r.routing_enabled`). Successful/mismatch reconciliation refuses a routed profile. Arbitrary effectful nodes in a routed graph are not supported today. | [Prepare guard](../../packages/durable/src/postgres/external-prepare.ts), [invocation](../../packages/durable/src/postgres/external-invoke.ts), [reconciliation](../../packages/durable/src/postgres/reconcile.ts) |
| Generic worker versus provider host | `startStepWorker` invokes pure computation, joins and waits | It is not a provider-send scheduler. The demo must explicitly assign provider work to its controlled host and prevent an ordinary compute worker from committing that obligation as pure computation. | [Worker implementation](../../packages/durable/src/workers/index.ts), [store operations](../../packages/durable/src/postgres/index.ts) |
| Approval and signal | Application authenticates actor; durable signal command authorizes exact scope/generation and consumes once | Browser-selected run/node IDs are not authority. Pin the target; stale, conflicting or consumed generations must refuse appropriately. Review rejection is business data, not automatically a runtime failure. | [Signal command](../../packages/durable/src/commands/submit-signal.ts), [approval host](../../examples/durable/approval/host.mjs) |
| Evidence and reconciliation | Provider adapter supplies exact independent evidence; durable transaction checks/reconciles/audits it | A timeout or absent lookup is not evidence of no effect. Inconclusive evidence keeps work held; do not issue another send permit. Provider-specific result attribution stays with the adapter/application. | [Reconciliation](../../packages/durable/src/postgres/reconcile.ts), [operations guide](../runbooks/operate-durable-host.md) |
| Business completion | Application checks current business revision and persists its confirmation/receipt | Completed graph computation does not necessarily mean the external effect or business confirmation is complete. Late results must not overwrite newer markers. This is an application contract demonstrated by the prior consumer, not an automatic store API guarantee. | [AI exercise evidence](nodedispatcher-agent-adoption-handoff.md), [adoption contract](nodedispatcher-durable-adoption-implementation-plan.md) |
| Progress projection | Authorized `queryRun`, bounded pages, read-only consistent projection per query | It returns step/run state and pin identities, not complete topology, payload history or a global multi-run snapshot. A later page can reflect later state; do not claim cross-page atomicity. Queries do not recover, send or mutate business state. | [Projection](../../packages/durable/src/query/progress.ts), [model](../../packages/durable/src/query/progress-model.ts) |
| Visual surfaces | Editor edits definitions; live inspector observes in-memory transfers; durable inspector polls persisted state | Current durable inspector is a step list with actions, not a topology canvas. Its origin mapping checks revision/execution identity; unmapped origins are explicit. Live trace animations are not evidence of persisted durable transfers. | [Durable inspector](../../packages/editor/src/durable/progress.tsx), [polling/reconnect](../../packages/editor/src/durable/use-progress.ts), [live inspection](../architecture/execution-inspection.md) |
| Server command bridge | Host endpoint scopes GET/POST and authorizes actions | Existing Next example uses configured fixture runs/token, same-origin checks and a fixture operator. It is a local acceptance host, not a generic production identity system or standalone workflow creator. | [Route](../../fixtures/next-consumer/app/api/durable/%5Brun%5D/route.ts), [fixture](../../fixtures/next-consumer/lib/durable/fixture.ts), [actions](../../fixtures/next-consumer/lib/durable/actions.ts) |
| Storage, retention and custody | PostgreSQL for run state; artifacts have their own storage; host owns lifecycle | No distributed transaction with an external provider or independent artifact database is implied. Retain executable artifacts and handlers for old runs. Snapshot, shutdown and owned cleanup are separate operator work. | [Approval example](../../examples/durable/approval/host.mjs), [durable runbook](../runbooks/operate-durable-host.md) |

## Current execution paths

```mermaid
flowchart TD
  Client[CLI or browser] --> Host[Application authorization and domain policy]
  Host --> Admission[Same PostgreSQL transaction: business change and staged obligation]
  Admission --> Routed[Pure routed profile]
  Routed --> Compute[Claim, compute, branch, join, wait or signal]
  Admission --> Linear[Linear profile]
  Linear --> ProviderHost[Application-owned external-operation host]
  ProviderHost --> Permit[Persist invocation permit]
  Permit --> Provider[Controlled provider outside database transaction]
  Provider --> Evidence[Retained result or uncertain outcome and later evidence]
  Compute --> Projection[Authorized per-run persisted progress]
  Evidence --> Projection
  Projection --> View[Browser view with pinned topology mapping]
```

These are existing alternative paths, not a claim that the routed run automatically hands off to the provider path. The missing handoff/integrated-effect contract is the design decision below.

## Decision required: one coherent workflow across this boundary

| Option to evaluate | What it would mean | Required proof before claiming support |
| --- | --- | --- |
| A. Extend routed execution with an explicitly supported external step | One persisted graph/run can branch/join/wait and then invoke an effect through guarded runtime semantics | Define adapter eligibility, claim/worker ownership, permit binding, output routing/joins, success and mismatch continuation, cancellation, ordering, retry budgets, pins and progress. Existing routing/preparation/reconciliation guards must change deliberately. Run adversarial DB/process and package tests; do not remove guards without replacement invariants. |
| B. Compose separately pinned routed and linear runs in the application | One business workflow has explicit persisted phases/runs and a visible handoff; existing profiles remain separate | Define durable phase linkage, exact saved child intent/unique identity, transactional phase-marker/child staging, restart scanning, lost acknowledgment, duplicate handoff, cancellation and aggregate business status. Distinguish multiple runs and host handoff edges in the UI. There is no built-in generic cross-run orchestrator demonstrated by this assessment. |

Neither option is selected here. B can reduce changes to library contracts but adds host responsibilities and may not satisfy an intended single-graph authoring experience. A better matches one native graph but is a consequential capability change. Compare both against the requested user journey and future options; do not declare either universally simpler from source size.

For B, the public transaction callback can stage work and application data, but current independent store outcome/routing commands do not automatically join that callback's transaction. An application handoff after a source run finishes must tolerate a crash in the gap through retained identity and restartable reconciliation; it cannot claim the parent outcome and child start were one atomic runtime commit. This limitation must be visible in the design/proof.

## Proposed working scenario and observation contract

Use **request fulfillment** as the planning default, subject to the scenario task: validate/admit → parallel policy/availability/capacity checks → keyed join → ordinary approval, rejection or review wait → authorized review result → controlled fulfillment effect → business confirmation. Rejected or declined requests must not call the provider. Malformed admission refusal is separate from a valid request's business rejection.

Branch before the join only where all declared join inputs will be produced; route mutually exclusive outcomes after the required join. A filtered-out input must not silently leave an impossible join. The final topology and representation of external work depend on the option selected above. Use named deterministic scenario inputs; no public provider account is required.

Every visible node/edge needs a declared meaning: definition wiring, persisted delivery, live-only observation or application handoff. Show run/phase, revision/pins and freshness; distinguish not reached, unknown, filtered/business-rejected, waiting, uncertain and failed. Do not color a node successful merely because a later business marker changed. Selecting a draft must not substitute its nodes for a different pinned run. Payload visibility/source inspection remains deliberate and scoped.

## Questions the execution contract must answer

1. Is the product demo one native run or an explicitly composed workflow? What is library-owned versus application-owned?
2. Which exact inputs take each branch? Which signals/actors approve or decline? What is a business rejection versus a runtime error?
3. Where is each business mutation, admission, effect permit, provider acceptance, outcome commit, phase transition and confirmation persisted? Which operations share a transaction, and which do not?
4. What survives each crash point and lost acknowledgment? Which saved IDs are reused? How are stale workers/commands and newer business revisions fenced?
5. Which pinned artifact/handler/config versions must remain available? How are multiple phases correlated without conflating job, run, packet, operation and business revision?
6. What can a visual read prove? How are pagination, reconnect, missing topology/source, unavailable payloads and partial/multiple-run views labeled?
7. Which user actions are authorized by the host? What does cancel mean before and after an effect permit? No cancellation promise may imply external rollback.
8. How will a fresh developer or agent set up, run, inspect, change, test, recover and shut down the same example without reading historical solutions?

## Proof owners to reuse and extend

- Core compiler/packet/runtime and public testing helpers: graph shape, contracts, node behavior and lineage. They do not prove a PostgreSQL transaction or provider effect.
- Durable [PostgreSQL](../../packages/durable/test/postgres.test.js), [leases](../../packages/durable/test/leases.test.js), [routing](../../packages/durable/test/routing.test.js), [joins](../../packages/durable/test/joins.test.js), [signals](../../packages/durable/test/signals.test.js), [operations](../../packages/durable/test/operations.test.js), [reconciliation](../../packages/durable/test/reconciliation.test.js) and [progress](../../packages/durable/test/progress.test.js) own the primitive invariants. Reuse valid evidence; add behavior-specific tests for any changed contract.
- New composed demo scenarios must prove application atomicity/confirmation and the selected end-to-end handoff/effect boundary using owned DBs and controlled provider/process barriers.
- [Durable browser checks](../../test/next/durable-browser-checks.cjs), [editor layout](../../test/next/editor-layout.cjs) and [walkthrough](../../test/next/editor-walkthrough.cjs) provide existing browser patterns; add the actual demo's keyboard, topology, reconnect and safe-command assertions.
- Installed/packed consumer verification and verified documentation commands prove the repo example is usable outside an incidental working tree. Test counts alone do not establish coverage or usability; human/agent comprehension remains separately observed.

This baseline is ready for scenario/contract planning. Runtime feasibility of a new composition/extension, actual browser usability and the new demo remain unverified. Preserve all frozen prior sessions and archives.
