# ED1-r4 T6 addendum — shared read-only snapshots

ER17-A1, December 6, 2026. Documentation-only resolution of [ER17 / RVR4](AD1-DECIDE-review-r4.md). Read [ED1-r4 view/actions](nodedispatcher-durable-demo-view-protocol-r4.md) and [task/proof plan](AD1-DECIDE-plan-r4.md) **with this addendum** for affected T6 work. All original revisions remain unchanged. This is the concrete proposed interface, ready for scoped review; no implementation, runtime proof, public release or execution task is authorized here.

## Decision and boundary

The durable store owns the connection and transaction. Add `store.withReadOnlyTransaction(workspaceId, work)` on the existing `openPostgresStore` result, using that store's private pool and existing Repeatable Read Read Only transaction primitive. The equipment host owns composition inside its callback. It receives a query-only capability, never a pool/client or command/staging capability. No new direct pg dependency, host pool, core/browser export, schema migration or adoption-bundle field is required.

The proposed `queryRunInTransaction(query, scope, request, authorize)` from ED1-r4 is refined to `queryRunInTransaction(tx, scope, request, authorize)` below. Its first argument is the branded read capability, **not an arbitrary SubmissionQuery/function**. This closes the isolation/lifetime bridge rather than trusting the caller to assert transaction mode. Existing standalone queryRun and mutable withDurableTransaction retain their behavior. Native command exclusion and failure receipts are unchanged.

## Public producer and consumer

Types and function are exported only by `event-driven-design-durable/postgres`. Existing StepScope, ProgressRequest, ProgressAuthorization and RunProgress keep their meanings, including ED1's planned progress additions.

```ts
// Proposed declaration shape; the brand symbol is module-private.
declare const readTransactionBrand: unique symbol;
export type DurableReadTransaction = Readonly<{
  readonly [readTransactionBrand]: true;
  workspaceId: string;
  query<Row extends Record<string, unknown> = Record<string, unknown>>(
    sql: string, values?: readonly unknown[]
  ): Promise<Readonly<{ rows: Row[]; rowCount: number | null }>>;
}>;

// New method on the existing store, not a free function taking a pool.
withReadOnlyTransaction<T>(
  workspaceId: string,
  work: (tx: DurableReadTransaction) => T | Promise<T>
): Promise<T>;

export function queryRunInTransaction(
  tx: DurableReadTransaction, scope: StepScope,
  request: ProgressRequest, authorize: ProgressAuthorization
): Promise<RunProgress>;
```

The method signature above is an excerpt of the returned store interface, not a standalone TypeScript implementation. No factory for forged read capabilities is exported. Runtime validation uses a private capability/owner registry (for example WeakMap), not the TypeScript brand alone. Copying, spreading, casting or supplying an ordinary query function cannot create a capability. No public pg type appears in these declarations.

| Input / operation | Required outcome |
| --- | --- |
| Invalid workspace grammar; nonfunction callback | INVALID_WORKSPACE; READ_TRANSACTION_REQUIRED respectively, before acquiring a connection or calling user work |
| Forged/plain function/mutable transaction passed to queryRunInTransaction | READ_TRANSACTION_REQUIRED; no SQL or authorization callback |
| Authentic handle after callback closure, or outside its async owner | TRANSACTION_SCOPE; no SQL |
| Valid scope whose workspace differs from capability | INVALID_WORKSPACE; no domain/durable read, no authorization callback |
| Invalid scope/request, unauthorized or absent run | Existing progress validation and RUN_NOT_FOUND behavior; no weaker authorization path |
| Nested mutable/read callback through either API, including another store | TRANSACTION_NESTED before a second checkout; same shared async transaction guard |
| Overlapping public query/progress call on one capability | TRANSACTION_READ_CONFLICT; reject the second call synchronously, poison owner; no hidden query queue |
| Nonstring or non-SELECT/WITH public SQL, including transaction control | DOMAIN_STATEMENT_REFUSED; no SQL; poison owner |
| Callback returns with an operation still pending | TRANSACTION_WORK_PENDING; close admission, drain owned work, then rollback |
| Caught public operation failure or other poisoned callback returns normally | TRANSACTION_ABORTED; rollback, never return its result |

Public calls reserve their operation slot synchronously before any await and track the entire promise, including authorization and progress mapping. queryRunInTransaction counts as one public operation; its internal progress SQL uses the private same-client executor, not recursive public query calls. Sequential awaited calls are valid. Capability/scope/SQL/overlap failures on an active authentic owner poison that owner even if caught. An uncaught callback/operation error remains the primary rejection; no automatic retry occurs. External callers using a closed/forged handle cannot poison an unrelated live transaction.

There is no stage, signal, cancel, reconcile or commit method on the read capability. Type consumers must reject those calls. Calling an absent method directly from JavaScript raises the normal TypeError and performs no operation; it does not secretly grant a mutator. A captured method from a different mutable callback remains subject to that callback's existing owner/lifetime guard and fails TRANSACTION_SCOPE here. Passing read.query to a raw SQL staging helper grants no write authority: the read SQL guard/database rejects its writes and poisons the read owner. Pool-owned APIs remain separate independent transactions, never part of this snapshot; the host read path must not call them. No native-command interface or new native mode/error is introduced.

## Database and lifetime guarantees

Before work starts, the library checks out one client and issues `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`. Library-owned setup fixes local statement_timeout=5000ms, lock_timeout=1000ms and idle_in_transaction_session_timeout=5000ms. These are fixed T6 read limits, not new global pool defaults or options on mutable transactions. Public SQL uses extended-query mode with one parameterized statement; allow only SELECT/WITH entry forms. PostgreSQL READ ONLY is the enforcement boundary for write-containing CTEs and forbidden database writes, not a regex SQL parser. Transaction control/SET/CALL/DO/DDL/DML entry forms are refused before SQL. Database errors poison the callback even if caught.

The callback is trusted server composition code. SQL is authored code, not browser/bundle input; values are parameters. Read-only SQL is not a sandbox for arbitrary functions, external side effects or unrestricted application data. Domain queries explicitly constrain workspace/request/subject, and host authorization is mandatory. A SELECT invoking a trusted function with external effects is outside the supported read composition contract. No claim of universal arbitrary-SQL purity is made.

The library closes the handle when work settles; it admits no later queries, awaits/drains already started operations before rollback/release and never commits pending/poisoned work. Successful work returns only after COMMIT is acknowledged; failures rollback and preserve the primary error. Failed rollback, connection loss or uncertain transaction termination discards the client. Captured handles and delayed detached tasks always fail scope checks after closure. No callback/result cache, background retry, migration, provider lookup, registry compilation or network I/O belongs in this transaction. DB timeouts bound SQL/idle connection retention; they are not a promise to terminate arbitrary JavaScript or unrelated promises.

Both standalone queryRun and the new consumer reuse one private progress-reading implementation. Standalone queryRun continues to own its existing snapshot and auth path; the new consumer acquires no connection and issues no BEGIN/COMMIT/ROLLBACK. It validates active capability and matching workspace before the existing progress validation/authorization. Its SQL uses the registered client with the same saved scope, paging and visibility semantics. No private module import or connection adoption is exposed to applications.

## Equipment composition and walkthroughs

List/page and selected-node entry points each call withReadOnlyTransaction **once per response**. Inside the callback, sequentially: authorize principal/request and read the admitted subject/domain rows with explicit workspace predicates; read transaction_timestamp for readAt; call queryRunInTransaction with the exact saved run and normal progress authorization; fetch any selected-node evidence and persisted exact origin/manifest references through tx.query; derive domainReadVersion/readVersion and the sanitized bounded DTO. Do not fetch domain rows or selected evidence on a second connection. Node detail keeps its own identity/readAt/readVersion. Different pages/detail requests remain independent snapshots and retain all ED1 coverage/freshness/client-epoch rules.

Load any immutable trusted catalog needed for response mapping before entering the transaction; compare it with saved digests read inside. A missing/mismatched exact definition still gives ED1's unavailable/mismatch result, never latest-source substitution. A read error yields no partially constructed DTO. Authorization failures preserve ED1's non-disclosing HTTP behavior. Return the DTO only after the wrapper resolves; the HTTP handler must not stream a success body from inside the callback. Current transaction time is not a commit timestamp or a global ordered version.

Success walk: authorized workspace w/request r admits revision2/run a. One read callback reads current revision2, then a concurrent session admits revision3 and completes a. The callback's later durable/node reads still use the snapshot established by its first snapshot-bearing read, so they cannot combine the earlier domain row with later completion. The next response may observe revision3 and the completion together. The returned view remains a historical snapshot, not a promise that no writer advanced before HTTP delivery.

Rejection walks: passing the mutable transaction or a bare query function to queryRunInTransaction fails READ_TRANSACTION_REQUIRED before SQL/auth. A valid read capability for w with a scope for another workspace fails INVALID_WORKSPACE and poisons the owner even if caught; no DTO commits. A write CTE that passes the SELECT/WITH entry check is rejected by PostgreSQL READ ONLY, poisons the owner and rolls back; no host or durable row changes. A caught failure cannot be converted to a successful projection.

## T6 scope and existing proof ledger amendment

ER17 is addressed at the authored design level by this single producer/consumer contract. T0–T5 remain independently reviewable. T6 consumes **ED1-r4 + ER17-A1**; T7/T8 inherit that pair. No whole-framework revision or AF1-r3/AI1-r3 is needed. Prior G1/G2/G4/G5 interface holds identified by RVR4 are resolved in the proposal; executable acceptance remains pending, and no task is released here.

Extend T6's existing allowlist narrowly to durable `src/postgres/transaction.ts` and one cohesive private read-capability/owner module under `src/postgres/`, plus its declarations/export wiring in index.ts and shared progress query extraction under `src/query/`. Reuse the existing async owner guard across read/mutable callbacks without changing mutable/native command semantics. Existing progress/transaction PostgreSQL tests and packed declaration tests own the added assertions. T6 owns producer, equipment consumer and packaging proof together; T7 documents the delivered API, T8 reruns it in integration. No new host pg dependency, SQL interpreter, scheduler, public generic pool API or browser runtime surface.

These are normative additions to the **existing C20/C21 rows**, not a second acceptance ledger:

- **C21 / T6 DB:** use the actual public wrapper and real equipment projection; observe pg_backend_pid plus transaction_isolation=repeatable read and transaction_read_only=on on the same client for domain/progress/node/manifest reads. Deterministically pause between domain/durable reads while a second session advances current revision and old-run completion. Assert a consistent old snapshot, then a fresh new response, never the ER17 mixed DTO. Exercise both page and selected-node paths; no sleep-based race proof.
- **C21 / T6 failure/lifetime:** valid sequential reads; missing/forged/wrong-workspace/expired/cross-owner capability; cross-store read/mutable nesting; overlap and caught rejection poisoning; callback throw; work pending on return; late captured use; SQL write/control refusal, write CTE database refusal, absent mutator methods, captured mutable-method scope refusal and raw staging-helper write refusal. Assert no writes/permits/provider calls, rollback/no success result for failed/poisoned callbacks, drain-before-release and client reuse only after clean termination; disconnect/rollback/commit-ack failures discard as required. Prove fixed DB timeout setup and statement/idle timeout cleanup on disposable fixtures. No retry after failure.
- **C20/C21 / T6 package and host:** installed CJS/ESM and declaration consumers resolve only the durable /postgres export and declared dependencies; brand cannot be constructed, mutation methods absent and no public pg types. Actual packed Next/CLI shared host path obtains its snapshot from the public wrapper without private imports, transitive pg access or independent queryRun. HTTP failure emits no partial success DTO. Preserve standalone queryRun, mutable/native transaction and browser-safe import controls.

Existing ED1 commands, all-files coverage owners and per-file thresholds apply to changed read-transaction/query/host paths, including never-imported modules; T6/T8 must extend their lists and record exact receipts. Tests above are **future proof obligations**, not results of this documentation change. Human/agent instructions explain that the view is one consistent observation while the separate command protocol reauthorizes and fences current writes.

## Documentation verification and handoff

Current source confirmed the private isolation primitive exists, while the public mutable callback defaults to Read Committed and standalone progress owns its own transaction. This addendum names the missing carrier without claiming a shipped defect. Documentation checks cover links, whitespace, preservation and the proposed signature shape; no DB/runtime/browser/build/pack/coverage test is run. All earlier revisions, review evidence, 2919 work, kits and archives remain untouched.

Next bounded step: separately authorize T0 setup/baseline from ED1-r4, retaining this addendum for T6. Implementing or testing the new read API is not part of T0 and is not authorized by authoring ER17-A1.
