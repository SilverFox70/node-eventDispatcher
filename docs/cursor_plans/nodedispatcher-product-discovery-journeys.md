# NodeDispatcher discovery — developer journeys and probes

December 2, 2026. D2 deliverable under the [discovery plan](nodedispatcher-product-discovery.md). Evidence IDs and confidence are defined in the [findings](nodedispatcher-product-discovery-findings.md). These are source-derived walkthroughs, not newly executed usability measurements. No elapsed development time, performance improvement or complete file count is asserted.

## Current direction after user review

The [revised discovery plan](nodedispatcher-product-discovery.md) puts [schema-12 consolidation and verification](nodedispatcher-schema12-consolidation-plan.md) before another application. These journeys remain source-derived comparisons of the original baselines, not a mandate to keep schema 010. P2's transaction proof now belongs to consolidation; P1's new-app adoption exercise follows its acceptance gate. P3 remains a later optional tooling investigation. No external users exist, so old-customer migration/API compatibility is not a journey requirement. Current-candidate restart, retained bindings and restore remain correctness requirements.

## Equal requirements and fair alternatives

Neutral domain: a team updates a shipment's delivery instructions and owes a provider update. A business revision and obligation must commit together. The worker may crash; an accepted provider request may lose its reply. The host must preserve exact identity, hold uncertainty, permit authorized evidence-based continuation and avoid repeated sends. A later local apply must check the current shipment revision. Provider lookup is a controlled fixture capability, not a promise about an arbitrary real provider.

Compare small immediate work with direct typed functions. Compare durable work with a PostgreSQL outbox/worker plus explicit operation ledger, receipts, version resolver and authorization. A bare `await send()` or automatic retry is not an equivalent durable baseline. Both implementations may use the same validators, database, provider fixture, business rules and structured logs. Counts below describe review steps and named source areas, not measured cognitive effort.

## Journey 1 — author → connect → run → inspect

| Stage | Supported NodeDispatcher path | Ordinary TypeScript baseline |
| --- | --- | --- |
| Author | Define input/output contracts and an ordinary handler via `defineFunction` or a stream component; inject services. See `docs/node-authoring.md` and `templates/node/`. | Write a typed function, inject services and validate untrusted inputs/outputs at the same boundary. |
| Connect | Bind component/version in a registry; expose graph ports and edges; compile once through the production compiler. | Compose calls explicitly; use Promise concurrency only where requirements permit it. |
| Run/test | Construct packets; use public `/testing` for bounded finite tests; assert values and terminal status. | Call function with the same fake service and independently expected values; assert errors/cancellation where relevant. |
| Inspect | Runtime topology and optional retained diagnostics explain graph execution. Source inspector additionally requires an explicit source document and build adapter. | Read source and deliberately recorded structured stage events. A debugger/source map can show ordinary call context. |

NodeDispatcher adds named contract identity, component registry, packet lineage and compiled topology. Direct functions have less setup for a small local task. Graph evidence can earn its cost when relationships and retained reasons matter; this has not been measured with a new participant. C already shows equal one-file rule edits in an installed in-memory comparison. Its historical timings must not be repurposed as durable latency forecasts.

Source fidelity: the neutral greeting inspector uses actual public contracts and named handler references. The app's checkpoint mapping instead points to host handlers and separate business validators. A source call expression is a possible call; a packet trace is an observed transfer. Neither promises whole-application behavior.

## Journey 2 — business transaction → staged work → independent worker

Five source-review steps on the supported path:

1. Authorize the shipment update, select expected revision and stable business job ID in the application.
2. Use `store.withDurableTransaction` to stage the pinned obligation and update the shipment. On an identical replay, use `created` to avoid repeating the business write; throw on a stale revision so both roll back.
3. Resolve the saved graph/registry and execution/adapter pin after request-process exit. Refuse unavailable or changed executable bindings.
4. Initialize/claim using the durable host APIs and invoke only the allowed application handler. The worker owns execution; request admission performs no provider send.
5. Persist exact outcome and separately apply the receipt to the shipment under application revision/receipt checks.

The source areas are business admission/schema, graph/contracts, binding/profile resolver, worker/service construction, result application and tests. Existing approval example has six MJS files plus schema SQL, but it covers a wait/signal rather than the provider lost-reply job. The app's larger lane catalog is not an inherent minimum for one obligation.

A fair outbox worker needs atomic domain/outbox writes, stable dedupe keys, lease/epoch checks, restart discovery, versioned executable selection, an operation ledger and idempotent local receipt application. It may be clearer for a single fixed job because it avoids graph/packet concepts. Its maintenance cost includes owning the same safety machinery; no measured cost advantage is established for either version.

Master's transaction callback accepts parameterized SQL. An application already using Prisma cannot simply commit the business write on its own connection and stage on a second connection. The app's adapter uses U; that is a genuine adoption boundary. No fresh neutral ORM comparison has established whether a public adapter is preferable to the supported store-owned path.

Error evidence: master distinguishes `INPUT_CONFLICT`, `TRANSACTION_SCOPE`, `TRANSACTION_WORK_PENDING`, `TRANSACTION_ABORTED` and domain statement refusal. These codes identify a violated boundary. Whether a new developer understands and fixes them from the guide is unknown. The raw U executor carries weaker lifetime enforcement and must not inherit claims made for the store-owned capability.

## Journey 3 — lose reply → explain hold → reconcile → resume

| Review step | Existing NodeDispatcher behavior / manual responsibility | Equivalent plain worker obligation |
| --- | --- | --- |
| Prepare/send | Store records operation and commits a single invocation permit before calling the provider callback. Application supplies exact request identity and validates the reply. | Persist a send permit and exact binding before the effect; do not equate a worker lease with permission to resend. |
| Lose reply/restart | `recoverExternalOperation` can mark expired intent uncertain; it does not send. Ordinary recovery must preserve the hold. | Persist ambiguity and fence replacement workers; use a retained operation ledger. |
| Explain | Authorized `queryRun` shows run/step stage and operation identity/revision. `getReconciliationTarget` supplies exact binding/hold metadata. Domain UI explains the business consequence. | Authorized state query plus operation/receipt lookup and structured reason. |
| Resolve | Authenticated actor submits a command key and expected revision. Provider adapter supplies attributable evidence. Inconclusive evidence retains a hold/review time; wrong binding, stale revision, wrong pin or unauthorized actor refuses. | Evidence lookup, authorization, compare-and-swap settlement and audited continuation. |
| Resume/apply | Matching evidence saves step outcome/audit and continuation. Application checks current shipment revision and applies a local receipt once. Historical A3 has exact run/step/operation correlation with no inspection sends. | Commit settlement/continuation atomically; apply local state with the same receipt/revision policy. |

The source review crosses progress query, target query, adapter/command, continuation and app apply. This is not a measured count of clicks or HTTP requests; hosts can combine display queries. Existing optional editor UI accepts a host endpoint, so another dashboard is not yet justified. The library cannot decide what provider evidence means or which user can resolve a shipment.

Master's successful/inconclusive path is enough for the neutral success-after-lost-reply job. U's attributable mismatch is a separate outcome that fails the old step; it is not a success shortcut. Missing or inconclusive evidence never justifies automatic replay.

## Journey 4 — change one rule → test → install the candidate

Change: reject delivery instructions above a chosen length. Both alternatives edit their domain validator/function and test accepted/rejected boundaries with the same fixtures. Use `runNode` for a real node wrapper and normal function tests for the plain subject. A pure unit pass does not establish durable restart or provider send count.

For NodeDispatcher, graph contract IDs/schema and executable binding digests must reflect the accepted rule/version; retained old runs need their old binding. Source-inspector mappings and exported hashes must be refreshed if used. The app must decide how new rules affect already admitted work. A plain worker also needs a version resolver if the same old-run compatibility is required; using only its latest function is not parity.

Install from identified artifacts into an isolated consumer; verify public imports, actual schema level and pinned resume. P supplies historical backup/restore and evidence-reconciliation procedures. The new candidate needs clean installation and its own restart/restore proof; customer upgrades are not required. A source-only rebuild is not the whole consumer boundary. Both approaches must account for effects since a recovery point and retain replay-fencing identities.

Specific risk: master durable schema is 010; U adds 011/012 while retaining the same manifest version. Master migration refuses a newer schema. Replacing an application package with master is not a safe rollback of the unpublished proof install. No install or upgrade was attempted here.

## Candidate composition comparison

Keep current fenced children as the baseline for zero/one/many shipment follow-ups. The app records the admitted child set and any required local receipts; no children can mean completion only if domain policy says so. One failed child preserves siblings' completed progress; stale generations cannot clear current debt. A restart reconstructs that same admitted set. Cancellation must preserve ambiguous external sends and cannot imply the provider effect was undone.

A possible runtime child-set completion abstraction would need a closed admission set, stable child identity, result/terminal policy, restart retention, generation/cancellation rules and an explicit effect owner. It would still leave shipment authorization and apply checks in the app. Fixed-port keyed joins do not supply that contract. Current routed external-operation guards remain intact. No second use case or safety advantage has been established, so this is deferred rather than promoted to a new API probe.

## At most three bounded probes — proposed, not run

### P1 — can a consumer adopt and explain one durable external operation on master?

Question: can an unfamiliar developer use public installed APIs and a short neutral recipe to stage, restart, diagnose a lost reply and resolve once, without library-private imports or assistance from the app spike?

Controlled inputs/effects: one shipment/revision, disposable PostgreSQL, fresh identified master tarballs made in an isolated source copy, loopback provider with retained request/evidence store. No production credentials or public endpoints. Cases include rollback, replay, normal reply, lost reply, absent/foreign evidence and exact success. The plain outbox worker uses identical rules and fixture scripts.

Expected observations: before commit, another connection sees neither write; rollback leaves neither; restart finds work from saved configuration; lifetime send count is one; inspection has zero sends; inconclusive/foreign evidence leaves it held; exact authorized evidence yields one local apply and inert replay. Record source areas, manual registrations, assistance, errors and actual times only if measured. Artifact/profile identity and provider counters are retained outside the killed worker.

Failure conditions: hidden runtime branch dependency, private import, duplicated effect owner, extra send, incorrect local apply, guessed evidence or participant unable to identify the safe next action. Cleanup: stop owned processes, close pools, drop only created databases, preserve receipt/source hashes, remove disposable fixtures after evidence retention. Decision: docs/example if existing APIs suffice; stop for a separately reviewed contract if a repeatable library-owned obstacle appears. The earlier detailed fixture is retained as [superseded D4 history](nodedispatcher-product-discovery-next-proposal.md); rescope it against the consolidated candidate only after SC12 acceptance.

### P2 — what does caller-owned staging safely promise?

Current disposition: incorporated into SC12 C01–C04/T1; it is no longer a separate app-before-consolidation probe.

Question: can U's executor seam be supported without implying transaction guarantees it cannot enforce?

Controlled inputs/effects: disposable neutral PostgreSQL business row, exact 14d245b source in isolation; one direct transaction executor and one optional ORM adapter. Test commit/rollback, identical/conflicting racing jobs, transaction disconnect, invalid workspace, caught errors, wrong isolation and executor use after callback exit/on another connection. No provider sends.

Expected result: legitimate same-transaction use preserves atomicity/dedupe; an enforcement/documentation matrix identifies which misuse is refused by the host adapter and which cannot be detected by the raw API. A wrong-connection negative control must demonstrate why atomicity cannot be assumed. Failure: unsafe use silently advertised as protected or adapter requires core ORM coupling. Cleanup: close clients/drop owned database; retain query/observer assertions without payloads or credentials. Decision: documentation-only limitation, scoped adapter capability proposal or no public seam; do not merge abandonment/mismatch as collateral work.

### P3 — does source mapping pay for its upkeep in another host?

Question: can a second neutral consumer maintain an honest source-backed view with acceptable manual work?

Controlled inputs/effects: temporary consumer with two typed nodes, one host-backed checkpoint, one unresolved dynamic call and actual business validator; explicit mappings and consumer-supplied React/build dependencies. No runtime, DB or provider effect. Use the delivered tool.

Expected result: real source/argument/schema links, unchanged generic ports displayed honestly, dynamic target unresolved, source changes refuse until regenerated. Record mapping fields and changed mapping locations; ask the developer to find a predicate. Failure: guessed enforced schema/observed calls, stale source accepted, mapping upkeep obscures the task or build relies on undocumented internals. Cleanup: stop loopback server, retain source/document hashes, remove temporary output only. Decision: keep checkout tool, improve recipe or propose separate tooling package; no core/runtime export change is assumed.
