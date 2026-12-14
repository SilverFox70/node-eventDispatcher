# T5 — execution preflight and missing operator-identity prerequisite

December 10, 2026. **Status: needs-investigation resolved to a concrete scope amendment; T5 implementation not started.** User authorized T5 only under ED1-r4/AF1-r2, local, preserving all evidence/archives, with no UI, commits, pushes or publication.

Branch `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; existing dirty T0–T4 candidate preserved. [T4 closure review](AD1-DECIDE-T4-fixes-review.md) is the predecessor receipt. Read current T5 task, ED1-r4 frozen graph/value contract, AF1-r2 handoff, existing graph/registry/host/provider and signal/operator sources. User instruction/local versioned plan are requirement authority; no remote ticket/Notion synchronization inferred.

Run root: `/private/tmp/nodedispatcher-ed1-t5-uic5z601`. Pinned Node26.13.0. Source-before hash/mode map and Git status/HEAD saved under evidence before implementation. No new database, container, provider or worker was provisioned. No old fixture started.

## Readiness contradiction: T5-P01

The earlier T4 readiness review established its four fixes but missed whether the existing constructors can represent T5's full graph. ED1-r4 requires two differently typed joins, two merges, differently typed forks and distinct filter predicates in the same registry. Current factories hardcode one identity per operator kind; core registry validation requires the exact captured identity. Distinct graph node names cannot distinguish different component definitions.

Fresh source-build and packed-installation probes each produce **4 passing controls / 4 expected prerequisite failures**, exit1. Controls prove every individual definition is valid, the default identities collide, and aliasing is refused. Coexistence assertions fail at the actual `describeRegistry` INVALID_ARGUMENT guard. This is a representation capability gap, not a PostgreSQL, ordering or Morrison-flow failure. No new product tests were edited or claimed passing. Reproduction scripts/logs are under the run root and evidence/.

The frozen graph must not be weakened into universal payloads or a custom application scheduler. The required fix changes public core constructors, outside T5's allowed equipment/module scope. [T5-P01 proposed amendment](AD1-DECIDE-T5-operator-identity-amendment.md) specifies a small optional operator-identity API, preserved default behavior, bounded files and core/durable/packed proof. It is reviewable and awaits explicit scope approval; no implementation of that API is authorized by this journal.

## Gate/release reconciliation

| Task | Original authority | Current gate state / disposition |
| --- | --- | --- |
| T5 preflight, source trace, fixture planning | User T5 execution request | Complete; source contradiction reproduced before product mutation |
| T5 full business graph | User T5 execution request | Dependent work held: G1/G5 need the core metadata capability and scope amendment; G3/G6/G7 business proof cannot run before representation is possible |
| T5-P01 constructor metadata prerequisite | Proposed amendment only | Ready for review, not approved for implementation |
| T6–T8, UI, publication | Not released | Excluded |

Existing T4 tests/proofs remain historical and applicable to their automatic subset. No new business-graph green, live DB acceptance, runtime coverage or T5 completion is claimed. Core/Next builds were not rerun because no product source changed. New documentation gets guidance/diff checks; probe exit1 is separately recorded as expected evidence, never a green quality gate.

## Preservation and next step

`evidence/preservation.json` owns independent checks of protected hash/mode pairs, original/fixed T4 archives and DB dumps, earlier evidence, packed artifacts and canonical/installed source parity. `evidence/final-delta.json` restricts this run's repository changes to new execution/amendment documents, map pointer and append-only telemetry. The full prior history and all archives remain intact. No UI/runtime/test/config implementation, commit, push, publication, remote write or deletion occurred.

Next recommendation: approve and execute the narrowly scoped T5-P01 prerequisite, then resume T5. The approved business contract and all eight recipes stay unchanged. This pause follows the ticket-handler workflow's explicit instruction: “Production changes outside the contract require an amendment” and “Stop affected work if the walkthrough requires an unassigned decision or integration step.” It is not a request to reapprove the already authorized T5 business work.
