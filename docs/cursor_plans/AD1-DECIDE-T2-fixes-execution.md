# ED1 T2 review fixes — T2-R01–R03

December 8, 2026. User-authorized local follow-up to the [T2 review](AD1-DECIDE-T2-review.md), governed by [ED1-r4 T2/C06–C10](AD1-DECIDE-plan-r4.md). Original T2 and review journals/receipts remain immutable history. No T3 work, v2 external execution, business app/UI, commits, pushes, publication or external synchronization.

Branch codex/ed1-t0-setup, HEAD04c340d961ec8042b1fe4ff7d723ae6deb79377c. New owned root `/private/tmp/nodedispatcher-ed1-t2-fixes-5213wsis`; pre-edit source inventory/git status and an isolated candidate preserve the starting state. Reuse exact T2 baseline receipts; no remote ticket freshness source exists for this non-Jira task. Ticket-handler workflow and repository guidance apply. Command-local Node26.13.0/npm11.20.0; no global machine changes.

## Released tasks and proof

| Task | Approved correction and conditions | Release |
| --- | --- | --- |
| T2-R01 | Shared validated own-run→resources→sorted steps prefix for standalone abandonment; preserve caller connection, stale/invoked/v1 outcomes. Real initialized v2 wait and two-session resource/step/wait boundaries; red on pre-fix source. | Released by current user instruction |
| T2-R02 | Failed-send uncertainty takes mutation prefix after callback, including terminal/lease-loss cases; no active-claim prerequisite, no resend or lock across HTTP. Actual two-session cancellation/recovery race; red on pre-fix source. | Released by current user instruction |
| T2-R03 | Genuine short-budget deadline with DB-clock oracle; stage/cancel races at family/resource boundaries through actual APIs and caller transaction; unchanged v2 send refusal. No direct deadline/permit-state fabrication. | Released; tests characterize existing correct behavior where already green |
| T3 onward | Native v2 claims/permits/finalization, business app/UI and later work | Not released |

G1–G7: review fixes are concrete under unchanged ED1-r4 interfaces; one lock/terminal owner retained, bounded existing durable source/tests only; DB red/green and exact sibling v1 regressions own proof; no new effects or public capability; coverage/build/types/lint and packed declarations verified in isolated copy; missing downstream T3 proofs remain explicit. Native schema13 restore beyond the review's informational limit is not required to close these three findings.

Status: **T2-R01–R03 resolved and verified locally**. T3 remains unreleased. Original evidence is preserved.


## Implementation and boundary provenance

T2-R01: a private query-based `lockRunInTransaction` now owns the shared validated prefix for both `lockRun` and standalone `abandonPreparedRunInTransaction`. V2 locks its run, sorted resources, sorted steps, then operation/position rows before terminal routing/wait cleanup. The standalone helper still uses the caller connection and returns stale/invoked/abandoned; it rechecks the database deadline after the prefix may have waited. Missing/terminal/expired targets and v1 prepared-sharing policy remain covered by existing tests. No nested pool mutation or second cancellation algorithm was introduced.

T2-R02: invoke's failed-callback branch records uncertainty inside a transaction under run/resource/step locks, after the callback has ended. It deliberately does not require active lifecycle or live epoch: cancellation, recovery or lease loss must not suppress a possible-effect record. The invocation-intent CAS remains; an already saved disposition is not overwritten and its resolution revision is not incremented again. Existing v1 callback/request/result semantics remain unchanged. V2 still refuses raw preparation/invocation and external claims.

Only two production files changed: `packages/durable/src/postgres/run-timing.ts` and `external-invoke.ts`. The latter remains one owner for invocation and recovery; the former shares one prefix/terminal policy across callers. Both remain below200 lines. Test changes stay in operations.test.js and the installed suite's expected count in packed.cjs. Named waiting/clock fixtures reuse the existing graph/store/contention machinery. Keeping the related operation regressions together means packed and source tests execute identical cases; no new harness framework or production fixture application was added.

Sibling writers: prepare, successful invocation, recovery, reconcile, claim/retry, initialization, pure outcomes/routes, wait/signal, progress cancellation and timing retain their existing policies and enter the shared prefix where they did before. Heartbeat remains its deliberate own-row-only path and never acquires a resource afterward. Migration/staging keep their setup/admission prefixes. The changed standalone abandonment and failed-send paths are now covered explicitly. Future prepared-v2/finalizer/native-command writers remain T3, not inferred from these tests.

## Condition-to-assertion closure

| Finding / owning condition | Actual assertion and proof | Result |
| --- | --- | --- |
| T2-R01 / C10 caller-owned writer | `T2-R01 caller-owned abandonment locks steps before closing a real wait`: authentic v2 graph stages, initializes and registers a real wait. SessionA holds its resource; sessionB holds its own step. Abandonment is observed waiting first onA, thenB. A third transaction can obtain the wait NOWAIT while abandonment is step-blocked. On pre-fix T2 the second wait probe fails55P03 because cleanup already locked it. After release the wait closes, position releases no-invocation, replay is stale and adapters were never called. | Red on valid pre-fix source, green in source and installed package |
| T2-R02 / C10 all-writer prefix and retained v1 safety | `T2-R02 failed-send uncertainty uses the mutation prefix after cancellation recovery and lease loss`: callback is paused after a genuine committed v1 permit; the resource is obtainable NOWAIT, proving no library resource lock across callback. Cancellation or recovery owns the run while waiting on a held resource. Throwing callback's uncertainty writer must wait behind that transaction; pre-fix code does not. DB-observed real lease expiry also records uncertainty without active-claim gates. One callback, uncertain state, resolution revision2, no resend in each variant. | Required transaction-wait assertion red pre-fix; all3 variants green after fix, source and installed |
| T2-R03 / C09 true timeout | Existing `T2 terminal completion, failure and timeout release only never-invoked positions` now admits a valid250ms run with25ms external task budget and initializes it. DB clock crosses the saved deadline with no deadline/pin/permit rewrite. Timeout releases once; repeated observation preserves position xmin, terminal_at and deadline. Legacy revision3 preparation and v2 revision4 admission progress. No v2 adapter calls. | Characterization green on pre-fix and final source; no invented runtime red |
| T2-R03 / C10 stage-cancel composition | `T2-R03 stage and cancellation serialize at family and resource boundaries`: staging holds the family before the resource while pool cancellation completes; separately caller-owned cancellation holds the resource while actual staging owns its family and is observed waiting. Unrelated existing resource work completes while either boundary is held. Committed old position released/new revision3 open, no operation/provider callback. | Characterization green pre-fix; final source and installed green |

The original C06–C10 ledger in ED1-r4 remains authoritative; this table closes the three review deltas rather than redefining T3 proof ownership. No fabricated prepared-v2 state, external v2 claim or permit was used.

## Verification and retained failures

Final sequential pinned logs: `/private/tmp/nodedispatcher-ed1-t2-fixes-5213wsis/evidence/verification-1796755532376140000/`. Build-durable,14 scoped T2 cases, full `npm run check`, `npm run test:postgres` and `npm run test:durable` all exited0. PostgreSQL source71/71 (69 public cases plus2 private unit specifications); packed public69/69; profile14/14 and installed browser-safe model/TypeScript declarations passed. Primary generated durable artifacts were refreshed by a separate pinned build; no historical coverage was overwritten.

All-files PostgreSQL coverage: statements/lines100%, branches98.69%, functions99.23%. Both changed production files have100% statements/lines. Run-timing branches100%; external-invoke branches95.65%, with only the unchanged valid-run/missing-operation recovery refusal unexercised. The exact T2 baseline leaves that same guard uncovered at95.45%; all new changed conditions execute. Existing per-file95% gates pass; no coverage exclusion or threshold change. Build/type/lint and package checks are green; unchanged core/browser/Next ancestry reuses T2/T1 receipts rather than claiming fresh UI proof.

Pre-fix receipts: `T2-R01-pre-fix-valid-wait.log` (intended55P03), `T2-R02-pre-fix.log` (intended missing transaction wait), `T2-R03-pre-fix-valid-wait.log` and `T2-terminal-pre-fix.log` (honest characterization passes). Earlier R01/R03 attempts registered the existing wait component under the wrong component key and failed PROFILE_INELIGIBLE before SQL. Those preparation failures remain in their original logs; the registration was corrected before the meaningful R01 red. No production contract or assertion was weakened. `actual-fix.diff` records only the four source/test deltas against preserved T2.

## Resource custody and preservation

New fixture manifest: `/private/tmp/nodedispatcher-ed1-t2-fixes-5213wsis/fixture-manifest.json`. The preserved T1 runtime created this new schema12 baseline; all regression/full/packed suites used fresh private schema13 databases on this server. Their normal test teardown dropped only those newly created transient databases. No older T0/T1/T2/2919/kit fixture was adopted, restarted, migrated or stopped.

The new baseline's native snapshot was created, listed and hashed before identity-checked stop. Its container, volume, baseline database, manifest, health-service receipts, snapshot and raw logs are retained. The health-only service performed zero provider effects; v1 callback/HTTP scenarios are disposable test fixtures, not v2 external execution. Final stopped status, closed ports, source parity and protected hash/mode checks are in `evidence/verification-receipt.json`.

No migration, package version, dependency/lock, old plan/review/journal, archive or2919 evidence was edited. Repo additions are this journal and safe workflow telemetry; the documentation map adds a pointer. No commits, pushes, publication, Notion synchronization or business app/UI work occurred.

## Readiness and next step

Implementation complete for these three fixes; behavioral verification and quality gates passed; publication not authorized/not performed. T3 remains a separate execution decision. Its real native-v2 worker/permit/finalization and prepared/possible-permit lifecycle proofs are still required. The original review's column-inventory/schema13-dump-listing limits remain explicit; this follow-up does not pretend to be a populated schema13 restore rehearsal.

Recommended next step: review this bounded follow-up and confirm the T3 scope before opening any v2 external execution capability. Keep original T2 and review evidence as history.
