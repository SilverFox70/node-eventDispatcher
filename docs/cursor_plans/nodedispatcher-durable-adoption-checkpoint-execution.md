# AD1 local Git checkpoint — December 3, 2026

The user explicitly approved the proposed local checkpoint of the verified consumer and fixes. Scope: consumer source/tests/private package manifest and lock, relevant discovery documents, a portable reproduction guide and generated/private-file exclusions. No push, publication, new app, PostgreSQL start, restore exercise or independent trial.

Candidate: existing `codex/ad1-review-fixes`, base `04c340d961ec8042b1fe4ff7d723ae6deb79377c`. The primary checkout remains on its existing branch with preserved user changes. After commit, import the result under the new local primary reference `codex/ad1-neutral-consumer-checkpoint`; do not switch or reconcile primary files as part of this task. The actual commit/tree identity is recorded in an ignored local receipt to avoid a self-referential commit hash.

## Preservation and source identity

Before staging: all 3,343 historical protected files matched SHA-256 and recorded modes; all 640 AD1-FIX-r1 seal entries matched. Both copies of the fixes recovery archive match `168f34d03d256d4eca7a3df5a664e2938b199a63289c529d8bd5ddec67755dbe`. Current primary/candidate dirty documents were copied with their hashes/modes to the new checkpoint evidence root. Original 2919/source/ref and every earlier archive remain protected.

All existing sealed consumer production files, tests, package/lock, configs, scripts and README/results/session files remain byte-identical. Only a separate checkpoint reproduction guide (`fixtures/durable-adoption-consumer/CHECKPOINT.md` on local branch `codex/ad1-neutral-consumer-checkpoint`) and fixture `.gitignore` are added. The fixed consumer’s external tarball layout is documented instead of changing a tested install contract merely to commit it. No tarball, cache, dependency, generated dist/coverage, SQL dump, case config, feedback log or raw evidence is staged.

## Verification boundary

Reuse AD1-FIX-r1’s actual 60-unique-case DB/process acceptance, guard sensitivity and all-27-file coverage assessment only after exact source/config/lock/artifact hash checks. Those receipts establish the unchanged consumer; the new commit does not claim a fresh DB run, hosted CI, merge, full consumer restore or independent usability. No library runtime/API/schema change.

A new source-only export of the staged tree receives only the two exact existing tarballs and its own offline cache/install. Verify root/fixture install, strict consumer typecheck/lint, six unit/public-runtime checks, the prepared participant patch’s applicability, documentation links/guidance regression, staged whitespace and exact included/excluded paths. This catches source portability and accidental reliance on unstaged docs/build outputs without touching older builds or starting a database.

## Execution status

Preflight, backups and all source-only export gates passed. Commit/import result and final preservation are recorded in the ignored local checkpoint receipt; this journal is the pre-commit proof snapshot. No merge or hosted-CI result is inferred. New ignored checkpoint receipt root is located through primary `coverage/nodedispatcher-ad1-checkpoint-active-root.txt`.

## Accepted source-only verification

From a source-only staged-tree export with no inherited build output: root `npm ci --offline --ignore-scripts --no-audit --no-fund --cache ../npm-cache` passed; fixture offline `npm ci`, `npm run typecheck`, `npm run lint` and `npm run test:unit` all passed. Six unit/public-runtime tests passed, zero failures/skips. All 54 rebuilt production JS/source-map hashes equal the prior accepted build. The export install/build changed no tracked file.

`node scripts/check-agent-guidance.mjs` and the actual `node --test test/node-task-guidance.test.js` source-copy/negative-control regression passed. The participant starter patch passes `git apply --check`. Private/generated example paths are ignored while package/lock/config/source remain trackable; the staged allowlist is exactly 57 files, including 45 byte-identical sealed fixture inputs. Staged whitespace passed. Exact commands/exits and log hashes are in the ignored checkpoint receipt.

No full DB/process suite was rerun: every sealed production/test/script/manifest/config input is unchanged, exact packed artifacts are reused and the previous actual 60-unique-case proof remains applicable. No database/provider was started. Coverage uses the accepted all-27-file assessment with its documented unchanged whitespace-only V8 exception; no instrumentation changes.

## Actual local outcome — December 3, 2026

Committed `58f2ec6a54c2c825e204a3250c3853b29e12839d` (tree `74478748ffa7923351049d150433e1fff20b5a67`) on candidate branch `codex/ad1-review-fixes`; imported the exact commit into primary local branch `codex/ad1-neutral-consumer-checkpoint` without switching primary master or touching its index. The committed journal above is the pre-commit proof snapshot; this local working-copy addendum records the actual result.

All 57 allowed files are in the commit; all 45 sealed fixture inputs and 54 rebuilt production artifacts match accepted hashes. All 3,343 historical protected files and 640 seal entries reverified after commit, with no hash/mode mismatch. Original 2919/reference/primary HEADs and unrelated dirty files are unchanged. Candidate tracked working tree/index are clean; the pre-existing local feedback directory remains untracked.

Verified Git recovery bundle: local-only `coverage/nodedispatcher-ad1-checkpoint-20261203.bundle`, SHA-256 `cadecb3500694a0bfe7c3e9e574e3eb78ae46123f06223ea9048e0f38ba29560`. Exact receipt: local-only `coverage/nodedispatcher-ad1-checkpoint-20261203.json`. No push, publication, merge, new application, database/provider start or restore exercise. The next proposed step remains a separately scoped full consumer restore.

Primary-checkout documentation portability: the committed branch contains the linked fixture guide, while primary master intentionally does not check out the consumer. This local handoff copy names the guide and branch without a missing checkout-relative link. The initial primary guidance failure is retained; the corrected primary guidance check passes. The committed source/export links and source bytes are unchanged.
