# EU1-I01 — preflight evidence and setup guidance

December 16, 2026. **Implemented and verified locally; uncommitted.** User authority: “Execute EU1-I01 only, preserving all evidence and using fresh isolated fixtures for verification. Keep it local; don’t touch Realberry, commit, push or publish.” Owning scope: [EU1 improvement tickets](equipment-agent-usability-improvements.md#eu1-i01--retain-preflight-failures-and-explain-docker-access). EU1-I02/I03 remain unstarted. No Notion writes were made in this local-only execution; its prior Proposed snapshot remains historical until separately synchronized.

## Candidate and preservation boundary

Branch `codex/eu1-i01-preflight`, based on `28a7737e11370a8f53aea59286da95228de6615f`. Existing uncommitted roadmap/study documents are preserved; no reset/stash/commit. New owned verification root: `/private/tmp/nodedispatcher-eu1-i01-8fbsa3qh`. Original primary-source/document hash map and recoverable source tar are retained there before edits. Tests, coverage, cache, installs, builds, packages and runtime evidence use independent owned paths. No old EU1/2919 database, archive, kit, container or service was reused or modified. Docker commands targeted only the new manifest's exact resources; no image pull, engine restart, broad inventory or global configuration change.

Changed delivered scope:

- [Equipment README](../../examples/durable/equipment/README.md): shared prerequisite/evidence guidance and local tarball clarification.
- [Copyable walkthrough](../../examples/durable/equipment/adoption/WALKTHROUGH.md): separates user authority, tool/OS socket access and service ownership/state; delegates preflight and retains the existing runtime scenario/assertions.
- [Preflight module](../../examples/durable/equipment/adoption/walkthrough-preflight.mjs): one small shipped synchronous helper, without a new runtime/API/schema/launcher or retry mechanism.
- [Focused regression tests](../../test/equipment-walkthrough-preflight.test.js): copied-script failure paths and isolated helper storage gates. Synthetic Docker executables are test fixtures, never a replacement application executor.

## Implemented behavior

Each invocation reserves a new0700 `ND_SESSION/preflight-*` directory and flushes exclusive0600 started/stage/result receipts. It captures fixture/authority, unused-session, exact container/volume/labels/mount and dynamic loopback checks before DB/provider/workers. Failure has a sanitized stage, preflight exit1, ownership status and `runtimeReached:false`; raw Docker stdout/stderr/causes, authorization text, credentials and inherited application targets are excluded. Success has preflight exit0 and retains the runtime intent before returning. This exit describes the preflight checkpoint, independently of the later walkthrough process exit/result/closeout.

The copied walkthrough flushes `runtime-entry.json` immediately before its first database query (access may have started; reached unknown) and `runtime-reached.json` after the query returns. Intent/entry storage failure prevents the next database action. Storage failures preserve earlier artifacts and require external stdout/stderr; missing/partial result or reached files never prove no access. If the safe session/helper cannot be resolved, stderr remains the bootstrap evidence. These limits are explicit rather than an impossible guarantee that every filesystem failure leaves a complete receipt.

A preflight failure describes this invocation only. The facilitator still establishes actual prior fixture use and separately authorizes any retry. A used/partial/uncertain database must be preserved and replaced; no flag flipping, guard removal, automatic escalation/resend or generic retry. Existing replay/order/effect/confirmation logic and refusal of pre-existing schemas remain intact. The helper accepts only the supplied manifest's local Unix endpoint and passes Docker a minimal environment; it performs no global discovery.

## Verification and actual results

| Check | Actual result / retained proof |
| --- | --- |
| Behavioral red on original walkthrough | Eleven initial checks failed, including absent retained preflight receipts on the denied-access path. `evidence/red.*` retained; the synthetic pg sentinel prevented any DB boundary in these tests |
| Focused final regressions |22/22 passed in isolated fixtures; unauthorized/missing/bad fixture, denied Docker, foreign labels/volume, stopped container, host mount, public binding, reused-session and storage failures all stop safely |
| Meaningful new storage/redaction conditions | Attempt-write failure prevents Docker; runtime-intent failure prevents runtime; entry-write failure prevents the next DB action; failure-result write failure retains started stages; repeated denied invocations create distinct preserved attempts; raw synthetic Docker secret is absent from caught stderr/result |
| Coverage of new delivered helper |100% statements/lines/branches/functions in `coverage-report-final-r2/coverage-final.json`; exceeds the unchanged per-file95% gate. No claim that synthetic guard coverage proves provider/runtime behavior |
| Scoped lint and copied-script syntax | Final lint and Node syntax checks passed. Raw Docker causes are intentionally omitted; one documented inline lint suppression preserves redaction |
| Build and actual package install | Fresh source export + exact candidate files, copied owned offline cache; npm ci, core/durable build and local pack all passed. Matching consumer lock regenerated by npm offline for distinct candidate filenames, then the unchanged shipped offline setup block passed |
| Packaged normal runtime | One copied-script run, exit0, preflight passed and DB-reached receipt retained;3 provider requests/3 effects; request-b order2→3; original replay/current-confirmation assertions passed; workers/provider/pool stopped, errors empty |
| Native custody closeout |3 custom logical dumps passed SHA256/pg_restore-list checks; full-cluster pg_basebackup includes template0, pg_verifybackup passed,1,411 copied-file SHA256 values matched. Exact new container stopped and retained with volume/databases; no deletion or restore rehearsal |

Focused tests run with `node --test test/equipment-walkthrough-preflight.test.js`; all output directories are under the owning root through `ND_PREFLIGHT_TEST_ROOT`. Final c8 command/config, cwd, exits and reports are in `evidence/final-checks-r2.json` and `coverage-final-r2.config.json`. The root core/package/full PostgreSQL/browser suites were not rerun: no core/durable/schema/UI behavior changed, and scoped guard plus real packaged normal proof covers this boundary.

An initial c8 invocation used an empty /dev/null config and failed parsing before tests; corrected with a new explicit config/report directory, retaining failed output. An initial scoped lint failed its caught-error-cause rule; attaching the raw Docker cause would leak redacted data, so a narrow explained suppression was added. Final22-check coverage/lint passed. Only that comment changed after the live packed run; `normal-path-verification.json` proves executable bytes unchanged after removing the exact comment, and `final-package-verification.json` checks the final tarball against primary delivered files and the live-tested pack. No redundant runtime rerun was needed.

## Fresh owned runtime and retained artifacts

The installed normal-path session is `/private/tmp/nodedispatcher-eu1-i01-8fbsa3qh/runtime-tmp/nd-equipment-guide-6SdAzC`. Its canonical `fixture.json`, private credential references and preflight/runtime records remain there. Treat its ready/runtime-authorized snapshot as historical after closeout; it grants no future reuse permission. The separately retained `evidence/fixture-closeout.json` records actual stop/retention. Do not print private credentials or upload raw DB backups.

Owning-root records:

- `evidence/primary-before.json`, `recovery/source-before.tar`, `recovery/head-source.tar`: pre-edit primary state and source recovery.
- `evidence/red.*`, `green.*`, `coverage-*.stdout/.stderr/.json`, `final-checks-r2.json`: every failed and successful focused check.
- `source/`, `build-cache/`, `consumer-cache/`, `packs/`, `final-packs/`, `consumer/`: exact isolated source/install/lock/package inputs retained.
- `evidence/copied-command-fidelity.json`, `normal-path-verification.json`, `final-package-verification.json`: exact copied code/package identity and actual runtime result.
- `evidence/docker-custody.jsonl`, `fixture-*.json`, `runtime-run-*`: reserved ownership, commands/intents, actual exits and closeout.
- `recovery/native/`: logical archives/listings, full copied cluster and native/hash verification receipts; original container-local cluster backup also retained.
- `evidence/final-preservation.json`: final primary/protected/archive/EU1 preservation and static guidance receipts.

## Limits and next handoff

This closes EU1-I01 locally, without merging/publishing or improving EU1's original participant score retroactively. Exact historical runtime/participant files remain unchanged. No new human usability, browser UX, live uncertain-effect recovery, arbitrary provider/adapter safety, exactly-once guarantee or native restore rehearsal is claimed. Current technical proof and complete historical custody acceptance remain separate.

Historical losses remain explicit and unresolved:129 overwritten reports,114 cleared raw traces,one separate unsealed raw capture,the unavailable original T0 protected-before map,never-recorded original T7 startup metadata and21 T8 DB states dropped before native backup. Fresh I01 backups do not recover them or establish an accepted replacement preservation baseline. UX-ACCEPTANCE remains custody-Blocked; PRODUCT-USABILITY remains In progress. Preserve2919 evidence, all earlier kits and every archive.

Next recommended bounded work is EU1-I03's explicit confirmation evidence, under a separate user execution request. EU1-I02 waits for that evidence before final compact presentation. No further audit, participant session or implementation was started here. Realberry was not accessed. No commit, push, package publication or external roadmap update.
