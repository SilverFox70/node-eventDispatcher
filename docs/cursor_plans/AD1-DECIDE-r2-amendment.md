# ED1-r2 — ER01–ER08 amendment and verification record

December 5, 2026. Documentation-only correction authorized by the user. The [ED1-r1 contract](nodedispatcher-durable-demo-execution-contract.md), [protocol](nodedispatcher-durable-demo-view-protocol.md), [plan](AD1-DECIDE-plan.md) and [RVR1 review](AD1-DECIDE-review-r1.md) remain unchanged historical inputs. Original evidence/archives, kits, frozen AI runs and 2919 work are preserved.

Current proposal: [execution contract ED1-r2](nodedispatcher-durable-demo-execution-contract-r2.md), [view/action protocol ED1-r2](nodedispatcher-durable-demo-view-protocol-r2.md) and [bounded task/proof plan ED1-r2](AD1-DECIDE-plan-r2.md). Source baseline remains master `04c340d961ec8042b1fe4ff7d723ae6deb79377c`, schema12 and durable next.1. Schema13/v2 profile/next.2 remain future implementation identities. No repository runtime/UI/test/configuration change, migration, service, commit, push, package publication or deletion is part of this task.

**Disposition:** all eight review findings are addressed in the authored r2 proposal; runtime correctness and independent review are not claimed from that disposition. Implementation tasks remain unreleased. G1–G7 in the r2 plan describe proposal readiness, not passing production acceptance.

## Finding-to-amendment map

This table links to the one canonical C01–C26 condition ledger in the r2 plan. It does not create another acceptance matrix or alter the preserved r1 review.

| Finding | Chosen correction / owner | Required production evidence, still pending |
| --- | --- | --- |
| ER01 | Each branch emits CheckedRequest with the complete SavedRequest; the three-check mapper requires canonical root/subject equality and preserves context through review. Explicit accepted and final-result merges. T5 owns graph values, adapter consumes AcceptedContext | C17/C26: exact provider payload after both joins/restart and mixed-root refusal before any route/effect |
| ER02 | Keep ingress IDs1–128. One canonical SHA256 scheme makes eqr1/eqb1/eqp1 keys exactly69 ASCII characters; retain and compare full IDs/binding/fingerprint. T4/shared host key owner | C01/C02: legal boundary IDs/revisions, exact golden keys/replay and conflicting-content refusal; no truncation/core-limit change |
| ER03 | A later blocked revision may compute but cannot claim or prepare. Retain the existing monotonic operation-insertion guard; no newer operation exists to prevent older approved work from preparing. T2 predicate/T3 execution | C07/C08/C10: older approval→effects2 then3, decline/cancel→no earlier effect then3, mixed legacy preservation |
| ER04 | Order waiting spends no claim. Pin prePermitClaimLimit3 for eligible never-permitted takeover of the same step/operation; one operation permit CAS remains the send allowance. Possible invocation prevents all further send claims regardless of unused allowance | C07/C09/C12: blocked restart epoch0, prepared takeover epoch2/same operation, exhausted3 hold, permit ambiguity stays held |
| ER05 | Short pending reservation, outside-SQL evidence GET, then one connection/transaction locks the host row and commits native command+terminal host receipt together. Fixed transaction-aware SDK methods reuse native owners; full native command fingerprints checked | C23/C24: simultaneous identical attempts, before-commit rollback, after-commit lost reply, immutable terminal replay, different-key conflict, no duplicate send/route |
| ER06 | Exact NodeDetailView carries request/admitted revision/job/run/node/origin and its own readVersion/readAt. Client epoch+identity guard rejects old responses even when abort races | C20/C21: two runs sharing origin, different page/detail read versions, delayed response after selection switch, correct visible freshness |
| ER07 | Explicit T1/T2/T3 path-availability table. T2 proves staging/classification/legacy-v2 position fences; T3 proves the first valid routed claims/permits; T5 the actual review recipe. No guard-closed permit rejection counted as red | Staged C06–C10/C23/C24 evidence closes only its named portion; no downstream helper borrowing or test-only guard bypass |
| ER08 | Explicit CommandTarget union offers review choices without a decision/key. Submitted Command adds a decision/key and rejects choices. T6 owns public types and wire validation | C22/C25 positive/negative type fixtures plus server/API/browser validation |

## Transaction choice and scope

ER05 removes, rather than tries to repair, the native-commit→terminal-host-write gap in r1. The existing withDurableTransaction already owns one connection and domain queries; the proposed fixed native command methods extend that scoped object. They return ordinary applied/refused results so the host can save a truthful terminal receipt atomically; SQL/connection errors roll back the whole native/host transaction. Provider evidence lookup and sending never execute under that SQL lock. The existing pool-owned APIs remain supported and share their private command bodies with these methods; no second signal/cancel/reconcile engine is introduced.

This is a deliberate extension of the proposed T3 SDK work and T6 host integration. It does not merge graph completion with domain confirmation, add a generic outcome-writing API, or authorize a production implementation now. Exact interfaces, refusal behavior, lock order, local transaction timeouts and custody lifetime are in the r2 contract/protocol.

## Why graph wiring did not supply this ordering automatically

The ordering guarantee implemented by this repository is [FIFO per connection](../architecture/packets-and-channels.md), with [separate graph-run lifecycle/identity](../architecture/runtime.md). A graph's parallel checks can finish in different orders and a keyed join correctly collects them. Two different request revisions, however, are two admitted jobs/runs with their own execution state. They are not automatically packets passing through one shared per-request sequencing node.

Thus revision2 can wait for review while revision3 completes checks, without either run violating its connection order. That does not authorize revision3 to dispatch first against the same business resource. R1 incorrectly allowed that later preparation while preserving a guard that could then block older preparation, and failed to separate order waiting from claim consumption. Those were proposal inconsistencies, not an observed regression or evidence that flow-based structure is ineffective.

R2 makes the missing relationship explicit: admission registers immutable per-resource revision order; the declared external class, store and worker enforce it before claim/preparation and again at permit. Application authors supply the resource identity, but do not hand-code a separate scheduler or decide whether to bypass the fence. Unrelated resources still progress. No universal exactly-once effect guarantee or external rollback is inferred from FIFO or a diagram.

## Verification and preservation

Task-owned evidence root: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-r2-mece_zvm`. It contains the four preserved input copies/hash manifest, 504 source/test/config/example hashes, pre/post Git state, amendment scripts used only to write docs, extracted document-type probes, key/dataflow checks and final verification receipt. These artifacts are local evidence, not production code or a new runtime.

Verification scope is document/interface consistency, actual TypeScript checking of extracted DTO definitions, deterministic key golden fixtures, complete-root value-flow examples, condition/task ownership checks, local Markdown links/whitespace, Notion source hashes/relations and input/source preservation. Passing those checks resolves the reported document contradictions; it does **not** satisfy the planned DB, multi-session, process, browser, accessibility or measured runtime-coverage assertions. Those checks are not run in this documentation-only task.

Recommended next step: a focused review of ED1-r2's new ordering/claim and atomic command-transaction choices before executing T0 or native implementation. Preserve r1/RVR1 and all earlier archives when reviewing or amending again.

## Document verification observations

Extracted r2 DTO/value types compiled with the pinned TypeScript toolchain against actual core Json/GraphSpec types. Five expected-negative assertions covered a preselected review decision, choices on a submitted command, a check without its request, and details without readVersion or runId. The new command-transaction interface also compiled against actual SDK source types using an isolated source-resolution config. No emitted repository build or installed-package execution is claimed.

Eight independent golden key fixtures (IDs1/128, distinct long IDs and revisions2/2147483647) matched the unchanged existing canonicalJson utility and SHA256, producing24 bounded69-character keys. Automatic/review value examples retain the full root and distinguish mixed-root snapshots. These are document/value witnesses, not execution of the future graph or scheduler.

Initial temporary probe setup attempts are retained: one omitted explicit Node types; another lacked package self-import resolution without a repository build. Adding --types node and a new temporary paths config resolved them. No dependency install, global settings or repository configuration was changed, and these setup failures are not product regressions. Final Markdown/source/Notion preservation checks are captured in the task receipt.
