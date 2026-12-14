# Participant kit revision 2 — December 3, 2026

User authorized fixing all four [review findings](nodedispatcher-durable-adoption-session-kit-review.md), local only, preserving the original kit, 2919 evidence and all archives. **Revised kit prepared and verified without starting a participant session or services.** Independent usability remains unverified. No commit, push, publication, Notion update or real SQL deletion.

## Candidate and preservation boundary

Revision root: `/private/tmp/nodedispatcher-ad1-kit-r2-bqghc6g_`, recorded in ignored `coverage/nodedispatcher-ad1-participant-kit-r2-active-root.txt`. The original kit `/private/tmp/nodedispatcher-ad1-participant-kit-dsp5p41o` and review `/private/tmp/nodedispatcher-ad1-kit-review-c6yvlwfu` remain unchanged. Original archive SHA-256 stays `bd50e6887f1906ffcfc06c0b7f79032dc2010734ea072c5de323e7b4f4013762`; review archive stays `095d0273022918649f3d4b865a729a4f73cb302165043df97e948e78a3a3ceec`.

Reference remains local checkpoint `58f2ec6a54c2c825e204a3250c3853b29e12839d`. Primary, checkpoint, reference and 2919 Git refs remain unchanged. No changes were made to primary product/fixture implementation. All 31 participant application source/test files are byte-identical to the original starter, including both intentionally missing admission bodies and every supplied safety assertion. All 62 compiled JS/maps matched the original after readiness build. Installed core/durable tarballs, lock graph and rule sources are unchanged.

## K1 — Exact activation task and independent starting copies

The task now explicitly activates supplied v2 with an 80-character limit through private config. V1 stays 120. It does not ask for a new source rule or permit fixed test changes. The participant first admits v1 work with its worker stopped, retains its exact intent, switches current configs to v2, and explains/processes old work through its saved binding. A temporary `missingRule: 1` config must refuse old resolution; restoration makes it available again. The result is evidence about activation/binding reasoning, not source evolution.

`facilitator/prepare_session.py` verifies the sealed template, then creates independently indexed node-dispatcher/plain subject copies with matching starting source/artifacts and separate cache seeds. It records starting file hashes and index trees. `check_start.py` verifies each subject's source/artifacts and index before its phase; changed source/index/history/remotes refuse. Runtime configs/evidence stay outside source, and generated installs/builds are excluded from the source-baseline comparison. First-subject edits are never copied into the second. Cognitive/order carryover remains an explicit limitation.

Only assigned-subject acceptance runs in each copy; the other admission stays a stub. The both-subject coverage command was removed because it cannot assess two separately incomplete workspaces. Prior engineering coverage is not claimed for participant-written code.

## K2 — Symptom prompt and private ground truth

The participant prompt now describes an update without a confirmed outcome and asks for known/unknown facts and a justified next action. It does not name the injected withhold mode, assert acceptance, or prescribe the diagnosis. Injection setup/ground truth stay in the facilitator guide. General operation/safety documentation remains available; this is a bounded discovery protocol, not technical blinding. The initial diagnosis is recorded before running the acceptance suite, which includes multiple known recovery cases. Any hints/exposure are recorded as assistance.

## K3 — Coherent reading surface

The permitted surface is explicit: participant brief, revised fixture README, durable package README, operations runbook, supplied source and tests. Other documentation requires recorded facilitator assistance. Fixture results, old session/checkpoint pages, legacy custody scripts and the source's historical cursor plans were relocated to facilitator-only history in the revision; the original copies remain preserved. Historical receipt links in the permitted public guidance were removed. Allowed instructions no longer send readers to prior evaluation results or prescribe applying an already-applied patch.

## K4 — Executable current-source custody and guarded cleanup

Participant `evidence`/`cleanup` commands were removed. `facilitator/CUSTODY.md` gives exact future commands and prerequisites:

1. Prepare two source copies and blank records, only after separate participant-session authorization.
2. Record a new dedicated container's exact ID/image/label, loopback mapping and actual PostgreSQL identity; use new manifests/configs under the session root.
3. Stop owned provider/worker children and freeze the session. Capture checks quiescence and ownership, inventories every generated namespace, captures Git indexes and unstaged/staged diffs, and saves a full `pg_dumpall` snapshot with roles. Source content is independently hashed, including untracked files.
4. Seal both subjects, exact artifacts/locks/tests/builds, private configs/manifests, metadata/observations/events and SQL snapshot into a new exclusive archive outside the frozen session. Every member/hash/mode is reread and verified.
5. Cleanup re-verifies the actual archive and frozen current tree before Docker access, then checks all manifests, snapshot, container/server identity, quiescence and unchanged DB/role inventory. Only sealed generated names may be dropped. Final inventory must equal the original inventory minus those names; only the exact new container is stopped. A new external receipt records archive and ownership/inventory results.

Kit/readiness archives cannot authorize session cleanup. Existing archives cannot be overwritten. The tools do not delete source roots, volumes, archives or evidence. Capture assumes the documented quiescent local operator protocol; it is not an adversarial database write lock. A byte-verified SQL snapshot is not a demonstrated SQL restore. An interrupted cleanup retains its failures/partial inventory and requires investigation, not a weakened gate or hidden reseal.

## Verification and its limits

Pinned Node 26.13.0/npm 11.20.0; independent offline root/fixture installs in the revised template. `npm run typecheck`, `npm run lint`, and `npm run test:unit` passed (6/6). `test_activation.mjs` uses actual CLI/profile APIs for both subjects without a DB: v1 accepts 120, v2 accepts 80/rejects 81, old v1 resolves with current config v2, unavailable v1 refuses, restoration resolves, saved v1 pin stays unchanged and each admission still throws SESSION_TASK.

The Python custody suite passes 23 tests. It covers complete source/observation/snapshot archiving, no-HEAD Git index/diffs, source changes after capture, separate starter copies, changed baseline refusal, missing/corrupt/changed backups and observations/modes, new unsealed manifests, malformed/foreign ownership, unmanifested or changed inventory, final inventory failure, existing-archive preservation, symlink refusal and rejection of kit backups as cleanup authority. The composed resource-boundary test executes real capture/seal/verify/cleanup control flow with only Docker/SQL intercepted, including four mock DROP statements and final inventory/stop checks. **No actual Docker service, database, provider or SQL deletion occurred.** These are toolkit readiness tests, not live DB cleanup/restore or participant results.

A separate full-template copy check created two synthetic readiness copies with 621 matching starting files, independent index/cache inodes, identical initial index trees, no HEAD/remotes and no participant/measurement. Editing one copy left the other and template unchanged. These disposable author checks are recorded separately from blank participant observations.

Raw commands/results, preservation inventory, source comparisons and recovery receipts are in revision `verification/` and ignored primary `coverage/`. Product DB acceptance was not run: participant admission bodies intentionally remain missing. No fabricated performance, preference or independence result. Toolkit modules stay focused (roughly 55–125 lines each); the longer test file retains the cohesive custody refusal scenarios.

## Handoff

Use revision 2 for future preparation; preserve original kit/review and all archives. Read `START_HERE.md`, `facilitator/SESSION_GUIDE.md`, `facilitator/CUSTODY.md` and `RECOVERY.md`. `verify_kit.py --archive <revision-2-archive>` verifies the kit without extraction or services. Participant selection, familiarity/order/help agreement and actual measurement remain pending. Starting the real participant session is outside this request.

## Recovery and final preservation receipt

Revision-2 archive: `coverage/nodedispatcher-ad1-participant-kit-r2-20261203.tgz`; SHA-256 `ca9982a6c19d8940aa91c6e94db262ba3ece43ccd05fb93e9722db4179ef7bda`. All 965 members were byte/mode-verified before copying to primary coverage; both archive copies match. `coverage/nodedispatcher-ad1-participant-kit-r2-20261203-closeout.json` records the exact checks. All **6027 protected files** and recorded modes matched, including original kit/review, 2919 evidence and every prior archive. The final-template copy check passed for 621 matching input files and both recorded starting indexes; a changed copy was refused while the other/template remained unchanged. No participant/timer/services, real SQL deletion, commit, push, publication or external synchronization.
