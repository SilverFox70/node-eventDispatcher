# Execution plan: consolidate the schema 12 durable improvements

Contract version: 2

Revision: SC12-r1 · December 2, 2026

Status: approved-for-execution

Released tasks: T0–T6 under SC12-r1, explicitly approved by the user on December 2, 2026. Keep local; no commit/push/PR/merge/publication or another app. Approval supersedes the original planning-only release statement; no behavior/contract revision is changed.

## Outcome and authority

Make the reusable durable improvements learned in IAW-2919 one coherent, verified product candidate on the current master base. Consolidate caller-owned staging, safe prepared abandonment and attributable mismatch settlement before starting another application. Schema 12 is the intended durable baseline, subject to the acceptance below. Core remains independently usable without PostgreSQL.

The product has no external users. Do not spend this work on customer upgrades, compatibility shims, deprecation periods, old-binary coexistence or database downgrade support. Internal fixtures and APIs may change coherently. Keep the existing 001–012 migration chain for this bounded consolidation: rewriting all earlier DDL offers no demonstrated benefit and would obscure the reviewed delta. Running that chain on an empty database is setup, not a promise to support old deployments. A later schema cleanup remains possible.

Preserving the original app/pack/evidence is a research-provenance obligation, not a requirement that the future product keep every spike interface. Safe restart, durable identities, transaction rollback and evidence-bound recovery remain product correctness requirements even without users.

### Requirements provenance ledger

No Jira ticket is being executed; IAW-2919 is an evidence source, not this work's scope. Ticket-breakdown and live Jira/Confluence freshness are N/A. The current user conversation is authoritative; no external ticket lookup is required.

| Row | Source and disposition |
| --- | --- |
| L1 | User: update discovery direction and prepare a concrete consolidation/verification plan before another app. → R1, R7. |
| L2 | User accepts carrying forward the schema 12 learnings while preserving future options. Prior answer names staging, abandonment and mismatch as the proposed reusable set. → R2–R4; exact API proposal below is reviewable plan choice. |
| L3 | User: no one uses the product yet; do not worry about users adjusting/upgrading. → R5 and explicit exclusions. |
| L4 | Existing discovery/handoff: preserve worktrees, packs, original local files and unpublished branch; no push/PR/merge/publication. → R6. Current request changes planning direction, not these preservation boundaries. |
| L5 | Repository verification/module rules: one runtime, proof at actual consumer/DB/process boundaries, meaningful conditions and changed-file coverage. → R7, I1–I5. |

## Provenance and baseline

- Planning checkout: `master` / `7012bf358100db04af0de2ef7a20c57975c62f0c`. Runtime remains the schema-010 master baseline. Existing dirty state comprises the ongoing discovery/map/handoff documents and correction patch; preserve `.DS_Store`, `.feedback-log/`, `docs/cursor_plans/PR-40-execution.md` as unrelated local state.
- Reference runtime: `codex/docs-current-roadmap` / `da295aaa56b74ea27254620707e5ad3f503efdb2`. Inspect/extract commits `14d245b342cc42d85149ecd878ebd8485e41ea77` and `da295aa` separately. Do not merge that branch's other history or move its ref.
- Reference app: `spike/durable-preferred-phone` / `889da1159ab96c8519529f1d69601d277425933a`, at the path in the [findings evidence register](nodedispatcher-product-discovery-findings.md). No writes, dependency changes or full acceptance rerun there.
- Read source owners: durable `postgres/{index,stage,run-timing,external-prepare,external-invoke,reconcile,reconciliation-target,outcome,migrate,transaction}.ts`, `operations/model.ts`, `reconciliation/model.ts`, `signals/inbox.ts`; U's added `postgres/prepared-abandonment.ts` and migrations 011/012; named tests below; current adoption/packed harnesses.
- Guidance read: AGENTS, documentation map, architecture/decision/roadmap, development guide, scope/module/readability/verification rules and plan-and-review runbook. Planning uses batch-plan and execution-contract v2. No `.cursor/rules` directory exists here; Realberry-specific persistence/UI rules are inapplicable to this library-only scope.
- Node/npm pins: `26.13.0` / `11.20.0`; root lock SHA-256 before this plan is `c058f82924ae53704f32e5f03ba9a1e24ad7302ddcfb4d9c8747a4e0051bdaad`.
- [Baseline index](../agent-baselines/INDEX.md) contains only historical `fbp-pre-modernization-r2`; it does not apply to current durable code. S50/S51 and U receipts are historical evidence, not a current consolidated baseline. T0 captures only the necessary missing baseline in an isolated source copy. No baseline build/test was run while planning.
- Earlier version-only candidate U + metadata patch passed offline workspace installation/builds. It did not verify DB behavior, fresh schema installation or integrated recovery. Its `1.0.0-proof.da295aa` label is historical, not the next product candidate identity.
- Feedback search found no prior logs matching caller-owned staging, abandonment, mismatch or schema 12. Relevant current lesson is the user's correction: zero users removes customer migration obligations; it does not remove effect/recovery correctness.

## Solution contract — approved SC12-r1

| Requirement | Intended outcome |
| --- | --- |
| R1 ← L1 | One consolidation candidate based on master, using reviewed reusable deltas only. Do not start the shipment example/second app until T6 accepts it. |
| R2 ← L2 | Both store-owned and caller-owned PostgreSQL staging share one submission implementation. Business changes and obligation admission commit or roll back together when the caller obeys the transaction contract. |
| R3 ← L2 | Only never-invoked work can be abandoned through the prepared-abandonment command. Release obsolete prepared reservations only when no linked queued run still needs them. Preserve invoked/uncertain effects and retained identities. |
| R4 ← L2 | Exact authorized mismatch evidence can fail the original uncertain invoked step atomically, with no success output/successor or resend, then unblock a later eligible resource revision. |
| R5 ← L3 | Fresh setup produces schema 012. Use a unique candidate package identity and coherent internal consumers. No customer migration/downgrade/coexistence deliverable or compatibility alias. |
| R6 ← L4 | Original app, proof packs, generated outputs, local assets and reference branch remain untouched. New builds/tests use isolated candidate outputs and disposable DBs/providers. |
| R7 ← L1/L5 | DB/process/installed-consumer assertions and per-file coverage establish the complete composed behavior before another app. Failed/not-run/unavailable remain distinct; publication is separate. |

Invariants: I1 one production runtime/compiler and one durable orchestration owner; I2 no automatic replay of an ambiguous send; I3 exact workspace/run/step/operation/revision/pin attribution before settlement; I4 stable job dedupe and immutable invocation/effect evidence; I5 rollback/cancellation cannot be advertised as undoing an external effect.

### Exact public boundary proposal

Keep U's narrow APIs as the approved consolidation interface, not a permanent compatibility commitment:

```ts
type SubmissionQuery = <Row extends Record<string, unknown>>(
  sql: string, values: readonly unknown[],
) => Promise<{ rows: Row[] }>;

stageInTransaction(query: SubmissionQuery, workspaceId: string,
  input: Submission): Promise<StagedRun>;

abandonPreparedRunInTransaction(query: SubmissionQuery,
  scope: StepScope): Promise<'stale' | 'invoked' | 'abandoned'>;
```

Exports live at `event-driven-design-durable/postgres`. `Submission`, `StagedRun`, `StepScope` and `CommittedStep` retain their source-declared fields. A staged replay returns the same `runId` and `created:false` only for the same submission fingerprint; changed payload/pin/revision/timing under the same workspace/job refuses `INPUT_CONFLICT`. Reusing only the job ID while generating new packet identities is not necessarily an identical submission; fixtures reuse the exact admitted envelope.

The caller-owned executor is a **trusted integration boundary**: every statement uses the same open Read Committed transaction; caller awaits every call and lets errors abort the transaction. This function does not own BEGIN/COMMIT, enforce transaction lifetime, detect another connection or enforce isolation by itself. No generic ORM dependency or SQL-placeholder conversion is added. Direct `pg` is the neutral consumer proof. The app's Prisma adapter remains evidence, not product code to copy blindly. The store-owned callback continues to enforce its existing scope/pending/error checks and delegates staging to the same implementation.

Invalid workspace refuses `INVALID_WORKSPACE` before executing SQL. Malformed submission refuses `INVALID_SUBMISSION`; valid scope object with invalid UUID/identifier refuses `INVALID_STEP_SCOPE`. Missing/noncallable executor and caller-owned lifetime misuse are outside the trusted executor preconditions; do not invent protected error semantics for them or silently claim they are checked. SQL/connection failures propagate for caller rollback. If supporting untrusted executors becomes a requirement, return to planning rather than add a false capability wrapper.

Prepared abandonment returns `stale` for absent/nonqueued/expired run, `invoked` when any linked operation has invocation evidence, and `abandoned` after cancelling an eligible run and closing waits/partial joins in the same transaction. No work is sent. General cancellation still marks existing invocation-intent uncertain and preserves that history. Application authorization and business-revision preconditions execute in the caller before abandonment; this low-level API is not an authenticated endpoint.

Final operation states include `prepared | abandoned | invocation-intent | uncertain | succeeded | mismatch`. Preserve U's reconciliation command fields (`operationId`, `stepId`, `actorId`, `commandKey`, `mode`, `expectedRevision`) and exact binding (`operationId`, provider/business/resource identity, resource revision, fingerprint, policy version). Evidence is binding + `evidenceRef` and one of `succeeded/value`, `inconclusive/reason/reviewAfterMs`, `mismatch`. Result adds `{status:'mismatch', revision, receipt}` to existing succeeded/inconclusive results.

Mismatch succeeds only for the original invoked step, uncertain operation, one operation link, active run, matching profile/policy/binding and expected revision. It stores failed step/outcome `PROVIDER_MISMATCH`, operation `mismatch`, revision increment and `MISMATCH` audit together; receipt has `outputPacketId:null`, `successorId:null`. A two-node fixture with no other ready work ends `failed`. No domain apply occurs. A later distinct operation revision may proceed; the mismatched operation identity cannot be reopened/reprepared.

Existing refusal order remains U's: validate command/scope; authorize/provider/pin checks before evidence lookup; re-read/refusal under transaction locks; current revision/state checks before commit. Expected codes include `RECONCILIATION_FORBIDDEN`, `VERSION_UNAVAILABLE`, `INVALID_PROVIDER_EVIDENCE`, `STALE_RECONCILIATION`, `ALREADY_RESOLVED`, `EXTERNAL_OPERATION_HELD`, `RUN_TERMINATED`, `PROFILE_INELIGIBLE` as reached by valid fixtures. Inconclusive/foreign evidence never becomes permission to resend. Routed external operations remain ineligible; do not remove their guards.

### Package and schema policy for this candidate

Approved SC12-r1 choice: use durable `1.0.0-next.1` for the consolidated candidate, matching root lock workspace metadata. Core/artifacts/editor remain their existing versions unless their own API changes, which are excluded. Keep the exact core peer requirement. The generated adoption workspace derives actual package versions from manifests. The earlier proof-version patch supplies reusable mechanics, not a patch to apply blindly with its old revision-specific label.

This is an unreleased candidate label, not a stable-version or publication decision. Record actual source revision + dirty delta, tarball SHA-256/integrity, package versions, schema level, Node/npm and executable pins in the receipt. Current `migrate()` is the explicit setup/check entry point; opening the pool alone does not validate schema. Repeated setup is idempotent, a schema newer than 012 refuses. Do not add auto-migration to every store operation.

## Boundary ownership and affected writers/consumers

| Owner / boundary | Disposition and proof responsibility |
| --- | --- |
| `postgres/stage.ts`, store `withDurableTransaction`, public caller-owned staging | Changed to one submission implementation; T1 owns contract and transaction proof. Caller owns authorization/transaction; DB owns uniqueness/commit visibility. |
| `run-timing.ts` (`holdRun`, `runTiming`), `prepared-abandonment.ts`; `commands/cancel-progress.ts` | T2 changes common cleanup; both public cancellation paths must preserve invocation evidence and shared reservations. Progress cancellation's authorization/CAS stays intact. |
| `external-prepare.ts`, `external-invoke.ts` | T2/T3 integrate terminal abandoned/mismatch states; later revisions unblock only for settled predecessors. No send path outside the permit owner. |
| `reconcile.ts`, `reconciliation-target.ts`, reconciliation/operation models | T3 owns exact evidence → atomic settlement, under existing run/resource locks and revision re-read. Adapter owns truthful provider attribution. |
| `outcome.ts`, `signals/inbox.ts` | T2 updates cleanup call signatures with no second cleanup policy. Routed failed outcome, deadline, cancel and wait closure remain regression consumers. |
| `migrate.ts`, migrations 011/012 | T1/T3 deliver append-only DDL; T5 proves clean schema 012 and retained constraints. No supported old-install transition matrix. |
| progress query and editor `src/durable/` | Progress operation state is already string-valued; snapshot must expose new states accurately and read-only. T3 asserts model projection; no UI redesign or new command endpoint. |
| `packages/durable/test/packed.cjs`, package fixture, adoption workspace/drill | T4 updates identity/consumer declarations; T5 owns one integrated installed-consumer acceptance. Existing generic optional-package pack helper reads manifests already. |
| Core runtime, artifact/editor production, app domain writes/provider policies | Preserved. Root type/lint/build and Next acceptance check affected public-consumer integration. No changes to Realberry ingress, provider adapters or its proof harness. |

Applicable provenance: workspace/run and original intent step/link count/expected resolution revision are checked before the settlement writes; request fingerprint and resource revision originate from the retained operation, not arbitrary current app state. Negative rows C08/C12–C15 below prove these relationships. Business owner/generation/row-version joins remain app policy and are not fabricated into the library contract.

## Authoritative condition ledger

All rows are planned proof, not fresh passes. Extend named existing cases where possible. New names below are exact proposed test titles. Tests use valid UUIDs/claims/profile pins and independent DB/provider observations so the stated refusal is reached. One test may cover several rows; no duplicate condition matrix in the future journal.

| ID / owner | Requirement; valid fixture and action order | Exact observable assertion and forbidden effects | Test / proof level |
| --- | --- | --- | --- |
| C01 / T1 | R2; direct pg Read Committed transaction stages one exact request and increments business revision; observer reads before COMMIT, then after | Before: both invisible; after: one run and revision increment. Same envelope returns original run/`created:false` with no second update. | Extend `postgres.test.js` “business revision and obligation commit together…” with caller-owned case; real DB. |
| C02 / T1 | R2; stage+write then throw or lose connection; separately a stale expected domain revision throws | Neither business change nor run commits; thrown SQL/connection/domain error propagates. No worker/provider work. | Existing rollback/disconnect cases plus new “caller-owned staging rolls back with its business transaction”; DB observer. |
| C03 / T1 | R2; two caller-owned sessions enter transactions for same workspace/job; barrier holds winner before commit | Loser INSERT is actually blocked; same fingerprint returns winner; conflicting fingerprint gets `INPUT_CONFLICT`; exactly one run. Include winner rollback: loser creates the run. | Extend `postgres.test.js` “racing jobs resolve…”; DB locks/controlled barriers. |
| C04 / T1 | R2; invalid workspace, then valid workspace+invalid submission; query spy unused | Respectively `INVALID_WORKSPACE`, `INVALID_SUBMISSION`, zero queries. Valid input SQL rejection propagates unchanged. Store-owned leaked/pending/caught-error/nested cases retain existing codes and rollback. | Existing invalid-envelope/store-scope cases; unit + DB. |
| C05 / T2 | R3; queued nonexpired run with prepared reservation, no invoked operation; abandon inside caller transaction then rollback, repeat and commit; separately use legal routed wait and partial-join runs with no external operation to prove cleanup on populated state | Rollback preserves queued/prepared; commit yields `abandoned`, cancelled run, no partial joins/open waits/pending signal payloads. Repeated/absent/terminal/expired target yields `stale`; invalid UUID yields `INVALID_STEP_SCOPE`. Zero sends. | Extend U operations case “prepared abandonment rolls back, preserves shared reservations, and releases the next revision”; existing timing/signals cleanup cases; DB. |
| C06 / T2 | R3; two runs link same prepared operation; cancel/abandon first, then last queued run | First leaves shared operation prepared and next revision blocked. Last releases to abandoned; retained intent/result fields stay null. Same abandoned business key cannot be prepared again (`EXTERNAL_OPERATION_HELD`); distinct later revision sends once. | U operations abandonment case; exact state/resource/provider counters. |
| C07 / T2 | R3/I5; valid run with committed invocation permit or prior uncertain/succeeded effect; prepared abandonment command | Returns `invoked`, preserves history/run. General cancel marks live invocation-intent uncertain and never resends/erases evidence. Timing expiry still wins according to current protocol. | Existing timing “deadline and cancellation preserve provider uncertainty…” plus U abandonment case. |
| C08 / T2 | R3; deterministic invocation/abandonment race with both sessions entered, separately each lock winner; also second run attempts shared prepare | Abandon wins: cancelled/abandoned, invocation fails `RUN_TERMINATED`, zero sends. Permit wins: abandonment returns `invoked`, exactly one send permitted. Shared prepare serializes: link committed first keeps prepared; abandon first refuses new link with `EXTERNAL_OPERATION_HELD`. | New operations case “prepared abandonment serializes with invocation and shared preparation”; two DB sessions/lock observation, no sleep race. |
| C09 / T3 | R4; old revision 1 uncertain after one loopback acceptance; later revision 2 prepared and held; exact mismatch via fresh store | Old operation mismatch, step/run failed in simple linear fixture, `PROVIDER_MISMATCH`, null output/successor, one MISMATCH audit. Old lifetime sends one; later revision subsequently sends once. No success packet/domain apply. | U reconciliation case “an attributable mismatch fails the invoked step without a successor and releases the next revision”; real DB/HTTP. |
| C10 / T3 | R4; inject transaction failure after proposed settlement writes but before commit, then reopen store and retry | All operation/step/outcome/audit settlement writes roll back; old remains uncertain, later held. Exact retry commits once; replay gets `ALREADY_RESOLVED`; no duplicate sends/output. | New reconciliation case “mismatch settlement rolls back atomically and survives reopen”; controlled DB failure, public command, DB observer. |
| C11 / T3 | R4; two commands read same revision; controlled evidence barriers release both; same and distinct command keys in separate cases | One MISMATCH and one outcome only; loser `ALREADY_RESOLVED` after step failure; refusal audit may be recorded. Provider sends unchanged. No extra success/continuation. | Extend “confirmed results remain pinned and competing CAS decisions advance once” with mismatch; DB concurrency. |
| C12 / T3 | R4; guest actor, wrong policy/pin, stale expected revision on otherwise valid uncertain original step | `RECONCILIATION_FORBIDDEN`, `VERSION_UNAVAILABLE`, `STALE_RECONCILIATION` respectively; zero provider evidence lookups where preflight refuses; protected step/operation unchanged. | Existing “authorization, revisions, bindings and pinned output contracts refuse and audit”; add mismatch variant where needed. |
| C13 / T3 | R4; readback has wrong binding/resource revision, missing evidenceRef or malformed kind; separately exact ABSENT/PENDING/UNAVAILABLE | Invalid evidence → `INVALID_PROVIDER_EVIDENCE`; inconclusive → retained uncertain state/review time and incremented revision. Later revision stays blocked; zero resends. | Existing invalid/paused-permit cases plus U mismatch negative case; DB/adapter. |
| C14 / T3 | R4; succeeded old operation; separately operation shared by original and alias step, uncertain | Mismatch rejects `INVALID_PROVIDER_EVIDENCE`; succeeded remains succeeded/shared remains uncertain. No release of next revision or added output. | U “mismatch cannot replace a successful result or settle an operation shared by two steps”. |
| C15 / T3 | R4/I3; valid IDs from foreign workspace/run; original operation attempted through alias step; separate expired/stale worker late completion | Target lookup refuses `EXTERNAL_OPERATION_NOT_FOUND`; alias mismatch refuses `INVALID_PROVIDER_EVIDENCE`; stale invocation/completion cannot overwrite mismatch, emits no new output. | U shared case, existing lookup/lease cases; extend operations/reconciliation assertions. |
| C16 / T3 | I1/I2; routed profile external prepare; exact mismatch/success evidence against otherwise reachable routed settlement fixture | Preserve current prepare `STALE_CLAIM` and settlement `PROFILE_INELIGIBLE` guards; no send or committed output. If legal public fixture cannot reach settlement, document source reachability instead of inserting impossible DB state. | Existing routing/profile tests plus guard/source trace; no guard removal as implementation. |
| C17 / T4 | R5; build/pack candidate, isolated consumer with public imports | Installed durable version `1.0.0-next.1`; lock+generated dependencies match; core stays independent. Type consumer uses both new APIs and switches on mismatch result. Tarball bytes/migrations/pins recorded. | Extend `packages/durable/test/packed.cjs`; `scripts/durable-adoption/workspace.cjs`; installed package/declaration proof. |
| C18 / T5 | R5; empty DB, explicit migrate twice/concurrent migrate; then synthetic schema 13 | Schema ends 12 once, 011/012 constraints present; repeated setup stable. 13 refuses `UNSUPPORTED_DURABLE_SCHEMA`. Do not connect a schema-010 binary to prove old-user coexistence. | Existing migration concurrency/unknown-schema cases + adoption drill assertions revised to 12/13. |
| C19 / T5 | R7; current-schema fixture retains uncertain operation, completed join and approval wait; backup/restore into separate disposable DB | Retained identities unchanged, destructive DELETE/TRUNCATE refuse, exact pinned approval resumes once; missing provider evidence stays held. Changed executable binding refuses before signal/effect. | Existing `scripts/test-durable-adoption.cjs`, current-schema seed replacing manual legacy seed; real installed DB/native restore. |
| C20 / T5 | R2–R4/R7; installed direct-pg consumer writes+stages, process exits, worker accepts request then loses reply; fresh process reconciles exact mismatch and executes next revision | One old send, no old success output/apply, one later send; no action resubmission. Inspect state read-only; durable receipt/audit persist across processes. Uncertain/foreign evidence in C13 remains held. | Extend packed operations/reconciliation consumer cases using existing HTTP/worker fixtures; DB + separate process, no new application. |
| C21 / T3/T5 | R7; query progress for abandoned/mismatch fixture with authorized actor, foreign actor and saved projection version | New operation state correctly visible; failed/cancelled stage agrees with outcome. Inspection does not modify DB/send; unauthorized stays existing `RUN_NOT_FOUND`. | Extend `progress.test.js` “safe snapshots are read-only, scoped and paged…”; query boundary. |

## Milestones and task graph

`T0 → T1 → T2 → T3 → T4 → T5 → T6`. Sequential ownership avoids concurrent edits to the same durable orchestration files. M1 (T1–T3) demonstrates complete reusable semantics on DB fixtures. M2 (T4–T5) demonstrates a uniquely identified installed candidate with the same semantics and restart/restore. M3 (T6) accepts evidence and releases later discovery planning, not a new app automatically.

Handoffs: T1 exports proposed public transaction interface → T2 abandonment consumer → T3 settlement/resource consumers → T4 installed declarations/artifact → T5 whole-flow proof owner → T6 final acceptance. Every task records condition IDs in `docs/cursor_plans/nodedispatcher-schema12-consolidation-execution.md` when execution is authorized. Do not create a passing journal now.

## Task contracts

### T0 — preserve state and establish an applicable baseline

Prerequisite: SC12-r1 execution authorization; recheck refs/dirty scope and contract freshness. Use an isolated feature branch/source checkout based on current master; never implement on master or rewrite U. Read source/tests/pins and the baseline index above. Allowed writes: new candidate checkout, disposable evidence and execution journal only. Run pre-change scoped durable/DB/installed checks with exact tools/config and record missing setup as unavailable, not failed behavior. Baseline must distinguish master from U and the metadata-only candidate. No app install/build changes. Completion: source/lock/config identity and exact baseline outputs, or a concrete prerequisite blocker; do not install PostgreSQL globally. New incompatible source findings return dependent tasks to planning.

### T1 — consolidate staging and schema setup inputs

Prerequisite T0. Allowed: durable `postgres/{index,stage,migrate}.ts`, `operations/model.ts` for abandonment state needed by 011, migrations `011-prepared-abandonment.sql`, transaction/submission tests and packed type fixture. Introduce the shared query boundary and exact R2 APIs/validation; preserve store-owned capability checks. Import the reviewed 011 DDL without rewriting 001–010. C01–C04 prove real direct-pg caller-owned commit/rollback/race behavior; no Prisma runtime dependency. Before extraction, run existing preservation tests on master and establish the distinct missing behavior with a valid minimal interface scaffold where necessary; missing export alone is setup red, not the transaction proof. Completion: one stage implementation, DB assertion pointers, behavioral red/green or explicit characterization evidence. Return if executor safety requires a new lifetime-enforcement API, schema rewrite or changed submission identity.

### T2 — consolidate prepared abandonment and shared cleanup

Prerequisite T1. Allowed: durable `postgres/{index,run-timing,prepared-abandonment,external-prepare,external-invoke,outcome}.ts`, `signals/inbox.ts`, operation model, operations/timing/signals/progress tests. Reuse resource locks and one termination/cleanup owner; implement exact stale/invoked/abandoned semantics and general cancellation behavior. Read `commands/cancel-progress.ts` as an unchanged public caller; change its signature plumbing only if required, never its authorization/CAS policy. C05–C08 assert rollback, shared links, race winners and forbidden sends. Sensitivity proof: bypass shared-live-link predicate in disposable copy; C06 must detect premature release. Completion: restored-source hash and red/green/race outputs. Return if safe locking requires routed-effect support or a different public cancellation contract.

### T3 — consolidate attributable mismatch and projections

Prerequisite T2. Allowed: durable `postgres/{reconcile,reconciliation-target,external-prepare,external-invoke,migrate}.ts`, operation/reconciliation models, migration `012-reconciliation-mismatch.sql`, relevant operations/reconciliation/progress/routing tests. Match R4 and C09–C16/C21; preserve succeeded/inconclusive behavior and existing authorization/pin/state/refusal order. No auto-retry, domain successor choice or routed effects. For atomicity fault injection, use a controlled disposable DB trigger/transaction failure, not a production test hook. Sensitivity proof: bypass exact binding or original-step/single-link requirement separately; corresponding negative assertion must fail with protected writes/send counts checked. Completion: state/outcome/audit/next-resource evidence including process reopen; restore mutants. Return if new provider semantics or application business policy is necessary.

### T4 — give the candidate coherent package and consumer identity

Prerequisite T3. Allowed: durable `package.json`, root lock durable entry, `scripts/durable-adoption/workspace.cjs`, `packages/durable/test/packed.cjs`; package fixture only for a demonstrated public-consumer setup defect. Set `1.0.0-next.1` and generate host dependencies from selected manifests; preserve exact core peer. C17 includes actual installed manifest/lock plus new API type checks; do not just assert source JSON. Reuse mechanics from version-reconciliation patch, replacing its proof label. Completion: exact tarball hash/integrity and installed declaration/runtime imports; metadata version does not count as DB proof. Return if peer/core/artifact API changes are required.

### T5 — accept the installed schema-12 lifecycle

Prerequisite T4. Allowed: `scripts/test-durable-adoption.cjs`, replace `scripts/durable-adoption/legacy.mjs` with current-schema `seed.mjs` and update its copy/import sites, packed fixture adaptation and durable tests from C18–C21. Seed by current `store.migrate()` before normal current-schema writes; replace schema-9 manual DDL/old-install-upgrade assertions with fresh schema-12 setup and current-candidate backup/restore. Retain identity preservation, held-evidence, wrong-pin and once-only resume checks. No old fixture export alias or schema-10 down migration. Existing `steps.test.js` historical one-migration regression may remain; it is an internal SQL regression, not an obligation to support old users.

T5 owns composed installed consumer proof C20: reuse/extend the existing real-provider/worker fixtures and public exports, not a new domain app. All created DBs/processes are owned and cleaned after retaining receipts. Completion: fresh-schema, restart, native restore and public-consumer outputs + C01–C21 dispositions. Return if any assertion requires live provider credentials, modifying original app or running on historical proof DBs.

### T6 — consolidate documentation, evidence and the next discovery gate

Prerequisite T5; all required condition proofs and quality gates accepted. Allowed: durable README, operations runbook, relevant current architecture/decision/roadmap, discovery docs/map and execution journal. Document fresh setup, caller/store transaction responsibilities, abandonment/mismatch outcomes, unique candidate identity and known limits; remove customer migration/coexistence promises from the new candidate's guidance. Historical receipts remain historical. Record explicit setup via `migrate()`, optional durability and lack of arbitrary-executor enforcement. Do not retain source-visible aliases solely for old consumers.

T6 accepts the integrated outcome, all-file coverage and scoped known/introduced diagnostic classifications. The product candidate is ready for the subsequent small-adoption exercise only when these pass; the later app still needs its own scope and user authorization. Publication remains not requested. Return if proof is partial, contract differs from SC12-r1 or a proposed future feature is needed to close this consolidation.

## Verification commands and acceptance

Run commands in isolated candidate cwd with pinned Node/npm, core built before durable. PostgreSQL is a disposable PG18 service supplied through `FBP_POSTGRES_TEST_URL`; native `pg_dump`/`pg_restore` must match. Record only the environment variable name, never its credential value. If unavailable, continue independent offline work but leave DB acceptance unverified; no silent waiver.

Focused iteration commands after build:

```sh
npm run build
npm run build:durable
node --import ./packages/durable/test/resolve-core.js --test packages/durable/test/postgres.test.js
node --import ./packages/durable/test/resolve-core.js --test packages/durable/test/operations.test.js packages/durable/test/reconciliation.test.js packages/durable/test/timing.test.js packages/durable/test/signals.test.js packages/durable/test/progress.test.js
```

Final applicable commands, once per unchanged candidate (rerun invalidated scope only):

```sh
npm run check
npm test
npm run test:durable
npm run test:postgres
node scripts/test-durable-adoption.cjs
npm run test:next
node scripts/check-agent-guidance.mjs
git diff --check
```

`npm run check` already builds core/editor/artifacts/durable; do not duplicate those final builds. `test:postgres` runs the real DB coverage suite and packed consumer; `test:durable` covers the separate profile scope. `test:next` is the existing production packed consumer with durable inspection, not another application project; keep provider fixtures controlled. No new UI is planned, so new Figma/accessibility inventories are N/A; existing UI acceptance checks the affected integration. Core coverage rerun is not required unless core production is changed, which returns to planning.

Numeric proof: `.c8rc-postgres.json` has `all:true` and includes postgres, submission, steps/workers, operations/reconciliation and signal cleanup. The new `prepared-abandonment.ts` must appear after remap even if never imported. Require ≥95% statements/lines/branches per changed executable durable file under the repository policy, plus 100% of meaningful reachable changed conditions. Explicitly inventory all source files changed relative to master, including unchanged callers affected by shared cleanup/state changes. SQL constraints/backfill get real DB assertions, not fabricated V8 percentages. Public type-only members get declaration-consumer assertions; generated dist is not a second handwritten denominator.

The adoption workspace generator is executable MJS/CJS outside durable coverage. Measure it through the real drill with a separate scope after building the candidate:

```sh
node_modules/.bin/c8 --all --include='scripts/durable-adoption/workspace.cjs' --reporter=text --reporter=json --reports-dir=coverage/schema12-adoption node scripts/test-durable-adoption.cjs
node scripts/coverage-thresholds.mjs coverage/schema12-adoption/coverage-final.json
```

This instrumented run replaces an otherwise duplicate standalone final drill. If the changed seed/drill itself is in delivered production scope, include its executable files in this same explicit instrumentation before claiming acceptance; fixture-only branches still need meaningful assertions. Do not dilute low file coverage with suite totals or weaken the threshold. Reconcile uncovered regions against the ledger and retain exact unreachable-code evidence separately from failed/unverified acceptance. No baselines, coverage or tests are claimed by this plan.

No customer upgrade/rollback rehearsal or backward API support is an acceptance criterion. Current-candidate restore, exact pins and ambiguous-effect holds are required because the future product must recover correctly from its own crashes. No npm publication, branch merge or app rollout follows automatically from green gates.

## Readiness review and executor counterexamples

| Gate | Verdict / source-grounded rationale |
| --- | --- |
| G1 | PASS for proposed review scope: L1–L5 → R1–R7; exact public shapes, trusted executor limitations, result/error and package/schema policies specified. Plan choices become authorized only with execution approval of SC12-r1. No live ticket rows imported. |
| G2 | PASS: ownership table and sequential T0–T6 graph; runtime/permit/settlement/app responsibilities distinct; T5 owns composed installed proof, T6 accepts it. |
| G3 | PASS: C01–C21 name legal setups, event order, outcomes/forbidden effects, source/test pointers and owner. C16 explicitly forbids impossible fixtures masquerading as behavioral proof. Execution must extend any further reachable conditions exposed by actual diff. |
| G4 | PASS: committed permit before send, retained ambiguity, never-invoked abandonment, atomic mismatch/outcome/audit and no success continuation; races and rollback assigned. No customer downgrade requirement. |
| G5 | PASS: each task bounds files/behavior, prerequisites, completion and return triggers. Old fixtures are replaced without aliases; new apps/routed effects/ORM framework excluded. |
| G6 | PASS for plan executability: commands/config/instrumentation/base given; no applicable modern baseline, T0 captures it. External DB availability remains an execution prerequisite, not a claimed pass. |
| G7 | PASS: T5 owns same-package DB/process/restore acceptance, T6 blocks the next app on proof/gates; stage-only and version-only results cannot discharge it. |

Two-executor check: T0 cannot substitute U for master baseline; T1 cannot claim lifetime enforcement for raw callbacks; T2 cannot abandon invoked work or release a shared live reservation; T3 cannot treat mismatch as success or select a newer business intent; T4 cannot retain hard-coded consumer `1.0.0`; T5 cannot turn this into a customer upgrade matrix or new app; T6 cannot call partial DB/coverage proof ready. Equivalent internal factoring is permitted; any change to these observable outcomes requires a plan amendment. Cohesive small files and one cleanup/submission/settlement owner remain readability obligations, not numeric file quotas.

Alternatives rejected for this scope: remain on schema 010 and postpone earned improvements; merge U wholesale; demand Realberry acceptance closure; freeze all spike APIs for nonexistent users; squash all earlier schema history; build a generic transaction/ORM framework; begin a second app before the consolidated candidate is proven. These are dispositions, not claims that future architecture must retain the present interfaces or migration numbering.
