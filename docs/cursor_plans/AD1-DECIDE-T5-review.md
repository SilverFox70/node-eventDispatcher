# T5-P01 / T5 readiness review before T6

December 11, 2026. **P01 technical review passes. T5 has one bounded recipe-proof gap, T5-R01, recommended for closure before T6. Historical coverage preservation remains failed and unresolved.** No implementation, test/config edits, service access, commits, pushes, publication or Realberry access occurred in this review.

## Authority, freshness and scope

User requested local review of P01/T5 before T6, preserving remaining evidence and keeping the coverage loss explicit. Approved contracts are [T5-P01](AD1-DECIDE-T5-operator-identity-amendment.md), [ED1-r4](AD1-DECIDE-plan-r4.md), [AF1-r2](nodedispatcher-adoption-framework-r2.md), [execution](nodedispatcher-durable-demo-execution-contract-r4.md) and [view/actions](nodedispatcher-durable-demo-view-protocol-r4.md). T6 also consumes [ER17-A1](AD1-DECIDE-T6-read-snapshot-addendum.md). Prior [implementation journal](AD1-DECIDE-T5-implementation.md), preflight/amendment and all earlier reviews remain unchanged. Requirement authority is the user's direction and versioned local contracts; no Jira/Notion freshness or external update is claimed.

Branch `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. The candidate includes substantial uncommitted work; HEAD alone does not describe it. All924 sealed T5 source entries match the checkout except the five subsequent, explicitly authorized Realberry-protection guidance edits. Product source/tests/config remain identical to the verified T5 candidate. Review root **RV**: `/private/tmp/nodedispatcher-t5-readiness-review-156f8tfy`; implementation evidence **T5**: `/private/tmp/nodedispatcher-ed1-t5-implementation-pdilzpyg`.

Used the plan-review workflow, current repository scope/module/verification/readability rules and shared execution contract. Isolation was checked from NodeDispatcher code/manifests only. Fresh probes use existing compiled APIs and a copied bundle under RV, with no builds, installs, coverage collection, PostgreSQL/HTTP/Docker calls or broad filesystem searches. Only this report, its map pointer and append-only review telemetry change in the repository.

## Finding: T5-R01 — P2 — recipe proof ignores its declared review decision

**Owner:** T5 / C26 structured-case execution proof, with C17 review-path acceptance. **Sources:** `test/next/equipment.test.js`, “T5 eight recipes use the real graph…”; `registry/contracts.mjs`, equipment-review-recipe-input; `registry/fixtures.mjs`; starter `scenarios.json`.

The recipe test reads each scenario's command and expected provider counts/order/marker, but supplies decisions from its own literal table (`review-approve → approve`, `review-decline → decline`). The actual signal is built with `reviewCommand(wait, decision)` using that literal. It never reads `scenario.inputs.decision.decision`. Its forbidden-principal fixture field is likewise bypassed in favor of independently hardcoded negative cases.

**Concrete counterexample:** RV/probes/changed-decision-bundle changes only the copied review-approve case's input decision to decline, leaving its expected confirmed/one-effect observation unchanged. The real offline validator accepts it, as expected for structural validation. The real pure decline mapper using the declared input produces declined. The existing test still selects approve from its own table. The current starter happens to agree with the literals, so its119-test green remains valid for those current values, but it does not prove that the supplied structured decision was exercised.

`RV/evidence/probes.json` records the accepted declared decline, retained expected confirmation, actual decision-mapper declined output and source-backed harness approve selection. Proof level is **offline validation + actual pure mapper + source trace**. A fresh PostgreSQL rerun with the contradictory bundle was deliberately not performed; no claim is made that such a mutated database run was observed passing. Structural alignment accepting inconsistent expectations is not itself filed as a loader bug: its documented boundary excludes runtime observation truth.

**Smallest correction:** make the registered recipe execution consume the complete validated scenario inputs, including its review decision and selected principal, while retaining separately named extra negative controls. Compare actual result/receipt/provider observations with the case expectations. Add a sensitive control: a copied case declaring decline while expecting confirmation must fail the same owning recipe check at its outcome/count assertion; coherent decline input/expectations must produce a declined result and zero dispatch. Extend the existing test/fixture; no production semantics, new runner language or validator weakening is required.

This is a proof/input-consistency defect, not evidence of an incorrect current native approval, decline or ordering implementation. P01 does not depend on this test correction. T6 should not build its scenario invocation around the harness's hidden decision literals.

## Technical review and integrated flow

No additional actionable P01 or T5 runtime defect established in the inspected scope.

- **P01:** all four constructors capture optional id/version through the same metadata validation and retain original routing marks. joinByKey separates identity from its join policy; omitted identity leaves the original descriptor/default policy unchanged. The identity type is exported through the deliberate root API. No public routing-marker/alias escape hatch or second interpreter was added. Reviewed source, type fixtures, default/refusal tests, real composed core graph, native prepared-profile test and installed consumer assertions agree.
- **Three-check boundary:** each branch carries the complete saved request. checkedContext compares complete snapshots, named check labels and subjects; validateContext recomputes the expected check against those saved facts and pinned parameters. Classification gives rejection precedence policy/stock/capacity. The pure adapter's checks do not fetch mutable facts or parent payloads.
- **Review path:** only review packets reach the context fork, durable wait and two-slot join. The signal contributes only the strict decision; retained context supplies request/facts/checks. Approve/automatic map to the same AcceptedContext contract through a merge that does not await both routes. Decline/rejection/fulfillment share one explicit final business-result merge. There is one external component/delivery and one exposed result.
- **Host/transport:** internal review mapping checks actor/workspace/capability, parses the exact target and resolves the saved pin before the native signal call. Provider request construction checks the recomputed context, route/policy and original payload. Both send and evidence requests retain manual redirect refusal; uncertainty remains native-owned and never authorizes a resend.
- **Order/restart:** the existing integration receipts cover an older persisted review, later unclaimed dispatch, an independent progressing request, host restart with the same generation, approval effects2→3 or decline effect3 only, and obsolete old confirmation. The epoch0 assertion is an observation paired with unchanged T3 native order proofs, not a new exhaustive concurrency proof or app scheduler.
- **Confirmation/policy:** fulfilled results still require the actual saved succeeded operation/finalization; rejected/declined results record business receipts without advancing confirmed_revision. Exact output/run/pin/root identity guards and immutable replay remain. Old results are obsolete against newer revisions. Retained v1 work stays under its original parameters while v2 units2 waits and units1 remains automatic; missing old binding refuses until explicit restoration.

## Boundary provenance and sibling disposition

| Boundary / producer-consumer | Source/assertion disposition | Verdict |
| --- | --- | --- |
| Old/new operator calls | Constructors/helper and default metadata equality; named core/native/installed compositions | PASS |
| Passive catalog → trusted runtime | Shared graph-components declarations, fixed source index, live catalog comparison; offline loading does not import executable adapters | PASS |
| CLI / Next → admission | Both use the same host.admit owner. Principal/request lock/replay/revision precede atomic stage/domain writes; preserved T4/packed assertions apply | PASS |
| Review mapping → native signal | host/review calls the existing store signal owner with saved profile and server actor; wrong workspace/capability/generation/key conflict tests retained | PASS for T5 internal path |
| Admission / confirmation / scanner writers | admission.mjs alone allocates request revisions/admissions; confirmation.mjs alone advances confirmed_revision and writes result_receipts; scanner delegates to confirmation. Native writers unchanged | PASS |
| Scenario input → recipe invocation | Command read from JSON; decision/principal substituted by literals | GAP: T5-R01 |
| T5 host.review → T6 command transaction | Existing T5 method is pool-owned. T6 must use existing transaction-bound submitSignal/cancelRunCommand/reconcileExternalOperation/readCommandOutcome within its host receipt transaction; do not call the pool-owned method while holding a host row | Intentionally different, assigned T6 |
| T5 graph/source metadata → T6 view | Saved25-node GraphSpec, matching layout node set, component IDs/handlers and source-unit manifest present. T6 owns saved-origin matching, purpose/source-reference projection and unavailable old-definition handling | PASS for handoff; future view behavior unimplemented |

Success/failure walkthroughs: malformed bundle refuses before host construction; valid automatic flows through retained checks to one native permit/provider effect/result/confirmation; rejection completes with no external operation; review retains context/generation and approves or declines after restart; invalid context fails without a business success; missing exact code refuses rather than upgrading old intent; redirect uncertainty requires exact evidence; completion-to-confirmation scanner resumes without graph/provider replay. Native cancellation, terminal receipts and transaction algorithms are preserved, with their T3/T4 proofs reused rather than freshly simulated.

## Verification and evidence assessment

Fresh, non-service review probes (`RV/evidence/probes.json`): two composed named-operator core executions with positive/nonpositive inputs produce one exact nested join result each; named metadata accepted and unknown metadata refused; all25 layout node IDs match the saved graph; copied contradictory scenario is structurally accepted and maps its declared decision to decline. These are scoped CPU/offline checks, not a fresh full suite or PostgreSQL proof. No new mutation of product/test/config source was performed.

Exact-source proof reuse: T5 core log/report319 passed, packed Next119 passed with zero skips, type/lint/build checks passed, and all27 equipment files pass the unchanged per-file gates (minimum statements/lines100%, branches95%). New constructor helper/options and critical graph/context construction have their recorded coverage. Source and package hashes remain applicable; only later guidance edits differ. Raw V8/collector reports and never-executed-module rejection controls remain available. Counts/coverage do not close T5-R01's missing input-to-action relationship.

P01 behavioral red and diagnostic default-bypass failures, T5 native stock-rejection red, and complete-root-guard sensitivity were inspected. The latter fails at the named missing-exception assertion, not an import error. Initial failed setup attempts remain excluded as documented. No reviewer-created mutation framework or broad gate rerun was used.

Fresh integrity verification (`RV/evidence/evidence-audit.json`, `four-original-archives.json`) checks all four original sealed archives, T4 original/fixed and T5 source archives including every entry hash/mode (908/912/924 entries), all46/58/67 retained dump hashes, all2048 prior T3 evidence hashes,392 original T4/review files and four current T5 package hashes. Restore equality and stopped-state manifests were inspected as retained receipts; no live restore, Docker status call or PostgreSQL connection was made.

## Coverage loss and remaining-evidence custody

The prior preservation failure remains **unresolved**:129 historical generated reports were overwritten and114 raw coverage traces cleared. None is represented as recovered or replaced by new measurements. The original243 path list and T5 loss/zero-match recovery receipts remain unchanged. The lost historical run cannot be independently reconstructed from current test success.

The T0 `evidence/protected-before.json` file is unavailable at its recorded path today; the cause/time of that availability change was not established. This review did not recreate it, search other projects or alter its directory. An earlier retained manifest at `coverage/nodedispatcher-primary-reconcile-20261203/protected-before.json` still contains the original expected hashes for all243 affected paths. Its377 coverage entries show exactly those243 mismatches and no additional mismatch paths. This is a limited comparison against a pre-existing historical manifest, not a new accepted baseline or re-verification of all1284 original T0 pairs.

Today's1313 remaining coverage/evidence files were separately inventoried and hashed for this review's before/after preservation check; that inventory protects current remaining artifacts and does not supersede the historical expected hashes. Current T5 source/gates, sealed archives, database dumps and the checked 2919 archive evidence remain usable. No Realberry repository, application, service, database or resource was inspected or contacted.

## Readiness and ordered recommendation

| Gate | P01 / T5 disposition |
| --- | --- |
| G1 interfaces | PASS for approved identities/value/host handoffs; T6 also requires the already authored ER17-A1 read-capability contract |
| G2 ownership | PASS: same constructors/runtime, one loader, native signal/effect owner and explicit host writers |
| G3 executable conditions | PASS P01; GAP T5-R01 for declared scenario decision/principal → invoked action |
| G4 recovery/commitment | PASS within reviewed T5 scope using retained native/DB proof; T6 atomic action receipts/read snapshots remain assigned work |
| G5 bounds | PASS: approved P01/T5 scope preserved, T6–T8 not implemented |
| G6 verification | Current code quality/coverage proof remains applicable; historical preservation separately failed, original T0-map availability limited |
| G7 integrated acceptance | P01 PASS; T5 current eight-case outputs/order verified for current literals, but structured-input invocation proof needs T5-R01 closure |

**Recommendation:** resolve T5-R01 with the existing owning fixture/test and sensitive input control before starting T6. Keep the coverage-loss custody issue explicitly open; do not silently accept replacement hashes or mark full preservation passed. No additional runtime redesign or new core API amendment is indicated by this review. P01's already authorized implementation is not revoked. This report grants no T6 implementation or publication authorization.

When T6 is separately authorized, follow ED1-r4 plus ER17-A1: implement the library-owned branded shared read snapshot before composing domain/durable/node projections, use transaction-bound native commands and atomic host receipts, retain saved graph/source identity, and verify target/freshness/authorization in real newly owned fixtures. A correct graph is not proof of truthful UI, which remains T6's task. T7 human/agent walkthrough and T8 full integrated acceptance stay separate.
