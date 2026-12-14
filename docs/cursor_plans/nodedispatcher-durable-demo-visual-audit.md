# UX-VISUAL-AUDIT — findings and bounded improvement plan

December 4, 2026. Audit of the existing graph editor, live inspector and durable view against the [equipment-request scenario](nodedispatcher-durable-demo-scenario.md) and [proposed native graph boundary](nodedispatcher-durable-demo-boundary-recommendation.md). This is an audit and improvement plan, not UI/runtime implementation or an independent usability study. The native effect amendment is still Proposed.

## Scope and evidence strength

Source review used primary HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`, preserving local documentation changes. Fresh browser observations used the current fixture source and packages rebuilt/packed by the existing demo script in a **new isolated repository**, with an offline task-owned npm cache. No root build, original draft database, old participant runtime or archive was used for execution. Primary source hashes for 286 UI/runtime/script files match the pre-browser inventory.

Owned audit root: `/private/tmp/nodedispatcher-visual-audit-v62nbi01`. Successful packaged app/build evidence: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/fbp-next-oKFzNM`. Controller command, only in the isolated copy: `npm run demo:next -- --port 54547`, with command-local Node 26.13.0, offline npm and `FBP_DRAFT_DATABASE` pointing into the audit root. The temporary app used Next 16.4.6 and freshly packed local packages; no package was published.

CUA inspected the production server at `http://localhost:54547`, at default 1280×720 and temporary 390×844. Browser observations are recorded in `evidence/browser-observations.json`; AX/screenshot output is retained in the conversation, with no separately exported screenshot files. The viewport was reset, the audit tab closed, and controller PID 53992 stopped through SIGTERM with exit 0. Loopback port 54547 refused connections after shutdown. No PostgreSQL/provider fixture was started; all new audit files/copies/logs remain retained.

Preparation failures are preserved in `evidence/preparation-attempts.json`: the direct primary-fixture clone had a stale Next 16.4.3 install/missing editor dependency; direct script launch required npm's explicit CLI path; default cache writes were sandbox-denied. The successful run used the existing npm script and a cloned owned cache. These are audit-environment preparation facts, **not demonstrated product regressions**. No global permissions/configuration were changed.

## What was actually observed

| ID | Fresh browser observation | Limit |
| --- | --- | --- |
| B01 | Home exposes editor/content examples and a live Pokémon entry; durable progress is reached through the inspector | No public Pokémon action or external API was used |
| B02 | `/editor`: adding one Inventory Alert selects it and exposes ports/configuration/move controls. Inspector-width ArrowRight changed 340→350 | Ephemeral page-session draft only; no saved draft write |
| B03 | At 390×844, panes stack, width sliders hide, document width is 390 and canvas width ≈330.4; no page-wide horizontal overflow | One-node sample, not the future equipment graph; selected-node heading was ≈2501px below the viewport top |
| B04 | `/editor?sample=1`: validated and ran `{"item":["slow"]}` with capture. It progressed draining→completed and joined `SLOW` and `4` with two immediate parents and one output | Real **in-memory** sample, not durable execution. Run `fd1ada84-5c41-4bd4-8030-f938996f28cc` |
| B05 | Fit View displays four cards. Default sample arrangement puts split/label/units on one row and join below with long returning edges. Selecting join from the lower node list did not bring its details into view | Observed navigation/layout issue; no claim every graph layout fails |
| B06 | `/inspector`: local account example completed with 18 transfer observations for three jobs. Node modal exposes I/O/lineage and explicit missing-payload text. Escape closed it and restored focus to Load account | Capture remained off; full keyboard/screen-reader conformance not tested. Run `9ce71704-2faf-40e1-baba-00377aac2fc0` |
| B07 | `/inspector/durable`: “No durable runs are connected.” No setup/start guidance is offered in that empty view | Expected unconfigured fixture state; no authorized live durable run/cookie was supplied |

The actual equipment-request flow, native effect node, live durable wait/recovery actions, durable pagination/reconnect fault injection and full browser/accessibility suite were **not run**. They are unavailable/not implemented in this audit setup, not passing checks. Their current behavior was reviewed in source and existing test definitions. Do not use the in-memory sample or an invented browser snapshot as proof of the new durable journey.

## Existing surfaces and reuse inventory

| Surface / owner | Existing capability worth retaining | Equipment-journey gap |
| --- | --- | --- |
| [GraphEditor](../../packages/editor/src/index.tsx), [canvas](../../packages/editor/src/canvas/editor-canvas.tsx) | ReactFlow pan/zoom/Fit View, explicit edit dispatch, revision-aware debug overlay, node/port commands, undo/redo, saved layouts | Mutating authoring surface; not a ready-made persisted-run viewer. New external execution classification and graph/state binding are unresolved contracts |
| [Selection commands](../../packages/editor/src/canvas/selection-commands.tsx), [pane controls](../../packages/editor/src/workspace/pane-size.tsx), [styles](../../packages/editor/src/styles.css) | Text-node selection and keyboard movement/connection fallback, range-based sizing, responsive stacking and reduced motion | Selection/detail context can separate on long pages; complex graph default layout needs demonstration-specific treatment |
| [Live packet panel](../../packages/editor/src/debug/live-panel.tsx) | Job/stage selection, transfer route, parents, capture/gap labels, pause/follow-latest and old-draft warning | In-memory test observation; restarting/capture behavior must not be copied to an existing durable obligation |
| [Relationship inspector](../../fixtures/next-consumer/app/inspector/inspector.tsx), [SVG](../../fixtures/next-consumer/app/inspector/diagram.tsx), [node modal](../../fixtures/next-consumer/app/inspector/node-details.tsx) | Definition/declared/active relationship legend, local examples, text/table alternatives, actual I/O modal and focus behavior | Read-only inspection exists separately from editor; no durable graph overlay or business request context. Preserve useful alternatives rather than rewriting all renderers |
| [Durable inspector](../../packages/editor/src/durable/progress.tsx), [polling](../../packages/editor/src/durable/use-progress.ts) | Connection versus saved state, origin check, persisted stage list, scoped actions and page controls | No topology canvas, selection/details or request/business outcome view. Only “Approve wait”, cancel and provider lookup; no review decline choice |
| [Durable view model](../../packages/editor/src/durable/progress-types.ts), [query model](../../packages/durable/src/query/progress-model.ts) | Safe per-run metadata with explicit operation/wait revisions; server model includes job/run/readVersion | UI type/display omits job/run identity and readVersion; no application revision/confirmation, decision result, topology or projection-coverage model |
| [Next durable host](../../fixtures/next-consumer/app/inspector/durable/page.tsx), [picker](../../fixtures/next-consumer/app/inspector/durable/run-picker.tsx), [actions](../../fixtures/next-consumer/lib/durable/actions.ts) | Configured fixture-run selection, server command ownership, separate progression endpoint | Local fixture bridge, not scenario launch or general auth. No connected runs yields a dead-end message; hard-coded approval payload and fixture keys are not a production action contract |

## Open → understand → run → inspect → recover against the scenario

| Journey | Current evidence | Required product outcome |
| --- | --- | --- |
| Open | B01/B07: several examples; durable entry through inspector; no-run empty state | One discoverable equipment-demo entry; distinguish a new scenario run from inspecting saved work. Authorized local setup help without disclosing unauthorized runs/configs |
| Understand | B04/B05 and source: a real branch/join sample and useful ports exist | Saved request/policy revision and real three-check/review/effect topology, clearly distinct from editable draft and live trace; named business outcomes |
| Run | B04 proves validation/current sample test; no equipment scenario yet | Explicit fresh-job action for named deterministic scenario, saved exact intent and a result link. Navigating or changing display capture must never enqueue/replay a durable effect |
| Inspect | B06 proves evidence modal; durable source offers a list only | Select a real persisted node, see request/run/step/operation/pin context and available decision/input/output evidence; partial/unavailable observations labeled |
| Recover | Durable source has lookup/approve/cancel; live durable interaction not run | Safe approve/decline, lookup/reconcile/cancel feedback under actual host authority; show uncertainty/terminal effect and business confirmation separately |

## Ranked improvements

P0 means required before claiming the selected durable experience; P1 completes its usability; P2 is deliberately deferred. These are scoped recommendations under F02-UX/AD1-DECIDE, not implemented fixes or new runtime permissions.

### VA01 — P0: define the truthful request/run/projection view contract

**Evidence:** durable UI/query model difference and B07; source review of paging/origin/connection handling. **Problem:** a generic completed run or visible step list cannot explain rejected/declined/uncertain/confirmed/obsolete business work, and missing paginated rows cannot establish that a node never ran.

AD1-DECIDE must define the host view DTO and provenance before the UI implementation: workspace-authorized request/business revision and marker, saved run/phase IDs and execution/adapter/effect binding, immutable topology origin, projection coverage/freshness and available safe evidence. Represent business, runtime and connection as separate dimensions. Show not-loaded/unknown/missing-origin explicitly; a page is not a global snapshot. Any aggregate must disclose its source/read versions.

**Owner:** application host for domain summary and auth; durable query for supported persisted metadata; editor for presentation. **Proof:** E02/E03/E07/E09/E12; wrong revision/pin and partial page cannot produce a false success/not-executed label. No credentials or arbitrary provider evidence blob enters the browser.

### VA02 — P0: show a real read-only durable topology with state and selection

**Evidence:** B04/B05 versus the source-only durable step list. **Problem:** the user cannot follow checks→join→review→effect as persisted graph work in the current durable view.

Reuse ReactFlow/presentation helpers and existing node/port metadata where appropriate, with a separate read-only controller that cannot dispatch editor mutations. Bind the actual saved graph to the authorized projection. Show pure/join/wait/external execution classes, selected path evidence and actual step/operation state. Application admission and confirmation remain labeled application boundaries; no fake runtime edges. Keep the persisted step list/text equivalent as an accessible/debug fallback. Do not replace the existing live SVG or all editor APIs merely to share rendering.

**Prerequisites:** VA01 and adopted native-effect contract, then actual branch/wait demo. **Proof:** E03/E04/E06/E07/E11/E12; saved graph/source and shown state agree, editing a draft cannot remap an old run, no invented transfer animation. This audit does not establish that the new effect node already exists.

### VA03 — P0: scenario-specific authorized actions and outcome-aware feedback

**Evidence:** source shows only Approve wait with a hard-coded approved payload; source feedback is “Action recorded/refused/conflicts/response unavailable”. Existing stale-action tests exist but were not rerun. **Problem:** the selected review-decline path and meaningful recovery outcome are missing; an acknowledged command is not a confirmed delivery.

Provide typed, host-authorized review approve/decline choices for the exact saved target; keep request data out of the decision payload. Keep evidence lookup separate from sending. Display the returned receipt/decision and refreshed authoritative state; unknown acknowledgment must not turn into a fresh effect identity. Preserve stale/refused/held/terminal feedback and operator-only authority. No generic Retry send control for an uncertain operation. Display terminal uncertainty according to the adopted boundary contract rather than offering to reopen the run.

**Owner:** host command protocol and provider evidence adapter; reusable action UI in editor. **Proof:** E04/E07/E09/E10/E12, including wrong actor/workspace/generation, decision replay, stale operation version and response loss. A disabled button is not authorization. Avoid a broad arbitrary-command editor.

### VA04 — P1: coherent scenario entry, mode labels and useful empty state

**Evidence:** B01/B07 and editor sample links. **Problem:** examples/inspection modes are distributed, and the empty durable page does not help the next local setup step.

Add one equipment-demo entry and named scenario picker wired to the actual new demo when implemented. Clearly separate **Edit definition**, **Run a fresh test/scenario**, **Inspect saved durable work** and **Live trace**. Provide generic authorized-local setup/status/help in the empty state; do not leak the existence of unauthorized runs or ask users to paste provider credentials into the UI. Opening a viewer is read-only; explicit start allocates and retains one new intent.

**Owner:** Next fixture/demo navigation and host, with matching human/agent docs. **Proof:** E01/E02/E13; initial navigation does not mutate a business request or invoke a provider, start feedback returns the actual saved run, setup help matches verified commands.

### VA05 — P1: readable complex layout and selection across viewports

**Evidence:** B02/B03/B05. **Problem:** the four-node sample already has long returning wires; selecting from below the canvas can leave the details off-screen, and the narrow view puts selected-node content far below the canvas. This is a navigation/readability issue, not a claim of inaccessible controls or broken mobile overflow.

Keep pan/zoom/Fit View, text-node selection, movement/connection commands, sizing sliders, responsive stacking and reduced motion. Supply a sensible initial layout for the larger equipment graph, with branch/join/review/context/effect grouping and clear port labels. Any Arrange action must be explicit and must not overwrite a saved/user layout silently. Add jump-to-selection/details or an appropriate sticky/drawer treatment so selection and inspection remain connected; preserve focus on close. Choose the precise layout/pane approach in the bounded visual design, not a renderer rewrite by default.

**Proof:** equipment graph at 1720×1100, 1280×720 and 390×844; keyboard selection and port alternatives, focus return, no page overflow, useful visible detail, distinguishable edges at fit/zoom and reduced motion. Current audit sampled 1280/390 only, with one- and four-node examples; large-graph/full keyboard proof remains future work.

### VA06 — P1: explain decisions and safe evidence in selected-node details

**Evidence:** B04/B06 plus current editor descriptor/port details. **Problem:** current metadata/transfer details help developers, but do not yet explain the equipment business route or exact saved implementation responsible for it.

Show purpose, source reference for the correct saved component/version, port contracts, node execution class, available check results/route reason and job/run/step/operation identities. Preserve current explicit uncaptured/oversize/evicted/unavailable labels; explanation must use retained evidence, not infer private handler reasoning. Distinguish payload capture from operation evidence and business outcome. Link to approved source references, not arbitrary filesystem browsing or editing the live handler from the inspector.

**Proof:** E03/E04/E07/E11/E12; multiple failing checks retain all results and the declared reason priority; wrong/unavailable old source is labeled rather than showing the latest handler as if exact. Unauthorized data is absent from both visible and copied views.

### VA07 — P2: richer source and diagnostic convenience, after the coherent demo

Optional later refinement: opt-in syntax-highlighted authored-function view resolved through approved exact-version source; a sanitized copyable diagnostic summary for human/agent handoff. Existing explicit source-inspector/catalog and diagnostic facilities are inputs, not permission for machine-wide source discovery or raw credential export. Start with correct source references and evidence labels in VA06. Do not make source editing, a universal trace explorer or a new telemetry backend prerequisites for the first usable demo.

## Delivery order, responsibilities and task integration

1. **AD1-DECIDE:** consume the scenario, native recommendation and this audit; settle VA01 plus the typed command/authority/receipt contracts needed by VA03. Finish API/schema/worker/order/proof boundaries before implementation. Both investigation predecessors now have artifacts; this is not runtime proof.
2. **Runtime demo work:** provide actual topology, branch/wait/effect observations and domain/receipt truth. UI can design against documented contracts but cannot substitute canned state for runtime completion.
3. **F02-UX:** implement VA02/VA03 against that demo; add VA04/VA05/VA06 in focused changes, preserving proven controls. Exact module allowlist/behavior assertions belong in the execution contract. No separate duplicate visual implementation ticket is needed for every finding.
4. **DOC-HUMAN-AGENT:** document the actual entry/modes, scenario steps, evidence meaning and safe commands. Verify the copied instructions after behavior exists; no claim from link checks alone.
5. **UX-ACCEPTANCE:** run the integrated live durable/browser/keyboard/reconnect/negative-auth/command tests and evidence custody. A public API or available human participant is not required for controlled engineering acceptance; comprehension remains separately measured.

Reuse [editor layout](../../test/next/editor-layout.cjs), [walkthrough](../../test/next/editor-walkthrough.cjs), [durable browser feedback](../../test/next/durable-browser-checks.cjs), [durable progress integration](../../test/next/durable-progress.test.js) and owning package tests as patterns/proof owners. Their presence is not a fresh pass; add E12/E13 and changed-contract assertions for the actual new behavior.

## Completion and limitations

UX-VISUAL-AUDIT is complete as a scoped source/browser audit and prioritized plan. It inventories actual surfaces, maps the selected journey, identifies reuse and bounded improvements, and distinguishes fresh browser observations from source-only or unavailable checks. It does **not** claim a live equipment workflow, durable recovery/browser acceptance, full accessibility compliance or improved human/agent usability.

No UI/runtime/lock/production configuration was edited. Only documentation/Notion records and new task-owned build/audit evidence were created. Failed attempts and all owned copies remain retained; the audit server stopped, and no database/provider or public API call was made. Original evidence, all archives, both frozen sessions and 2919 work remain preserved. No commit, push, package publication or deployment.
