# AD1-r1 — discover adoption of one durable obligation

## Local execution update — December 3, 2026

The user approved execution of AD1-IMP-r1. The [local execution journal](nodedispatcher-durable-adoption-execution.md) records the completed neutral consumer and matched TypeScript subject, 42 passing checks, final coverage interpretation, verified recovery archives, resource cleanup and preservation receipt. Code remains in `/private/tmp/nodedispatcher-ad1-ul1537as/source/fixtures/durable-adoption-consumer/`; primary runtime source is unchanged. Independent usability/value remains unverified. No commit, push or publication. The proposal text below preserves its planning-time authority and rationale; the journal owns current execution status.


December 3, 2026. **Discovery proposal ready for review; implementation not authorized.** User requested planning only, preservation of 2919 evidence and local work. The user selected **a small neutral consumer, after separate approval**. No consumer directory, application, worktree, dependency installation, build, database, provider or experiment is created/run by this plan.

Subsequent planning, December 3: the user requested a concrete implementation plan while keeping the app unstarted. [AD1-IMP-r1](nodedispatcher-durable-adoption-implementation-plan.md) now supplies the proposed consumer contracts, file/task boundaries, public terminal witness, exact acceptance cases and future command interfaces. It completes P1 planning; P2–P4 remain unexecuted. The discovery proposal below retains its original scope and learning rationale.

## Question and intended learning

Can an application developer adopt one durable obligation, diagnose a lost reply and make a safe change using the supported product and ordinary documentation? Where does NodeDispatcher reduce work or clarify recovery, and where does it add integration/operating cost compared with an equally safe TypeScript worker?

The proposed audience is an application team adding one obligation incrementally. This is a learning choice, not a permanent audience restriction or a commitment to a durable-only product. Core in-memory flows, visual tooling and broader composition remain open. A valid result is a better recipe, one separately reviewed product gap, narrower positioning, or no further investment. One trial cannot establish market demand or production readiness.

## Baseline and evidence

Source inspected at master `04c340d961ec8042b1fe4ff7d723ae6deb79377c`: PR #74 merged the schema-12/Next improvements; PR #75 merged post-merge documentation. Core is 1.0.0, durable is `1.0.0-next.1` / schema 012, Next fixture is 16.4.6. These are source/package identities, not npm publication claims. Record the exact revision/lock/tool/artifact/schema/pin again before any future experiment.

Inputs: [findings F02–F07/F11–F13](nodedispatcher-product-discovery-findings.md), [journeys and P1](nodedispatcher-product-discovery-journeys.md), accepted [SC12-r1](nodedispatcher-schema12-consolidation-plan.md), its [receipt](nodedispatcher-schema12-consolidation-execution.md), [durable guide](../../packages/durable/README.md), [operations runbook](../runbooks/operate-durable-host.md), and public source `postgres/index.ts`, `query/progress-model.ts`, `query/progress.ts`, `postgres/reconciliation-target.ts`, `reconciliation/model.ts` under `packages/durable/src/`.

Older findings/journeys describe their original schema-010/unpublished baselines; those availability gaps are not assumed still open. Consolidation proof establishes functionality, not independent adoption/usability. Reuse it for unchanged library guards/restore behavior; this exercise owns new consumer integration and learning evidence.

## Proposed neutral consumer — one business story

A small shipment record has a workspace, ID, business revision and delivery instruction. One authorized command updates the instruction and durably records the obligation to synchronize **that exact revision** to a controlled provider. A separate host processes it after the request process exits. An operator can explain an uncertain result and reconcile it from exact evidence. The consumer records local confirmation once, without overwriting a newer shipment revision.

Shipment is a proposed neutral vocabulary, not a commitment to a logistics product or real carrier API. Use synthetic values only. Keep the future subject CLI-first with JSON/status output: one obligation type, one external effect per job, at most a few linear typed steps, two records only where needed to demonstrate independent progress. No website, Next integration, dashboard, new editor, child orchestration, routed external sends, source-inspector packaging, mandatory ORM or generic job platform.

Use the consolidated public packages. No private test-fixture/deep-dist imports, frozen 2919 proof package, hidden reference-branch dependency or runtime/schema/API changes. Consumer code and disposable infrastructure would be created only after separate execution approval, outside the original application and primary preserved build outputs.

## Ownership and observable flow

| Boundary | Sole owner / required handoff |
| --- | --- |
| Admission | Consumer authenticates the synthetic actor, checks workspace/business revision, retains a stable job ID and original packet envelope/pin, and commits business change + app obligation locator + durable stage in one PostgreSQL transaction. Identical replay does not repeat the business update. A newly allocated packet with the same job ID is not automatically an identical submission. |
| Transaction adapter | Prefer documented `withDurableTransaction` for the neutral SQL consumer. If a later question specifically requires caller-owned integration, freeze/use `stageInTransaction` on the same active Read Committed connection, await every call and abort on error. Do not imply that its raw callback enforces lifetime/isolation. No ORM adapter is required in the first trial. |
| Restart/job discovery | Consumer persists and scans its own small obligation catalog for saved run/job/pin references. The current worker API operates on a supplied run; there is no assumed public global run-discovery API. Do not resubmit the business action to recover a job. |
| Execution and send | One allowlisted consumer effect host resolves the recorded profile, initializes/claims the step, prepares/invokes the external operation and handles its result through public APIs. It is the only caller of the provider send callback. Request handlers, inspection and reconciliation adapters never send. Use the existing compiler/runtime, with no second NodeDispatcher executor. |
| Provider evidence | A separate loopback provider fixture persists acceptance/readback independently of the worker and exposes an explicit acceptance barrier. It attests the complete operation binding; its evidence adapter is read-only. This demonstrates a controlled capability, not a guarantee that an arbitrary provider offers reliable lookup. |
| Diagnosis/settlement | Consumer binds actor authorization and uses `queryRun`, `getReconciliationTarget`, `recoverExternalOperation` and `reconcileExternalOperation` with actual operation/step IDs, command key, expected revision and exact pinned adapter policy. Missing/foreign/inconclusive evidence cannot authorize a resend. |
| Local confirmation | Consumer owns the final transaction: unique confirmation receipt + current-business-revision check + confirmation marker. For this story, confirmation needs the retained request revision/identity and public successful terminal state, not arbitrary provider output. Bind the witness to the saved run/pin/step/operation. If the shipment has advanced, record the old obligation as obsolete without changing the newer revision. |
| Retry after confirmation interruption | A committed confirmation receipt is returned on replay without another write. Duplicate reconciliation may refuse with `ALREADY_RESOLVED`; do not assume it returns the old receipt. Re-read the public terminal state and the app-owned receipt. `queryRun` exposes safe metadata, not outcome IDs/result payloads; no invented result-fetch API or private runtime SQL is allowed in consumer production code. |

Proposed consumer-owned data: shipment row, obligation locator/original request envelope and confirmation receipt keyed by stable job/business revision, with run/step/operation identities bound to it. Exact field names/schema and the public terminal-witness checks must be frozen in the later consumer implementation plan before coding. If that handoff cannot be expressed with existing public APIs, report a bounded gap; do not hide private-table access in the example or add an API to force success.

## Fair comparison

Use one neutral workspace/domain/provider fixture with **two alternate subjects**, not two application products: the NodeDispatcher adapter and a small ordinary-TypeScript PostgreSQL outbox/worker/operation-ledger subject. Both meet the same admission, identity, lease, effect fencing, evidence, authorization, versioning and confirmation requirements, with separate database/provider namespaces and equivalent starting data. Both may use the same validators and structured logs.

A bare function/send or auto-retrying queue is not an equivalent durable baseline. Do not strip diagnosis from the plain subject to manufacture a graph advantage. Attribute shared business/provider-fixture work separately from library glue, registrations/pins, worker hosting, recovery code and test/operating effort. If implementing a fair comparator becomes a substantial second project, stop at a documented comparison gap; do not compare against an intentionally unsafe shortcut.

## Minimum consumer proof, after approval

Expected counts distinguish business admission, HTTP send attempts, persisted provider acceptances and local confirmations. Derive assertions independently of production conditionals. Use explicit barriers/process acknowledgments and separate DB observers; do not use sleeps to arrange the crash.

| ID | Controlled condition / order | Expected outcome and forbidden effects |
| --- | --- | --- |
| A01 · install and identify | Fresh isolated installed consumer, public imports, explicit migrate; persist exact source/artifact/lock/profile pins | Actual durable next.1 / schema 012 and declared compatible core. No use of preserved app install, private helpers or implicit schema setup. |
| A02 · admit atomically | Observer reads while admission transaction is open; then commit. Separately throw/stale revision, identical replay and conflicting input | Before commit nothing visible; after commit one business admission, one app locator and one run. Rollback leaves none. Identical replay adds nothing; conflict refuses. Admission sends zero requests. |
| A03 · recover from saved intent | End request process after commit and before worker starts; start a fresh host using only saved catalog/config/bindings | Finds the same obligation/run without action resubmission. Missing/changed binding refuses before effects. Normal completion sends/accepts/confirms once. |
| A04 · accepted request, lost reply | Provider commits acceptance and signals barrier; kill worker before success is recorded; restart. Stage a second independent record of the same obligation type | Original job stays uncertain with one lifetime send attempt and one acceptance. Restart sends zero extra times; unrelated record can progress. Provider evidence survives the killed worker. |
| A05 · inspect and refuse unsafe recovery | Inspect/read/restart; test unauthorized actor, stale command, foreign binding and inconclusive ABSENT/PENDING/UNAVAILABLE evidence | Progress/target inspection is read-only and sends zero requests. Recovery may persist uncertainty; refused reconciliation may append an audit. Protected states cannot advance through unauthorized/stale/foreign evidence; inconclusive evidence retains the hold. Correct diagnosis identifies what is known, unknown and safe next. |
| A06 · exact settlement and interrupted confirmation | Supply exact authorized success; interrupt after durable settlement but before app confirmation, then after confirmation commit before acknowledgment; replay both commands | One committed successful outcome and one app confirmation; any declared successor is created once, with no undeclared continuation. Recover through public terminal metadata + app receipt, not action resubmission or an imagined duplicate-resolution receipt. No additional provider send or domain update. |
| A07 · newer business revision | Advance shipment revision before the old result can be locally confirmed | Old receipt/obligation cannot overwrite newer data. Record obsolete disposition; retain provider history. No claim that cancellation undoes an external effect. |
| A08 · change one rule/pin | Change one instruction-validation rule and its executable binding; keep one already-admitted old-pin job and one new attempt | New input follows the new rule; old work resumes only with its old approved binding. Missing/mismatched binding refuses before sends. Record touched files, tests, registration/pin updates and explanation effort. |

Use the same A02–A08 observable requirements for both subjects. Application test observers may inspect their own tables and the controlled provider counters; production consumer code stays on public library APIs. A passing helper/unit test is not a DB/process/effect proof.

Do not rerun all SC12 conditions or backup/restore just to increase test count. Reuse unchanged source/packed/restore receipts by exact identity. If this consumer changes restore scope, capture that delta separately. Two optional later probes can investigate safe prepared supersession and attributable mismatch using the now-supported APIs, only if an observed adoption question justifies them; they are not prerequisites for the minimum lost-reply trial or authority to expand the runtime.

## Learning protocol and scorecard

Record facts with source/proof pointers, not inferred speed from lines of code. Proposed session tasks: adopt the recipe from public guidance, make the first successful change, diagnose the scripted lost reply, explain the safe next action, reconcile/confirm, and change one validation rule.

| Measure | Evidence to retain |
| --- | --- |
| First usable integration | Actual active time to first committed obligation and confirmed result; environment/install wait recorded separately; mark author-assisted versus independent. |
| Assembly/operating work | Files/concepts/public APIs, app-owned catalog/authorization/confirmation glue, registrations/pins and repeatable setup/worker/recovery commands. Count shared domain work separately. |
| Diagnosis | Correct identification of run/step/operation/revision and why work is held; steps/queries/docs consulted, incorrect unsafe actions proposed and assistance needed. |
| Changeability | Actual rule-change/test/pin/mapping edits and whether pending old work remains explainable. No source-inspector/UI requirement is added to measure it. |
| Safety | A01–A08 assertions and exact forbidden-effect counts, failure outputs and restored final-source identity. A single extra ambiguous send or stale apply invalidates acceptance. |
| Comparative value | Same successful tasks and recovery requirements for both subjects; concrete benefit/cost observations and unresolved differences. No general performance/market claim. |

Prefer an independent developer unfamiliar with this implementation; provide the same task brief, data and allowed assistance. Record prior familiarity and task order. One participant is directional evidence with learning/order bias, not a causal study. If no participant is available, finish the engineering assessment and explicitly leave independent usability/value **unverified**. The author completing the consumer is not an independent adoption test. Do not create a duplicate full comparison framework solely to generate metrics.

## Proposed phases and release boundaries

| Phase | Deliverable / completion | Current authority |
| --- | --- | --- |
| P0 · plan | This AD1-r1 proposal, neutral-consumer selection, source-backed interfaces and preservation boundary | Planning only; performed now |
| P1 · freeze the consumer experiment | Concrete consumer-owned field/error/confirmation contract, public restart/terminal witnesses, matched baseline scope, A01–A08 test names/assertions, measured task brief, exact future paths/commands and effect/resource owners | Planning completed in AD1-IMP-r1; proposed contracts ready for review, implementation still requires separate approval |
| P2 · build one isolated subject workspace | Shared synthetic domain/provider plus the two bounded alternate subjects, installed public packages and reproducible local setup. Keep library production source unchanged | Not authorized now |
| P3 · prove safety | Actual installed DB/process/counter evidence for A01–A08; retained source/artifact identity, errors and cleanup receipt | Not authorized now; precedes any usability acceptance |
| P4 · guided learning and decision | Short observations/assistance scorecard, parity limitations, ranked findings and one recommendation | Not run; independent participant availability remains open |

This discovery proposal is not a numbered slice or frozen new library contract. AD1-IMP-r1 supplies the subsequent bounded files/commands and proof ownership; uncreated consumer commands are not presented as already runnable. Existing upstream scripts in package.json remain the source of truth for library checks. No speculative API, schema migration, runtime dependency, generic host abstraction, live provider integration, package publication or app rollout is released by these phases.

## Decision and stopping rules

- **Keep/improve recipe:** A01–A08 pass and observed friction is explained by guidance/example assembly; recommend the smallest supported recipe and retain contrary observations.
- **Investigate one product gap:** a repeatable public-boundary obstruction prevents the same bounded task or creates costly recurring glue. Produce one separately reviewed proposal with actual failing integration evidence; do not patch the runtime during discovery.
- **Narrow/stop:** the fair plain worker is clearer at equivalent safety and the graph adds no useful diagnosis/change benefit, or participant evidence is insufficient. Record that outcome without expanding scope until NodeDispatcher appears to win.
- Stop a dependent phase for an extra send/stale write, required private import, missing public recovery witness, untruthful/ambiguous provider evidence, needed routed effect/child orchestration, unsupported comparator parity or undocumented app responsibility. Preserve the failure; do not weaken the oracle or add unsupported functionality.

## Preservation and checks

The original 2919 application at `/Users/william.brinkert/Desktop/code/realberry/marketing-website-spike-durable-preferred-phone`, its reference branch, installed package, local assets and evidence remain read-only historical sources. Do not reopen its acceptance work, rebuild/replace its proof packs or use its databases/services for this exercise. Preserve all current NodeDispatcher archives, the raw-history supplement/catalog, checkpoint/merge receipts, ignored distributions and unrelated local notes. Previously retired temporary paths are not reusable live prerequisites.

A future approved experiment must build/pack only in its own isolated source copy, use synthetic PostgreSQL/provider resources with explicit ownership, retain hashes/logs/counters before removal, stop only owned processes, close pools and drop only owned disposable databases. Existing primary outputs and original app state stay untouched. No customer upgrade/downgrade or old-API support project is added for an unreleased product.

For this planning change only: `node scripts/check-agent-guidance.mjs`, `git diff --check`, new-document whitespace/link checks and preservation hashes. Do not build/install, run runtime/DB/browser suites, create a consumer/worktree or start services. No runtime or human-session pass is claimed. Local planning receipt: `coverage/nodedispatcher-adoption-discovery-planning-20261203.json`.
