# Agent documentation map

This map is the repository's cross-tool navigation source. No personal home-directory skill or command is required to understand the local workflow. Earlier plans record which shared planning workflow generated them; the repository documents below carry the operational guidance needed by a future executor.

| Resource | Owns | Read when |
| --- | --- | --- |
| [AGENTS.md](../AGENTS.md) | Entry point, routing and authority | Start of repository work |
| [CLAUDE.md](../CLAUDE.md) | Thin compatibility pointer | A client discovers this filename |
| [Development guide](DEVELOPMENT_GUIDELINES.md) | Current commands, prerequisites and edit boundaries | Before code/tooling changes |
| [Scope and handoff](agent-rules/scope-and-handoff.md) | One story/branch, evidence and scope changes | Planning/executing work |
| [Modules and contracts](agent-rules/modules-and-contracts.md) | Layer ownership and interface discipline | Source, public API and architecture work |
| [Readability and structure](agent-rules/readability-and-structure.md) | Cohesive small files, meaningful hierarchy/utilities and selective JSDoc | Planning, implementing or reviewing code |
| [Verification](agent-rules/verification.md) | Proof strength, coverage and baseline meaning | Behavioral/tooling changes |
| [Architecture index](architecture/README.md) | Current vs target map and topic routing | Architecture context |
| [Runnable demos](../examples/README.md) | Offline map/filter and asynchronous branch/merge checkout examples | Trying or demonstrating the delivered runtime |
| [Reliability/load benchmark](../benchmark/README.md) | S15 real-runtime load shapes, settings, observations and focused reliability commands | Measuring load or extending composed-flow/resource proofs |
| [Correlated diagnostics](architecture/diagnostic-records.md) | S21–S24 metadata, live capture policy, bounded sinks/JSONL export, browser models and Next controls | Using or maintaining diagnostic evidence and delivery |
| [Causal inspection](architecture/causal-inspection.md) | S24B run-scoped packet lineage, decision evidence and build identity | Explaining a retained input/output or maintaining the causal model |
| [Decision evidence](architecture/decision-evidence.md) | S24A trusted reason declarations, attempt-bound reports, observed filter dispositions and shared retention | Authoring/maintaining decisions; S24B explanation queries/UI remain separate |
| [Live execution inspection](architecture/execution-inspection.md) | Optional bounded packet trace, privacy, actual transfer semantics and graphical viewer | Observing runtime packet traffic or adapting the live demo |
| [Inspection](architecture/inspection.md) | S12 explicit graph/run/dispatcher inventory and browser-safe diagram export | Registering sources, exporting topology or implementing later graphical inspection |
| [Source-backed inspection](../scripts/source-inspector/README.md) | Optional local source index, parameter/call navigation and host-supplied schema viewer | Inspecting explicitly mapped node implementations without changing graph/runtime contracts |
| [Keyed joins](architecture/keyed-joins.md) | S11 typed result products, job/key groups, bounds and terminal refusal semantics | Collating asynchronous results or implementing downstream inspection/testing |
| [Stream components](architecture/stream-components.md) | S10 map/filter/broadcast/merge, naming, bounded fan-out/fan-in and runnable example | Composing streams or implementing S11 keyed join |
| [Installed application guide](guide.md) / [migration](migration.md) / [runtime overview](architecture/fbp-runtime.md) | S16 packed consumer cookbook, public install boundaries and retained legacy relocation | Using/distributing the tarball or migrating old callers |
| [Next.js packaged consumer](nextjs.md) | S17 production build, S18B live HTTP/owned stress and S24 host-controlled diagnostic UI | Running the Next example or implementing its later inspector |
| [Next fixture advisory repair](cursor_plans/nodedispatcher-next-fixture-advisory-execution.md) | Local Next 16.4.6 repair, master/schema-12 consumer acceptance and separate preservation receipts; no publication | Reviewing the fixture advisory follow-up |
| [Combined local candidate](cursor_plans/nodedispatcher-schema12-next-candidate-execution.md) | Combined schema 12 / durable next.1 / Next 16.4.6 candidate, exact input identity and current verification; no publication | Reviewing or resuming the consolidated candidate |
| [Post-merge cleanup plan](cursor_plans/nodedispatcher-post-merge-cleanup-plan.md) | Original retention/removal plan plus completed-execution pointer; no further deletion authorization | Reviewing cleanup while preserving 2919 and verification history |
| [Primary checkout reconciliation](cursor_plans/nodedispatcher-primary-reconciliation-execution.md) | Primary master at merged PR #74, original-document backup, local-only status edits and preservation checks | Resuming work after merge and temporary cleanup |
| [Node authoring](node-authoring.md) | S13 service-injected recipe, stateless/run-local state and compiled template checks | Writing or editing application nodes as a human or agent |
| [Function nodes](architecture/function-nodes.md) | S09B typed ordinary handlers, automatic task policy and runnable example | Authoring simple nodes or implementing mapping/cookbook/testing consumers |
| [Node operations](architecture/node-operations.md) | S09A operation budgets, scoped capabilities and explicit bounded retry policy | Authoring advanced nodes or integrating function helpers/combinators |
| [Lifecycle/deadlines](architecture/lifecycle.md) | S09 deadline, terminal cleanup and exact snapshot/event protocol | Configuring deadlines or implementing inspection/testing consumers |
| [Streaming runtime](architecture/runtime.md) | S08 run lifecycle, admission/ledger, backend verdicts and runnable pipeline | Executing graphs or implementing lifecycle/inspection/testing consumers |
| [Graph builder](architecture/graph-builder.md) | S07 typed construction, local handle ownership and runnable example | Authoring graphs in TypeScript/JavaScript |
| [Graphs](architecture/graphs.md) | S06 graph shape, wiring validation, compilation and runnable validation example | Building/compiler/runtime graph consumers |
| [Contracts/components](architecture/contracts-and-components.md) | S05 schema subset, typed ports, safe catalog and backend validation-detail handoff | Defining nodes or implementing compiler/runtime/inspection consumers |
| [Packets and channels](architecture/packets-and-channels.md) | S04 admission/identity/JSON ownership and internal FIFO semantics | Implementing ports/runtime or using packet factories |
| [Dispatcher API/migration](architecture/dispatcher.md) | S02 synchronous instance API, logging/getter compatibility and legacy shim | Using or extending the dispatcher |
| [System boundaries](architecture/system-boundaries.md) | Layer separation, packets/transport/model/runtime | Affected implementation layer |
| [Decision register](architecture/decision-register.md) | Status/authority of directions and decisions | Choosing or changing behavior |
| [Post-spike product discovery](cursor_plans/nodedispatcher-product-discovery.md) / [handoff](cursor_plans/nodedispatcher-product-discovery-handoff.md) | Evidence-led usability, adoption and viability investigation after IAW-2919; not an approved feature roadmap | Resuming base-product discovery |
| [Discovery findings](cursor_plans/nodedispatcher-product-discovery-findings.md) / [journeys and probes](cursor_plans/nodedispatcher-product-discovery-journeys.md) / [next proposal](cursor_plans/nodedispatcher-product-discovery-next-proposal.md) | Source-backed D1–D4 research, provisional ranking and one proposed neutral consumer trial; no implementation approval | Reviewing discovery results or choosing a bounded next investigation |
| [Durable candidate identity correction](cursor_plans/nodedispatcher-durable-version-reconciliation.patch) | Reviewable manifest/lock/adoption-workspace version correction, checked on an isolated unpublished-runtime candidate; not applied to master | Reusing the version reconciliation described in discovery findings |
| [Schema 12 consolidation plan](cursor_plans/nodedispatcher-schema12-consolidation-plan.md) | Approved SC12-r1 reusable transaction/abandonment/mismatch consolidation and real consumer proof before another app; execution journal owns actual local acceptance; no customer compatibility project | Reviewing or subsequently executing the consolidation-first discovery direction |
| [Schema 12 execution journal](cursor_plans/nodedispatcher-schema12-consolidation-execution.md) | Approved SC12-r1 task/effect/condition evidence, local candidate and preservation receipts; no publication or new app | Resuming or reviewing consolidation execution |
| [Extension roadmap](architecture/roadmap.md) | Merged milestones, candidate pilots and future profiles | Planning beyond S51 |
| [Operate the optional durable host](runbooks/operate-durable-host.md) | PostgreSQL installation, restore, retention and version pins | Running or adopting durable workflows |
| [Graph artifact storage](artifact-storage.md) | SQLite drafts, revisions and recovery | Saving and exporting graphs |
| [ADRs](architecture/decisions/README.md) | Durable accepted/superseded decision records | Recording a material contract change |
| [Foundation adoption acceptance](cursor_plans/fbp-slices/S19-execution.md) / [condition evidence](cursor_plans/fbp-slices/S19-condition-evidence.md) | Current foundation candidate, artifact/gate proof, retained limits and all99 condition pointers | Evaluating readiness or planning extensions |
| [Extension plans](cursor_plans/fbp-extensions/INDEX.md) | Proposed diagnostics, visual authoring, saved/exportable graphs and optional durable host slices S20–S51; not execution approval | Planning/reviewing the next roadmap; read readiness gates before implementation |
| [Master plan](cursor_plans/fbp-foundation-plan.md) | Proposed requirements/invariants/condition ledger | Cross-feature behavior |
| [Slice index](cursor_plans/fbp-slices/INDEX.md) / [manifest](cursor_plans/fbp-slices/manifest.json) | Branch order and readiness | Selecting next feature |
| [SP1](cursor_plans/fbp-slices/shared-execution.md) | Slice ownership, handoff and baseline rules | Every slice execution |
| [Runbooks](runbooks/README.md) | Planning/review, execution, amendment, verification/publication and maintenance procedures | Relevant phase |
| [Repository skill](../.agents/skills/fbp-slice-execution/SKILL.md) | Small task-specific execution router | Executing/resuming a named FBP slice |
| [Integrity script](../scripts/check-agent-guidance.mjs) | Local-link and slice-order consistency check | Editing guidance or slice metadata |

## Storage conventions

- `.agents/skills/`: repository-local, focused SKILL.md workflows. Automatic discovery depends on the client; use the path explicitly when needed. No home-folder installation is performed here.
- `docs/agent-rules/`: tool-neutral policies. Do not copy them into `.cursor/rules` or other clients; add a thin pointer only when a concrete client needs it.
- `docs/architecture/`: concise current/target boundaries and durable decisions. Accepted ADRs own resolved architecture, not chat messages or duplicated snippets in many skills.
- `docs/runbooks/`: procedures and small templates, not a second architecture specification.
- `docs/cursor_plans/`: proposed/approved feature plans and historical revisions; existing name retained for compatibility across tools.
- Slice journals: `docs/cursor_plans/fbp-slices/SNN-execution.md`, created when execution starts. Master journal summarizes links, not duplicate raw evidence.
- Baselines: `docs/agent-baselines/INDEX.md` and immutable `records/*.md`, created by S01 when evidence exists. Do not add an empty record claiming a capture.
- `.feedback-log/`: local append-only workflow lessons; not canonical architecture or automatic commits. Avoid credentials, payloads and personal data.

A documentation-only setup does not create baseline receipts, accepted ADRs or implementation claims. Add new resources to this map and run the integrity check so instructions remain discoverable.
