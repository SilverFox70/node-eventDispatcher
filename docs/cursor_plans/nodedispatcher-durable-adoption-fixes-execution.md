# AD1-FIX-r1 — close the five final-review gaps

## Local checkpoint authorization — December 3, 2026

The user approved the [local consumer checkpoint](nodedispatcher-durable-adoption-checkpoint-execution.md). It captures the unchanged verified consumer and relevant documents on the existing candidate branch, with exact-source proof reused and fresh source-only export checks. Commit identity and final preservation are retained in the local receipt; this is not merge/publication, restore acceptance or an independent trial. Earlier uncommitted/proposed statements below describe their recorded phase.


December 3, 2026. User explicitly requested “fix all gaps” after the [five-finding review](nodedispatcher-durable-adoption-review.md). All R1–R5 fixes, their necessary regression proofs and local recovery/cleanup are approved; no commit/push/publication. This record amends only the consumer implementation/scheduling details of AD1-IMP-r1, not the library contract or numbered roadmap.

New candidate root: `/private/tmp/nodedispatcher-ad1-fixes-jj23una2`, branch `codex/ad1-review-fixes`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. The unchanged reviewed consumer is copied from `/private/tmp/nodedispatcher-ad1-ul1537as`; all earlier candidates, raw evidence, containers and archives remain protected. New owned PostgreSQL 18 container `nodedispatcher-ad1-fixes-pg`, loopback 55486. Exact existing core/durable tarballs and pinned Node/npm/dependencies are reused; no library build/source/API/schema change.

## Released contract and tasks

| Task | Finding / exact amendment | Proof owner / release |
| --- | --- | --- |
| F1 | R1: validate successful HTTP JSON against exact shipment/revision/applied=true result before either subject records success. Invalid results remain uncertain; correct persisted readback settles once without resend | `test/fixes.test.ts`; released |
| F2 | R2: isolate only enumerated known per-job holds/refusals, emit safe ID/code diagnostics and continue other resources. Await all active batch jobs before propagating an unknown infrastructure/safety error | Foreground CLI regression; released |
| F3 | R3: parse the complete one-root-packet intent before either subject writes. Structural invalidity uses INVALID_SUBMISSION; valid conflicting command/payload identity stays INPUT_CONFLICT; ordinary malformed command stays INVALID_COMMAND | Shared ingress plus real no-write/no-send cases for both subjects; released |
| F4 | R4: before initialization/claim, hold an app-owned per-resource PostgreSQL session advisory lock and check the app catalog for an earlier pending admitted revision. Return resource-busy/resource-order holds without consuming a claim; release lock/connection on success, error or process death | Reverse job-ID order, foreground ordering and multi-session same-resource exclusion; released |
| F5 | R5: project live/running, expired invoked/uncertain and exhausted prepared/retry-held using DB time, read-only. Include stage in readVersion | Public status plus independent DB observer, live/expired cases; released |
| F6 | Integrate R1–R5 with previous A01–A08, strict type/lint and all-files ≥95% statements/lines/branches with individually evidenced mapping exceptions; retain red/green, source identity and byte-verified recovery before cleanup | Final acceptance harness; released |

F4 precedes F2's final composed proof; F1/F3/F5 can be proved independently. One sole shared application wrapper owns resource scheduling for both subject executors. The foreground loop remains capped at two active jobs and bounded pages. The per-resource guard applies to `worker-once` too, preventing bypass by a second host. It uses only app tables/advisory locks, not private durable SQL. Old pending/held work blocks later revisions of that resource, never unrelated resources. No retry budget or provider permit is added. This replaces the insufficient per-run-only scheduling assumption identified by review.

Worker execution requires the trusted operator principal before any claim/send; readers remain inspection-only. This closes the same effect-ownership boundary being repaired, without changing the synthetic authentication model. Authorization/config failures and unknown infrastructure/corruption errors are not silently treated as healthy per-job holds.

Intent contract is the existing generated shape: workspace/command/rule/submission; exact declared revision and appropriate pin format/digests; exactly one request packet, version 1/native v4 UUID/stable job, empty root parents and exact instruction value. No additional graph ports, packet batch, timing, key or arbitrary metadata is enabled by this recipe. Existing job/envelope/value conflicts and domain CAS are preserved. Neither subject imports the other's runtime for validation.

## Readiness and baseline

G1–G7 source walkthrough passed for this bounded task set: input/output/error representations are stated above and in AD1-IMP-r1, sole effect/admission/confirmation owners are unchanged, scheduling/failure ordering is explicit, tasks are consumer-only, actual commands come from the existing private manifest, and final composition is assigned. User approval directly covers these review remedies; no Jira ticket or external requirement lookup applies. No new product behavior/API decision is inferred.

Baseline: original 42 checks and immutable five-finding real DB/process reproductions. Those known defects are not passing gates. Fresh regression cases must fail at the intended behavioral assertions on the copied old implementation, then pass after fixes. Root verification baselines do not establish new consumer behavior. The new source clone, consumer lock, tarballs, tools and scoped type/lint output identify applicability. Full library/Next/restore suites are unchanged and reused, not needlessly rerun. Human usability remains unverified and is not fabricated.

Sibling boundaries: both admission writers consume one validator before any transaction; both send callbacks consume one exact result validator before durable success; shared scheduling wraps both executors; both inspections preserve authorization/read-only behavior; only app confirmation changes markers. No other domain writers exist in this fixture except setup seeds. The new resource guard's relationship tests cover same workspace/shipment/admitted revision and operator authority, including zero sends/claims on rejection.

Prior workflow lesson carried forward: force `AD1_EVIDENCE` to the absolute new root in every test run, retain all generated manifests there, inspect final DB/role inventory and never accept a false clean state. Preservation preflight matched 3,343 historical/protected/sealed files including all prior archives; inventory is in the new root's `evidence/preservation-before.json`.

## Current state

F1–F5 verified; F6 runtime/type/lint/coverage proofs pass. Recovery custody and resource closeout are completed separately below and in the primary closeout receipt. Source/build/test changes are confined to the new consumer and its local documentation/harness. Existing candidate and primary runtime/build outputs remain unchanged. Journal and local raw evidence will be updated after each proof milestone.

## First red/green milestone

`regressions-node-red.log` and `regressions-plain-red.log` retain the failing-before assertions on the copied unfixed implementation. R1 recorded invalid valid-JSON results as succeeded; R2 exited the host before the unrelated job; R3 admitted malformed envelopes/cardinality; R4 consumed newer work before older/active resource work; R5 misprojected live/expired work in plain. The reader execution test also observed P=E=1 instead of zero before the new operator guard. These are behavioral failures, not missing-interface/setup failures. NodeDispatcher's already-correct R5 projection is a passing characterization.

After consumer-only changes, all seven new DB/process cases passed per subject (`regressions-node-green.log`, `regressions-plain-green.log`). The response test includes wrong boolean, foreign revision and extra properties, followed by exact readback settlement with no resend. New scheduling guards keep both newer and concurrently owned resource jobs uninitialized/unclaimed while another resource progresses. Unknown SQL permission failures remain fatal after all active batch jobs settle.

`typecheck-first-final.log` and `lint-first-final.log` passed. The original A04 assertion expecting a prepared later operation is intentionally strengthened to require no operation/step at all; this is F4's earlier resource guard, not removal of the no-send assertion. Full original-plus-regression verification and all-files coverage subsequently passed as recorded below. No library production/source/package/schema change.

## Final behavioral and coverage acceptance

All five findings are closed in this candidate, with no library/API/schema change. Shared authorization also closes the reproduced reader-send hole. `test/fixes.test.ts` owns eight regression cases per subject in addition to the nineteen existing acceptance cases; six unit/public-runtime tests give **60 unique checks**. The full `npm run coverage` run passed 6 unit + 26 NodeDispatcher + 26 plain checks (`full-coverage-r1.log`). Then R3/R5 were strengthened and an unknown-error case added: both supplementary `c8 --clean=false node --test --test-concurrency=1 --test-name-pattern='FIX R3|FIX R5|FIX unknown' dist/test/fixes.test.js` commands passed 3/3 (`supplement-node.log`, `supplement-plain.log`). This is 64 accepted test executions covering 60 unique cases, not a claimed single 60-test run. Every DB command used absolute `AD1_EVIDENCE=/private/tmp/nodedispatcher-ad1-fixes-jj23una2/evidence` and the appropriate `AD1_SUBJECT`.

The supplemental tests exercise CLI malformed-envelope rejection, both live invocation and prepared leases, expired uncertainty versus prepared retry holds, and unknown Error/null/string propagation with lock release. Real SQL permission failure remains fatal. Production JS and source maps stayed byte-identical through the supplements and final test-only formatting/rebuild (`production-dist-before-supplement.json`, 54 files). Final strict typecheck/lint pass; no ignored rules, retries or weakened assertions. The regenerated participant starter patch passes `git apply --check` from source root; the participant session remains unrun.

Final merged all-files coverage: **27/27 consumer production TS files**, raw statements/lines 99.90%, raw branches 99.78%; every meaningful reachable branch is covered. Each file meets >=95% statements/lines/assessed branches. Only unchanged `src/app/database.ts` has the previously documented V8 whitespace-only negative-column branch between an unconditional throw and `finally`; actual raw V8 ranges, source bytes and per-file assessment are retained in `coverage-assessment.json` and `artifacts/raw-v8-coverage.tgz`. No instrumentation/exclusion changed. Function percentage is reported separately and was not assigned as an acceptance threshold. Scope equality checks include never-imported files.

`regressions-*-red.log` retain the old behavioral failures; their green successors and final composed suite prove the fix. A separate copy with only the earlier-revision guard removed fails the intended R4 assertion, then exact byte restoration passes (`sensitivity-resource-bypass.log`, `sensitivity-resource-restored.log`). A fresh-process v2 source edit changes only both v2 pins, while v1 pins/old v1 resolution stay valid; restoration returns exact pins (`rule-source-proof.json`). Existing confirmation authority and original stale-confirmation bypass receipts remain applicable to byte-identical app confirmation code. No mutant is left in the verified candidate.

F1–F5 proof mapping: R1 exact semantic result variants followed by correct readback/no resend; R2 unavailable binding held while another shipment completes plus unknown failures remain fatal; R3 complete malformed frames with zero business writes/sends in both subjects; R4 reverse job IDs and concurrent hosts held before initialization/claim, followed by ordered provider revisions `[2,3]`; R5 DB-clock live/expired projections with zero observer writes/sends. Original A04 now requires the later operation/steps to remain absent, retaining its independent-resource and no-send assertions.

## Recovery and custody boundary

The new run retains source hashes/diff, exact locked artifacts/cache, raw coverage, actual command logs, case manifests, a full owned PostgreSQL cluster SQL dump and verified base Git bundle. `scripts/evidence.mjs` seals inputs/results against the actual owned server identifier. Recovery archive: primary `coverage/nodedispatcher-ad1-fixes-20261203-evidence.tgz`; its checksum and byte-verification result are in `coverage/nodedispatcher-ad1-fixes-20261203-closeout.json`. Every archived file and every sealed member must verify before any database deletion. The archive is a pre-cleanup recovery checkpoint; the separate closeout receipt owns actual cleanup/postconditions and final documentation.

Only manifest-owned resources in `nodedispatcher-ad1-fixes-pg` may be removed after backup verification. Cleanup rechecks every seal hash, manifest ownership and server identifier before its first drop. Retain the source root, all caches/tarballs/archives and raw evidence. Earlier accepted/review roots and stopped containers remain untouched. Preservation inventory covers 3,343 old protected/sealed files, including all earlier archives; hashes and recorded permissions passed before cleanup and must be rechecked afterward. Ref/source identity is in `scope-identity.json`.

No independent human usability or full new-consumer restore acceptance is claimed. Those explicitly unverified discovery activities are outside these five fixes. No participant, new product feature or general superiority claim is invented. Everything remains local, uncommitted and unstaged; no push, publication or another app.

## Final closeout — December 3, 2026

F1–F6 complete. The pre-cleanup archive verified **858 files**, including all **640 sealed entries**, before deletion. SHA-256: `168f34d03d256d4eca7a3df5a664e2938b199a63289c529d8bd5ddec67755dbe`. Both root and primary archive copies remain byte-identical. The seal itself reverified unchanged after cleanup.

All **88** generated case manifests were cleaned only on server `7715231106344669228`. Independent postcondition: only `postgres` remains, zero AD1 roles; the identified fixes container is stopped. Original AD1 and review containers remain stopped/unused. SQL dump, source, evidence, cache, raw V8 and all old archives remain available.

Post-cleanup preservation rechecked **3,343 historical/protected files** with zero SHA-256 or recorded-mode mismatches, plus unchanged primary/candidate/reference/2919 refs. Primary and candidate indexes remain unstaged; tracked runtime is unchanged. Primary receipt: `coverage/nodedispatcher-ad1-fixes-20261203-closeout.json`. No commits, push, package publication or further app.
