# PR #78 historical-reference correction

December 31, 2026. User authorized a documentation-only fix for the 36 unavailable historical links, preserving original paths, history and loss disclosures, keeping active-link validation intact and updating draft PR #78. Merging remains with the user; no Realberry access, local runtime/coverage run, package publication or cleanup is authorized by this record.

Parent checkpoint: `0d0446f056640cf5fe960d8cfd279fde540e2546`. The previous hosted run's three OS jobs failed only on these same 36 messages. PostgreSQL and Next passed separately; that dated CI history is unchanged by a later documentation correction.

## Exact change

| Historical document | Converted occurrences |
| --- | ---: |
| `EU1-I01-I03-I02-integration-handoff.md` | 17 |
| `EU1-local-checkpoint-execution.md` | 2 |
| `equipment-agent-usability-improvements.md` | 7 |
| `equipment-agent-usability-results.md` | 10 |

The 36 occurrences cover 27 distinct original paths. Each retains its original descriptive label and exact path, now presented as **unavailable historical evidence** with the path in code rather than as a working hyperlink. A dated notation note explains the distinction. Reversing only these replacements and removing that note reproduces each original document exactly, including dated results and loss disclosures. Before copies and a per-occurrence conversion ledger are retained separately.

The [custody procedure](../runbooks/evidence-custody.md) records the notation for future agents. `scripts/check-agent-guidance.mjs`, `test/node-task-guidance.test.js`, package scripts and thresholds remain byte-identical. No skip list, special missing-link exemption, evidence reconstruction or replacement target was introduced. Other active links remain active and validated.

## Proof and boundaries

Verification uses an exact projected commit tree, its own Git boundary and a new owned scratch location. It checks active links and slice ordering with the unchanged validator and existing guidance-integrity test. A separately preserved negative fixture adds a genuinely missing active link and must still fail with that link named. Passing navigation checks do not prove historical custody, runtime correctness or recovery of originals. No product code, runtime behavior, schema, package manifest, lockfile, CI configuration or validator is changed.

Current receipts and actual exits are retained under `.local-evidence/PR78-historical-references-2026-12-31T01-43-04Z-0e99ef44/`, including original files, hashes, exact reference mapping, candidate checks, negative control, staged scope and publication/CI observations. This is local evidence, not a remotely accessible PR attachment or off-device backup. An actual post-push CI run owns its results; earlier successful product receipts remain dated, separately applicable proof.

Local results before publication: working-tree guidance PASS, exact projected-candidate guidance PASS, existing guidance-integrity test PASS. The preserved negative fixture returns exit 1 and names its missing active link as required. Validator, test and package-script hashes are unchanged. No local runtime, coverage, database or service operation was needed for these documentation results.

## Unresolved history

Original EU1/I01/I03 evidence integration remains unverified. The six losses remain unresolved: 129 overwritten reports; 114 cleared raw traces; one separate unsealed raw capture; the unavailable original T0 protected-before map; never-recorded original T7 startup metadata; and 21 T8 database states dropped before native backup. The omitted primary coverage scope in an earlier inventory remains disclosed. No accepted replacement historical preservation baseline or custody waiver exists; UX-ACCEPTANCE stays custody-Blocked and PRODUCT-USABILITY stays In progress.

Only these four historical documents, the custody runbook and this new journal are in publication scope. Unrelated navigation/roadmap/discovery work, private evidence, archives, active fixtures and native backups stay outside the commit and untouched. A green documentation check changes the navigation result, not those loss or acceptance statuses. Keep PR #78 a draft and leave merging to the user.
