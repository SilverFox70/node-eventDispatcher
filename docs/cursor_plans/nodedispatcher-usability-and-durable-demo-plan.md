# Product usability and durable graph demo — direction and planning

User direction, December 4, 2026: make NodeDispatcher better and more usable; upgrade visual graph functions and documentation for both people and agents; provide a solid, complex durable obligation graph example/demo in the repository with multiple paths. The user explicitly requested that the existing Notion roadmap capture this direction.

This is the next product investment, following the two completed AI adoption exercises. It is broader than the participant-onboarding refinement. The direction is accepted; the detailed design, domain, module allowlist and implementation contract remain to be established. No numbered slice is assigned and no demo or visual upgrade is claimed implemented. Keep work local; no package publication, push or external application deployment is authorized. Updating the existing Notion roadmap is explicitly authorized.

Current planning update: UX-SCENARIO is complete with the [selected synthetic equipment-request scenario](nodedispatcher-durable-demo-scenario.md). Eight named business recipes and the E01–E13 control/observation matrix now define the journey. The domain is selected for planning; architecture, APIs/schema, visual design and implementation remain unresolved/unstarted. UX-BOUNDARIES and UX-VISUAL-AUDIT are Ready for their scoped work. Earlier future-tense scenario/readiness statements below retain planning history.

Latest update: UX-BOUNDARIES is now complete as a [native graph recommendation and semantic safety handoff](nodedispatcher-durable-demo-boundary-recommendation.md). The proposed target is one persisted graph with an explicit external node, subject to bounded capability proof and final API/schema/lock-order contract adoption. New worker classification and admission-time resource ordering are mandatory gaps, not current guarantees. The [visual audit](nodedispatcher-durable-demo-visual-audit.md) is now complete as source/browser investigation. AD1-DECIDE is next: finalize execution and view/action contracts, module scope and proof plan. No runtime implementation has started.

Current contract update: AD1-DECIDE has finalized [ED1-r1 and its bounded proof/task plan](AD1-DECIDE-plan.md) for review, including [native execution](nodedispatcher-durable-demo-execution-contract.md) and [view/actions](nodedispatcher-durable-demo-view-protocol.md). UX-ENVIRONMENT is the next scoped task; new UX-NATIVE-EFFECT must prove the library amendment before UX-FIRST-PATH relies on it. Earlier unresolved/readiness paragraphs retain history. No implementation release or API adoption is implied.

## Evidence and starting point

Both supplied recipes passed 27 acceptance tests and retained uncertainty safely; see the [AI adoption journal](nodedispatcher-agent-adoption-handoff.md). This proves scaffolded local agent feasibility, not comparative advantage or independent human usability. The plain durable engine was supplied. The [participant guide](../runbooks/one-obligation-adoption.md) addresses observed onboarding friction but does not cover this whole product direction.

Existing graph inspection, editor, artifact and durable-progress capabilities should be improved and connected where useful. Start with the [visual roadmap](../architecture/roadmap.md), [Next guide](../nextjs.md), [inspection](../architecture/inspection.md), [execution inspection](../architecture/execution-inspection.md), [durable package](../../packages/durable/README.md) and [current approval example](../../examples/durable/README.md). Preserve delivered behavior and its evidence; avoid creating a competing runtime or unrelated demo shell.

## Workstreams and proposed completion conditions

### Visual graphs — extend the existing F02-UX work

User outcome: a person can understand a substantial workflow, follow an actual run, locate a hold/failure and inspect the relevant node without reconstructing everything from logs.

Inventory the graph editor, live inspector and durable inspector against a common journey: open → understand → run → inspect → recover. Retain distinctions between editing a definition, observing live transfer and viewing persisted durable state. Select concrete improvements after reviewing the existing screens and source; do not assume every surface needs replacement.

Proposed acceptance: the demo graph remains navigable with readable branch/join/wait relationships; selected-node details and pinned identity are available; waiting/uncertain/failed/completed states and connection problems are distinguishable; fresh snapshots after reconnect match persisted state; keyboard and narrow-screen paths are usable. Controls remain separately authorized server commands. Display observed evidence and explicit unknowns, rather than inferring completion from a picture. Detailed layout and API changes are design decisions still to make.

### Human and agent documentation

User outcome: readers can get a first success, understand the workflow and safely change or operate it through a suitable path.

Provide a human quickstart/walkthrough and a concise agent entry point with navigable public APIs, exact commands, editable boundaries, expected outcomes, testing and recovery guidance. Share one contract/reference rather than maintaining contradictory instructions. Include a conceptual guide, source-to-graph map, how to add/change a node or rule, and how to diagnose/reconcile a stalled obligation. Keep pure graph use available independently of PostgreSQL durability.

Proposed acceptance: a fresh checkout has documented prerequisites and a reproducible first run; copied commands are verified on owned fixtures; the agent path names source and tests without historical-solution searches; units, graph tests and live acceptance have clear proof scope; examples link to actual repo files/public exports. Recovery/restart/shutdown instructions retain exact identities and distinguish retry-safe work from uncertain external effects. Documentation must follow the implemented demo; writing instructions alone does not complete this workstream.

### A substantial durable graph example/demo in the repository

User outcome: one coherent, inspectable example demonstrates why a durable graph is useful beyond a one-node obligation or canned progress snapshot.

Choose a neutral scenario during design. Suggested shape, not a selected domain: admit a business request atomically; evaluate independent branches in parallel; join their results; route to ordinary, review-required and rejected outcomes; persist an authorized review wait where needed; perform controlled external work; confirm the intended revision. Use multiple named inputs/scenarios so different paths can be exercised. Keep graph definition, node handlers, host policy and provider adapter easy to locate.

Proposed acceptance:

- The repository contains runnable source, fixtures, commands and a walkthrough, accessible from the existing example/demo entry points.
- A real persisted graph has meaningful branching, join and wait/resume behavior; its visual view reflects actual topology and retained execution.
- The application includes a genuine durable business obligation and a controlled local provider, with atomic admission, exact saved binding and safe uncertainty/reconciliation. Normal, alternate/rejected, approval, restart and uncertain-provider scenarios have independent observable assertions.
- Worker restart resumes retained work without duplicating accepted effects. Unrelated jobs can progress while one is held. Old outcomes cannot overwrite newer business markers; invalid/stale/unauthorized actions refuse.
- CLI and browser paths inspect the same underlying work; visible progress is not a separately fabricated simulation.
- Tests use an owned PostgreSQL/provider fixture and retain recovery evidence; ordinary operation does not require a public API/account. Setup, shutdown and scoped cleanup are repeatable and do not touch old fixtures or archives.

## Contract question that must be resolved before implementation

The current durable package supports routed pure fan-out/merge/join/waits, while supported provider operations remain **linear**. It does not currently promise provider sends inside an arbitrary routed graph. A demo must not silently place unsupported sends in a pure adapter or draw host orchestration as if it were persisted graph execution.

The first design deliverable must trace the desired end-to-end flow through actual supported profiles. Compare a visibly declared composition of existing profiles with a bounded contract extension if needed to meet the single-workflow experience. Identify execution/effect owners, atomic continuation/handoff, pins, operation identity, progress mapping, cancellation and recovery proof for either option. Surface any unmet requirement explicitly. Do not choose an extension, hide a handoff or weaken the requested demo merely to avoid this decision.

## Coherent delivery plan — boundaries first

The user requested the full five-step plan and manageable Notion tasks. The [source-backed boundary map](nodedispatcher-durable-demo-boundaries.md) is the starting deliverable: it distinguishes today's capabilities from the still-unselected composition/extension. It also records that the generic worker does not schedule provider sends, the current durable UI is a step list and the existing Next durable route is a fixture bridge. This assessment is source review, not a fresh runtime/browser pass.

### Phase 1 — understand the boundary and define the demo journey

Use request fulfillment as the **planning assumption**, not a frozen domain decision: validation/admission → independent policy/availability/capacity checks → keyed join → ordinary/review-required/rejected branch → authorized review result where applicable → controlled fulfillment effect → revision-confirmed business result. Select representative names/data with no external account. Keep malformed request refusal distinct from normal business rejection.

`UX-SCENARIO` validates the boundary baseline against that journey and records inputs, actors, decisions, graph/run identities and the scenario matrix. `UX-BOUNDARIES` then compares a native routed external-step extension with explicit composition of existing profiles, selects/recommends an option with rationale and records remaining decisions. A hidden handoff or an unsupported effect in a pure adapter is not an acceptable shortcut.

In parallel with that contract work, `UX-VISUAL-AUDIT` maps the selected journey onto the existing editor/live/durable surfaces. Record actual screens/paths, navigation, topology and state gaps, reused components and unknowns. A source inspection alone must not be presented as a completed browser/usability audit.

**Gate G1:** an agreed journey and scenario matrix; a clear proposal for execution/effect ownership, atomic and non-atomic boundaries, graph-to-source/state meaning and concrete visual gaps. No demo implementation until the execution contract is ready.

### Phase 2 — settle the contract and make the environment reproducible

Reuse `AD1-DECIDE` as the current planning/contract task rather than creating another umbrella. Consolidate the scenario, architecture choice and visual audit into a bounded execution contract: exact public APIs/errors, profile/identity and provider ownership, commit/continuation/handoff behavior, permission/replay/cancel rules, modules to change, tests, failure matrix and milestones. Explicitly identify a library capability amendment if the selected design needs one. Record user adoption of consequential new contracts when applicable; do not confuse approval of this plan with implemented runtime support.

`UX-ENVIRONMENT` implements a reproducible fresh owned PostgreSQL/provider setup only after that contract. It owns unique names/labels/manifests, migration versus runtime roles, exact package/toolchain inputs, deterministic scenario seeds, start/inspect/stop commands and scoped evidence/cleanup procedures. It must never restart or overwrite earlier session fixtures.

Candidate source organization: `examples/durable/request-fulfillment/` for graph, ordinary handlers, host, controlled provider and CLI; existing Next fixture integration for the browser; reusable editor changes in their owning package. Exact modules, build/package method and commands are settled in the contract. Avoid another runtime, generic orchestration platform or standalone unrelated app.

**Gate G2:** a reviewable implementation contract and a proven fresh environment. A source-only scaffold or healthy database does not prove workflow behavior.

### Phase 3 — build the complete working path, then add complexity and recovery

`UX-FIRST-PATH` proves one end-to-end normal request: authorized atomic admission, exact executable binding, controlled provider operation, actual persisted progress and business confirmation. Include duplicate/replayed admission and lost-ack identity retention. The provider call must be issued through the selected effect owner and distinguish acceptance from confirmation. If the selected architecture requires a library extension, its bounded implementation/proof belongs here before depending demo work; do not simply bypass the present guards.

`UX-BRANCHES` expands that path into the named concurrent branches, deterministic keyed join, alternate/rejected outcomes and authorized approval/decline wait. Persist real steps and decisions; no separately canned progress model. Exercise more than one job and branch-completion order. Use a new pinned revision for a changed graph; preserve already admitted old work.

`UX-RECOVERY` proves the interruption matrix using process/transaction barriers and the controlled provider: rollback, lost commit acknowledgment, branch/join/wait interruption, provider acceptance without usable response, stale workers/commands, duplicate handoff if composed, cancellation/deadline and missing old binding. Show unrelated progress and protection of newer business markers. Configure and respect claim/retry budgets; a held result must be visible when automatic continuation is not allowed.

The existing `DURABLE-DEMO` ticket aggregates this repository runtime deliverable; it is not a second implementation of the child work. Its completion requires source, scenarios and CLI/runtime proof. The final cross-surface acceptance remains a later gate.

**Gate G3:** real CLI/persisted execution for normal, alternate, review and recovery paths, with effect counts and forbidden effects checked. A graph image or green unit suite alone cannot satisfy it.

### Phase 4 — improve visual graph functions against the running demo

Reuse `F02-UX` for the selected visual changes. It depends on the visual audit and actual branch/wait demo, and can progress alongside recovery work. Provide usable topology navigation and selected-node details; correlate the correct immutable definition with persisted state and make application handoffs explicit where the selected contract uses them. Keep definition editing, live trace and durable progress distinguishable. Do not draw undocumented delivery edges or equate animation with retained execution.

Define freshness, missing topology/source/payload, partial pages and composed-run aggregation. Preserve server authorization even when UI actions are disabled. Test keyboard/focus, pan/zoom or fit/navigation where applicable, useful narrow-screen behavior, stale views, disconnect/reconnect and safe action feedback. A new canvas is not mandated before the audit establishes how existing renderers should be reused.

**Gate G4:** a user can locate a held request, inspect its node/phase, understand known versus unknown facts and execute an authorized safe action against actual work. This is verified browser behavior, not a claimed human-usability study.

### Phase 5 — complete human/agent paths and accept the composed product journey

Reuse `DOC-HUMAN-AGENT`: draft concepts/navigation after the contract, then complete a fresh-checkout human quickstart, agent entry point, source-to-graph map, public API/error reference and practical change/test/recover/shutdown recipes against the implemented CLI/browser. Verify copied commands and expected outputs, not just links. Shared contracts are authoritative for both paths. Preserve the distinction between library guarantees and application responsibility.

`UX-ACCEPTANCE` is the final integrated gate: reproduce setup from retained inputs, run the scenario matrix, verify installed/public package boundaries and changed-file coverage, exercise browser/accessibility/reconnect/actions, follow both doc paths, record actual failures/limits and preserve a verified recovery bundle before authorized owned teardown. No public provider, publication or deployment is necessary. Finish with a reviewable diff and local proof handoff; a new Git commit, push or merge is not implicit.

**Gate G5:** one repository demo, consistent CLI/browser observations, verified runtime and visual behavior, tested human/agent instructions and complete evidence/custody. An unfamiliar-human or independent-agent walkthrough may subsequently measure comprehension; do not label it completed if only author verification occurred.

## Task order and parallel work

| Task | Depends on | Deliverable / completion boundary |
| --- | --- | --- |
| UX-SCENARIO | Current boundary baseline | Selected journey, actors, named deterministic inputs and acceptance matrix |
| UX-BOUNDARIES | UX-SCENARIO | Composition-versus-extension decision/proposal, complete effect/identity/transaction/progress ownership |
| UX-VISUAL-AUDIT | UX-SCENARIO | Evidence-backed editor/live/durable journey audit and bounded UI scope |
| AD1-DECIDE (existing) | UX-BOUNDARIES, UX-VISUAL-AUDIT | Bounded adopted execution contract/module/proof plan, with unresolved consequences explicit |
| UX-ENVIRONMENT | AD1-DECIDE | Reproducible fresh owned environment and lifecycle/evidence commands |
| UX-FIRST-PATH | UX-ENVIRONMENT | Normal atomic request through controlled effect and confirmed business result |
| UX-BRANCHES | UX-FIRST-PATH | Parallel checks/join, alternate/rejected and approval/decline paths with real persistence |
| UX-RECOVERY | UX-BRANCHES | Process/DB/provider failure matrix, no forbidden resend/overwrite and unrelated progress |
| DURABLE-DEMO (existing aggregate) | UX-RECOVERY | Repository source and runtime scenario deliverable; no duplicate child implementation |
| F02-UX (existing) | UX-VISUAL-AUDIT, UX-BRANCHES | Chosen visual improvements against actual demo plus focused browser proof |
| DOC-HUMAN-AGENT (existing) | UX-RECOVERY, F02-UX | Verified human and agent documentation; drafting may begin after the contract |
| UX-ACCEPTANCE | DURABLE-DEMO, F02-UX, DOC-HUMAN-AGENT | Fresh-start integrated acceptance, coverage, custody and owner handoff |
| PRODUCT-USABILITY (existing milestone) | UX-ACCEPTANCE | Coordinated result accepted; separate from publication |

Dependency relations identify completion prerequisites; they do not prohibit early documentation drafts or throwaway designs based on the contract. Boundary design and visual audit can run independently after scenario selection. Visual implementation and recovery can overlap once the persisted branch demo is available. Do not start integration acceptance before all required surfaces and documentation are complete.

## End-to-end scenario and forbidden-effect matrix

| ID | Scenario | Required observation / forbidden effect | Primary task |
| --- | --- | --- | --- |
| E01 | Unauthorized or malformed input | Refusal; no domain mutation, obligation or provider send | UX-FIRST-PATH |
| E02 | Normal approval | Exact intended business revision/receipt, one accepted provider effect; consistent CLI/browser IDs | UX-FIRST-PATH |
| E03 | Business rejection | Explicit rejected outcome with reason; no provider invocation; do not mislabel as infrastructure failure | UX-BRANCHES |
| E04 | Review approve or decline | Wait survives restart; authorized exact-generation signal/replay; decline never fulfills | UX-BRANCHES, UX-RECOVERY |
| E05 | Before-commit crash / after-commit lost acknowledgment | Atomic rollback or exact-intent replay to original work; no repeated domain update | UX-RECOVERY |
| E06 | Branch, join or handoff interruption | Retained identity/parents/results, no duplicated continuation; visible held state when budget exhausted; composed option also proves duplicate/missing handoff recovery | UX-RECOVERY |
| E07 | Provider accepted, usable response missing | Uncertain local state; evidence-backed reconcile without resend; one provider effect | UX-RECOVERY |
| E08 | Held job plus unrelated job | Unrelated progress; configured resource ordering preserved; no global stall or reordering send | UX-RECOVERY |
| E09 | Stale worker, command or older business result | Refusal/obsolete receipt as applicable; newer marker preserved | UX-RECOVERY |
| E10 | Cancel/deadline before and after possible effect | New work fenced appropriately; invocation history retained; no implied external rollback | UX-RECOVERY |
| E11 | New graph/rule with old run pending | Saved old pin retained; missing exact binding refuses; restoration permits only intended work | UX-BRANCHES, UX-RECOVERY |
| E12 | Partial/stale/disconnected/mismatched UI view | Truthful freshness/unknown state and no wrong-revision mapping; unauthorized/stale server command cannot succeed | F02-UX |
| E13 | Fresh checkout / packaged use / documentation walkthrough | Pinned setup, all relevant commands and stop/evidence paths reproducible; no protected fixtures touched | UX-ENVIRONMENT, DOC-HUMAN-AGENT, UX-ACCEPTANCE |

## Scope, authority and open decisions

This request authorizes boundary analysis, coherent planning and Notion task creation. It does not execute the future implementation tasks. Current work completed is the source-backed baseline and plan/task breakdown; architecture choice and scenario still require their planning work. Owners, dates, estimates and execution branches remain unset. Each implementation task begins only with its predecessor contract/evidence and the user's execution scope in place; ordinary choices within that scope do not require repeated permission.

The human adoption exercise remains optional/unrun. Feedback cycles, arbitrary application transformation, production identity-provider integrations, real external services, customer migration support and market positioning are outside this plan. No new numbered slice is invented. Runtime behavior, package exports or persistence schema changes must be explicit in the selected execution contract, not inferred from this prose.

Preserve both frozen AI sessions, all kits/archives, 2919 evidence and unrelated user changes. Notion is the scope/prioritization index; source and exact verification receipts establish implementation truth.

## Recorded in the existing Notion roadmap

The user-authorized synchronization recorded the direction and linked proposed deliverables without changing historical merged slices:

- [Current direction brief](https://app.notion.com/p/42d34ac7a2f08174a692fe9514d3487e) and [AI evidence/limits](https://app.notion.com/p/42d34ac7a2f081928d2cd9bace9ab252).
- [PRODUCT-USABILITY milestone](https://app.notion.com/p/42d34ac7a2f0810a8b09f22d589cb272): Now, proposed deliverable, approved direction.
- Existing [F02-UX](https://app.notion.com/p/42c34ac7a2f08140a914c04c1786bf8b): promoted from Later/future option to Next/approved direction; exact implementation remains Proposed.
- [DURABLE-DEMO](https://app.notion.com/p/42d34ac7a2f08107b68be4147d086843) and [DOC-HUMAN-AGENT](https://app.notion.com/p/42d34ac7a2f081dabdadfdceb5b4bc10): Next/proposed, with acceptance and native dependency/doc relations.
- [AD1-DECIDE](https://app.notion.com/p/42c34ac7a2f08146b79bcd486b670e8c): planning In progress; no implementation success claimed. Its old human-session dependency was explicitly superseded by user direction and the completed AI evidence.
- [AD1-SESSION](https://app.notion.com/p/42c34ac7a2f081f58e14e27c5483816a): remains Proposed for an actual human participant, moved to Later; AI completion is documented separately.

The project home and earlier product brief point to the current direction and evidence. Owners/dates remain unset. Completed source snapshots, unrelated proposals and frozen local artifacts remain preserved. This is an explicit update, not automatic synchronization.

## Detailed planning and task closeout

The user's follow-up requested a detailed understanding of boundaries first, the whole five-step recommendation in a logical plan, and Notion tasks to manage delivery. The source assessment, five-phase plan and scenario/proof matrix above now provide that packet. Architecture choice and scenario acceptance remain the first planning work; no new runtime/browser behavior was executed or verified in this turn.

Saved specifications: [boundary map](https://app.notion.com/p/42d34ac7a2f08157be3ff0c6060bec3b) and [coherent five-phase plan](https://app.notion.com/p/42d34ac7a2f081ee8464d7b721729ce0). Eight new task records plus three reused concrete work items make 11 actionable work items; the existing runtime demo and product milestone are aggregators. Existing historical records and the prior direction brief remain preserved.

Notion task links and completion dependencies:
- [UX-SCENARIO](https://app.notion.com/p/42d34ac7a2f081838d79f50aa2aeffec): ready for scenario planning from the boundary baseline.
- [UX-BOUNDARIES](https://app.notion.com/p/42d34ac7a2f0817ca315f7fd114c5ec0): completion prerequisites UX-SCENARIO.
- [UX-VISUAL-AUDIT](https://app.notion.com/p/42d34ac7a2f08141b9b3fdf4f2ddfbf1): completion prerequisites UX-SCENARIO.
- [UX-ENVIRONMENT](https://app.notion.com/p/42d34ac7a2f081b6ae5dd850af7d3b0e): completion prerequisites AD1-DECIDE.
- [UX-FIRST-PATH](https://app.notion.com/p/42d34ac7a2f081c799b3eadc4083a8e7): completion prerequisites UX-ENVIRONMENT.
- [UX-BRANCHES](https://app.notion.com/p/42d34ac7a2f081ed8be9f23f24ed5001): completion prerequisites UX-FIRST-PATH.
- [UX-RECOVERY](https://app.notion.com/p/42d34ac7a2f081dc8f98d8b50d3a9af3): completion prerequisites UX-BRANCHES.
- [UX-ACCEPTANCE](https://app.notion.com/p/42d34ac7a2f08150a25af8048cfcfc42): completion prerequisites DURABLE-DEMO, F02-UX, DOC-HUMAN-AGENT.
- [AD1-DECIDE](https://app.notion.com/p/42c34ac7a2f08146b79bcd486b670e8c): completion prerequisites UX-BOUNDARIES, UX-VISUAL-AUDIT.
- [DURABLE-DEMO](https://app.notion.com/p/42d34ac7a2f08107b68be4147d086843): completion prerequisites UX-RECOVERY.
- [F02-UX](https://app.notion.com/p/42c34ac7a2f08140a914c04c1786bf8b): completion prerequisites UX-VISUAL-AUDIT, UX-BRANCHES.
- [DOC-HUMAN-AGENT](https://app.notion.com/p/42d34ac7a2f081dabdadfdceb5b4bc10): completion prerequisites UX-RECOVERY, F02-UX.
- [PRODUCT-USABILITY](https://app.notion.com/p/42d34ac7a2f0810a8b09f22d589cb272): completion prerequisites UX-ACCEPTANCE.

Native relation readback checked all 13 records for expected dependencies and the detailed-plan Docs relation; there were no missing/duplicate task keys or dependency cycles. UX-SCENARIO is Ready for planning; other new tasks are Proposed. AD1-DECIDE remains In progress for the execution contract, with its title and predecessor relations refined. Owners, dates and estimates remain unset. No product implementation or publication status was advanced.

Verification scope: source review and static plan/Notion relation checks only. New composition/extension feasibility, browser audit, actual scenario behavior and human/agent usability are explicitly unverified. No installations, builds, PostgreSQL/provider startup, participant run, code change, commit, push, archive modification or deletion occurred.

## UX-SCENARIO execution closeout

The user authorized proceeding with UX-SCENARIO. The [scenario artifact](nodedispatcher-durable-demo-scenario.md) supplies the selected domain, six-field base command, saved facts/policies, actor capabilities, logical business diagram, check/join/route/wait rules, exact identity semantics, eight named business recipes and all E01–E13 future acceptance controls. It distinguishes business rejection, runtime failure, provider acceptance and current-revision confirmation, and explicitly leaves native routed effects versus composed phases for the next contract task.

Notion [scenario specification](https://app.notion.com/p/42d34ac7a2f081b1bd9be1d5d7e50b67) is linked from [UX-SCENARIO](https://app.notion.com/p/42d34ac7a2f081838d79f50aa2aeffec), marked Done / Recorded as planning, not runtime success. Its two successors are Ready, with the scenario in their native Docs relations. The main Notion plan navigation points to this artifact and current status. No downstream implementation task was started.

Document consistency checked the six exact base fields, eight unique business recipes, ordered E01–E13 coverage and whitespace. Guidance link/order validation passed; no runtime or usability test was appropriate for this scenario-definition change. The source snapshot hash recorded in Notion identifies the scenario text. All frozen prior sessions, archives, 2919 work and unrelated user changes remain preserved. No commit, push, publication or service startup.

## UX-BOUNDARIES execution closeout

The user authorized the recommended boundary investigation. [The recommendation](nodedispatcher-durable-demo-boundary-recommendation.md) compares native routed external support with visible multi-run composition and recommends the native experience for this product direction. It traces current code guards and missing seams, defines the proposed T1–T8 transaction/effect/confirmation sequence, exact ownership and identity, wait-context join, ordering before preparation, backpressure, crash/retry/mismatch and terminal-cancellation policy. It does not claim existing support or prove feasibility.

Saved [Notion decision proposal](https://app.notion.com/p/42d34ac7a2f0813aaf3ed986ecc0baab); [UX-BOUNDARIES](https://app.notion.com/p/42d34ac7a2f0817ca315f7fd114c5ec0) is Done / Recorded for design. The decision itself remains Proposed. The main plan, current-boundary page and AD1-DECIDE point to it; AD1-DECIDE still needs the visual audit plus exact signatures/schema/pin/lock/module/proof contract before execution. No dependent implementation task was promoted.

Source review and document structure/whitespace/link checks were performed; no runtime, browser, database, provider, migration or package behavior was changed/tested. Original source evidence, frozen sessions, archives and 2919 work remain preserved. No commit, push, publication or deletion. Current implementation truth remains the baseline; recommendations are separate from user-adopted contracts and passing proof.

## UX-VISUAL-AUDIT execution closeout

The user authorized the equipment-request audit and repo/Notion improvement plan. The [audit report](nodedispatcher-durable-demo-visual-audit.md) records B01–B07 from an isolated freshly packaged local production fixture, source-reviewed durable behavior, existing component reuse and ranked VA01–VA07 work. Actual editor branch/join execution, pane sizing, narrow layout and live-inspector modal behavior were observed. The selected equipment flow, live durable recovery/pagination/reconnect faults and full accessibility suite were not run; audit completion is not demo acceptance.

[Notion evidence](https://app.notion.com/p/42d34ac7a2f08159b4ecf6d8c44e45e4) carries the report source hash. UX-VISUAL-AUDIT is Done / Recorded; AD1-DECIDE remains In progress and F02-UX remains Proposed, with audit evidence in their Docs relations and scope notes. The main plan is updated. Next is the bounded execution contract: VA01 truthful request/run/projection data and VA03 authorized action/receipt semantics precede VA02 saved-state graph implementation; VA04–VA06 improve navigation/layout/details, VA07 remains deferred.

Task-owned evidence is retained at `/private/tmp/nodedispatcher-visual-audit-v62nbi01`; successful packaged build logs at `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/fbp-next-oKFzNM`. Failed preparation attempts remain retained. The owned controller exited 0 and its port refused connections afterward. No database/provider or public API was started. All 286 primary UI/runtime/script hashes match the pre-audit inventory. Documentation guidance/links and whitespace are checked separately from runtime acceptance.

All old archives, kits, frozen sessions and 2919 evidence remain preserved. No UI/runtime changes, commits, pushes, package publication, deployment or deletion. Earlier readiness paragraphs are historical; this closeout is current status.

## AD1-DECIDE planning execution closeout

The user authorized finishing the execution contract, view/action protocols, module scope and proof plan. [ED1-r1 execution](nodedispatcher-durable-demo-execution-contract.md), [protocol](nodedispatcher-durable-demo-view-protocol.md) and [task/proof plan](AD1-DECIDE-plan.md) are finalized proposals ready for review. They select one explicit native external node, companion worker, version2 pin/schema13 order positions, one routed finalizer, terminal uncertainty hold, separate application confirmation and replayable authorized commands. Existing schema12/pure/linear behavior and original evidence remain the baseline, not rewritten implementation claims.

Notion [execution contract](https://app.notion.com/p/42d34ac7a2f081debd16dbc9d7b5ac4a), [view/actions](https://app.notion.com/p/42d34ac7a2f081fea750cb6e76b71ae9) and [proof plan](https://app.notion.com/p/42d34ac7a2f08187b32ef4509737da05) carry local source hashes and cross-links. AD1-DECIDE is Done / Recorded for planning; UX-ENVIRONMENT is Ready for a future scoped execution request. New [UX-NATIVE-EFFECT](https://app.notion.com/p/42d34ac7a2f08186aa05d68b8b4b9c2c) owns T1–T3 and depends on environment; UX-FIRST-PATH now depends on both. Later graph/UI/recovery/docs/acceptance tasks retain Proposed status and ED1 Docs relations.

T0–T8 bound the work; C01–C26 assign valid inputs, event order, exact assertions and forbidden effects across E01–E13. Fourteen roadmap records were checked for duplicate keys, dependency cycles, expected native prerequisites and relevant Docs relations. No new production proof is claimed; source/contract consistency, documentation integrity, whitespace and source-preservation hashes are the planning checks. Existing Native/Next/browser tests are future proof owners; no services, migrations, UI/runtime implementation, commits, pushes, publication or archive changes occurred.

Recommended next step is review of ED1-r1 for remaining contract gaps before executing T0. Exact new public API/schema choices remain proposed for review, not user-adopted merely from a planning completion status. Preserve all preceding artifacts and evidence.

## ED1-r2 amendment after the contract review

The user authorized fixing ER01–ER08 in documentation only. [The r2 amendment record](AD1-DECIDE-r2-amendment.md) links the revised [execution contract](nodedispatcher-durable-demo-execution-contract-r2.md), [view/action protocol](nodedispatcher-durable-demo-view-protocol-r2.md) and [bounded task/proof plan](AD1-DECIDE-plan-r2.md). ED1-r1 and RVR1 remain unchanged history. The current proposal carries full roots through checks/joins, defines bounded keys, blocks ordered work before spending claims/preparing effects, separates a pinned pre-permit recovery budget from a single invocation allowance, and commits native commands with host terminal receipts on one connection. Node reads and action targets now have explicit compatible types.

The canonical C01–C26 ledger is extended with boundary-ID, older-approval, blocked-restart, same-key concurrent-command and stale-node-response assertions. T1/T2/T3 availability states distinguish stage/pin/legacy guard proof from native permit proof and the later real business graph. Notion records the new revision while retaining old Docs relations and task history. No implementation task is released. Document/type/value witnesses and link/preservation checks do not substitute for planned DB/process/browser/coverage acceptance. No runtime/UI/test/configuration source, service, commit, push, publication or archive deletion is part of this task. A focused r2 review is recommended before execution.

Saved r2 Notion artifacts: [execution](https://app.notion.com/p/42d34ac7a2f08190b892fa9e7b24eead), [view/actions](https://app.notion.com/p/42d34ac7a2f081b196b2d0ddfe9eda6d), [task/proof plan](https://app.notion.com/p/42d34ac7a2f0810cbfcdd44518b7f256) and [amendment/verification record](https://app.notion.com/p/42d34ac7a2f0819181ffec3cfb28ef9d). Exact local source SHA256 values and nine task source/Docs links were read back. Prior Docs relations and statuses/dependencies remain preserved; no new roadmap task or implementation completion was invented.
