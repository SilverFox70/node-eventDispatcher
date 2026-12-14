# Durable task profile

The optional `event-driven-design-durable` package prepares a pinned profile for bounded JSON functions. It uses the existing graph compiler and runtime to invoke one task with one packet. Install it alongside the matching `event-driven-design` package.

Use `defineFunction` for ordinary functions or `defineConfiguredFunction` when a graph node needs validated JSON configuration. Both receive the same task context and derive output packets from the admitted input.

```ts
import { prepareDurableProfile, resumeDurableProfile } from 'event-driven-design-durable';

const options = {
  graph, registry, identity,
  adapters: [{
    component: 'adjust@1',
    implementationDigest: reviewedImplementationDigest,
    adapterVersion: 1 as const,
    replayPolicy: 'pure' as const,
  }],
};

const profile = prepareDurableProfile(options);
const pinned = profile.pin;
const reopened = resumeDurableProfile(pinned, options);
const result = await reopened.invoke('adjust', inputPacket, { timeoutMs: 1000 });
```

`identity` contains the core execution identity fields other than the graph. The host supplies reviewed implementation and contract digests, runtime and policy versions, and service profile digest. Register one adapter per used component. The pin also covers the actual port and configuration descriptors and the adapter version and policy. Keep the pin with the run and use it when reopening. If the exact graph or binding is unavailable, resume refuses with `VERSION_UNAVAILABLE`.

Only functions reviewed as pure are eligible in v1. The declaration is the application's assurance that the function can be recomputed without changing external state. Arbitrary streaming factories and provider policies are refused. Retries default to zero and use the ordinary graph policy when explicitly configured.

A computed result carries an output packet and the attempt IDs from that invocation. Input contract violations reject the invocation. A failed or cancelled run returns a stopped result with its terminal code. Recomputing may allocate new packet, run, and attempt IDs while preserving the input job and immediate parent. The result is compute evidence. The PostgreSQL host owns claims and outcome commits. S45 adds persisted retry scheduling and deadline policy.

The passive `event-driven-design-durable/model` entry reads a profile pin without loading runtime or SQL code. From the repository, run `npm run build` and `npm run test:durable` for the coverage gate and installed-package verification.

## Local schema-13 candidate

The unreleased consolidation candidate is `event-driven-design-durable@1.0.0-next.2`, using schema 013. Install identified compatible core/durable tarballs; record their hashes and executable pins. Core remains usable without this optional package. This product has no external users: old-API shims, customer upgrades and database downgrades are not supported product obligations for this candidate.

Call `await store.migrate()` explicitly during trusted host setup against a fresh PostgreSQL 18 database. It applies migrations 001–013, is safe to repeat, and refuses a newer schema. `openPostgresStore()` opens a pool; it does not implicitly migrate or verify schema on every operation. Use a migration role for setup and a restricted application role for runtime.

## Stage a workflow in the business transaction

The server-only `event-driven-design-durable/postgres` entry provides `openPostgresStore(connectionString)`. Run `await store.migrate()` during host setup against PostgreSQL 18. The migration owns the `nodeflow_durable` schema. Use the same database for the application's tables and the obligation. Close the pool when the host shuts down.

```ts
const staged = await store.withDurableTransaction(authorizedWorkspaceId, async tx => {
  const run = await tx.stage({ jobId, revisionId, profilePin, inputs: { request: [inputPacket] } });
  if (run.created) {
    const { rowCount } = await tx.query(
      'UPDATE person SET revision = revision + 1 WHERE id = $1 AND revision = $2',
      [personId, expectedRevision],
    );
    if (rowCount !== 1) throw Error('PERSON_REVISION_CONFLICT');
  }
  return run;
});
```

Supply the workspace ID from host authorization and the revision and pin from the host's trusted revision registry. The callback gets a scoped capability with parameterized data queries and staging. Await all operations inside the callback. Nested transactions, transaction-control statements and calls made using another callback's capability refuse. An operation failure aborts the transaction even if the callback catches it. The outer promise resolves only after PostgreSQL confirms commit.

The uniqueness key is workspace plus job ID. For the same key, replay the original input envelopes, revision and pin. An identical submission returns the existing run ID with `created: false`. A different fingerprint returns `INPUT_CONFLICT`. Retain the original request for retry if the connection is lost while committing. Reusing `created` as shown prevents a replay from applying the domain mutation again.

The adapter stores a queued obligation. S41 adds atomic step continuation and S42 adds worker recovery. The real database suite is `npm run test:postgres`. Set `FBP_POSTGRES_TEST_URL` to a disposable PostgreSQL 18 server with permission to create and drop test databases. Build core first with `npm run build`. The suite tests the source workspace and the installed package.

## Use an existing PostgreSQL transaction

Import `stageInTransaction` and `SubmissionQuery` from `event-driven-design-durable/postgres` when the application already owns a transaction. The trusted executor forwards every statement and value to that **same open Read Committed transaction**:

```ts
await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
try {
  const query: SubmissionQuery = (sql, values) => client.query(sql, [...values]);
  const run = await stageInTransaction(query, authorizedWorkspaceId, submission);
  if (run.created) await client.query('INSERT INTO business_work(job_id) VALUES ($1)', [submission.jobId]);
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
}
```

The caller owns connection lifecycle, authorization, domain revision checks, commit confirmation and rollback. Await all work and propagate errors; never pass a pool/autocommit executor or another connection. This low-level function cannot detect wrong isolation, a leaked executor, pending work or swallowed errors. The store-owned callback above supplies its own checked lifetime/pending/error behavior. Both paths use the same submission algorithm. No ORM is required; adapter-specific parameter conversion stays with its host.

## Commit a step and its continuation

After staging, pass the authorized workspace and run ID as `scope`. Reopen the exact durable profile and call `store.initializeSteps(scope, profile)`. This idempotent operation validates stored input packets and creates the initial ready steps. `store.sweepReady(scope)` lists up to 100 ready steps for that run in creation order. The sweep reads persisted readiness directly.

For an owned step, invoke the profile using its node ID and packet. Pass the result, step ID, worker ID, epoch, and a stable commit key to `store.commitStep(scope, profile, command)`. Successful output must match the pinned contract and reference exactly the input packet as its immediate parent. The transaction stores the outcome, derived packet, any successor, and an outbox row. A terminal task error or output contract failure stores a failure without a successor. Repeating the exact command returns the original receipt. A stale epoch, reused key, or different result is refused.

After commit, a caller may send an advisory wake with `store.publishStepWake(scope, receipt.outcomeId)`. A lost wake leaves the successor visible to a sweep. Duplicate wakes leave the same ready row. This slice supports the bounded single-input and single-output function profile. A worker must claim the step before committing it.

## Claim and recover work

After initialization, run `startStepWorker` from `event-driven-design-durable` with a store, an authorized run scope, the pinned profile, a unique worker ID, and a task timeout. Each worker periodically claims up to its configured concurrency. PostgreSQL orders due work by creation time and step ID. The worker renews its leases while tasks run. Call `await worker.stop()` before closing the store to stop polling and abort local work.

Hosts that manage their own worker can call `store.claimSteps(scope, profile, { workerId, leaseMs, limit })` and `store.heartbeatStep(scope, claim, leaseMs)`. Claiming increments the epoch. A commit must carry the claim's worker ID and epoch. After expiry, an old worker cannot renew its lease or commit. Retrying the exact command after a successful commit still returns that worker's receipt.

Each lease consumes one invocation allowance. The worker uses `profile.invokeOnce` so in-process retries cannot multiply the recovery budget. By default an expired claim is held. A node's explicit retry allowance permits a bounded number of takeovers of its reviewed pure computation. Returned task failures are terminal in this slice. Persisted retry delays and deadline policy belong to S45. The default claim allowance is one invocation unless explicit policy grants more.

S42 workers sweep one authorized run. A notification can prompt a sweep, and periodic polling still works if the listener disappears. The worker can recompute eligible work, while the outcome store accepts at most one committed result.

## Record an external provider call

Use a dedicated host for runs containing external operations. The host claims the step, then calls `prepareExternalOperation(scope, claim, request)` with the provider, business key, resource key, revision, policy version, and JSON payload. The business key and fingerprint identify one operation across jobs. Revisions are registered in ascending order per resource, and earlier unresolved revisions block later calls.

S43 supports the conservative `reconcile-required` policy. Call `invokeExternalOperation(scope, claim, operationId, request, send)` with the same request. The store commits a single invocation permit before it calls `send`. The callback owns one provider request and validates the response before returning JSON. A lost or invalid response holds the operation as uncertain. An expired worker cannot obtain a permit or save a late result.

Cancellation releases a prepared reservation once no queued run links to it. The store retains it as `abandoned` with its original business key and resource revision. A later revision can invoke, and replaying the abandoned key is held. An operation with an invocation permit keeps its existing fence. Applications that authorize cancellation inside their own PostgreSQL transaction can call `abandonPreparedRunInTransaction(query, scope)` under Read Committed. It returns `invoked` if a linked operation already has an invocation permit, `stale` if the run is unavailable for cancellation, or `abandoned` when it cancels the run. The caller owns authorization and domain-revision preconditions. Cancellation releases only prepared reservations with no remaining linked queued run; shared work remains reserved. Abandoned identities remain retained and cannot be reopened. Invocation evidence prevents this command from treating a sent request as unsent. General cancellation also preserves unresolved invocation history; it never undoes a provider effect.

Use `recoverExternalOperation(scope, operationId)` to inspect the linked operation and mark expired intent uncertain. Recovery does not dispatch a request. A dedicated host can claim a still-prepared operation with `external: true` within the original claim budget. Linked steps stay out of the ordinary worker pool. S44 owns evidence-backed reconciliation and continuation from the ledger.

## Reconcile an external outcome

After recording uncertainty, read the linked step with `getReconciliationTarget(scope, stepId, operationId)`. It returns the exact provider binding, the operation's revision, and any hold reason or review time. Submit that revision to `reconcileExternalOperation(scope, profile, command, adapter)`.

The command identifies the actor, step, operation, command key, and lookup or manual mode. The host's pinned adapter authorizes the actor for that scope and returns provider evidence. For manual decisions, the adapter verifies the operator's evidence independently. Evidence carries the complete binding and a safe reference. A successful result must satisfy the pinned output contract and match any previously recorded result.

The operation change, step output, successor, wake, and accepted audit record commit together. A stale, unauthorized, conflicting or duplicate scoped decision is refused and audited. An inconclusive result records a reason and a database-time review timestamp while leaving the operation held. Provider absence gives no new invocation permit. The supported policy requires provider evidence to continue.

An adapter may return exact `{ binding, evidenceRef, kind: 'mismatch' }` evidence when an invoked uncertain request can be attributed but its observed result does not satisfy the intended operation. Only the original invoked step with one operation link can settle this way, using its expected resolution revision and exact pinned non-routed profile. The transaction records operation `mismatch`, one failed step/outcome with `PROVIDER_MISMATCH`, and a `MISMATCH` audit. The result has `status: 'mismatch'` and a receipt with null output packet/successor. It produces no success continuation or domain apply. A later eligible resource revision may proceed; the old operation cannot be resent or reprepared.

The adapter is responsible for truthful provider attribution; the runtime checks the supplied exact binding and command. Foreign/malformed evidence, stale commands, shared operations and attempts to replace success refuse. ABSENT/PENDING/UNAVAILABLE evidence keeps the operation held. Supported external operations remain linear; these additions do not enable routed sends.


## Persist workflow time and retry policy

Pass `timing: { timeoutMs, notBeforeMs }` when staging a run. PostgreSQL computes the absolute deadline and earliest start from its clock. Timing is part of the submission fingerprint. Existing submissions without timing retain their previous behavior. The host must initialize the pinned profile before execution. A node timeout, retry delay or settlement budget incompatible with the flow budget is refused before a claim.

A worker schedules another attempt only for a settled failure code in the pinned retry policy. It persists the next due time and releases the lease in one transaction. The persisted claim count covers both planned retries and crash takeover. The default is zero retries. Each leased invocation runs once, and a delayed attempt cannot start after the workflow deadline. A returned failure with no allowance becomes terminal when the run finishes. An interrupted attempt with no remaining allowance stays held for operator review.

Use `getRunTiming(scope)` to read and refresh deadline state and `cancelRun(scope)` to stop a queued run. The first terminal state wins. A deadline or cancellation fences new claims and commits, and preserves unresolved provider intent as uncertain. Applications can still inspect that evidence.

## Recover fan-out and merge

Register the built-in broadcast, filter, and merge as version 1 pure adapters with their matching `operator` names. Bounded map functions keep their pure adapter declaration. The compiler checks the real component identity and pins the adapter, graph wiring and contracts. A routed worker invokes the existing runtime for each named input port.

An invocation's complete output batch is recorded once. PostgreSQL admits all branches together when every target edge has capacity. A full edge holds the computed batch for a later sweep, without running its source again. Sequence numbers preserve admission order per edge. Independent branches can finish in either order. Filter drops are recorded as consumed, and filter and merge forwards preserve the original packet envelope.

`readRoutedOutputs(scope, afterSequence)` returns up to 1,000 exposed packets in persisted arrival order. Pass the last returned sequence to read the next page. A terminal branch failure fences sibling commits. This profile caps each operator at 32 ports and uses bounded batches. Provider continuation remains available through the linear profile.

## Recover a keyed join

Register the built-in `joinByKey` with `operator: 'join-by-key'` in the routed profile. A join accepts 2–256 distinct named ports. Its port order and capacity limits are part of the profile pin. The worker records each accepted input in PostgreSQL under the run, node, job and packet key.

The final input closes the group and records a packet with every immediate parent in declared port order. A full downstream edge can delay delivery of that saved packet. The completion record stays for the lifetime of the retained run, including after cancellation or failure. An identical step commit retry returns its existing receipt. A distinct delivery to a filled slot or completed group fails with `DUPLICATE_KEY` or `JOIN_GROUP_COMPLETED`.

The built-in partial and completed-group limits apply. An overflow fails the run and releases partial slots. If no work remains to fill a partial group, `getRunTiming(scope)` reports a failed run with `failureCode: 'JOIN_INCOMPLETE'`. Partial slots are also cleared on cancellation and timeout. Slot commits follow the existing claim policy. A crash after a claim but before its transaction commits can leave that delivery held when it has no remaining claim allowance.

## Wait for an authorized signal

Build a wait with `durableWait(triggerContract, signalContract, signalName)` and register it as a pure routed adapter with `operator: 'wait'`. The worker stores the wait and releases the trigger lease. The run stays active while waiting, and any configured flow deadline still applies.

The trusted application host correlates the signal to the run, node and persisted wait step ID. That step ID is the generation and is available on the ready step before registration. Call `store.submitSignal(scope, profile, command, authorize)` with the signal name, generation, expected revision `1`, actor ID, command key and payload. Bind the actor ID to the authenticated principal and implement the authorization callback on the server. The callback receives the scoped target and immutable command. The payload must satisfy the pinned signal contract.

A signal can arrive after the step exists and before registration. Repeating the identical authorized command returns its current receipt. A conflicting replay or a new command for a consumed or closed wait cannot create a second result. Consumption and the continuation commit together, including when the output must wait for downstream capacity.

An unconsumed signal expires seven days after admission. The worker sweeps expired signals, and a host can call `sweepExpiredSignals(scope)` for a run without an active worker. Expiry clears the payload and keeps an `expired` receipt. It leaves an open wait eligible for a fresh authorized command. Each workspace can hold up to 1,000 live pending signals.

## Read durable run progress

Call `store.queryRun(scope, { actorId, limit, after }, authorize)` from the server. The callback authorizes the authenticated actor for the workspace and run. The snapshot includes pinned revisions, step stages, safe wait and operation metadata, and a bounded cursor. A cursor selects the next page of the current projection. Start with a fresh snapshot after reconnect. The query leaves packet payloads and provider evidence in their owning stores.

Use `store.cancelProgress(scope, { actorId, expectedRevision }, authorize)` with the snapshot's lifecycle revision. Competing or stale cancellations return a conflict. Signal and provider resolution continue through their existing commands and separate authorization policies. For browser use, `DurableRunInspector` from the optional editor package accepts a host endpoint and an optional origin map for the pinned revision. The host owns authentication and command payloads.

## Operate a durable host

Migration 010 retains the identities that fence replay. Ordinary DELETE and TRUNCATE against workflow runs, provider operation identities, join completion markers and signal receipts refuse with `DURABLE_RETENTION_REQUIRED`. Signal expiry still clears pending payloads. Back up the database, graph artifacts and pinned executable bindings, and rehearse a restore into an isolated database before a production upgrade. Resolve provider effects since the backup before enabling restored workers.

The repository contains an approval workflow and an installed acceptance drill that verifies tarballs, npm workspace builds, native PostgreSQL backup and restore, and pinned resume.


## Routed external execution in the local candidate

Schema 13 adds the v2 profile's single external delivery, declared resource ordering and retained command receipts. The earlier next.1/schema-12 baseline and its recovery evidence remain historical checkpoints. Apply the complete feature migration to fresh fixtures or a restored schema-12 copy; intermediate, unfrozen schema-13 development databases are not upgrade targets.

Use `defineExternalTask` with a reviewed adapter and `prepareDurableProfile`. Declare root and effect selections for workspace, resource and revision, plus the provider, contracts, implementation digests and release policy. `tx.stageRouted(submission, profile)` derives and registers the ordering identity from the live pinned profile; hosts do not supply an ordering manifest. The library validates those declarations and the selected identity before allowing a permit. Applications still own the meaning of business identities, authorization, truthful adapter behavior and attributable provider evidence.

Run `startStepWorker` for pure work and `startExternalWorker` for the external node, with the same authorized scope and exact saved profile. Each worker owns its polling, leases and shutdown. Starting one does not start the other. Await both workers' `stop()` before closing the store. Adapters must honor their timeout/abort signal; trusted JavaScript callbacks are not sandboxed.

The external worker uses `prepareRoutedExternalOperation`, `invokeRoutedExternalOperation`, `listPendingExternalFinalizations` and `finalizeExternalStep`. Three pre-permit claims allow recovery of preparation; they do not allow three sends. A committed permit prevents another invocation, even if the callback never reached the provider. Lost or late replies leave uncertainty held for attributable evidence reconciliation. A saved validated result can be finalized without another claim or send. Exact finalization replays return the saved receipt and output identity. Mismatch fails without a success continuation. Permanent selected-identity or returned-request validation failure produces a retained failed-before-permit receipt with no output; unknown mapper errors roll back and hold for investigation.

Pure claims cannot claim an external node, and ordinary compute commits cannot complete it. The legacy `external: true` claim and raw callback invocation APIs remain v1 paths; v2 uses `execution: 'external'` with the pinned adapter.

## Atomic native commands with host receipts

Inside `withDurableTransaction`, await host reads and row locks first, then call exactly one of `tx.submitSignal`, `tx.cancelRunCommand` or `tx.reconcileExternalOperation`. Await that result before writing the host's terminal receipt. Fetch provider evidence outside the transaction; pass the detached evidence to the native reconciliation method. Do not call pool-owned mutation methods from this callback.

A native command returns `{ status: 'applied', receipt }` or a recognized `{ status: 'refused', code }`. A private savepoint removes tentative native writes before a logical refusal returns, allowing the host to record that refusal atomically. Reconciliation may retain a sanitized authorized refusal audit; it is not an accepted receipt. SQL failures and unknown errors abort the outer transaction. Catching them does not make the callback committable.

The callback reserves native mode synchronously: a second mutator, staging mixed with native mutation, overlapping public queries/reads, or foreign-run outcome reads poison the transaction with `TRANSACTION_COMMAND_CONFLICT`. Normal awaited host read → one native command → host receipt is supported. `tx.readCommandOutcome` reauthorizes and returns an exact accepted receipt by kind, target, actor, key and request fingerprint, or `absent`; it does not convert refusal audits into success. Replay in a new callback after a lost commit reply.

These are library capabilities. The equipment business graph, host/API command reservations, confirmation scanner, UI and adoption bundle remain separate roadmap tasks. No package has been published by this local work.
