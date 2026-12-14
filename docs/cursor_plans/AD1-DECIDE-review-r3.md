# ED1-r3 and structured adoption review

Review RVR3, December 5, 2026. **Report complete: four P1 gaps and one P2 gap; affected design needs amendment before implementation.** This is report-only. ED1-r3, AF1-r1, AI1-r1 and all earlier revisions remain unchanged. No implementation or production verification is claimed.

## Scope, evidence and freshness

Reviewed together: [ED1-r3 execution](nodedispatcher-durable-demo-execution-contract-r3.md), [view/actions](nodedispatcher-durable-demo-view-protocol-r3.md), [task/proof plan](AD1-DECIDE-plan-r3.md), [amendment record](AD1-DECIDE-r3-amendment.md), [AF1 structured adoption](nodedispatcher-adoption-framework-r1.md) and [AI1 shared instructions](nodedispatcher-adoption-instructions-r1.md). The L1–L10 → R1–R10 → C01–C26 ledger is the existing requirement/proof source. The current request authorizes review, not a new runtime release or automatic contract amendment.

HEAD remains `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; current code is schema12/durable next.1, while schema13/profile-v2/next.2 remain proposed. Relevant current source was independently read, including transaction operation tracking, worker exception handling, profile preparation, GraphSpec shape, operation preparation and outcome commits. The six Notion documents and owning planning/native/first-path/docs tasks were fetched live; source SHA properties match the local inputs. This is local/Notion planning, not Jira work; no Jira requirement discovery or Figma review is claimed.

Evidence root: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-r3-review-mj6j797s`. It retains 15 r1/r2/r3/framework input copies/hashes, 504 source/test/config/example hashes, original checkout/Git inventory, five static counterexamples, source excerpts, Notion records and verification receipt. All earlier evidence roots, archives, 2919 material, kits and frozen sessions are untouched. The review does not provision or reuse any database/provider fixture.

## Findings

| ID | Severity | Requirement / current proof rows | Owning work |
| --- | --- | --- | --- |
| ER12 | P1 | R5/R7; C16/C23/C24 | UX-NATIVE-EFFECT T3; F02-UX T6 integration; T8 |
| ER13 | P1 | R3/R4/R5/R9; C05/C09/C17 | UX-NATIVE-EFFECT T3; UX-RECOVERY T8 |
| ER14 | P1 | R2/R10; C17/C26 | UX-FIRST-PATH T4; UX-BRANCHES T5; T7/T8 |
| ER15 | P1 | R9/R10; C04/C26 | UX-FIRST-PATH T4 passive-index producer; T1 validator consumer; T5/T7/T8 |
| ER16 | P2 | R8/R10; C26, preserving C07–C19 runtime proofs | UX-FIRST-PATH T4; DOC-HUMAN-AGENT T7; T8 |

### ER12 — Savepoint isolation relies on an operation-exclusion guard that does not exist yet

ED1-r3 **Returned refusal rollback protocol** says to serialize commands and says concurrent/unawaited transaction work is already refused by the existing owner. The first part is a required design constraint; the preservation claim about current source is incorrect, and the condition ledger does not prove the new exclusion boundary.

In [`withDurableTransaction` / `operation`](../../packages/durable/src/postgres/index.ts), each call starts a promise and enters a pending set. The callback-end checks reject remaining pending work or rejected operations. They do not reject two operations which overlap and both finish before the callback returns. `await Promise.all([...])` can leave pending empty and failed false. PostgreSQL serializing individual statements on one connection would not serialize each complete multi-statement command/savepoint body.

**Conditional failure trace if the executor reuses that owner without an explicit new guard:** command A establishes savepoint A; B establishes B, writes, releases B and returns applied; A returns a late logical refusal and rolls back to A; B's writes are also undone. After awaiting both results the host could record B's completed receipt. Released child-savepoint writes remain inside their enclosing savepoint and can be rolled back with it. See PostgreSQL's [RELEASE SAVEPOINT](https://www.postgresql.org/docs/18/sql-release-savepoint.html) and [ROLLBACK TO SAVEPOINT](https://www.postgresql.org/docs/18/sql-rollback-to.html) semantics. This is a source/contract counterexample, not a run against nonexistent v2 commands, and not a claim that overlap satisfies r3's intended serialization rule.

**Smallest amendment:** replace the incorrect existing-owner assumption with an explicit T3 transaction-operation exclusion contract. Define rejection/outer-transaction status before overlapping command SQL can start; cover public tx.query/stage interaction with an active native command, not just two command methods. Require complete command bodies to be nonoverlapping on the same client. Preserve or explicitly distinguish existing v1 query behavior. Also constrain sequential multi-command composition to the documented lock prefixes; do not silently allow a second command to acquire the signal advisory prefix after earlier run/resource locks.

**Proof:** extend C23/C24 with two awaited overlapping commands and with a host query attempted during a paused command. Assert the documented refusal/abort happens before another savepoint/body starts and no accepted result can outlive rolled-back native writes. Include a native-before-host receipt composition assertion after a late refusal. T6 keeps its one-command host path. The existing two-session same-key race proves a different boundary; it does not discharge same-client exclusion.

### ER13 — Deterministic pre-permit validation failures have no defined durable outcome

ED1-r3 **Reusable effect-order declaration** specifies INPUT_CONFLICT for accepted-packet identity mismatch and INVALID_EXTERNAL_OPERATION when adapter.request changes a library-derived identity. Both refuse before an operation/permit. **Store and worker interfaces** forbids ordinary commitStep/commitRoutingStep for external class; finalize requires an already successful operation, and reconciliation requires an operation/evidence. No guarded owner is specified to record the external step's permanent pre-permit failure and release its order position.

Current [`startStepWorker.execute`](../../packages/durable/src/workers/index.ts) reports escaped exceptions through onError; it does not automatically persist a failed outcome from that catch. Pure failure commits occur on a separate explicit computed-result path. The proposed external worker cannot borrow that pure commit path because r3 deliberately closes it.

**Reachable setup:** a supported SDK graph maps a valid saved root to a schema-valid external packet whose selected requestId differs; preparation detects the relation as C17 already requires. The plan establishes zero sends but does not choose failed versus retry-held, saved failure code, release timing or the native writer. An implementation could spend the remaining claims and hold until deadline; another could terminate immediately. Both can satisfy the current C17 no-operation/no-permit assertions. This is an incomplete outcome contract, not an established unsafe send or an infinite hold under the demo's finite deadline.

**Smallest amendment:** give T3 one guarded native pre-permit failure transition, shared by worker/store paths, with exact step/run/outcome/error and order-release semantics. Deterministic invalid saved input/adapter mapping should record a bounded failure and close never-permitted work atomically; stale epoch or any possible permit must not use it. Keep order-blocked work and missing exact code distinct: eligibility waiting spends no claim and unavailable code needs restoration, not a fabricated business failure. State whether the transition is internal to guarded preparation or a fixed store method; executors must not invent a pure-commit bypass.

**Proof:** extend C17 through the actual external worker, not only a direct method rejection. Assert the chosen retained failure/step/run state, released position, absent or safely abandoned never-permitted operation, zero permits/calls and later-resource progress. Contrast stale epoch, possible permit, unavailable pin and temporary store failure. C09's generic terminal-release rule does not create the missing terminal event itself.

### ER14 — Allowed rule-file parameters contradict the frozen equipment policies

AF1 **Business rules without a second language** permits automaticUnitsMax1–10 and any nonempty subset of the two SKUs as deniedSkus. It does not constrain those values by policyId. ED1-r3 **Graph and domain confirmation** fixes policy-v1 units2 automatic/units3 review, policy-v2 units1 automatic/units2 review, and restricted SKU always denied. SavedRequest accepts only policy-v1/policy-v2. A new digest records a change but does not reconcile these meanings.

**Concrete counterexamples:** keep policyId policy-v1 but set automaticUnitsMax3, which satisfies AF1's stated parameter range. Units3 should be automatic under that parameter but review under ED1. Set deniedSkus to only starter-kit, also an allowed subset: it conflicts with restricted-kit always failing policy. The provider file's independent policyVersion is not explicitly required to equal the selected rule policy and retained root policy. The adapter validates accepted route against saved policy, so this disagreement can reach the effect boundary as well as produce a misleading alignment report.

**Smallest amendment:** freeze cross-file compatibility rules linking rule-set/policyId/parameters, provider.policyVersion, selected server binding and root policyVersion. Preserve the two named equipment presets with their exact parameters, or explicitly replace those fixed scenario semantics and proofs with a chosen configurable-policy contract. Recommend preserving the presets for this demo and reporting other policy configurations as unsupported until a separately declared policy/schema exists; this does not restrict future applications to equipment's vocabulary. Do not silently ignore file values or relabel policy-v1's meaning.

**Proof:** extend C26 with individually well-shaped but inconsistent policy/rule/provider documents. Require a named offline alignment refusal and zero staging/effects; valid v1/v2 presets must still produce their exact C17/C26 thresholds and preserve admitted old bindings. Distinguish parameter-schema validation from cross-file semantic compatibility. The current golden key/type/JSON-parse probes do not check this relation.

### ER15 — The passive registry and rule-to-graph mapping handoff is not specified

AF1 says offline validation receives passive registry descriptors, resolves rule-set/adapter/contracts, and emits an explicit rule→component/node→scenario report without importing executable adapters. ED1-r3's passive validateRoutedProfileDefinition requires a Catalog and complete DurableTaskAdapter declarations. The bundle supplies a GraphSpec, ruleSetId and provider/adapter/contract IDs; it does not supply the trusted implementation/contract/binding descriptors, operator declarations or rule→component mapping needed to construct those arguments.

Current [`DurableProfileOptions`](../../packages/durable/src/profile/index.ts) uses a live Registry, separate identity bindings and adapter declarations. The existing [`GraphSpec` grammar](../../src/model/graph/structure.ts) rejects arbitrary rule-mapping keys. There is no defined passive descriptor-index format, production source, trusted loading path or rule/node mapping relation in AF1. “Registry descriptor names rules and schemas” names a responsibility, but leaves its shared representation and producer/consumer binding to the executor.

**Consequence:** T4 could evaluate/import the server registry to manufacture metadata, contradicting offline isolation, or invent a parallel static descriptor map that drifts from the runtime. It could also report rule coverage merely because a rule ID appears in scenarios while the graph never references its check component. A matching name alone is not graph alignment.

**Smallest amendment:** specify one versioned passive descriptor-index contract with a named trusted producer and offline/runtime consumers. Include rule-set parameter schema and digest, stable rule IDs and their component/node relationship, provider/adapter/contract/implementation bindings, scenario schemas/fixture resolution and the complete data needed by the passive validator. Use the same definitions/build provenance as trusted runtime preparation, with explicit freshness/digest parity and missing/mismatched-index refusal. Do not add a second registry interpreter, arbitrary module path or agent-generated authority. T4 owns this bounded handoff; T1 consumes passive graph/profile data, and T7 documents it.

**Proof:** extend C26 with a rule listed in scenarios but absent from the graph, a component mapped to the wrong rule, a stale descriptor index and a mismatched adapter/contract digest. Offline validation must reject with zero factory/SQL/HTTP calls; valid data must bind to the same definitions used by the real T4/T5 runtime. All are future assertions; no missing existing loader is being counted as a regression.

### ER16 — Scenario schema cannot express all expectations prescribed by the shared instructions

AI1 **Fill the structured files** asks for input/decision sequences, ordering and forbidden effects. AF1's exact case shape is `{id,ruleIds,procedure,inputs,expected}`; inputs resolve a named fixture and unknown fixture IDs refuse, but there is no separate fixture ID or explicit id→fixture resolution contract. Equipment's exact expected shape contains only businessOutcome, total providerRequests/providerEffects and confirmedRevision. It cannot structurally express per-resource/revision order or forbidden effects; those are relegated to unvalidated procedure text.

**Consequence:** a human can follow the prescribed workflow and need an unknown-key field to record a fixture or ordering expectation. Two traces with effects2→3 and3→2 have equal total request/effect counts and final revision. The existing native C07 ordering test remains valid, but a structured adoption scenario cannot state the difference under the promised schema.

**Smallest amendment:** distinguish user case identity from registered fixture identity and define bounded, typed expected observations for the relevant fixture, including effect order and forbidden effects. Keep procedure prose descriptive and executable actions in hand-authored trusted fixtures; this needs no general action language or scenario interpreter. Align the complete starter example, AF1, AI1 and C26 so a user can fill the files without inventing schema fields.

**Proof:** T4 rejects unknown fixture references/expectation fields and preserves distinct order expectations; T7 follows a complete bundle with the shared human/agent instructions. T8 asserts the real per-revision provider trace, beyond aggregate counts. This is a P2 schema/usability gap, not evidence that existing C07/C08 runtime acceptance would permit reverse order.

## What is sound and what remains unproved

The direction remains coherent: unchanged GraphSpec plus pinned durable order declarations; library-derived bounded keys; admission-time registration; shared cross-run resource gates; one permit distinct from pre-permit lease claims; explicit terminal operation/position transitions; and one structured bundle/common instruction path. AF1 correctly prevents data files from importing adapters, supplying credentials, granting runtime authority or implementing another scheduler.

ER09's basic rollback protocol and ER10's paired lifecycle/monotonic-success release are now explicitly specified. No new contradiction was established in the central never-permitted versus possible-permit distinction, saved-result finalization or ER10 mixed-profile transition. ER12 concerns enforcement/proof of same-client isolation; ER13 concerns how a new pre-permit refusal reaches that lifecycle. They do not erase the r3 improvements. Provider honesty, domain identity meaning, arbitrary JavaScript purity and independent human usability remain explicit limits.

| Boundary / sibling | Disposition |
| --- | --- |
| Existing caller-owned transaction query/stage and operation tracker | Source verified; existing overlap assumption incorrect (ER12); preserve or explicitly amend v1 behavior |
| Pool-owned v1 signal/cancel/reconcile | Preserve authorization, refusal-audit policy and outer rollback; share mutation owners without inheriting a new overlap assumption |
| Existing pure worker outcome commits | Preserve; they do not authorize external-class failure commits (ER13) |
| v1 prepare/invoke/recovery and shared operations | Preserve exact-key legacy semantics; ER10's planned mixed-profile fences/atomic release remain required |
| Proposed v2 stage/prepare/permit/finalize/terminal writers | Keep one retained identity/lifecycle owner; add bounded pre-permit failure disposition, not a pure-commit escape |
| Bundle loader/passive index and live host registry | Missing handoff parity is ER14/ER15; compiler success and a new digest do not establish policy equivalence |
| UI/host receipts and existing fixture/editor views | Host integration remains T6; preserve existing DTO freshness and fixture modes; no UI changes in this review |

## Readiness, proof and next step

| Gate | Verdict / affected scope |
| --- | --- |
| G1 interfaces | GAP: pre-permit failure disposition, compatible rule-policy binding and passive-index/scenario representations |
| G2 ownership | Existing library/host/provider split preserved; T3 transaction exclusion and native failure owner, T4 descriptor producer/handoff need explicit contracts |
| G3 conditions | GAP: same-client overlap, retained pre-permit outcome and cross-file/index/schema negatives must extend existing C rows |
| G4 recovery | Basic rollback/paired release sound as design; overlap isolation and pre-permit failure-to-terminal path incomplete |
| G5 bounded tasks | T3/T4/T5 need bounded amendments; T6/T7/T8 consume their reviewed results; no second app/framework/scheduler |
| G6 commands/measurement | Existing package commands/coverage owners and T0 baseline plan remain applicable; no runtime gate or coverage waiver in this review |
| G7 integrated acceptance | T8 remains owner; require actual bundle→graph→provider trace and native/host receipt parity, not only schema/aggregate-count success |

Affected design status: **needs-amendment / blocked-on-decision**, not approved-for-execution. This report does not rewrite the preserved artifacts' original ready-for-review labels or revoke an execution approval; no implementation task had been released. T0 and unaffected declaration/lifecycle design remain independently useful, but this request authorizes no execution. Keep the single C01–C26 ledger and existing Notion tasks; do not create duplicate proof matrices or new tickets solely for each finding.

Checks performed: current source and document reconstruction, failure/interleaving traces, human/agent instruction walkthrough, six live Notion source checks, static policy/schema counterexamples, local links/whitespace and input/source preservation. Prior type/key/JSON probes remain evidence for their unchanged inputs, not proof of the gaps above. No future runtime, loader or PostgreSQL concurrency test was simulated as production proof; no database, provider, worker, browser, migration, build or coverage command was run.

Recommended next step: documentation-only ED1-r4 with AF1-r2/AI1-r2, preserving all prior revisions, to resolve ER12–ER16 together and update execution/view/action/task/proof ownership in the repo and Notion. Retain reusable graph enforcement and the opinionated data/instruction approach; narrow the missing boundaries before implementation.
