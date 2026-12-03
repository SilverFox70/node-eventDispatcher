# Post-merge local cleanup plan

Execution status, December 3, 2026: subsequently authorized and **completed**. All 15 listed temporary directories were removed after backup verification; all four sealed archives and the original 2919 work remain. The durable local receipt is `coverage/nodedispatcher-cleanup-20261203/final-verification.json`, indexed by `coverage/nodedispatcher-history-index-20261203.json`. The original planning text below is preserved as history, not a pending deletion instruction. No additional cleanup is authorized by this document.

Status: **proposed; inventory only; no cleanup authorized or executed**. User request December 3, 2026: plan retirement of temporary worktrees and redundant recovery files, preserve 2919 evidence and verification history, and delete nothing yet. Writing this plan and its inventory is the complete current scope. No moves, removals, branch deletions, resets, stashes, garbage collection, cache purges, package publication or new app work.

## Verified starting point

- [PR #74](https://github.com/SilverFox70/node-eventDispatcher/pull/74) merged checkpoint `3a880db36e3c057f7432e8720f71fc5738cc3586` through merge `eeed404e2e028f24a8f9813fc4ab950c92ba0117`; local `origin/master` contains it.
- [All five PR CI jobs passed](https://github.com/SilverFox70/node-eventDispatcher/actions/runs/47173076541). Current source recovery is Git history. The r2 archive predates the final checkpoint's local-only-reference correction and the PR/merge receipts; it is not the complete post-merge history by itself.
- Primary worktree remains `/Users/william.brinkert/Desktop/projects/node-eventDispatcher`, local master `7012bf3`, with original dirty documentation and local assets. Do not pull/reset/stash it as a cleanup shortcut. Reconciling that working copy with merged master is a separate task.
- Original 2919 app remains `/Users/william.brinkert/Desktop/code/realberry/marketing-website-spike-durable-preferred-phone`, HEAD `889da1159ab96c8519529f1d69601d277425933a`. Reference branch `codex/docs-current-roadmap` remains `da295aaa56b74ea27254620707e5ad3f503efdb2`.
- Planning inventory rechecked all **4,925 existing protected hashes**, with no changes. It records 143 selected original-app hashes separately. This is not a claim that every app file was hashed; the whole original app directory is excluded from cleanup.
- Local inventory: `coverage/nodedispatcher-cleanup-inventory-20261203.json`. It lists exact target paths, Git state, disk usage, four archive hashes and original app hashes. All listed temporary directories total about **4.84 GiB**; actual reclaimed physical space may differ because APFS can share extents.

## Keep without modification

1. The entire original 2919 app, its installed packages, local JSON/PNG assets, proof packs, archives, databases and Git history. Do not install, build or clean that application.
2. Primary NodeDispatcher checkout and original ignored dist, feedback logs, `.DS_Store`, `PR-40-execution.md` and uncommitted documents. Keep all existing Git branches/ref pins during this cleanup; branch deletion is unnecessary for disk savings.
3. The merged source, approved plans, journals, condition/sensitivity evidence, corrected failed attempts, measured coverage, package identities/hashes, actual tested tarballs, browser/HTTP evidence, audit receipts, native restore proof and CI/merge identity.
4. Both primary checkpoint/merge receipts in `coverage/`: `nodedispatcher-schema12-next-checkpoint-20261203.json` and `nodedispatcher-schema12-next-merged-20261203.json`.

The retained primary archive location is `/Users/william.brinkert/Desktop/projects/node-eventDispatcher/coverage/`. Initially keep **all four sealed archives**, unchanged:

| Archive | Size | Retention reason |
| --- | ---: | --- |
| `nodedispatcher-next-fixture-advisory-20261202-evidence.tgz` | 20.36 MiB | Next advisory audits and separate master/schema-12 consumer proof. |
| `nodedispatcher-schema12-20261202-evidence.tgz` | 0.65 MiB | Original schema-12 baseline, failures, guard sensitivity, source/packed DB and restore history. |
| `nodedispatcher-schema12-next-candidate-20261203-evidence.tgz` | 11.04 MiB | Original combined acceptance snapshot; exactly duplicated inside r2, but retained in the first cleanup pass. |
| `nodedispatcher-schema12-next-candidate-20261203-r2-evidence.tgz` | 11.37 MiB | Reviewed runbook revision; contains the prior combined archive byte-for-byte. |

Together these archives use only **43.42 MiB**. The first cleanup should target large installations/builds, not historical archives. No automatic retention expiry is proposed.

## Exact temporary targets — proposed, not deletion instructions

Remove only after the preservation and acceptance steps below, and only following later explicit execution authorization. A name prefix is not a deletion allowlist; do not use wildcard cleanup commands.

| Registered worktree | Current state | Required before retirement |
| --- | --- | --- |
| `/private/tmp/nodedispatcher-sc12` | 34 tracked dirty files plus untracked source/docs and a feedback log | Preserve complete dirty patch/untracked material; verify source and reviewed runbook are represented by merged history or archived historical snapshots. |
| `/private/tmp/nodedispatcher-next-advisory` | 4 tracked dirty files plus an untracked journal | Preserve complete dirty patch/journal; compare to Next fix archive and merged source. |
| `/private/tmp/nodedispatcher-sc12-next-candidate` | Committed checkpoint; no tracked dirt; untracked `PR-40-execution.md` | Keep checkpoint/ref; verify unrelated note remains at its original primary path. |

The candidate's PR-40 note is currently byte-identical to primary. The schema-12 satellite feedback file is currently byte-identical to its canonical primary copy and the archived `workflow-feedback.jsonl`. Recheck before removal and deduplicate by event identity if new events appear. This is a NodeDispatcher cleanup: do not write feedback into the original marketing application merely because the generic worktree skill uses that project as an example.

Additional source/proof copies:

- `/private/tmp/nodedispatcher-next-advisory-sc12`: disposable combined source copy, not a registered worktree.
- `/private/tmp/nodedispatcher-version-reconciliation-xusxk5pr`: early version-reconciliation proof. Its `verification.json`, candidate metadata, correction patch and any unique logs/source differences must be retained; the r2 bundle does not establish that these were archived.

Loose evidence directories to retire only after complete coverage accounting:

- `/private/tmp/nodedispatcher-sc12-evidence`
- `/private/tmp/nodedispatcher-next-advisory-evidence`
- `/private/tmp/nodedispatcher-sc12-next-evidence`
- `/private/tmp/nodedispatcher-sc12-next-runbook-evidence`
- `/private/tmp/nodedispatcher-sc12-next-checkpoint-evidence`
- `/private/tmp/nodedispatcher-sc12-next-pr-evidence`

Four known task-owned Next fixture roots, all under `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/`:

| Fixture | Proof stage |
| --- | --- |
| `fbp-next-FlBfaC` | Original schema-12 acceptance and normal advisory retry/resumed browser proof |
| `fbp-next-1xKvCt` | Next fix on master-based packages |
| `fbp-next-XYYnL9` | Next fix with isolated schema-12 packages |
| `fbp-next-zmngn1` | Final combined acceptance |

Those four roots account for about **3.44 GiB**. Their `app/node_modules` and `app/.next` alone account for about **2.37 GiB** of clearly rebuildable output. **Do not discard their `evidence` directories as caches:** raw `v8-server`/`v8-test` traces were excluded from the earlier fixture bundles. Preserve these traces and any unique screenshots, logs, manifests, locks and tested vendor tarballs before retiring whole fixture roots. Do not clean other `fbp-next-*`, global browser caches, npm caches or unrelated temporary directories.

## Future execution sequence

### 1. Freeze a complete, durable history inventory

Before any removal, recheck HEADs, merge ancestry, dirty/untracked state and current hashes. Stop on unexpected differences. Preserve the primary/app baseline unchanged.

Create a **new** local history supplement under primary `coverage/` (proposed name `nodedispatcher-history-supplement-20261203.tgz`), without modifying any existing archive. Include:

- Every unique non-cache evidence file from the six directories above and the early version proof, including failed attempts, correction scripts, post-checkpoint source patch/manifest, clean-source guidance output, PR body/history and merge receipt.
- Current raw V8 traces and any unarchived proof from all four known fixture evidence directories. Keep exact tested package bytes/hashes, generated consumer manifest/lock and meaningful server/browser logs. Treat an unavailable original as a gap, not as permission to regenerate and label it old proof.
- Complete tracked dirty patches and untracked source/docs/feedback from each satellite before removal; include file paths, modes, hashes, base SHA and branch. Preserve historical differences even when they were intentionally superseded by the merged checkpoint.
- Original protection inventories and a retirement ledger mapping each proposed removed evidence path to an exact retained archive member/hash. The old 4,925-file inventory remains historical; approved removal changes locations/copy counts, not the requirement to retain original 2919 content.
- PR number, checkpoint/merge SHA, CI run/head/job results and hosted logs if available. Capture remote CI evidence before hosted retention expires; do not treat a URL alone as a permanent backup or fabricate unavailable logs.

Exclude rebuildable dependency/cache trees, `.next`, copied base source archives reproducible from Git and throwaway Git indexes. Preserve metadata needed to reproduce them. If a file's disposition is uncertain, retain it or stop that target's removal. Do not copy credentials/environment files into evidence; discovering unique such files blocks removal of that target until handled within authorized scope.

Produce a durable index alongside the supplement listing all existing archives, the supplement checksum, member-to-original-path mapping, raw source/patch identity and merge/CI receipts. No history is considered covered merely because a similarly named file exists in a bundle: compare content hashes. Test-read the supplement and each retained member; verify reconstruction of source against the merged Git tree and validate hashes for all original tested packages. This preservation work is planned, not done by the present inventory.

### 2. Retire rebuildable data and duplicate copies

After step 1 passes, the first approved deletion pass can remove exact task-owned dependency/cache/build leaves and archive copies under the enumerated satellites. Verified copies of primary sealed archives inside worktrees are redundant. Keep primary archives untouched.

Confirm no process is using each target and no unknown files appeared. Do not remove evidence as an incidental parent-directory cleanup. No global `clean`, reset, stash, garbage collection, filesystem wildcard deletion or container/volume pruning.

### 3. Retire full temporary directories

Once every non-rebuildable file is committed, duplicate-hash verified or preserved in the indexed supplement:

- Remove the three registered satellites with Git's individual worktree-removal operation, not plain filesystem deletion. Early worktrees are dirty; any future use of forced removal must be explicitly bounded to these named paths, with dirty/untracked contents already preserved. Do not reset them to make the command succeed.
- Retire the two plain source/proof copies and four known fixture roots only after their evidence coverage is verified.
- Retire each loose evidence directory last, after its complete non-cache contents are covered by retained members or explicitly classified reproducible data.
- Leave branch refs, primary working copy, original app and all unrelated temporary paths alone. Container/image/volume cleanup is outside this plan.

### 4. Optional later archive reduction

The standalone `nodedispatcher-schema12-next-candidate-20261203-evidence.tgz` is byte-identical to `schema12-next-candidate-r2/prior-verified-candidate.tgz` inside r2. Removing the standalone file would save only **11.04 MiB**. Defer this from the initial cleanup. It would need separate explicit authorization, another nested extraction/hash check and a durable catalog entry explaining that the historical path is intentionally retired and where its identical bytes remain. Preserve old journal text/checksums; do not silently rewrite history or repack original archives. Keep the schema-12, Next-fix and r2 archives regardless.

## Completion criteria for later execution

- Original 2919 directory/selected 143 hashes, installed artifacts and app/reference refs are unchanged; primary original files and dirty work are intact.
- Every retired evidence file has a retained content-hash match; source patches restore against their recorded bases; tested tarball identity remains verifiable. No unique late receipt or raw trace is lost.
- All four primary archives still match initial hashes after the first cleanup; checkpoint/merge receipts remain available. No cleanup changes are pushed or published automatically.
- Git lists only the intended retained worktrees; branches and merged checkpoint remain reachable. No unknown target was removed.
- A fresh execution receipt records exact retired paths, retained evidence locations/checksums, observed disk recovery and any deferred items. Expected removals are distinguished from accidental missing files in preservation comparisons.

Current result: inventory and plan only. No worktree, branch, archive, cache, raw log, trace, database or container has been removed or moved. Later execution requires the user's instruction; this plan is not deletion approval.
