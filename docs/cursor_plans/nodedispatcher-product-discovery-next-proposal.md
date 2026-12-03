# Discovery next step — schema 12 consolidation before another app

December 2, 2026. Current direction: consolidate and verify the reusable schema-12 improvements first. The immediate D4 artifact is [SC12-r1](nodedispatcher-schema12-consolidation-plan.md), approved and executed locally; its [journal](nodedispatcher-schema12-consolidation-execution.md) owns acceptance evidence. This pointer does not authorize another app or publication.

The user confirmed there are no external users. Customer upgrades, old API compatibility and downgrade support are outside this work. Preserved app/pack evidence remains historical; product crash/transaction/recovery safety still requires proof. The subsequent learning audience is an application team adopting one durable obligation; this does not fix the permanent product audience.

## Superseded proposal — retained discovery history

The following master-only shipment-fixture proposal was drafted before the user's consolidation-first direction. It is **not the current execution proposal**. Reuse its neutral comparison ideas only after SC12 acceptance, adapting to the consolidated candidate rather than freezing schema 010 or excluding the newly consolidated capabilities.

## Problem and before/after

An application team needs one business update to finish after a crash without sending the same provider request twice. Today the supported pieces are spread across the transaction example, approval example, durable package guide, internal test fixtures and operations runbook. The app spike supplies a large working integration using additional unpublished capabilities. Neither is a measured first-adoption experience for a neutral external operation.

Proposed result: one small installed-consumer example and a short guided trial, built entirely on current master. A developer can save a shipment update, stop/restart the worker, identify an ambiguous provider send, supply exact evidence and observe one local apply. A fair ordinary-TypeScript outbox worker demonstrates the same safety requirements. Record where library machinery helps and where it adds work. This may end in clearer documentation and **no new runtime feature**.

First audience remains provisional pending user review. If the user instead prioritizes immediate small flows or visual work, revisit this selection before executing it. No runtime expansion is justified by the audience assumption.

## Boundary and sole owners

- Master's durable store owns admission transaction, claims, operation permit/state, reconciliation and step continuation. Its production runtime/compiler remain the only NodeDispatcher executor.
- The fixture application owns authentication stub, shipment authorization/revision, job ID, exact provider request/evidence policy, binding/version resolver and local apply receipt. The request process stages work; only the worker provider adapter sends.
- A loopback fake provider owns its persisted request log/readback. Store it independently of the worker so a killed worker cannot erase the evidence.
- The TypeScript comparison has its own transparent outbox worker as the alternate subject, isolated from the NodeDispatcher database/records. It is fixture-only, never a second production executor inside the library. Both use the same domain validator, provider behavior and expected outcomes.
- Use public core, durable and, if following the existing artifact resolver, artifact exports. No deep `dist` imports, private test fixtures, mandatory ORM, editor or source-inspector requirement. Public APIs and persisted runtime schema stay unchanged.

## Inputs, outputs and refusals

Input: fixture actor, shipment ID, expected revision, bounded JSON delivery instruction and stable job ID. Persist the chosen graph revision, executable/adapter pin and exact external-operation identity. Each alternate subject receives equivalent fresh inputs/database/provider scripts, with separate operation namespaces.

Output: run/job identity, retained stage and operation identity, exact local apply receipt and final shipment revision. Operator commands carry authenticated actor, command key and expected reconciliation revision. Logs expose identifiers and decisions, not credentials or private shipment content.

Use existing supported errors for conflict, transaction scope, unavailable binding, stale claim, forbidden/stale resolution and invalid evidence. Inconclusive evidence returns a hold/review state and zero resends. Missing provider capability is an explicit fixture limitation. Do not add mismatched-result settlement, prepared abandonment, routed sends or variable-size child completion to make this fixture pass.

## Cohesive work areas and compatibility

Proposed new example area: `examples/durable/shipment/` for domain/schema, profile/binding, admission, worker/provider adaptation, receipt application and CLI. Keep the loopback provider/process assertions and alternate outbox subject in a focused test-fixture area. Extend existing installed-consumer harness patterns instead of introducing a generic framework. Add one adoption/recovery walkthrough and link it from the guide/durable example index. Final file splits follow responsibilities rather than an arbitrary file quota.

Predecessor evidence: merged S51 installed adoption plus PR #73 only if source viewing is later evaluated separately. Runtime base for this proposal is current master, schema 010. The unpublished runtime branch is an evidence source, not a dependency. Existing application, installed dependency, ignored dist, local packs and archives are excluded from execution writes. Any build/pack takes place in a disposable source copy with repository-pinned tools.

This example introduces no API/schema migration. It must identify exact artifact hashes and compatible schema instead of relying on the shared `1.0.0` name. A rule-change case retains the old binding for a saved run; it never silently points that run at the new handler. Production release/version policy remains a separate opportunity.

The user's package/schema reconciliation follow-up is recorded in the [findings](nodedispatcher-product-discovery-findings.md). This master-only fixture must identify schema 010 explicitly. If a later experiment selects U instead, stop and apply the distinct prerelease/lock/workspace identity prerequisites there; do not silently replace this proposal's baseline. A migration startup check is explicit, not implied by opening the store.

## Acceptance and proof at the consumer boundary

1. An isolated installed consumer uses public exports; no checkout aliases, unpublished runtime or private helpers. Record Node/npm, source revision, lock/artifact hashes and schema level. Existing packed adoption evidence guides setup but does not prove this new external-operation example.
2. A separate database connection proves domain write and obligation invisible before commit, both present after commit, both absent on rollback/stale-domain failure, and identical replay creates no second business update/run. Conflicting input refuses.
3. A new worker process finds the saved run from fixture configuration and recorded pin without resubmitting the action. A wrong/unavailable binding refuses before a provider send.
4. Kill a worker after provider acceptance but before durable success recording. A replacement sees uncertainty; lifetime provider sends remain one. Avoid a sleep race: provider acceptance and worker interruption use controlled barriers/explicit acknowledgments.
5. Inspection and restart send zero requests. Unauthorized, foreign-binding and stale-resolution commands preserve protected state. Inconclusive evidence keeps the hold. Exact evidence produces one continuation and one local apply; the application commits its apply receipt and shipment write in the same transaction so a lost apply acknowledgment cannot duplicate the update. Duplicate resolution/restart/replay sends and applies zero extra times. An obsolete shipment revision cannot overwrite newer business state.
6. NodeDispatcher and the plain outbox subject meet the same effect/recovery assertions with independently expected results. Record the concepts, files, registration/mapping work and error explanations for each. Do not infer developer time from code length or service speed from a local fake.
7. If a participant is available, ask them to adopt, diagnose and change the example, recording actual assistance and correctness. Without a participant report automated/source results and mark usability unverified. Participation is not fabricated or inferred from the author completing the fixture.
8. Stop processes/close pools/drop only owned disposable databases. Keep the minimal receipt, source hashes, counter assertions and failed/not-run gates. Do not mutate the app to demonstrate cleanup or require its coverage tooling.

Tests should exercise the actual installed DB/process/effect boundary, including forbidden sends/applies. Reuse public node tests for isolated rule behavior and S51 for unchanged backup/restore scope. Rerun additional gates only where the new fixture invalidates their scope. No production coverage waiver or application acceptance closure is part of this proposal.

## Decision after the trial

Proceed with a clearer supported recipe if master completes the job and developers can explain its safety boundaries. Propose at most one separately reviewed API change only if the trial identifies a repeatable library-owned obstruction. If direct TypeScript is clearer at equivalent safety and the graph evidence brings no useful benefit, recommend narrower positioning or stopping this investment. Runtime implementation, publication and changes to the reference application require separate user direction.
