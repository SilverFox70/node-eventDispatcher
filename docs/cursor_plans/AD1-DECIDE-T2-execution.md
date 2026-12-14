# ED1 T2 — admission ordering and schema13

December 7, 2026. The user authorized **T2 only** from [ED1-r4](AD1-DECIDE-plan-r4.md), after [verified T1](AD1-DECIDE-T1-execution.md). Fresh disposable fixtures only; preserve every previous revision, archive, 2919/kit resource and evidence receipt. No business app/UI, commits, pushes, package publication or external synchronization. T3–T8 remain unreleased; v2 external claims, preparation and sends stay closed.

Branch `codex/ed1-t0-setup`, unchanged HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. T1's final-source hashes were checked before edits. Owned evidence/candidate root `/private/tmp/nodedispatcher-ed1-t2-ylu1pgrj`; pre-edit checkout inventory and an isolated copy preserve the full uncommitted T1 candidate. Pinned command-local Node26.13.0/npm11.20.0 are required (shell default is24). Baseline reuse is exact T1 source/receipt ancestry, not HEAD alone.

## Released contract and proof boundary

Only T2 is released. G1/G2: live-profile stageRouted and manifest/family/order identities are ED1-r4; own-run→family (stage only)→sorted resources→own steps→operation/position→routing/wait locking. G3: C06 and T2 portions of C07–C10 use actual DB staging/classification/terminal/mixed-legacy guards; required C08 red is a valid claimed legacy revision2 behind a newly registered v2 position3, before wiring the prepare predicate. G4: immutable admission/order identity and paired monotonic terminal release; raw v1 interfaces cannot create/send v2. G5: bounded allowed durable files and append-only migration013; no worker/send implementation. G6: T1 quality baseline, existing all-files95% gates, fresh12 restore/upgrade plus fresh13. G7: native send/permit and prepared-v2 runtime proofs remain explicitly T3; no SQL-manufactured impossible v2 claims for a false T2 green.

The existing condition ledger remains authoritative. A position may be staged while earlier work is open; dispatch eligibility is a separate guard. Retained equal/later positions and legacy operations prevent backdated insertion. Exact job replay must recover its original position even after terminal release. SQL constraints/immutable identities and public readers must refuse malformed metadata, never default it to compute. Domain writes through the same caller-owned transaction roll back with failed staging.

Status: **complete locally for T2 only**. No T3 work is authorized.


## Implemented boundary

Migration013 adds versioned immutable run manifests, compute/external step classification, retained order families/positions and guarded operation links. Caller-owned `tx.stageRouted` and `/postgres` `stageRoutedInTransaction` atomically stage the authentic v2 profile and order position alongside domain writes. Fingerprints support exact replay; conflicts roll back domain, resource and family changes. Deferred constraints also prevent a caller from catching an admission failure and committing an orphan run.

Private manifest, order, staging and lifecycle modules keep these responsibilities bounded. Active-run mutations discover and lock sorted resources before their own steps, including raw v1 prepare/invoke resources. New legacy preparation refuses retained equal/later positions before allocating an operation, while earlier open positions block dispatch. Completion/filtering, failure and timeout release positions only when no invocation is possible. Stored metadata is checked against exact executable pins; malformed classification never silently becomes compute. V1 readers avoid fetching full input payloads merely to check null effect metadata.

V2 compute routing is available; **external claims, raw preparation/invocation, ordinary external outcome routing and provider sends remain refused**. Private lifecycle logic includes paired future operation transitions, but its prepared/possible-permit v2 cases have unit specifications only. T3 must prove those states through real worker/permit/database paths; this journal does not count fabricated SQL claims as runtime evidence. The lock guarantee covers supported library operations following the contract, not arbitrary host SQL or arbitrary multi-run callback lock sequences.

The local package remains `next.1` during this intermediate source candidate; ED1 assigns the next.2 identity/checkpoint to T3. No package was published. The root package script only adds the private unit test to PostgreSQL verification; dependency locks and package versions are unchanged. Migrations001–012 remain byte-for-byte intact.

## Proof and results

Final sequential pinned-toolchain logs: `/private/tmp/nodedispatcher-ed1-t2-ylu1pgrj/evidence/verification-1796673088758626000/`; all commands exited0:

- `npm run check`: build, type and lint checks passed.
- T2 scoped PostgreSQL cases: all11 passed, including authentic compute-to-external routing, filtered completion, duplicate external-delivery refusal, rollback, replay, retained ordering and concurrent admission.
- `npm run test:postgres`: source68/68, comprising66 public database cases and2 private unit-specification tests. Installed package public66/66 passed. All-files coverage: statements/lines100%, branches98.68%, functions99.23%; existing95% gates passed.
- `npm run test:durable`: profile14/14 plus installed passive model, package boundary and TypeScript declarations passed. Disjoint compute/external claim options and caller-owned routed staging are checked in packed declarations.

Required C08 red/green is retained in `C08-red.log` and `C08-green.log`: an authentic claimed legacy revision2 incorrectly allocated behind registered v2position3 before the predicate, then correctly refused with INPUT_CONFLICT and no operation. Separate two-session controls against a preserved T1 runtime reproduced step-before-resource locking in both prepare and invoke (NOWAIT55P03); the same checks pass with T2. Controls never modified the original T1 candidate.

An existing100ms static timing-policy fixture was enlarged to120000ms with identical relative inequalities, avoiding its already documented deadline race. Actual deadline tests remain unchanged. Setup/test-shape failures and the old expected-schema12 assertion are retained in earlier logs; corrected public command-shape/version expectations pass in the final run. There is no scheduling-policy production change. Unchanged core/browser behavior reuses the exact T1 source and verification ancestry; no fresh UI acceptance is claimed.

## Fresh database migration and custody

Only manifest `/private/tmp/nodedispatcher-ed1-t2-ylu1pgrj/schema12-manifest.json` owns this exercise. A copied T1 runtime created a new empty schema12 fixture and native snapshot. Its restored copy upgraded to13, and a separately reserved empty database migrated directly to13. Catalogs match; repeated migration is idempotent. A genuine v1 run staged before upgrading the restored copy completed afterward. The original new schema12 database remains unchanged. Native dumps for both schema13 databases were listed with pg_restore and SHA256-verified. Exact names, hashes and receipts are in `evidence/migration-final-verification.json` and the manifest.

The initial migration controller finished its proof but closed the legacy pool twice during teardown. Its failure remains recorded. A separate read-only verification rechecked all retained facts/dump bytes, closed pools once and exited0; no database was recreated to conceal that failure.

The identity-checked stop exited0 and reports stopped/retained. Container, databases, volume, schema12 snapshot, both schema13 dumps, manifests and raw logs are retained. The health-only service performed no provider effects. Final status/socket and preservation checks are in `evidence/verification-receipt.json`. Historical T0/T1 sources, prior plans/feedback, archives and2919 evidence are preserved; no cleanup/deletion, commits, pushes, publication or external synchronization occurred.

## Handoff

Review T2's schema/admission/lock changes before separately authorizing T3. T3 owns native external execution, receipts/finalizers and real prepared/possible-permit recovery proofs. T4 onward and the business application/UI remain unreleased. T0 tooling deliberately remains schema12-only: use the preserved T1 runtime for a new baseline and upgrade new disposable copies explicitly, as this exercise did.
