# Combined schema-12 and Next.js candidate — local execution

User authorization December 3, 2026: consolidate the completed schema-12 work and Next.js fixture fix into one local candidate and verify it. Preserve 2919 work and evidence; no new app or publication. No commit, push, PR or merge is included.

## Candidate provenance

- Worktree `/private/tmp/nodedispatcher-sc12-next-candidate`, branch `feature/schema12-next-candidate`, base `7012bf358100db04af0de2ef7a20c57975c62f0c`.
- Applied the exact schema-12 runtime/config/test patch SHA-256 `29dae9a22d6b942306489eedbbb39cfde1fbddd8f69a1a45a6a0fea1e05c0d0d`, then the exact Next fixture patch SHA-256 `2aad112d50b288ab08aaa4c6448509a4c0dd2c3e2282df8c3654c049d3f318d3`. No input branch checkout/reset/commit or history merge.
- All 32 changed non-documentation files match the corresponding preserved input worktree byte for byte. Removed legacy seed is intentionally absent; new current-schema seed/migrations/prepared-abandonment source are included. Current discovery/architecture/receipts copied from primary without rewriting historical proof.
- Durable remains `1.0.0-next.1`, schema 012; Next remains exactly 16.4.6. This consolidates accepted work, with no new API/domain/application change. Prior condition proof and guard sensitivity remain in the [schema-12 journal](nodedispatcher-schema12-consolidation-execution.md); the [Next fix journal](nodedispatcher-next-fixture-advisory-execution.md) owns its advisory repair history. This journal owns the combined candidate's actual verification.
- Evidence root `/private/tmp/nodedispatcher-sc12-next-evidence`; preservation inventory covers 4787 files in original/2919 assets and both source worktrees/evidence roots, excluding their caches/dependencies. Both prior sealed archives are protected. No original app/source/artifact install is modified.

## Verification scope

Pinned Node 26.13.0/npm 11.20.0 through command-local PATH. Own npm cache, reproduced root lock with offline `npm ci --ignore-scripts --no-audit --no-fund`. Own disposable PostgreSQL 18 container `nodedispatcher-sc12-next-pg`, loopback port 55484; native matching pg tools supplied through that container for the restore drill. No global setup or original app environment files.

Run existing final gates sequentially in this candidate: `npm run check`, `npm test`, `npm run test:durable`, `npm run test:postgres`, the current-schema adoption/restore drill with workspace coverage, and `npm run test:next`. A private Git verification index inventories the seed rename/new files for the existing guidance test; real indexes stay unstaged. No weakened assertions, advisory retries or suppression. Core production is unchanged, so no extra core coverage or new tests are warranted. Final per-file durable coverage and real installed fixture audits are checked separately from process exits. This is the existing packaged fixture/restore acceptance, not another application/adoption experiment.

## Final combined verification

All final commands passed on this one candidate, using unchanged product sources after input consolidation:

| Boundary | Result | Current evidence |
| --- | --- | --- |
| Build, strict declarations/types and lint | PASS | `check.log`, exit 0 |
| Core and source inspector | PASS: 314 core +11 inspector, zero failures/skips | `core-rerun.log`, exit 0 |
| Durable profile and installed declarations/model | PASS: 6 cases and packed checks | `durable.log`, exit 0 |
| PostgreSQL source and installed consumer | PASS: 54 source +54 installed cases, including C01–C21's named assertions | `postgres.log`, exit 0; installed harness asserts `# pass 54` |
| Current-schema backup/restore and generated workspace | PASS: clean schema 12, held evidence, exact pins, retained identity, once-only resume, matched pg_dump/pg_restore 18.6 | `adoption.log`, exit 0; workspace coverage 100% and coverage gate exit 0 |
| Production Next build and browser/HTTP consumer | PASS: 56 cases, zero failures/skips, normal aggregate command exit 0 | `next.log`, actual installed Next 16.4.6; expected server-only rejection and unexecuted coverage canary both verified; final fixture coverage passed |
| Actual installed dependency audit | PASS: zero reported vulnerabilities | `audit-installed-next.json`, npm audit exit 0 |

The initial `npm test` exited 1 because the guidance-copy test captured the private file inventory before ignored evidence archive paths were added; it reported broken archive links. Its other 313 cases passed. Adding the paths to the **private** index corrected fixture setup; the targeted guidance test and subsequent full `npm test` passed. No product code, test assertion, framework setting or dependency was changed. `core.log`, `guidance-diagnostic.log` and `core-rerun.log` retain both failure and accepted correction. No failed result is relabeled green. Real indexes remain empty/unstaged.

All 13 changed durable source files have 100% statements/lines and at least 98.14% branches; whole-file coverage includes never-imported source. The existing unreachable routed-settlement guard classification (C16) and earlier guard sensitivity proofs remain valid because source is byte-identical; see the preserved schema-12 execution journal. No new guard or broadened API was added. The workspace generator has 100% statements/lines/branches/functions. Current reports are in `reports/` and `changed-file-coverage.json`; older coverage receipts remain separate.

Installed core/editor/artifacts are 1.0.0; installed durable is 1.0.0-next.1, its lock matches, and the actual installed package contains migration 012. The installed fixture lock resolves Next 16.4.6. Four **currently tested** tarballs, their SHA-256s, package metadata, browser proof and coverage summaries are retained. No advisory retry/resume, bypass or weakened assertion was used for the combined Next run. Reported audit coverage is not a general security certification.

## Preservation and closeout

All **4787 protected files** match with zero missing or changed, including original 2919 assets and both prior worktrees/evidence sets. The original master and both input branches remain at `7012bf358100db04af0de2ef7a20c57975c62f0c`, the unpublished reference remains `da295aaa56b74ea27254620707e5ad3f503efdb2`, and the 2919 app remains `889da1159ab96c8519529f1d69601d277425933a`. Both prior sealed archives retain their original bytes/checksums. Original installed app packages, proof packs, logs and ignored dist were not replaced.

Only `postgres` remained in the task-owned disposable container; `nodedispatcher-sc12-next-pg` is stopped. The two prior owned containers remain stopped. No original app, database or provider was used. All changes stay local, uncommitted and unstaged on the combined feature branch. No merge, push, PR, publication, deployment or new application/adoption exercise.

`combined-runtime.patch` concatenates the exact two disjoint input patches, SHA-256 `e9f5dde75cd78bfb0ec34018cb312868fc1bfd470d0012d84e808408fca58d24`; it reconstructs runtime/config/test/dependency changes on the base. `combined-candidate.patch` additionally captures current documentation, including this journal before its own archive pointer. `candidate-input-identity.json`, `gate-results.json`, `acceptance-summary.json`, artifact hashes, preservation receipts and exact reproduction commands make the local result reviewable and recoverable. Primary checkout receives documentation/navigation only; implementation is exclusively in the combined worktree.

Implementation consolidation: complete. Behavioral/coverage/package verification: passed at the stated boundaries. The earlier two execution journals and bundles remain historical, intact source evidence; this journal is the current combined candidate handoff. Separate user direction is still needed before any subsequent application work or publication.

Combined recovery/evidence bundle (local-only archive: `../../coverage/nodedispatcher-schema12-next-candidate-20261203-evidence.tgz`) · SHA-256 `5863be193cba7666bd8e15cfb79980f4ec13b096754cf6f0f5303ddabfb061b3`. Its journal/full-patch snapshot precedes this self-checksum pointer. Both recovery patches were independently checked against the base with a throwaway index. Guidance/local links and whitespace passed; final archive-pointer checks follow.

## Reviewed runbook restoration — December 3, 2026

The final read-only review found one P2 consolidation omission: the reviewed schema-12 installation section in `docs/runbooks/operate-durable-host.md` was missing from the combined candidate. The user explicitly authorized restoring that section, checking documentation links and creating an updated local recovery bundle, while preserving all existing archives and 2919 evidence.

Restored the section byte-for-byte from `/private/tmp/nodedispatcher-sc12/docs/runbooks/operate-durable-host.md`. It documents the unpublished durable `1.0.0-next.1` / schema 012 identity, fresh PostgreSQL 18 setup, explicit `migrate()`, restricted runtime roles and the caller-owned Read Committed transaction/await/error responsibilities. The rest of the runbook is unchanged; the complete candidate runbook now exactly matches the reviewed source. No raw executor lifetime guarantee, customer migration requirement or new behavior was added.

All 32 non-documentation candidate files retain the previously verified hashes. Runtime/package/browser/DB/coverage receipts remain valid and are reused; no runtime test rerun or database start is needed for this documentation-only correction. Current link/guidance and whitespace checks are recorded with the revised snapshot. The existing combined archive remains historical and sealed; the revised recovery bundle adds the restored runbook and updated canonical full candidate patch alongside the unchanged prior verified evidence. Existing runtime patch/tarballs are not rebuilt or relabeled.

Task evidence root: `/private/tmp/nodedispatcher-sc12-next-runbook-evidence`. Only candidate documentation and primary journal/handoff pointers are updated. No commit, staging of real indexes, push, merge, publication, deployment or new app. Original source worktrees, raw receipts, three existing archives and 2919 assets remain protected.

Runbook-restoration closeout: guidance/link check passed (213 Markdown files, 1329 local links, 24 slices/99 condition owners), whitespace and base patch-application checks passed; all 4907 protected files unchanged. Updated recovery bundle (r2) (local-only archive: `../../coverage/nodedispatcher-schema12-next-candidate-20261203-r2-evidence.tgz`) · SHA-256 `d88af309987e5f6e8381452344be6dc57b1d4f2f6b91a7c1cf7c2a4838098c5c`. The previous combined bundle remains unchanged and is included byte-for-byte as `prior-verified-candidate.tgz` inside r2. The new canonical root patch includes the restored runbook; the r2 journal/patch snapshot precedes this self-checksum pointer.

## Local verified checkpoint — December 3, 2026

The user explicitly authorized committing the consolidated candidate locally, preserving all archives and 2919 evidence, with no push, publication or new application. This supersedes earlier no-commit status only for the current candidate; the older receipts remain historical.

Pre-commit inspection found that Markdown links to ignored local archives made the documentation-copy test dependent on local files. Those five references now explicitly identify local-only archive paths and retain all checksums/provenance. The files and archives themselves are unchanged. A source-only checkout of the staged checkpoint must pass the documentation check without copying archives or using the earlier private inventory workaround. This is a documentation portability correction, with all 32 verified source/test/dependency files unchanged. Runtime acceptance and coverage receipts are reused, with a fresh scoped guidance-copy test for this correction.

The checkpoint includes consolidated implementation, package/fixture metadata, product guidance and relevant discovery/verification records. The unrelated pre-existing `PR-40-execution.md` remains local and untracked; raw logs, coverage, archives and dependencies are excluded. The actual commit/tree identity and final preservation/check outputs are retained separately at `/private/tmp/nodedispatcher-sc12-next-checkpoint-evidence`, avoiding a self-referential commit hash in this file.

Remote master inspected read-only at `b7ca02972fad1ba886a65ca64e88985d2db230d0` is an ancestor of this candidate's base. The active personal-safety ruleset requires a pull request into the default branch. No hosted CI run exists for this unpublished checkpoint. Future push/PR/merge remains outside the current authorization; local runtime verification does not claim hosted CI success.
