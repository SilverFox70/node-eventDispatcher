# ED1-r4 and AF1-r2/AI1-r2 readiness review

Review RVR4, December 6, 2026. **No new readiness gap established in the native safety or structured-adoption contracts. One P1 interface gap remains in later T6 projection composition (ER17).** This is report-only; all reviewed revisions remain unchanged and no implementation task is released.

## Scope and freshness

Reviewed together: [ED1-r4 execution](nodedispatcher-durable-demo-execution-contract-r4.md), [view/actions](nodedispatcher-durable-demo-view-protocol-r4.md), [task/proof plan](AD1-DECIDE-plan-r4.md), [amendment record](AD1-DECIDE-r4-amendment.md), [AF1-r2](nodedispatcher-adoption-framework-r2.md) and [AI1-r2](nodedispatcher-adoption-instructions-r2.md). Existing L1–L10/R1–R10 and C01–C26 remain the source/proof ledger. No new requirement, app, scheduler, interpreter or duplicate acceptance matrix is introduced.

HEAD remains `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; runtime is still schema12/durable next.1. Current source was checked independently at transaction ownership, worker/outcome handling, profile preparation, schema metadata, package boundaries and progress-query isolation. Live Notion copies of the six inputs and the eight related tasks were fetched; document Source SHA256 values match local inputs and fetched documents are not truncated. This is local/Notion planning, not Jira work; no Jira or Figma discovery is claimed.

Evidence root: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-r4-review-komjcc_4`. It retains 22 prior input copies/hashes, 504 source/test/config/example hashes, the checkout/Git inventory, the read-only transaction boundary trace, Notion records and final verification receipt. All older evidence roots, archives, kits/frozen sessions and 2919 resources remain untouched.

## ER17 — Define the transaction owner that supplies the combined read-only snapshot

**P1, shared-interface/dependency ownership gap.** Governing requirement R7; existing C20/C21; primary owner F02-UX T6, consumed by T7/T8. This does **not** block independent T0–T5 design or native implementation planning.

The view protocol's **Snapshot and partial-data rules** requires readEquipmentProjection to combine domain rows, durable progress and exact origin/manifest reads in one caller-owned **Repeatable Read Read Only** transaction. It proposes `/postgres` queryRunInTransaction(query, scope, request, authorize), which needs a caller-supplied executor on that transaction. It does not identify a supported connection/transaction entry point supplying that executor to the equipment host.

Current source distinguishes the available owners:

- [`openPostgresStore.withDurableTransaction`](../../packages/durable/src/postgres/index.ts) exposes query/staging on a checked-out client, but calls inTransaction without an isolation argument. It therefore uses the default Read Committed mode. Its documented public interface has no read-only/isolation option, and public transaction-control SQL is deliberately rejected.
- Private [`inTransaction`](../../packages/durable/src/postgres/transaction.ts) already supports repeatable-read-only, but is not a package export. [`queryRun`](../../packages/durable/src/query/progress.ts) uses it correctly for durable reads; that standalone query cannot carry the application's domain reads into its private callback.
- The current root and [Next fixture manifest](../../fixtures/next-consumer/package.json) do not declare pg directly; it belongs to the [optional durable package](../../packages/durable/package.json). Choosing a new host-owned pg pool would need an explicit dependency/lifetime owner and installed-consumer proof. A transitive hoisted driver or import of private durable files is not the declared package boundary.

**Consequence:** the T6 executor must add an unspecified public transaction API, choose a new host driver/pool dependency path, or incorrectly compose separate/Read Committed reads. The required snapshot semantics themselves are settled; their supported producer/consumer bridge is not. This is not a claim that Repeatable Read is impossible, that the shipped durable query is broken, or that every internal pool mechanic needs a separate product decision.

**Conditional failure trace:** a caller reads domain currentRevision2; another transaction admits revision3; the old revision2 durable run completes; a later independently read durable page reports that completion. Combining domain2 with completed old-run state can present revision2 as current even though those facts never coexisted in the required shared snapshot. Existing authorization and confirmation fences may still prevent a bad write, but they do not make that DTO internally consistent. This trace is not an executed PostgreSQL test or a reproduced v2 bug.

**Smallest recommended amendment:** name one typed query-only read-transaction entry point in the durable `/postgres` API, reusing its existing private pool and repeatable-read-only primitive. Specify callback lifetime/workspace binding, read-only executor shape, rejection of staging/native mutation/transaction control, pending/error/connection cleanup and the exact host composition sequence. Keep the mutable withDurableTransaction contract and command mode unchanged. This avoids a second host driver dependency. If a host-owned pool is deliberately chosen instead, record its direct dependency, ownership/lifetime and bounded scope explicitly rather than relying on hoisting. These are recommendations for a small T6 contract addendum, not APIs approved or implemented by this review.

**Proof addition to existing C20/C21:** use the actual public reader and readEquipmentProjection. Assert the database reports repeatable-read and transaction_read_only on the same client used for domain and durable queries. Pause between those reads while another session advances the domain/run state; assert a consistent earlier or later snapshot, never the mixture above. Attempt mutation/staging and verify refusal/rollback; prove connection cleanup on exceptions/unawaited work. Installed package/Next proof must resolve only declared exports/dependencies. Preserve standalone queryRun and mutation-command tests. This extends the existing ledger; no new runtime test is run now.

## ER12–ER16 review disposition

| Prior finding | Current design assessment | Existing owner / future proof |
| --- | --- | --- |
| ER12 transaction exclusion | Resolved as a concrete proposal: synchronous mode reservation, one mutator/run, no overlapping public operations, poisoned callback despite catch, preserved no-native v1 behavior | T3/T6; C16/C23/C24 actual same-client and multi-session proof remains pending |
| ER13 pre-permit failure | Resolved as a concrete proposal: RoutedPreparation union, immutable failure receipt, atomic failed step/run/outcome/release, original-claim replay; stale/pin/permit/unknown errors distinct | T3; C05/C09/C17 actual worker, DB and acknowledgment proof pending |
| ER14 policy compatibility | Exact v1/v2 presets and rule/provider/binding/root equality are now specified; broad shape validation is distinct from POLICY_CONFLICT | T4/T5; C17/C26 actual configured-rule and old-pin proof pending |
| ER15 passive index | Trusted producer, fixed offline index, source-unit/copy identity, complete metadata assembly and runtime parity are named; data imports no adapter or runtime authority | T4 with T1 validator; C04/C26 installed/offline/no-callback/runtime parity proof pending |
| ER16 scenario representation | Case and fixture identities are separate; policy schemas, per-resource revision arrays and finite forbidden-effect observations are representable; original invocation is distinguished from recovery resend | T4/T7/T8; C26 and C07–C19 trace/absence proof pending |

The supported graph/profile boundary remains coherent: existing typed ports/DAG/bounded edges and operators, pinned resource/sequence declarations, admission-time order registration, cross-run gates before claim/preparation, a bounded pre-permit lease budget distinct from one send permit, retained uncertainty and monotonic paired operation/order release. No proof of arbitrary JavaScript purity, provider honesty or universal deadlock freedom is implied. Business meaning, authorization and trusted adapter implementation stay with the application.

The adoption framework's fixed schemas, reference/preset checks and per-resource observations do not require a new graph interpreter or general rule language. Structural/reference validation remains distinct from actual rule correctness and provider traces. Current schema limitations were checked against the source; relational loader checks must remain bounded named checks, not silently enable unsupported schema keywords or executable bundle content. T4's implemented schemas/index still need their assigned tests; document parsing alone is not that evidence.

## Task handoffs and sibling disposition

| Path / owner | Disposition |
| --- | --- |
| T0 owned setup/baseline | Independently reviewable; capture missing current baseline before production edits. No resource work authorized here |
| T1–T3 native declarations/staging/workers/commands | No new contract-readiness gap found; dependency order and native proof portions remain as assigned |
| T4–T5 metadata/admission/business graph | No new readiness gap found; offline metadata is not runtime availability, and later review fixtures close only with their real graph capability |
| T6 combined projection | ER17 must settle the supported read-transaction carrier before this part is implemented |
| T7 shared human/agent guide | Cannot claim a verified projection/API journey before T6's actual supported entry point and tests exist |
| T8 final integration | Remains pending; consumes C20/C21 through ER17's eventual owner, without replacing native or bundle proofs |
| Existing v1 transactions, pure worker, linear operations, standalone queryRun, editor/live fixture | Preserve existing behavior; no source change or retrofit from a design review |

A caller-owned mutable connection and standalone queryRun are individually valid existing interfaces; neither is relabelled as a combined read-only snapshot. That distinction is the only new finding, not a reopening of command exclusion or pre-permit failure policy.

## G1–G7 and scoped readiness

| Gate | Scoped verdict |
| --- | --- |
| G1 exact interfaces | PASS for reviewed native/adoption contracts; GAP for T6 read-only connection owner/API/dependency bridge |
| G2 ownership/handoffs | PASS for T0–T5 and library/host/provider separation; T6 carrier owner must be explicit, T7/T8 consume it |
| G3 executable conditions | Existing C rows cover ER12–ER16 outcomes; C20/C21 need the actual supported reader entry point before implementation proof can close |
| G4 recovery | PASS for specified command rollback, failure receipts, possible-permit hold and paired release; combined-reader error/lifetime cleanup belongs in ER17 |
| G5 bounded tasks | T0–T5 remain independently reviewable; T6–T8 affected projection scope waits for the small addendum; no broad refactor or second app |
| G6 commands/baseline/coverage | Actual package scripts and existing measurement owners remain applicable; historical baseline does not waive T0 capture. No runtime gate or coverage measured here |
| G7 integrated acceptance | T8 ownership retained; actual configured graph/provider/host/CLI/browser and C20/C21 reader proof remain future obligations |

**Native/adoption design readiness remains ready-for-review; T6 projection composition is blocked-on-decision for ER17.** Do not silently change the preserved plan's original global readiness label or infer execution approval. No implementation task is released by this report. ER17 does not need to delay separately authorizing T0 and then the native T1–T3 work in dependency order; it must be settled before affected T6 implementation and final T7/T8 acceptance.

## Checks and next step

Performed: source/document reconstruction, command/failure/recovery/metadata and human/agent walkthroughs, package/export checks, six live Notion input checks, input/source preservation and documentation integrity/whitespace. Prior extracted type, JSON-example and key receipts apply to unchanged inputs; no repeat runtime suite was needed. No future transaction API, loader, index generator or fixture was implemented or simulated as production proof. No database, service, worker, provider, browser, build, pack, migration or coverage run occurred.

Recommended sequence: keep ER17 as a small documentation addendum owned by T6; independently, the next executable step is **T0 only**, if the user explicitly authorizes it, followed by the reviewed native milestone. Do not restart the whole design or create another framework revision solely because a later projection carrier remains to be specified. Preserve all prior revisions, evidence and archives; no commit, push or publication is authorized by this review.
