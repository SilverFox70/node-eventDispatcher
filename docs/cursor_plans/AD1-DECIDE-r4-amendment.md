# ED1-r4 / AF1-r2 / AI1-r2 amendment record

December 6, 2026. **Documentation amendment complete for review; implementation tasks released: none.** User authority: resolve ER12–ER16, update the repo and Notion, preserve all prior revisions/evidence/archives, and do no implementation, commits, pushes or publication. Exact new APIs/schema choices are authored proposals under that direction; they are not claims of shipped support or approval to execute.

## Current authored artifacts

| Artifact | Owns |
| --- | --- |
| [ED1-r4 execution](nodedispatcher-durable-demo-execution-contract-r4.md) | Native command-mode exclusion, retained pre-permit failure, reusable order declarations and existing durable lifecycle |
| [ED1-r4 view/actions](nodedispatcher-durable-demo-view-protocol-r4.md) | One-command host composition, abort mapping and truthful failed-before-permit observation |
| [ED1-r4 plan](AD1-DECIDE-plan-r4.md) | Single C01–C26 ledger, T0–T8 dependencies/allowlists, proof levels and readiness |
| [AF1-r2 framework](nodedispatcher-adoption-framework-r2.md) | Strict bundle versions, policy compatibility, passive index/assembly/parity, case/fixture identities and expected observations |
| [AI1-r2 instructions](nodedispatcher-adoption-instructions-r2.md) | Shared human/agent workflow using the trusted index, exact presets, fixture schemas, authorization and recovery |

Historical inputs [r1](AD1-DECIDE-plan.md), [r2](AD1-DECIDE-plan-r2.md), [r3](AD1-DECIDE-plan-r3.md), [AF1-r1](nodedispatcher-adoption-framework-r1.md), [AI1-r1](nodedispatcher-adoption-instructions-r1.md) and [RVR3](AD1-DECIDE-review-r3.md) remain unchanged. L1–L10/R1–R10 remain the requirement source; the five review findings refine those requirements without adding a new app, scheduler, interpreter or numbered roadmap slice.

## Chosen ER12–ER16 resolutions

| Finding | Chosen observable contract | Owner / existing proof rows |
| --- | --- | --- |
| ER12 | New command-mode reservation is synchronous; at most one mutating native command/run per callback; overlapping operations, stage mixing or a second mutator reject TRANSACTION_COMMAND_CONFLICT before second SQL and poison the callback. Caught violations cannot commit. No-native v1 query behavior preserved | T3 transaction owner + finite infrastructure code; T6 one-command host composition; C16/C23/C24, T8 |
| ER13 | Guarded preparation returns prepared or a committed failed-before-permit receipt. Runtime-owned deterministic identity/request validation atomically saves failed step/run/outcome/receipt and no-invocation release. Pure commit stays closed; stale/possible-permit/unavailable-code/unknown errors have distinct no-fabricated-failure outcomes | T3 private preparation/failure writer, receipt/migration/worker branch; C05/C09/C17, T8 |
| ER14 | Canonical equipment presets remain v1 threshold2/v2 threshold1, both deny restricted-kit and preserve reason precedence. Rule policy, provider policy, binding and retained root agree. Well-shaped conflicting data gives POLICY_CONFLICT before runtime; a digest alone cannot redefine a policy | T4 preset/index validation and host binding; T5 actual rules; C17/C26, T7/T8 |
| ER15 | One trusted build emits a bounded passive index from definition/source manifests. Fixed offline loading and trusted runtime preparation share exact descriptor data assembly; catalog/contracts/components/rules/providers/fixtures resolve with source/digest parity. No runtime adapter import for offline metadata | T4 definition/index/build/copy/loader/assembly/server registration; T1 passive validator; C04/C26, T5/T7/T8 |
| ER16 | Distinct case id and fixtureId; policy-specific fixture schema pairs; typed per-resource revision arrays and finite forbidden-effect tokens, alongside aggregate counts. Expected observations do not execute actions or impose a global order | T4 scenario/index schemas and registered fixed fixtures; T7 complete copied starter; C26 and existing C07–C19/T8 actual trace proofs |

R3's private savepoint rollback, paired operation/position release, stable receipt semantics, one possible permit, exact graph identity/freshness and root/effect declaration guards remain. ER12 corrects the false assumption that the old pending set already rejects awaited overlap. ER13 supplies the previously missing terminal event; it does not make arbitrary external exceptions a permanent failure or permit release of uncertainty.

## Data and proof boundaries

The proposed manifest/schema is nodeflow.adoption version2 with an exact installed registry identity/digest; scenarios version2 gains fixtureId and expected effectOrder/forbiddenEffects. Business rules/identities/provider/effect-order formats stay version1. Earlier unimplemented formats remain historical, with no conversion or archive rewrite. The illustrative registry digest in the document is not a usable generated index or a passing bundle. T4 ships the actual full six-file starter/index; T7 verifies copied instructions after that implementation exists.

Trusted index generation is metadata serialization, not executable app generation. Source hashes exclude generated index/bundles/output to keep code→index→bundle identity acyclic. File hashes check consistency under a trusted build/install boundary; they do not sign authority or prove provider/JavaScript semantics. Offline validity is structural policy/reference/wiring alignment. Actual rule evaluation, order, forbidden effects and recovery still need the native/owned-runtime acceptance path. An independent human trial remains distinct from agent or automated checks.

Producer/consumer chain: T1 native passive validation → T2 schema/order → T3 guarded worker/command/failure capability → T4 trusted descriptor/index and one bundle loader/assembly/host → T5 real branches/presets → T6 actual view/actions → T7 shared human/agent instructions → T8 composed proof. T4 owns metadata before its runtime handoff, so there is no backwards dependency on T7 or runtime services to validate offline. Existing environment T0 remains separately bounded, with no execution authorized now.

## Verification and preservation

Task-owned evidence root: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-r4-_wjyyrha`. It retains 16 prior input copies/hashes, 504 source/test/config/example hashes, original checkout/Git inventory, amendment scripts used only to write documentation, extracted new-type probes, fenced-JSON/example checks, proof-owner/ledger checks, Notion write records and final verification receipt. Source HEAD remains `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; current implementation remains schema12/durable next.1.

Verification checks only authored-document consistency: extracted new result/receipt/command types against existing source types, JSON example syntax and field relationships, canonical policy/case observations, stable C01–C26 ownership, local links/whitespace and source/input preservation. Existing unchanged key/type receipts are reused only for what they prove. No future transaction guard, failure writer, index loader, fixture or provider implementation is constructed or simulated as passing runtime proof. Receipt files record actual commands/exits and any setup correction separately.

No DB, migrations, worker/provider services, browser, build, pack, broad test suite or coverage run occurs in this documentation task. Those remain future T0–T8 obligations. All archives, 2919 evidence, kits/frozen sessions and earlier raw verification roots remain untouched; no cleanup or publication occurs. All earlier plans/reviews and unrelated checkout files are preserved.

The combined proposal is **ready-for-review** as a design, with all implementation/runtime/coverage proof pending and released tasks **none**. Recommended next step is a bounded combined review of ED1-r4 and AF1-r2/AI1-r2 before separately authorizing native work. Review conclusions must continue to distinguish design closure, implementation, behavioral proof, usability and publication.
