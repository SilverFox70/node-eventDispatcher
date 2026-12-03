# NodeDispatcher product discovery — handoff

December 2, 2026. Next phase: discovery, not application continuation or feature implementation.

## User intent

Return to the base NodeDispatcher product. Use what the IAW-2919 application taught us to discover how to make the product better, more usable and viable. Prepare grounded recommendations before committing to more features.

Read the [discovery plan](nodedispatcher-product-discovery.md) first. It owns candidate questions, sequence, deliverables and completion criteria. This handoff makes the next thread resumable; it does not create a new thread or approve a numbered slice.

## Current state and preservation

| Item | Recorded state |
| --- | --- |
| NodeDispatcher checkout | `/Users/william.brinkert/Desktop/projects/node-eventDispatcher` |
| Current branch / HEAD | `master` / `b7ca02972fad1ba886a65ca64e88985d2db230d0` |
| Reusable inspector | PR #73 merged; `scripts/source-inspector/README.md` describes the real boundary |
| Unpublished runtime | Preserve `codex/docs-current-roadmap` at `da295aaa56b74ea27254620707e5ad3f503efdb2`; review runtime commits `14d245b` and `da295aa` separately from its other history |
| Application worktree | `/Users/william.brinkert/Desktop/code/realberry/marketing-website-spike-durable-preferred-phone` |
| App checkpoint | `spike/durable-preferred-phone` / closeout `889da1159ab96c8519529f1d69601d277425933a` |
| Existing Node local files | `.DS_Store`, `.feedback-log/`, `docs/cursor_plans/PR-40-execution.md`; preserve them |
| Original local proof | App's three packs, untracked assets, ignored coverage archives and both worktrees remain preserved; installed durable dependency was restored after earlier inventory and untouched by closeout |

Recheck actual state on resume; do not assume these pins establish the current remote head. No fetch is necessary to read this evidence. No push, PR, merge, publication or app changes. Do not reset/stash/clean, replace packs, rebuild preserved dist or switch the app's installed runtime. The new planning documents are the only intended Node changes from this preparation, plus their documentation-map entry.

## What we learned, with appropriate confidence

- Local end-to-end feasibility has substantial evidence. Formal application acceptance is still open. The closeout recommends retaining the application as a reference spike; it is not production readiness or an accepted coverage waiver.
- The runtime supported meaningful durable work, but the application needed considerable transaction integration, host reconstruction, domain follow-up and proof scaffolding. Discovery must attribute that effort before calling it a library defect.
- Transactional staging and mismatch handling exist on the unpublished runtime branch. Evaluate reusability and compatibility rather than assuming master includes them or merging everything.
- Routed external operations and variable-size completion are candidate capability questions. Current restrictions preserve safety; the working child-run composition should be compared before proposing a redesign.
- Useful node inspection requires actual source, arguments and contracts. #73 already supplies opt-in source-backed inspection. Next questions concern adoption, packaging and mapping maintenance, not rebuilding that feature or promising automatic whole-app understanding.
- Separate-process assertions, retained receipts and source/version provenance mattered more than a single coverage percentage. Avoid converting the app's 504-slot review queue into a Node feature/test list.

Evidence: application `docs/IAW-2919-closeout.md`, boundary audit, execution receipt and coverage report. The discovery plan records exact archive names/hashes. Source possibilities, observed runs and full condition proof are different evidence levels.

## First actions for the next thread

1. Read `AGENTS.md`, `docs/AGENT_FILES.md`, current architecture, decision register, roadmap and the discovery plan. Follow the repository rules; this is not an S52 execution request.
2. Read application closeout and boundary audit without modifying the worktree. Inspect the two unpublished runtime commits and current master callers/tests. Check package/source-inspector adoption boundaries.
3. Start D1's findings ledger with source-backed observations, including strengths and already-solved problems. Classify each candidate as core, durable, editor/inspection/tooling, documentation or application responsibility.
4. Progress on common evidence while establishing which audience/job matters most to the user. Then compare the concrete journeys in D2 and propose only the most informative bounded probes.
5. Finish with ranked opportunities and one reviewable next-step proposal, with an explicit no-feature option. Do not start implementation from the provisional candidate table.

Preparation checks: documentation-map/guidance integrity and diff whitespace only. Runtime/build/test results from the application are historical evidence at their recorded scope; no new runtime success is claimed by this handoff.

## Copyable prompt for a new thread

```text
Read docs/cursor_plans/nodedispatcher-product-discovery-handoff.md and its linked
plan, then begin the NodeDispatcher product discovery. Use the IAW-2919 spike
as evidence to identify improvements in adoption, authoring, inspection, testing,
durable recovery and product viability. Audit current master versus the two
unpublished runtime commits. Separate facts, app-specific policy, hypotheses
and already-delivered capabilities. Produce an evidence-backed findings ledger,
a fair developer-journey comparison, ranked opportunities and one bounded next
proposal. This is discovery, not authorization to implement the candidate list.
Preserve both worktrees, packs, evidence, local files and the unpublished runtime
branch. Keep app changes local. No push, PR, merge or publication.
```
