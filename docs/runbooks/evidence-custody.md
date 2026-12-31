# Evidence custody: persistent project memory

User direction, December 30, 2026: prevent a repeat of evidence loss and incomplete preservation claims. This is the repository's shared memory for humans and agents; AGENTS.md routes here. It is an instruction boundary, not operating-system enforcement or an off-device backup.

## What experience established

- [T5's recorded incident](../cursor_plans/AD1-DECIDE-T5-implementation.md) reports a primary-checkout coverage run overwriting 129 historical reports and clearing 114 raw traces. Those originals remain unrecovered; new passing measurements cannot recreate them.
- The December 30 PR #78 warning exposed a separate inventory omission: the current task hashed listed working files and available `.local-evidence/` material but omitted primary `coverage/`. Its zero-mismatch receipt therefore did not prove preservation of that root. Recorded commands targeted disposable copies, and observed primary file timestamps predated the task; neither fact substitutes for a pre-run hash inventory or proves no deletion.
- Primary `coverage/` mixes generated reports with historical evidence and sealed archives. Git ignore rules and directory names do not establish that anything is disposable. All six existing loss disclosures and original-evidence integration limits remain unresolved.

## Before a command can replace or clear output

1. Read its package script, configuration and invoked helpers. Resolve its actual working directory, output roots, temporary paths, caches, database targets and cleanup actions. This includes coverage tools, builds, installs, restore tools and child processes.
2. Inventory protected roots from the filesystem, including ignored primary `coverage/`, `.local-evidence/`, archives and retained receipts. Do not use Git's tracked file list as the evidence inventory. Enumerate without following symlinks; record their targets as references. For regular files record path, byte size, SHA256 and mode. Report unreadable/missing entries, exclusions and deliberately unenumerated roots explicitly. Do not print credentials into receipts.
3. Preserve the original manifest and raw inventory errors in a new receipt location. An excluded or unreadable evidence root blocks a preservation-pass claim. Resolve the missing scope before a command could alter it; never silently accept a new baseline after discovering loss.
4. Verify a recovery copy of every protected tree the command could replace or clear, outside **all** its affected output/cleanup trees. Compare the source before/after copying with the destination hashes and entry list. A checksum list alone is not a backup. Record whether the copy is same-machine, external or off-device; never claim independence it lacks. Keep a current-state rescue copy distinct from a pre-run backup.
5. Run output-regenerating verification only in a fresh owned source copy, with new output/cache/temp paths. Omit old coverage/evidence trees from that disposable source copy; retain originals in place. Check real paths, symlink targets, environment, package resolution and Git boundaries. Prefer a fixture outside the primary checkout's ancestry. A copied directory must not inherit the primary package identity, Git index or mutable workspace dependency targets.
6. Keep builds/packs that mutate shared distribution files sequential, or give them independent copies. Retain failed attempts separately. Reuse applicable evidence rather than repeatedly regenerating measurements.
7. Compare the same original manifest after the work. Report counts, matched/missing/changed entries and omitted scope separately. A test pass cannot override preservation failure. Do not describe “zero mismatches among listed files” as “all evidence preserved.”

No direct coverage run, blanket cleanup, prune, restore-overwrite or generated-report deletion in the primary checkout is authorized by a generic verification request. Keep [Realberry protection](../agent-rules/scope-and-handoff.md#realberry-protection) in force throughout.

## When a warning or mismatch appears

Pause commands that could overwrite evidence and preserve the current files, original manifests, raw outputs, failed attempts, recovery logs and disclosure. Reserve a new destination; do not restore over or delete the current state. Search only owned, authorized backup locations and compare recovered candidates with original hashes. Record unsuccessful searches and unavailable roots without inventing their cause.

Newly retained bytes prove what is available now, not historical completeness. If no matching original backup is established, state that recovery remains unresolved. Do not reconstruct a historical receipt from new runs or relabel current hashes as the old baseline. Keep incident facts and later improvements as separate append-only records.

Represent a known unavailable historical artifact as its original descriptive label, an explicit **unavailable historical evidence** status and its exact original path in code. Keep the dated claims and loss disclosures; do not present the path as a working hyperlink or substitute unrelated fresh evidence. Active/reachable references remain ordinary links subject to the unchanged validator, with no skip list or missing-link exemption. A passing documentation check validates active navigation, not recovery or historical custody. Restore a hyperlink only after the actual target or verified relocation is established.

For an owned database fixture, preserve native dumps and their hashes; verify native archive lists and restore into new owned databases before retained shutdown. Preserve the original databases, volume and container. Never restore over historical states or operate a service whose ownership is uncertain. Physical backup verification and copied-file hashes supplement logical restore proof; they do not replace it.

## Safe task checks

- Documentation review: read-only guidance checking, a scoped diff and validation of changed links are sufficient; no coverage run is needed.
- Verification: use the fresh isolated copy and explicit outputs above. Existing primary evidence stays untouched.
- Unavailable original manifest or backup: preservation/recovery remains unverified or failed as applicable. Preserve current state and disclose the limit; do not substitute passing tests.
- Cleanup or publication: use the user's actual authorization and the [publication procedure](verify-and-publish.md); these notes do not grant either action.
