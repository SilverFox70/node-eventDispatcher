# Next.js fixture advisory — local execution

User authorization December 2, 2026: fix existing Next.js fixture advisory; local only, preserve 2919 work/evidence, no new app or publication. No commit/push/PR/merge is included.

## Scope and source

- Worktree `/private/tmp/nodedispatcher-next-advisory`, branch `fix/next-fixture-advisory`, base `7012bf358100db04af0de2ef7a20c57975c62f0c`.
- Only fixture `package.json`, generated dependency lock and focused documentation/evidence are intended changes. No runtime API, app/domain implementation, schema or security-setting change.
- Existing fixture pin 16.4.3 is affected by [GHSA-f3mh-rxg3-f5g2](https://github.com/vercel/next.js/security/advisories/GHSA-f3mh-rxg3-f5g2). Vendor [November release](https://nextjs.org/blog/november-2026-security-release) patches the affected set in 16.4.5. Public npm metadata lists 16.4.6 as the latest stable 16.4 patch; [16.4.6 release notes](https://github.com/vercel/next.js/releases/tag/v16.4.6) describe subsequent bug fixes. Select exact 16.4.6; no major/canary upgrade.
- Evidence root `/private/tmp/nodedispatcher-next-advisory-evidence`. Preserve the completed schema-12 worktree and archive unchanged. A disposable copy will validate this same fixture fix with schema-12 packages.
- `preservation-before.json` records 2833 original/2919/schema12 source/output/evidence files. Old runtime and package evidence is not repacked or relabeled.

## Verification contract

1. Resolve the patched dependency with npm, inspect lock changes and keep unrelated direct dependencies/local tarball records unchanged. Local manifest-only tar inputs are for lock resolution only, never claimed as executable packages. The existing harness supplies real built package integrity.
2. Compare fresh public audit results for old versus patched dependency trees; distinguish advisory coverage from proof of application exploitability.
3. Run the full existing `npm run test:next` build/type/browser/HTTP/coverage path from a fresh fixture, with no advisory retry/suppression or weakened assertions.
4. Verify the same two-file dependency fix with the completed schema-12 runtime in an isolated source copy; do not edit its preserved original worktree or evidence.
5. Recheck protected hashes/refs, retain a separate local recovery bundle, stop only the task-owned PostgreSQL fixture, and leave all work uncommitted/unpublished.

## Completed result

The exact fixture pin is now Next 16.4.6. npm regenerated the lock; the change is confined to the root Next dependency, Next, `@next/env` and eight platform-specific SWC packages. Unrelated package versions and local tarball records are unchanged. `docs/nextjs.md` reflects the new fixture pin. No tests were added for this declarative dependency change; the existing acceptance suite owns behavioral proof.

Node/npm remain 26.13.0/11.20.0, supplied by command-local PATH. Both fresh runs used the existing `npm run test:next` command, a task-owned npm cache and disposable PostgreSQL on loopback port 55483:

| Candidate | Installed durable package | Acceptance | Build/coverage |
| --- | --- | --- | --- |
| Master base plus fixture repair | 1.0.0 | 56 passed, 0 failed, 0 skipped | Fresh production build on 16.4.6; server-only rejection and unexecuted-file coverage rejection verified; final per-file coverage passed |
| Preserved schema-12 source plus same repair in disposable copy | 1.0.0-next.1 | 56 passed, 0 failed, 0 skipped | Same complete acceptance path, without advisory retry or suppression |

The integration copy `/private/tmp/nodedispatcher-next-advisory-sc12` was made from the unchanged base plus the preserved schema-12 runtime patch (SHA-256 `29dae9a22d6b942306489eedbbb39cfde1fbddd8f69a1a45a6a0fea1e05c0d0d`), then the same two fixture files. It is not another product application. Original schema-12 files, artifacts and receipts remain unchanged. `git apply --check` confirms the two-file repair patch applies directly to that preserved worktree, without applying it there.

Fresh public npm audit: old lock reports one vulnerable dependency with seven advisory records; repaired lock and **both actual installed fixture trees** report zero vulnerabilities. This measures reported dependency advisories, not a general security certification. Logs, audits, tested package metadata, browser proof, coverage summaries and exact repair patch are retained separately. No security-setting changes, advisory bypass, runtime/API/schema changes or new application work were needed.

## Preservation and handoff

All 2833 protected file hashes match with zero missing or changed. The original master (`7012bf358100db04af0de2ef7a20c57975c62f0c`), unpublished reference (`da295aaa56b74ea27254620707e5ad3f503efdb2`) and 2919 app (`889da1159ab96c8519529f1d69601d277425933a`) remain unchanged. The prior schema-12 recovery archive retains SHA-256 `66920d7902feb8284e09504a32eb9ca9e29f50adfa9bfd28b17dbedfc808c82b`.

The only database left in the task-owned `nodedispatcher-next-advisory-pg` container was `postgres`; the container is now stopped. The prior schema-12 container remains stopped. No original app/database/container was used. No changes staged, committed, merged, pushed or published.

Repair implementation remains uncommitted on `fix/next-fixture-advisory` in `/private/tmp/nodedispatcher-next-advisory`; the original master checkout and schema-12 worktree have no fixture/runtime changes from this task. Primary documentation contains this new follow-up receipt and navigation pointers. The two-file `next-fixture.patch` is independent of the larger schema-12 patch; retain both when considering future integration. No adoption exercise was started.

Separate recovery/evidence bundle (local-only archive: `../../coverage/nodedispatcher-next-fixture-advisory-20261202-evidence.tgz`) contains the patch, this journal, source metadata, audits, acceptance logs and preservation receipts. The archive snapshot of this journal precedes its own checksum pointer. Temporary evidence root: `/private/tmp/nodedispatcher-next-advisory-evidence`.

Recovery archive SHA-256: `aa8fc7b653b78f5dcefe88b165ef3124f2fad14fd7c7d39e5ebae78d0e1a4887`.
