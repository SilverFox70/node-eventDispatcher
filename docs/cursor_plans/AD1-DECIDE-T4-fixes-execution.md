# T4-R01–R04 fixes — bounded local execution

December 10, 2026. Status: COMPLETE LOCAL — R01–R04 resolved and verified. User explicitly authorized resolving [T4-R01–R04](AD1-DECIDE-T4-review.md) and verification on fresh disposable fixtures. ED1-r4/AF1-r2 remain the contract; T5/UI, commits, pushes and publication are excluded. Original T4 execution/review and all earlier evidence/archives remain immutable.

Run root: `/private/tmp/nodedispatcher-ed1-t4-fixes-k9xcalnl`. Branch `codex/ed1-t0-setup`, HEAD `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. Pinned Node26.13.0/npm11.20.0; no global configuration. Pre-change source and prior evidence snapshots are under evidence/. The baseline is the sealed T4 source and its exact-source 48 equipment /103 packaged receipts, plus the reproduced review failures. No remote requirements or publication scope is inferred.

## Released scope and choices

| Task | Bounded behavior and proof | Readiness/release |
| --- | --- | --- |
| R01 | Explicitly refuse HTTP redirects for POST and evidence GET. Exercise307/308 against absent/existing effects with real HTTP and native uncertain→reconcile flow; no second POST or replacement permit | G1–G7 scoped PASS; explicitly authorized |
| R02 | A fixed passive index generation is captured once per installed source tree before its owned metadata/runtime dependencies load. Runtime preparation rejects a different generation in that process; code/index upgrades use a fresh process or separately trusted immutable installation. Data-only bundle/policy activation and original retained profiles remain valid. Recheck sources around executable import; prove warm node/provider changes, fresh-process controls and a sensitive import tripwire | G1–G7 scoped PASS; minimal fail-closed choice within R02's approved correction |
| R03 | Shared assembly enforces equipment ingress `in` / SavedRequest and output `result` / BusinessResult against the existing catalog/GraphSpec before host admission. Reject alias/contract mismatches offline and before DB writes; valid graph still confirms | G1–G7 scoped PASS; explicitly authorized |
| R04 | Use AF1-r2 `validate-adoption --directory <absolute-directory>`; align shipped instructions and actual child CLI checks. Exercise direct CLI denied/non-owner/foreign principal refusals, without relying only on host/API tests | G1–G7 scoped PASS; no temporary positional compatibility layer required for this unreleased example |

The one-time generation marker reads only the fixed passive index, grants no authority and does not validate a second bundle or import executable adapters. The existing strict loader remains the validator. It is scoped to the installation URL, never global machine state or a bundle-supplied module path. Build-index is explicit preparation; its process must finish before starting the newly built runtime. The original metadata/index/bundle hash dependency stays acyclic.

Allowed changes: equipment provider/registry/adoption/CLI modules and starter, owning equipment tests/fixture, existing Next copy/coverage owner if required, this journal and guidance map/append-only feedback. No native package/schema change or UI implementation is planned. Existing source/installed package proof is reused only for unchanged code; affected package/copy/coverage checks rerun.

## Proof ledger

R01–R04 reproduced red against the preserved baseline and now pass fresh integration. `regressions-red.log` records the original failures. Guard-removal controls in `sensitivity.json` fail at their intended assertions; the pre-import control fails at marker absence rather than a later import exception.

Sibling boundaries: CLI and Next continue sharing host admission/confirmation; both consume the same assembled native profile. Native transaction/staging/order/permit/finalizer code is preserved. Provider request/result original values, exact-intent replay, long IDs and obsolete-result confirmation remain required. Rejected/review routes stay T5.

Quality: existing owning npm check/test:next and per-file≥95% statements/lines/branches, including never-imported .mjs, plus meaningful condition/sensitivity proofs. Final custody verifies all previous protected hashes/modes, fresh DB dump/restore and only owned stops. No cleanup/deletion is authorized.

## Closure and verification

- **R01 closed.** Both external POST and evidence GET use `redirect: manual`. Real 307/308 responses against absent and existing effects issue one new POST/effect, retain native uncertainty, cannot obtain a replacement permit, and complete through exact evidence reconciliation. GET redirects remain inconclusive. `live-r01-red-corrected.log` proves the original follow behavior produces `succeeded` where `uncertain` is required; `equipment-final.log` proves all four corrected cases.
- **R02 closed.** An early passive installation-generation capture rejects rebuilt node and provider code in an already prepared process and in a process that only preloaded private code. Separate builder/fresh runtime controls load the actual replacement export. Both pre- and post-import source checks remain; the import tripwire is nonthrowing and checks that changed code never executed. Cold metadata/manifest/catalog mismatch checks reach their actual guards. `generation-cold-controls.log`: 3/3. A missing index during explicit preparation requires a new runtime process after preparation; this marker grants no authority or filesystem authenticity guarantee. Data-only preset activation and old retained profile bindings still pass.
- **R03 closed.** Shared assembly requires exactly equipment `in` / `equipment-request@1` and `result` / `equipment-business@1`. Offline and live checks reject aliases/wrong contracts before admission, native ordering writes or provider effects. A valid graph still completes through real native scanner/confirmation. Internal node names/layout remain configurable within the existing GraphSpec/catalog.
- **R04 closed.** The shipped command is exactly `validate-adoption --directory <absolute-directory>`. Starter instructions and installed child-process checks agree. Runtime CLI checks directly refuse viewer/no-capability and non-owner/foreign-principal commands with no extra admissions/provider requests.

### Packaged and quality checks

`npm run test:next` passed **114/114**, no skips, with the existing server-only rejection and never-executed `.mjs`/`.ts` coverage canaries. Final installed equipment checks passed **58/58**, no skips. Three supplemental R02 checks passed after improving their cold-start oracle; these overlap the equipment suite and are not three additional acceptance requirements. `npm run check`, explicit equipment `.mjs` lint, owning test lint, guidance integrity and `git diff --check` passed. No coverage thresholds or runtime exclusions changed.

Coverage rerun (`coverage-final.log`) passes the existing per-file 95% statements/lines/branches gates for the entire fixture. The equipment subset is **25 files** (23 source modules and two Next wrappers): minimum statements/lines **100%**, branches **95%**. Installation and server guards are 100% across gated metrics. `equipment-coverage-summary.json` lists the 23 source modules; wrappers remain in the complete report.

Final packed fixture: `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/fbp-next-QRru6W`. Its evidence directory owns installed copy parity and raw V8 captures. Canonical/Next/packed descriptor digest `5d4ff7963d4d4712aad4513d0dffcca2701244c26b0b6a4518b604883e31933d`, source digest `7326eca1fe4e4dbc9adcff27db1e851d3cc2e437a2b2761d1a0b3beb1d56dc3c`, semantic bundle digest `34b58554ac657eb72e82bf0cd93fc9c76d06e005f01ad9ceaeeb390cb759b65c`. Exact package hashes are in `evidence/package-hashes.json`; durable remains the T3 artifact, with no native/schema change.

Proof history is retained honestly: initial package-instance/Zod wiring failures were test setup failures, not behavioral red proofs; the corrected native red is recorded separately. The fixture now closes its setup resources if host construction throws. Initial diagnostic sensitivity copies lacked dependency links; their failed attempts remain separate from the successful assertion-level guard removals. Initial coverage gaps and two lint escapes were corrected before the final gates. No failed run is represented as a pass.

### Recovery and preservation

The new owned fixture `ae874b64a5e9a7be92eb7dab` alone was used. All **58** databases (including schema12 setup and retained test/failure databases) have native custom-format backups, SHA256 receipts and verified native archive lists. A completed schema13 database restored into a new disposable database with identical table counts, requests, admissions, receipts and schema fingerprint. The fixture and its health provider are **stopped**, with databases/container retained. No prior fixture was started or deleted.

`recovery/database-receipt.json`, `evidence/backup-restore.log` and `evidence/stop.log` own custody. `evidence/preservation-final.json` checks all 1,284 protected hash/mode pairs, 2,048 earlier evidence hashes, the original T4/review snapshot, all 46 original T4 database dumps and its sealed source archive. Only the explicit equipment/test/documentation/append-only feedback allowlist may change. The original T4 execution/review documents and archives remain unchanged. A new separately named verified source archive is sealed under this run's recovery directory; `source-receipt.json` owns its final hash and per-entry verification.

No UI/runtime scope beyond the four approved T4 fixes, commits, pushes, publication, remote writes or cleanup occurred. T5–T8 remain separate. Recommended next action: review these T4 fixes for readiness before authorizing T5.
