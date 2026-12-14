# ED1-r3 amendment and verification record

December 5, 2026. **Documentation amendment complete for review; implementation tasks released: none.** The user authorized resolving ER09–ER11 in a new revision, preserving r1/r2, and capturing an opinionated structured-file framework with shared human/agent instructions in the repo and Notion. No code, runtime/UI behavior, migrations, service lifecycle, commits, pushes or package/site publication are authorized by this task.

## Current authored proposal

| Artifact | Owns |
| --- | --- |
| [Execution contract ED1-r3](nodedispatcher-durable-demo-execution-contract-r3.md) | Exact reusable ordering declaration, profile/staging/request interfaces, private command rollback, schema13 proposal and atomic lifecycle |
| [View/action protocol ED1-r3](nodedispatcher-durable-demo-view-protocol-r3.md) | Host receipt composition/refusal mappings, saved-state observation and browser authority boundaries |
| [Task/proof plan ED1-r3](AD1-DECIDE-plan-r3.md) | Single extended C01–C26 ledger, T0–T8 owners/allowlists, native/host/authoring/integrated proofs and readiness |
| [Structured adoption framework AF1-r1](nodedispatcher-adoption-framework-r1.md) | Opinionated JSON bundle, schemas/bounds, rule parameters, identities/provider registrations, alignment report and semantic binding |
| [Shared adoption instructions AI1-r1](nodedispatcher-adoption-instructions-r1.md) | Prescribed human and agent paths from business meanings through alignment, authorized execution, recovery and evidence |

The source requirement ledger is L1–L10 in the execution contract. R1–R8 remain, R9 captures reusable graph/library ordering and R10 captures structured adoption. The user selected the direction and documentation scope; exact new APIs/schema choices are proposed design for review. No accepted numbered ADR, public feature or runtime support is inferred from this document.

## ER09–ER11 disposition

| Finding / source | Chosen amendment | Producer → consumer → proof |
| --- | --- | --- |
| ER09, [RVR2](AD1-DECIDE-review-r2.md) | Acquire serialization locks before private savepoint; logical refusal undoes tentative writes, then exact accepted-outcome relookup; only specified authorized reconciliation refusal audit survives. Native wrapper handles refusal as resolved value; SQL errors still abort. tx.query gains no transaction-control permission | T3 native mutation owner/transaction wrapper → T6 host terminal receipt composition → C16/C23/C24 native DB + real host proof, T8 rerun |
| ER10, RVR2 | Paired operation/position transition table; never-permitted terminal v2 prepared→abandoned plus release in one commit; unresolved possible invocation holds; known validated release monotonic; sweeps use same owner | T2 schema/order/lifecycle → T3 worker/permit/recovery and legacy siblings → C08/C09/C10/C16 exact states and both mixed-profile directions |
| ER11, new user L9 and RVR2 | Pinned order declaration with canonical named fields and root/effect selectors; passive structural validator plus live branded preparation; stageRouted derives/registers order/family from saved root; runtime compares accepted identity before prepare/permit | T1 declaration/validation/key derivation → T2 guarded stage/family → T3 shared worker enforcement → C04/C06/C07/C08/C17/C26; two different SDK graphs and actual T5 equipment proof |
| New user L10 | Versioned strict JSON rules/identity/provider/graph/scenario bundle; shared INSTRUCTIONS.md; passive offline alignment report and trusted runtime binding; no code imports, DSL, generated app or execution authority from files | T1 reusable passive validators → T4 one bundle loader/CLI/runtime handoff → T5 business branches → T7 human/agent instructions → C26/T8 packed and runtime proof |

These findings are **addressed in the authored design**, not independently verified runtime fixes. RVR2 and its original gap status remain historical evidence about r2. The recommended next step is a combined design review of ED1-r3+AF1/AI1 before any separately authorized native implementation.

## Explicit deltas and preservation

R3 replaces two *unimplemented r2 proposals*: mandatory host-supplied effectOrder/manifest with live-profile stageRouted derivation, and equipment-specific eqr1/eqb1 keys with fixed library dor1/dob1 keys over workspace/namespace/named resource fields. All remain69 ASCII characters; packet eqp1 correlation stays distinct. New immutable ordering-family metadata prevents conflicting field/release definitions under one namespace, while different root/effect layouts can identify the same resource. No existing user or archived database needs conversion, and none is converted.

GraphSpec stays unchanged. Passive graph/profile validation shares existing compiler/schema rules and cannot certify executable brands. Shared runtime owns order/leases/permits/recovery; applications own true domain identity, revision allocation, authorization, business semantics and server adapter code. FBP stream order remains per connection, not global completion order; this bounded durable extension adds declared resource sequencing across runs. Arbitrary JavaScript purity, provider truth, universal deadlock freedom and all graph shapes remain outside that guarantee.

The structured files configure registered pure rule implementations and describe required trusted adapters. No general expression evaluator, scheduler, agent framework or application generator is added. T4 owns loader and data→runtime handoff before its consumers; T7 documents verified behavior later, eliminating an upstream dependency on unfinished docs/tooling. Existing T0–T8 tasks and C01–C26 ledger remain the only implementation/proof plan; no duplicate roadmap tasks or numbered slice is invented.

Preserved unchanged: all r1/r2 contracts/plans/reviews/amendments, all eight previous input documents plus RVR2, the earlier verification roots, all kits/frozen participant sessions, 2919 evidence, all archives and existing source/test/config/example files. Existing user edits are neither reset nor stashed. Original source HEAD remains `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; runtime remains schema12/durable next.1. Schema13/next.2 is still a future implementation proposal.

## Verification scope and evidence

Task-owned root: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-r3-gh2_1f_b`. It contains nine preserved input copies/hashes, 504 source-file hashes matched to the previous review, the original checkout/Git inventory, amendment scripts used only to write documentation, extracted document probes, JSON/key fixtures, Notion write receipts and final verification receipt. The receipt records exact commands, exits, links checked and file-preservation counts.

Documentation verification covers actual TypeScript checking of extracted new declaration/transaction/DTO types against existing source types, parsing the fenced JSON examples, independent canonical key fixtures, cross-document condition/owner/reference consistency, Markdown links/whitespace and input/source preservation. Existing r2 probes are reused only for unchanged portions; they do not prove a new public API exists. New key fixtures use the existing canonicalJson utility with independently fixed expected hashes. No future loader, savepoint implementation, graph worker or provider is simulated and presented as passing production proof.

Runtime/DB/process/browser/build/pack/coverage checks are **not run**, appropriate to this documentation-only request. Native deadline and two-session contention scenarios remain future C assertions with real PostgreSQL paths. No test run against r2 is claimed to demonstrate a behavioral red for an unimplemented API. No independent human usability or comparative advantage is established by this amendment or its agent-readable files.

The combined proposal is **ready-for-review** at the design level, with all production proof pending and no task approved for execution. If review discovers contradictory semantics, missing schema/registry relationships or an unsupported graph capability, amend the smallest affected contract/task before implementation. All publication and cleanup remain outside scope.
