# Adopt one durable obligation — participant onboarding

Use this guide with a **fresh, explicitly assigned consumer workspace**. An obligation is saved work that must survive a process stopping: the shipment change and its exact provider task are saved together, and the shipment is confirmed only after sufficient completion evidence. The supplied application is a local synthetic exercise.

This guide supplements the participant handoff. It does not assign a workspace or authorize services. The completed session trees and sealed kits are historical evidence; prepare a new copy for another run. The consumer fixture is supplied in those copies and is not currently present in this primary checkout. A facilitator must include this guide among permitted readings when preparing a future exercise; older handoffs are unchanged.

## Pick the working path, keep the same proof

A developer may do the integration directly, work with an agent, or supervise a fresh agent. Record which path was used and any assistance. All paths must preserve the same transaction, identity, recovery and confirmation guarantees. A person can demonstrate understanding through discussion and command evidence; an agent must leave explicit status and evidence files so its owner can inspect the work.

For a measured exercise, follow the handoff's reading and edit boundaries. A fresh actor receives its assigned handoff and permitted source/docs, without previous solutions or peer results. Record accidental exposure. Exact model/settings, token use, cost and active time may be unknown. Agent elapsed time does not measure developer effort.

## Check the assignment before starting

The handoff must identify the following. Ask the facilitator for a missing assignment rather than guessing a path or borrowing an older runtime.

| Required input | Meaning |
| --- | --- |
| Subject | Exactly `node-dispatcher` or `plain` |
| Fresh subject workspace | Contains `source`, `artifacts`, its own `npm-cache`, `evidence` and `exchange` |
| Editable production file | Only `source/fixtures/durable-adoption-consumer/src/<subject>/admission.ts` |
| Incoming authority | `exchange/facilitator-message.json`; read its subject, phase and permissions |
| Outgoing status | `exchange/status.json`; participant records actual progress here |
| Evidence directory | Absolute path inside the assigned workspace |
| Runtime configs | Facilitator-provided editor/operator paths; absent until runtime is ready |
| Toolchain and readings | Pinned Node/npm, offline dependencies and explicitly permitted docs/source |

Domain rules, shared worker/provider/ledger code, assertions, lockfiles and package versions remain fixed. The sibling admission stays incomplete. NodeDispatcher admission uses public durable package exports; plain admission uses the supplied application-owned transaction/ledger without NodeDispatcher runtime calls. Neither admission sends to the provider.

## Offline integration and what the checks establish

Use the handoff's pinned Node/npm with command-local PATH. Do not upgrade dependencies or change global configuration. From the assigned `source` directory:

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund --cache ../npm-cache
```

From its `fixtures/durable-adoption-consumer` directory:

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund --cache ../../../npm-cache
npm run typecheck
npm run lint
npm run test:unit
```

| Check | What a pass establishes | What remains unverified |
| --- | --- | --- |
| Offline installation | Locked dependencies are available in this copy | Runtime behavior |
| Typecheck / lint | Type and static checks pass | Transaction correctness |
| `test:unit` | The six supplied domain/unit checks pass | Admission SQL, rollback, concurrency and lost acknowledgments |
| Assigned acceptance | Supplied live PostgreSQL scenarios pass for that subject | Real providers, production readiness or human usability |

After offline checks, save `evidence/OFFLINE_RESULT.md`, actual diff and command exits; report `ready_for_runtime`. A successful build of the other subject's stub is expected and does not mean that integration is implemented.

## Required admission barriers

Keep all three callback stages with these exact names. They let the supplied tests pause or interrupt admission at meaningful boundaries; they are not a substitute for a transaction.

| Stage | Required position |
| --- | --- |
| `admission-entered` | Inside the transaction callback, before staging/inserting the run or changing the shipment |
| `admission-before-commit` | Inside the same callback, after staging, business/catalog work or replay validation; before returning to commit |
| `admission-after-commit` | After the transaction promise has resolved successfully, outside the callback |

The authorized business update and exact saved obligation must commit together or roll back together. A callback failure before commit must not leave partial work. If acknowledgment is lost after commit, retrying the **retained exact intent** must find the original work and avoid another shipment change. Do not generate a new job or packet identity to repair an uncertain result. Preserve workspace/revision guards and exact saved-binding checks on creation and replay.

## Review the actual edit

The starter has an index but no commit or remote. `git status` therefore lists prepared files as added. From assigned `source`, inspect the edit against that prepared index:

```sh
git diff --name-only
git diff -- fixtures/durable-adoption-consumer/src
git diff --check
git ls-files --others --exclude-standard
```

Only the assigned admission file should have a production diff. Check unexpected untracked files as well. `git diff --cached` lists the prepared baseline; it does not isolate participant edits. Keep reports and scripts under the assigned evidence directory, outside source. Do not reset, stash or commit to make the status look cleaner. Retain failed approaches and their real exits.

## Runtime handback: who does what next

The participant reports readiness; the facilitator prepares and authorizes the runtime. `runtimeAuthorized: false` is an intentional handback boundary. It does not mean offline checks failed. The participant must not change the incoming flag itself, start a database/provider, reuse an old config, or poll indefinitely. Return the status to the owner once and wait for a new facilitator message.

The facilitator verifies readiness, creates a newly owned loopback fixture, records container/volume/server ownership and supplies editor/operator config paths plus the absolute evidence path. The user can relay messages between chats. Existing session authorization determines whether setup may proceed; an already authorized facilitator step does not need another routine approval request. Platform sandbox approval remains separate from exercise authorization: preserve any denial/error and follow the platform's approved local-access mechanism.

| Participant state | Facilitator response / next allowed work |
| --- | --- |
| `ready_for_runtime` | Supply `phase: runtime_ready`, matching subject, `runtimeAuthorized: true` and owned config/evidence paths. Participant performs normal update only. |
| `ready_for_case` | Review normal evidence and stopped worker. Prepare the neutral case and send `case_ready_initial_diagnosis_only`. Participant investigates read-only. |
| `initial_diagnosis_recorded` | Review and preserve the initial diagnosis. When the runtime is ready, explicitly authorize recovery, assigned acceptance and activation. |
| `complete` / `blocked` / `stopped` | Review actual results and worker handback. Request freeze, preserve quiescent native data and verify a new archive before the authorized owned-runtime closeout. |

Read the **phase and specific permissions**, not just `runtimeAuthorized`. A live runtime at the diagnosis gate does not authorize recovery or acceptance. Participant-written status is a report, not permission. Reject subject/config mismatches or unexpected non-loopback endpoints. Use editor credentials for admission and operator credentials for worker, inspection, reconciliation and confirmation. Follow the supplied CLI, keeping commands/intents outside source.

After the normal update, retain its exact intent and actual job/run/step/operation/revision observations. Stop the participant-owned worker and report `ready_for_case`. Do not start the acceptance suite ahead of the diagnosis gate.

## Diagnosis, recovery and activation

For the neutral case, save `evidence/INITIAL_DIAGNOSIS.md` before changing operational state or running recovery acceptance. Record observations, unknowns, relevant identities/revisions and a justified next action. Read-only inspection is allowed. A locally uncertain operation does not establish whether the provider effect occurred. Do not infer the injected cause from test names or automatically resend.

After authorization, re-read current target state; observations can become stale. Use the supplied evidence-checking tools. Keep inconclusive, mismatched, stale or refused outcomes visible. Confirm only when supported by completion evidence and the actual current shipment revision. Show unrelated-work progress and protection against an older result overwriting a newer marker through the assigned scenarios and recorded observations.

Run only the assigned suite, from its fixture directory, **after the initial diagnosis and explicit acceptance authorization**. Substitute the handoff's assigned subject and absolute evidence path:

```sh
AD1_EVIDENCE="<absolute-assigned-evidence-directory>" npm run test:acceptance -- --subject <assigned-subject>
```

These are placeholders, not runnable config. The authorized unchanged harness may create case databases/roles; retain every generated manifest/config/log inside the session. Do not run both subjects or fill the sibling stub to obtain a green result. Standalone setup/deletion remains facilitator-owned.

Activation selects the already supplied rule through config: save pending v1 work first, set `rule: 2` for new intents, verify the 80/81-character boundary, preserve old v1 identity/binding, demonstrate unavailable-old-binding refusal in a separate config, then restore availability. V1 remains 120 characters and v2 remains 80. Do not edit rules, registration or assertions. Retain real outcomes and distinguish config activation from implementing a new rule.

## Completion and custody

Record commands, working directories, exits, failures, artifact/diff identities, assistance and remaining limits in `evidence/AGENT_RESULT.md`. Record application worker PID, exact command/config, supervisor session if any, signal and observed exit. A supervisor or npm PID is not automatically the worker PID. Retain observed harness child IDs when available; otherwise report that limit rather than inventing a process census.

Stop only owned workers, report completion and hand over all resource manifests. Provider/database lifecycle and backup verification belong to the facilitator. Once freeze is requested, stop writing source, evidence and status; further writes invalidate the frozen snapshot. Keep closeout receipts outside the frozen tree. Record external user/environment activity separately from owned-runtime actions; preserve original failures plus later explanations.

No commit, push, publication, external ticket update, deletion, second application or further participant run follows automatically from completion. Use the [durable operations runbook](operate-durable-host.md) for host operations outside the bounded exercise, within the user's actual scope.
