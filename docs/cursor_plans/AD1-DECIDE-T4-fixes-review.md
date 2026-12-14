# T4 fixes readiness review before T5

December 10, 2026. **No additional actionable findings; T4-R01–R04 closure accepted for the local T5 prerequisite.** This review does not release T5 execution or claim a complete demo/product. User scope: local review, preserve all evidence. No product/test/config changes, old fixture startup, commits, pushes, publication or remote writes.

## Provenance and review scope

Reviewed ED1-r4/AF1-r2, the original [T4 review](AD1-DECIDE-T4-review.md), [fix execution](AD1-DECIDE-T4-fixes-execution.md), current provider/registry/assembly/CLI code and owning equipment assertions. [Task plan](AD1-DECIDE-plan-r4.md) remains the authoritative C01–C26/task matrix; this review assesses its T4 handoff without duplicating the ledger. Supplied user authority and local versioned contracts are the requirement sources; no Jira or Notion freshness/update claim is made.

Branch `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`; the candidate is dirty local work, not that commit alone. All **912** sealed-source entries matched the checkout before review metadata was added. Installed source/index/starter bytes and all four local package hashes matched the fixed candidate. The durable package remains the unchanged T3 artifact. The only added repository material is this report, its map pointer and append-only review telemetry.

Review root (RV): `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nodedispatcher-ed1-t4-fixes-review-160319tj`. FIX: `/private/tmp/nodedispatcher-ed1-t4-fixes-k9xcalnl`. Raw check output and preservation receipts remain local under RV/evidence. The isolated review source copy uses the already installed packed dependencies; it does not replace or modify the original installed fixture.

## Findings and closure

No new P0–P3 defect established in the bounded T4 delta.

| Original finding | Independently traced behavior and proof | Verdict |
| --- | --- | --- |
| T4-R01: transport can follow redirect with another POST | `provider/adapter.mjs` explicitly uses manual redirects for POST and GET. 307/308 are non-success: POST throws, native operation stays uncertain, GET is inconclusive. Four absent/existing-effect native cases assert one new request, one effect, no replacement claim and exact-evidence reconciliation through confirmation. Real HTTP redirect checks reran here. | Closed |
| T4-R02: cached implementations can get a new pin; cold refusal oracle masks import | `registry/installation.mjs` captures only the fixed passive descriptor generation before shared owned modules load. `registry/server.mjs` rejects a changed generation before executable imports, verifies source bytes before and after imports, and checks actual catalog parity. Warm prepared and private-preloaded node/provider cases refuse rebuilt code; fresh processes load the diagnostic replacement export. The nonthrowing import marker must remain absent. These checks reran here. | Closed |
| T4-R03: graph aliases do not match host ingress/result | `adoption/assemble.mjs` uses the existing native validator, then checks exactly `in`/equipment-request and `result`/equipment-business before shared host creation. Offline aliases/wrong contract fail; live receipt proves no admission/run/order/provider mutation on aliases and a valid graph completes through the scanner. | Closed |
| T4-R04: contract flag rejected; direct CLI refusal coverage missing | `cli/main.mjs`, starter instructions and source/installed tests agree on `validate-adoption --directory <absolute-directory>`. Direct runtime CLI negatives use well-shaped valid commands and viewer/non-owner/foreign principals, expecting FORBIDDEN/NOT_FOUND with no added admission or provider request. | Closed |

R02's supported boundary is explicit immutable code/index installation per process. Code upgrades require a fresh process (or separately trusted immutable installation); bundle-only preset activation remains supported, and old retained profiles keep their old pins. The passive marker grants no execution authority and does not establish authenticity against arbitrary local code mutation. Fixed metadata reads during import do not invoke adapters, SQL or HTTP. No bundle-controlled executable path, second validator or app-specific scheduler was added.

## Flow, failure and sibling checks

The actual flow remains offline CLI → strict six-file loader/shared assembly → passive native validation/alignment; separately host creation → same assembly/trusted executable registration → atomic native stage/domain admission → native pure/external workers → exposed result → guarded scanner/confirmation. Offline success grants no runtime authorization.

| Boundary / sibling | Source and assertion disposition | Verdict |
| --- | --- | --- |
| Offline CLI vs runtime registration | Loader imports passive metadata only; runtime owns prepareRuntime/executable imports. Import/HTTP tripwire reaches a valid offline bundle and passes. | PASS |
| Host, runtime CLI and Next admission | CLI and Next delegate to shared `host/admission.mjs`; command/principal checks precede retained admission/domain writes. Direct CLI negative proof supplements shared host/Next proof. | PASS |
| Admission vs confirmation writers | `host/admission.mjs` owns revision/admission writes; `host/confirmation.mjs` alone owns confirmed_revision/result_receipts. Both serialize the same request; scanner calls the same confirmation owner. Neither changed in the fixes. Native store writers are preserved from T3, not reimplemented. | PASS |
| Transport vs durable permit/recovery | One native possible permit remains held after redirect uncertainty; recovery looks up exact saved evidence without dispatch. Guard-removal native red reaches the intended succeeded-versus-uncertain assertion. | PASS |
| Graph assembly vs host I/O | Native validity plus explicit equipment ingress/result contracts match fixed host stage input and scanner output. Node layout/names remain variable; missing review routes are explicitly T5. | PASS |
| Data-only activation vs code replacement | Existing exact-profile activation/old-binding proof retained; changed executable generation is refused in warm processes. Cold control verifies actual replacement export. | PASS |

The crash/failure walkthrough preserves: invalid alignment before host/store creation; redirect after possible effect as uncertainty, never automatic resend; original profile retention; exact saved binding on restart; stale-safe confirmation after completed output. Existing native transaction/permit/finalizer algorithms remain unchanged. No new SQL concurrency claim is inferred from HTTP/unit checks.

## Proof and quality assessment

Fresh command: `FBP_NEXT_APP=<RV>/app <pinned-node> --test test/next/equipment.test.js`, Node26.13.0, canonical absolute paths, isolated copied source, existing packed dependencies, no PostgreSQL URL. **49 passed, 9 explicitly skipped, 0 failed** (`RV/evidence/equipment-offline-canonical.log`). Skips include native DB, real Next admission and old-binding runtime cases; they are not reported as fresh passes.

The first review invocation used macOS's `/var` alias rather than canonical `/private/var`. Three CLI checks produced empty output because the direct-entry URL guard did not match that alias. Its exit1 log is retained as `equipment-offline.log`; rerunning the documented canonical path passed all runnable cases. No production fix or behavioral-red claim is derived from this setup error.

Reused exact-source evidence: FIX/evidence/next-second.log has **114/114**, no skips; equipment-final.log has **58/58**, no skips, against the real disposable PostgreSQL/packed fixture. A subsequent refinement of the R02 cold-start test driver is covered by generation-cold-controls.log (**3/3**, overlapping cases). Production bytes still match that installed fixture; these controls do not invalidate the unrelated live receipts. This review did not restart PostgreSQL, rerun the full packaged/browser suite or create new DB/restore outcomes.

FIX/evidence/sensitivity.json plus raw logs establish meaningful assertion failures when pre-import verification, generation enforcement, equipment ports or manual redirects are removed in diagnostic copies. The pre-import assertion is marker absence; it no longer passes because changed imported code throws. Original-source restoration hashes are recorded. Setup-failure attempts remain labeled separately from valid behavioral red/sensitivity proofs.

Quality receipt reuse: npm check, explicit .mjs and test lint passed. FIX/evidence/coverage-final.log uses the unchanged owning Next coverage collector, includes never-imported-module canaries and passes all per-file 95% gates. The equipment subset is 25 files: 23 modules plus two wrappers, minimum statements/lines100%, branches95%; installation/server each100%. Coverage acceptance: **passed**, separate from behavior. New review docs receive guidance/diff checks only. No numeric coverage or condition claim is extended to T5–T8.

## Readiness gates and next boundary

| Gate | T4 prerequisite verdict and evidence |
| --- | --- |
| G1 interfaces | PASS: fixed host I/O, exact contract CLI, immutable process-generation and redirect failure mapping agree with the reviewed corrections; ED1-r4/AF1-r2 own the continuing contract. |
| G2 ownership | PASS: one loader/assembly, native effect owner and shared host admission/confirmation; T5 owns additional business routes, not another worker. |
| G3 conditions | PASS: explicit HTTP/cached-code/alias/CLI assertions plus real DB/packed receipts and sensitive guard-removal controls. |
| G4 recovery | PASS: redirect uncertainty retains the permit/order; exact evidence/no resend, retained old binding and confirmation safeguards preserved. |
| G5 scope | PASS: changes stay in approved T4 modules/starter/tests/metadata. No native/schema/UI expansion. |
| G6 commands/proof | PASS: current source identity matches sealed/installed proof, fresh scoped checks pass; measurement and skip limitations explicit. |
| G7 whole flow | PASS for T4's automatic subset: existing live native/host/provider/confirmation/CLI/Next proof remains applicable. Full business/UI acceptance remains assigned to T5–T8. |

T5 is **ready for separate execution authorization** under ED1-r4/AF1-r2. It must implement all eight recipes, rejected/review/accepted branches and joins, actual approval/decline ordering, exact original payload after waits/restart and exact policy/pin evolution, using the current single loader and native runtime. Its completion evidence must name the actual graph/component/source identities for T6. No new consequential T4 decision blocks that bounded task. This review does not authorize T5 or certify its unbuilt behavior.

## Preservation and plain-language position

RV/evidence/preservation.json independently verifies both source archives (912 fixed and908 original entries, every hash/mode), **58 fixed and46 original DB dump hashes**, all **1,284 protected hash/mode pairs**, **2,048 earlier evidence hashes**, **392 original T4/review files**, four package artifacts and canonical/installed equipment source parity. Existing restore-equality and stopped-fixture receipts were inspected; no new live restore is claimed. All original evidence/archives remain intact. No deletion, commit, push, publication or remote update occurred.

We have built and tested the safety foundation and a working automatic request. We are now checking off that foundation before adding the realistic branches. T5 makes the full multi-path example work; T6 makes its saved graph and authorized actions usable visually; T7 checks instructions for humans and agents; T8 tests the complete experience and recovery together. None of those later stages is completed by T4's green tests. The local candidate is not a published release.
