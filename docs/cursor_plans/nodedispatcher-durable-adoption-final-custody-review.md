# Final review — live PostgreSQL rehearsal and revision 3, December 4, 2026

**Review passes for the bounded participant-kit readiness gate: no additional actionable findings.** Revision 3's sealed code, native rehearsal evidence, backup/restore ordering, cleanup receipts and recorded preservation results agree. No further kit change is required by this review before selecting a participant. This does not authorize or start the participant session, publication or another app.

Inputs: [revision-3 review](nodedispatcher-durable-adoption-session-kit-r3-review.md), [receipt fix and toolkit verification](nodedispatcher-durable-adoption-session-kit-receipt-fix.md), and [live rehearsal journal](nodedispatcher-durable-adoption-session-kit-live-rehearsal.md). Review root: `/private/tmp/nodedispatcher-ad1-final-custody-review-q3itdh4f`, recorded through ignored `coverage/nodedispatcher-ad1-final-custody-review-active-root.txt`. All inputs were treated as immutable. No code/kit fixes, fixtures, services, participant records or new application runs were created for this review.

## Independent checks

The new audit uses a separate archive/hash reader, not just the rehearsal summary booleans. It independently checked regular-member sets, path safety, duplicate names, file hashes and modes against embedded seals and externally recorded archive digests:

| Artifact | Verified members | SHA-256 |
| --- | --- | --- |
| Revision-3 kit | 907 | `e6d13b7360dbb846e91d88a3111696bec891e0ac41ec95069ba5aa9b2a44fea4` |
| Live source recovery | 1,316 | `ad7edb171c60e3a24d76a1f6291df2b44fc4c5b34336791d8c6abc5cb11cd69b` |
| Complete live rehearsal bundle | 2,710 | `ffdd7aec989bcdf65813b5f4cc9190edb2b1de3de0ee01c78f7f4e20ec69f7b0` |

The embedded source archive also matches the separately retained source backup. Every sealed live toolkit module matches the revision-3 kit. Kit files match their current recorded hashes/modes; the 47 earlier toolkit regressions and their declared line/branch-coverage limits remain applicable by exact-source identity. They were not needlessly rerun, and no replacement live exercise was started.

Raw source/restored observer dictionaries agree for four databases, four generated restricted roles, 38 application/provider tables and all 15 persisted synthetic rows, including definitions, ownership, grants, sequence state and permission results. Schema version 12 is explicit. The post-negative-test source records and post-source-cleanup restored records also agree with their respective baselines. The bootstrap role/database on the restore target are separately identified scaffolding, not silently counted as source data.

Native restore returned zero with ON_ERROR_STOP. The successful restore precedes cleanup in the recorded command audit. The actual cleanup stdout matches the stored JSON receipt; its ownership matches the sealed capture and its backup digest matches the verified source archive. Catalog differences are exactly the four generated database names and four generated role names. Combined native Docker log streams contain exactly the corresponding eight DROP statements and no database/role DROP during the negative checks. Receipt/journal modes and all seven ordered progress events reconcile with the closeout copy. Missing output and invalid-backup failures remain retained.

Disposable teardown receipts and successful native removal commands identify only the two new containers and two new volumes. Those IDs were absent from the original inventory and from the recorded final inventory. Before/after records of all 41 original containers match every recorded field, normalizing only mount-array position. Actual kit participant metadata/order/times/outcomes remain null, event records empty and observation records header-only.

Audit source and machine-readable result: review `audit-evidence.py` and `evidence/independent-audit.json`. The prior actual CLI/resource tests and live native proof have different boundaries and are not conflated.

## Nonblocking limits carried forward

The first author capture hit an outer 90-second harness limit; root cause remains unestablished. The unchanged CLI succeeded with a bounded 180-second retry. An early restore preflight refused an incomplete/missing backup, and an observer-only mount-array-order comparison was corrected without altering an existing container. These failures/corrections remain part of the evidence, not erased or labeled first-pass success. The facilitator should run custody stages sequentially and wait for successful capture, seal and verification; a timeout/missing artifact is a failed gate, never permission to delete or bypass verification.

The rehearsal proves the declared schema/data/permission custody path on fresh PostgreSQL 18.6 fixtures. Most runtime ledgers were empty and author SQL sentinels were not application/provider effects. It does not newly prove arbitrary workflow recovery, external-provider reversal, HA/PITR, broader version compatibility, performance or independent usability. Existing application/2919 evidence retains its original scope. No new blocking defect follows from those already declared boundaries for this small bounded exercise.

## Recommended next gate — real participant

1. Select a real developer who has not seen the reference admission solutions/evaluation results. Record actual NodeDispatcher, TypeScript/PostgreSQL and durable-system familiarity and any prior exposure. An author/familiar participant can still provide observations but must not be described as an unassisted first-time adopter.
2. Agree subject order, assistance/AI policy, pause/stop rules and active-time versus installation/wait recording. Use the existing blank records and revision-3 matched tasks; leave these fields unset until agreed/observed.
3. After separate authorization to start the session, create fresh verified subject workspaces and a new owned fixture. Observe the two admissions, diagnosis/recovery and supplied-v2 activation tasks; retain unsuccessful work and help as well as successes. Do not fill the stubs for the participant.
4. Assess matched safety outcomes and concrete friction before drawing a preference. Use the result to choose a documentation improvement, one bounded product gap, narrowing/stop or no clear preference. One person/order is directional evidence, not a causal product winner or a reason to start another app automatically.

The immediate next action is participant selection and protocol agreement. Further technical review cycles are not a prerequisite created by this report. No person was selected/contacted, no session scheduled/started and no external tracker or publication updated here.

## Preservation closeout

All **10694 protected files** and recorded modes match, including every kit, 2919 evidence, the live rehearsal and all prior archives. Git refs are unchanged. Review archive: `coverage/nodedispatcher-ad1-final-custody-review-20261204.tgz`, SHA-256 `5fb29a7da88fe9fe1fa52c5ac9ad771b499ffa1e91bd02e842d61b6866d6879a`; all 10 members byte/mode-verified and both copies equal. Exact receipt: `coverage/nodedispatcher-ad1-final-custody-review-20261204-closeout.json`. No kit fixes, new fixtures, participant session, commit, push, publication or external synchronization.
