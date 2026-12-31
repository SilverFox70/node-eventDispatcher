# Verify, hand off and publish

## Verify isolation before running commands

Apply the canonical [Realberry protection rule](../agent-rules/scope-and-handoff.md#realberry-protection). Perform this preflight using only NodeDispatcher paths, manifests and configuration; do not inspect or contact Realberry to establish safety.

1. Confirm the selected NodeDispatcher checkout, resolved working directory, authorized task and exact command. Read the package script and relevant helpers for writes, child processes and cleanup, rather than assuming a test is read-only.
2. Identify every output, coverage/report directory, temporary root, dependency-install target and cache path. Apply [evidence custody](evidence-custody.md), including ignored primary `coverage/` and `.local-evidence/`; a tracked-only inventory is insufficient. Reserve a new owned location. A command that clears or regenerates fixed report paths must run in an isolated NodeDispatcher copy with separate output/cache paths, preserving the primary checkout's historical evidence. Verify the copy's real paths, Git/package boundaries and dependency links; nesting under the primary repo can silently resolve its packages or Git index. Documentation-only work uses the read-only guidance checker and scoped diff checks; it does not start runtime suites.
3. For runtime checks, verify the exact database URL target, container ID/ownership labels, volumes/mounts, service port and process ownership against the newly owned NodeDispatcher fixture manifest. Check relevant inherited environment settings without printing secrets. Do not inherit another application's credentials, connection targets or services. Shared, default or uncertain targets fail this preflight.
4. Stop or clean up only exact resources recorded as owned by this run, subject to the user's cleanup authorization and backup requirements. Never use broad prune/reset/stop commands, change global machine configuration or restart shared infrastructure. If isolation is uncertain, choose an isolated alternative or stop the affected action and report it.
5. Compare the recorded protected evidence inventory after verification, reporting omitted roots and exclusions as well as mismatches. Keep original hashes and receipts unchanged; retain new results separately. A mismatch is a preservation failure, even if runtime tests pass. An omitted evidence root is unverified, not preserved by inference. Report the verified scope and any unresolved custody issue independently from test success. Do not claim that documentation alone provides an operating-system enforcement boundary.

For example, a documentation link check within NodeDispatcher is within scope. A proposed test using an unowned database, or a Docker-wide prune intended to free space, must stop at preflight; neither authorizes inspecting or changing Realberry.

## Select checks for the delivered phase

Inspect package.json/config and the [development guide](../DEVELOPMENT_GUIDELINES.md). Core build, test, lint and coverage run without PostgreSQL. The packaged Next acceptance, durable integration and native adoption drill use disposable PostgreSQL. Documentation verification uses `node scripts/check-agent-guidance.mjs`. Match each check to the changed boundary and report its actual result.

Use scoped behavioral checks during iteration and applicable full gates before authorized publication. Prove public types from generated declarations, runtime behavior through real compiler/channels/processes, package behavior from isolated tarball install, and server/client behavior from production fixture builds. Reuse outputs only when candidate/dirty scope, ancestry, config/tool/runtime/lock and checked boundary remain applicable. No blanket repeated suite list when nothing changed.

Coverage acceptance follows [verification rules](../agent-rules/verification.md) and actual S01 configuration. Reconcile meaningful conditions and instrumented source denominator separately. Keep evidence for unexecuted files, uncovered regions/exceptions and exact assertions. New failures must be classified, including familiar messages at new sites. A known failure is still failed, not a green gate.

## Human-readability review

Inspect the changed module tree and entry points as a human reader would. Apply [readability rules](../agent-rules/readability-and-structure.md): small cohesive units, clear hierarchy/dependency direction, deliberate shared primitives, plain control flow and JSDoc for non-obvious contracts. Note a justified larger-file exception in the handoff/PR rather than inventing a hard length gate. Preserve assertions/type/behavior evidence when extracting modules; update their owned paths.

## Required receipt

Each receipt records candidate/dirty scope, cwd/command, tool/config/lock identities, condition/test/assertion, expected and actual result/exit, retained output path and source-restoration check if a deliberate bypass was used. Local-only evidence is labeled; do not commit payloads/secrets/log dumps. A quality check that ran and failed is not unavailable. Check retained outputs exist before handoff.

Report independently:

| Dimension | Example states |
| --- | --- |
| Implementation | complete / partial / blocked, with task/diff scope |
| Behavioral proof | verified / partial / blocked / N/A, with assertion pointers |
| Quality gates | passed / failed-known / failed-introduced / failed-unclassified / not-run / unavailable |
| Coverage | passed / evidenced exception / failed / unverified / N/A |
| Publication | not-requested / ready / blocked / published, with actual commits/remote evidence |

## Authorized publication

Use the user's existing scope for commit/push/PR/merge/deploy; don't ask again when authorized. Before mutation, inspect staged files/diff, repository/remote/branch identity, applicability of hooks/gates and user dirty work. Plans/skills/rules changes do not authorize unrelated implementation or global installations. Preserve local .DS_Store/feedback unless specifically included.

Do not bypass hooks, force-push/reset or relax verification to get a publication through. If blocked, report the exact failure and smallest safe remedy; do independent work within scope. After a successful requested merge/push, verify actual default-branch SHA/ancestry before changing index/manifest progress. Branch green is not merged; approved design is not completed code.
