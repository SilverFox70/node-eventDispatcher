# First retention cleanup pass

December 30, 2026. User authorized executing the inactive-install/cache pass with backup verification before deletion. Preserve 2919 evidence, four sealed archives, verification history, loss disclosures and active PR #78 fixtures. No Realberry access. This executes only F02/F03/F10/F11 from the [retention plan](nodedispatcher-retention-cleanup-plan-20261230.md); it grants no further cleanup authority.

## Removed after verified backup

All four leaves were under `.local-evidence/EU1-next-race-live-PZ6NzI/`:

| ID | Removed leaf | Disposition |
| --- | --- | --- |
| F02 | `browser/` | Archived in full; every entry also matches the active browser tree, which retains two additional registration files. |
| F03 | `tmp/fbp-next-hubqbp/app/node_modules/` | Entire inactive installation archived, including installed bytes and symlink references. |
| F10 | `cache/` | Entire run-owned cache archived, including logs; no global cache accessed. |
| F11 | `source/node_modules/` | Entire copied installation archived; parent source and workspace files retained. |

Removed logical file bytes: **1,143,154,952 (1.065 GiB)**. This is not an assertion of physical disk space reclaimed; APFS shared extents and unrelated writes affect that figure.

The same-machine recovery package is `.local-evidence/cleanup-pass1-2026-12-30T23-45-52Z-2e13f674/inactive-installs.tar.gz`: **515,443,018 bytes (491.6 MiB)**, SHA256 `e57a781a13c59d3c85bc537fc77b9438326470585aa8417a8ae834b2026ed835`. It resides outside every removal tree, with private receipt-directory permissions. It is not an off-device backup and has no automatic expiry.

Before deletion, all **22,734 archive entries**, including **20,114 regular files**, were read back and verified against source bytes, sizes, modes and symlink references. Symlinks were recorded without following targets. Source entries were rehashed after archiving and again before deletion. The archive SHA256 was rechecked immediately before deletion. Exact-target open-file checks found no users. Seventy-eight active-fixture symlink references were checked; none points into a removed tree.

## Preservation result

The pre-run inventory covered **209,549 repository filesystem entries**, including ignored primary `coverage/`, retained local evidence and active PR #78 fixtures. After the four authorized leaves were removed, all **186,815 remaining inventoried entries** matched: **zero mismatches**. The separately owned active offline fixture also matched across **11,351 entries**.

Explicit inventory exclusions were root `.git/` internals, root `node_modules/` and the newly created cleanup receipt tree. Git HEAD and index hashes were checked independently and remained unchanged. This is preservation of the enumerated scope, not a machine-wide or missing-historical-file claim. This new journal was added after the comparison; no existing source, plan or disclosure was edited to manufacture a pass.

Primary coverage, four sealed archives, archived 2919 material, native dumps, physical backups, raw V8/coverage captures, failed-attempt records, source variants and loss disclosures were included in the protected comparison. Active PR #78 installations, caches, browser, builds and the standalone offline fixture were retained. No `.next` build, parent source tree, database, container or volume was removed or operated. No tests or coverage measurements were run. No Git staging, commit, push, merge or package publication occurred.

All historical losses remain unresolved; the original metadata integration limit and earlier inventory omission remain explicit. The [custody procedure](../runbooks/evidence-custody.md) continues to apply. This pass relocates exact inactive installation/cache bytes into a verified archive; it does not reconstruct historical originals or replace any original preservation baseline.

## Receipts and recovery

The cleanup receipt directory contains `authority.json`, `protected-before.json`, `active-offline-before.json`, `removal-ledger.json`, `backup-verified.json`, browser comparisons, exact-target open-file observations, per-target removal receipts and `preservation-after.json`. The ledger maps original paths to archive member prefixes F02/F03/F10/F11 and per-entry hashes/modes.

For a future authorized recovery, verify the archive checksum and use that mapping to restore only the chosen leaf into a new owned staging location. Verify restored bytes, modes and symlink references before any placement at an original path; do not overwrite an existing path or follow archived links into other projects. Old inactive fixtures may require this restoration before they can run again. No recovery or further deletion is authorized by this journal.
