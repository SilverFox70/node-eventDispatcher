# Practical retention and cleanup plan

December 30, 2026. Planning only. No deletion, moves, compression/repacking, service starts, database operations, commits or publication are authorized by this plan. Realberry is excluded from inventory and execution. Preserve the 2919 evidence, four sealed archives, verification history and all loss disclosures.

## Decision in plain English

Keep the small authoritative proof and recovery files. Retire large working installations and duplicate database infrastructure only after their useful contents are accounted for. Do not keep every test environment indefinitely, and do not discard a failed attempt or raw trace simply because it is old.

Current inspection covers primary `coverage/`, ten existing `.local-evidence/` roots and one exactly recorded standalone offline fixture: about **10.45 GiB of logical file bytes**. It is not an inventory of every temporary directory, Docker resource, historical database or project on this machine. No symlink targets were followed; metadata traversal recorded no errors. Docker and PostgreSQL were not contacted. APFS clones, compression and shared extents mean logical bytes are not guaranteed reclaimed disk space.

The fresh planning receipt root is `.local-evidence/retention-plan-2026-12-30T21-45-42Z-02019bc6/`. It contains `filesystem-inventory.json`, `file-candidates.json`, `database-candidates.json` and `four-sealed-archives.json`. These are planning inventories, not a full pre-deletion hash manifest or an execution allowlist.

## Keep without expiry

| Material | Retention decision |
| --- | --- |
| 2919 evidence and archive members | Preserve intact. Do not inspect or operate the original application outside NodeDispatcher. |
| Four original sealed archives below | Keep original bytes and paths. All four were SHA256-checked against the verified warning snapshot; together they occupy **43.42 MiB**. |
| Verification history | Keep plans, source/checkpoint identities, exact tested tarballs, manifests/locks, condition/assertion records, meaningful failed attempts and corrections, raw coverage/V8 captures, browser/network evidence, CI logs, restore proof and preservation/search receipts. Compression or consolidation must preserve every unique byte and original-path mapping. |
| Loss and uncertainty records | Keep original mismatches, missing-path lists, original inventories, unsuccessful searches, inventory-omission correction and all six disclosures. New tests and current-state copies cannot replace originals. |
| Available original EU1 retention package | Keep `.local-evidence/EU1-retained-2026-12-23T17-39-04-675Z-sSHSww/` intact; only about **36.6 MiB**. It does not fill the missing original metadata gap. |
| Current coverage and rescue snapshot | Hold primary `coverage/` (**1.296 GiB**) and `.local-evidence/EU1-warning-custody-2026-12-30T21-23-25Z-f715268e/` (**1.312 GiB**). They contain historical material and the current complete rescue copy. Do not deduplicate or reorganize either in the first cleanup. |
| Git and unrelated user work | Keep branches, worktrees, index, source changes, feedback, notes and archives. No reset, stash, branch removal, Git garbage collection or global cache cleanup. |

The four sealed archive basenames under primary `coverage/` are:

- `nodedispatcher-next-fixture-advisory-20261202-evidence.tgz`
- `nodedispatcher-schema12-20261202-evidence.tgz`
- `nodedispatcher-schema12-next-candidate-20261203-evidence.tgz`
- `nodedispatcher-schema12-next-candidate-20261203-r2-evidence.tgz`

Full hashes and byte counts are in the planning receipt. The older [cleanup plan](nodedispatcher-post-merge-cleanup-plan.md) remains historical; its old target list is not current deletion authority. The [rescue journal](PR78-preservation-rescue.md) owns current custody limits.

## File candidates: large rebuildable leaves

Aliases below resolve to exact paths, not glob patterns:

- **P:** `.local-evidence/EU1-pr78-completion-2026-12-30T19-17-08Z-h137iy_6`
- **R:** `.local-evidence/EU1-next-race-live-PZ6NzI`
- **O:** `/private/var/folders/s7/ycx3c31d7tl_xw7ykf3p9ym40000gs/T/nd-pr78-offline-d3cpr3le`

P and R are relative to the NodeDispatcher checkout. O is the exact owned offline fixture from its retained receipt; no other system temporary directory was inspected.

| IDs | Exact leaves | Logical MiB | Proposed disposition |
| --- | --- | ---: | --- |
| F01, F02 | P`/tmp/fbp-next-browsers`; R`/browser` | 571.1 each | Compare complete manifests first. Retain one tested browser version/binary set for offline reproducibility; a second identical installation can then retire. Equality of these directory trees has not yet been established. |
| F03–F05 | R`/tmp/fbp-next-hubqbp/app/node_modules`; P`/tmp/fbp-next-o3LakR/app/node_modules`; P`/tmp/fbp-next-vWfZfs/app/node_modules` | 358.0 each | Retire installations after retaining locks, install/tool versions, tested local tarballs and any unique installed-byte modifications. Keep active PR #78 fixtures until its work concludes or is explicitly released. |
| F06–F08 | P`/tmp/fbp-next-o3LakR/app/.next`; P`/tmp/fbp-next-vWfZfs/app/.next`; R`/tmp/fbp-next-hubqbp/app/.next` | 234.5, 234.5, 228.3 | Conditional candidates. Raw browser/server V8 evidence may depend on these exact emitted JS/maps, manifests and build identities. Preserve referenced build bytes before retiring the rest; a fresh rebuild is not proof of identical historical output. |
| F09, F10 | P`/npm-cache`; R`/cache` | 94.8, 94.4 | Retire redundant cache payload only after preserving useful install/failure logs and ensuring an approved offline dependency source remains. These are run-owned caches, not global caches. |
| F11–F13 | R`/source/node_modules`; P`/source/node_modules`; O`/source/node_modules` | 66.7 each | Retire copied installations after source/patch/lock/package provenance and workspace-link ownership are accounted for. No parent source directory removal is implied. |

These **13 candidates total 3.225 GiB gross**, before retaining one browser and any proof-dependent files. This is an upper bound on logical candidate bytes, not a promised saving or proof that each leaf is currently disposable. The other 354 small name-matched leaves are held: many are synthetic fixture modules or logs, and a `node_modules`/`cache` name alone is insufficient for deletion.

Source copies, complete temporary roots, raw evidence directories, native dumps and tested package artifacts are not first-pass deletion targets. Do not remove a parent merely because some child installations qualify.

## Database and container candidates

Only three exactly manifested NodeDispatcher fixtures are assessed. Retained receipts say stopped; current Docker state was deliberately not rechecked for planning. Source database names, restore names, exact dump files/hashes and ownership manifests are enumerated in `database-candidates.json`. All **100 listed dump files** were rehashed successfully; prior receipts record successful native listings and restores. No new restore was run.

| ID | Container ID | Named volume | Recorded backup proof |
| --- | --- | --- | --- |
| D1 | `710aa1d3edbe16eac522322cc74f78bf22d0486b4867e59a94823f16e0a1dddd` | `nd-pr78-c313afc23fb159a3d88bfd28-pg` | 94 dump/restore records; physical backup verified. Latest fixture. |
| D2 | `2495dd2535c58d45aadc81336bc16e4a973b70160bba37d71240e51df58a8133` | `nd-race-1e65bf36b13aaee4a77ee121-pg` | Four dump/restore records; physical backup verified in retained receipt. Race reproduction. |
| D3 | `deb18385cb7ae737aebb0272d9491f4d016e84aaead082c19702380965cbd755` | `nd-race-e4ee703335b561b27f65be41-pg` | Two dump/restore records; physical backup verified in retained receipt. Final named browser verification. |

D1's 94 original connectable database states comprise 90 equipment cases, two durable-progress cases, `postgres` and `template1`. It also retains 94 separate restore databases. D2/D3 add six dump/restore records. These are backed-up state counts, not a live inventory of every system/database object in the clusters.

**Keep all 100 logical dumps initially:** together only **10.85 MiB** (D1 alone 10.40 MiB). Choosing a smaller subset would save little and risk losing a useful case. Keep native tool/image versions, lists, checksums, restore receipts and case/source identities alongside them.

**Future retirement candidates:** the three stopped containers, their named volumes and their throwaway restore databases. The databases are recoverable working material rather than the only proof because their corresponding dump/restore records survive. Prefer retiring a fully accounted-for disposable cluster as one owned resource rather than starting it solely to drop individual databases. Neither action is authorized now. Verify exact labels, mounts, stopped state, backup coverage and every database/cluster-wide object before any approved execution; incomplete ownership or backup coverage holds that fixture.

Physical copies currently use D1 **1.725 GiB**, D2 **0.099 GiB**, D3 **0.063 GiB**. Keep all three through the first pass. They preserve cluster-wide/system state beyond logical dumps. Later, the two older physical trees may be retirement candidates if their unique physical/cluster-wide content and proof dependencies are preserved in an approved keeper package. D1's physical copy is not a substitute for D2/D3 history. Never call a volume and native backup byte-identical just because both recover the same test.

Docker volume sizes and actual reclaimable space are unknown; the plan did not inspect the Docker engine. Other historical fixtures, removed containers and retained volumes are **unassessed and excluded**, not implicitly redundant.

## Execution sequence for later approval

1. **Agree the exact pass and release active fixtures.** Prefer old redundant installations first; hold P/O and final build evidence while PR #78 is still active. Choose explicit candidate IDs and paths, not every item with a matching name.
2. **Create one indexed keeper package for that pass.** Preserve every unique proof byte, source variant, failed attempt, referenced build JS/map, tested tarball, provenance record and useful cache log before retiring its working copy. Index original path → retained path/member → SHA256/mode. Native dumps stay private. Do not copy credentials into public evidence. Preserve symlink references without traversing unknown targets. If useful content cannot be accounted for, keep that target.
3. **Verify recovery outside all target trees.** Use the [custody procedure](../runbooks/evidence-custody.md): complete filesystem/hash inventories including ignored evidence, verified source/copy comparison and reconstruction checks appropriate to the proposed removal. Reuse applicable native restore receipts by exact dump/image identity; a repeat full runtime suite is not needed to delete an unused dependency copy. Keep an independent second copy of the small critical keeper set; record whether copies are same-machine or off-device. An off-device copy is recommended for machine failure, not falsely claimed to exist.
4. **Produce the final reviewable removal ledger.** Each row needs exact target/owner, bytes estimate, protected exclusions, unique-content disposition, surviving recovery location, verification receipt and explicit user execution authorization. The current planning JSON is input, not that final allowlist.
5. **Execute only the approved rows in a separate task.** No wildcards, recursive parent deletion, Docker/global pruning, unknown-resource inspection, service restart, Git clean/reset or Realberry access. Stop an individual target on mismatch; keep all affected state and record the failure.
6. **Close with one custody receipt.** Compare protected files against their original manifest, record actually removed/reclaimed resources, surviving keeper locations and all unresolved losses. Keep original inventories and disclosures immutable. An authorized location/copy-count change is not permission to erase unique verification history.

Dates are review reminders, never automatic deletion triggers. One later authorization can cover a concrete bounded pass; this plan does not require a new permission question for every file within that approved pass.

## Proposed future default

For approval separately from this plan: one durable evidence package and compact native dump set per accepted verification milestone; temporary working resources retired as part of that milestone's approved closeout. Keep meaningful failed attempts and exact source/build identities. Capture a full physical cluster copy when its recovery semantics are being proved or it preserves otherwise uncovered state, rather than accumulating one forever for every ordinary run. Select representative native restore checks by schema/fixture/recovery boundary instead of repeatedly creating full restore copies without a distinct proof need. Current approved proof/custody requirements remain in force until amended; this proposal does not weaken a test gate or authorize deletion.

Do not turn a time limit into a deletion trigger: milestone closure is a review point. Keep protected history and loss disclosures without expiry; mark temporary resources for review when the owning task closes. Preserve source instructions in Git when separately authorized, and maintain the canonical [custody runbook](../runbooks/evidence-custody.md) rather than creating another competing agent process.
