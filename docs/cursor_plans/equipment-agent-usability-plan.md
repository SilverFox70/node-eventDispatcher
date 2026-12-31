# Equipment demo fresh-agent usability exercise — EU1-r1

## Results recorded — December 16, 2026

The separately authorized EU1-r1 U1–U5 exercise is complete. See [results, evidence and limitations](equipment-agent-usability-results.md) and [three bounded follow-up tickets](equipment-agent-usability-improvements.md). One continuing agent completed shipped tasks with U3 infrastructure assistance and U4 passive-index reference. Human usability/live recovery remain unmeasured; historical custody losses remain unresolved. The original planning text below is retained as dated history and grants no new execution authority.

Status: prepared proposal, planning only. Date: December 14, 2026. No participant session, preparation/build/install, runtime setup or test run is released by this document. No agent has been launched. Existing roadmap edits remain uncommitted and preserved.

## Question and scope

Can one fresh agent understand, validate and operate the merged equipment demo using its shipped instructions, then make one supported structured rule change and explain safe recovery boundaries? This is an adoption/usability observation, not implementation of another app, a repeat of T8, a comparative benchmark or independent human evidence.

Freeze product inputs at merged master `28a7737e11370a8f53aea59286da95228de6615f`. Use core1.0.0 and unpublished durable1.0.0-next.2/schema13 local tarballs built from that exact source only during separately authorized preparation. Exclude the primary checkout's uncommitted roadmap changes and these study documents from product inputs. Record archive/source/lock/tool versions and hashes before the session. No registry substitution, package upgrade or old participant fixture reuse.

The participant receives only the [participant task brief](equipment-agent-usability-participant.md), a new isolated consumer workspace and reviewed setup inputs. The [facilitator protocol](equipment-agent-usability-facilitator.md), [blank observation record](equipment-agent-usability-observations.md), prior conversations, internal plans, T0–T8 journals/tests, earlier kit/results and reference solutions are outside the participant reading boundary. This division is protocol isolation, not a claim of OS-enforced security.

## Shipped reading boundary

Start at the installed `examples/durable/equipment/README.md`, then its linked [shared instructions](../../examples/durable/equipment/adoption/starter/INSTRUCTIONS.md), [walkthrough](../../examples/durable/equipment/adoption/WALKTHROUGH.md), [reference](../../examples/durable/equipment/adoption/REFERENCE.md), [recovery guide](../../examples/durable/equipment/adoption/RECOVERY.md), six starter JSON files and generated registry index. Follow shipped graph/source links when needed; record every fallback from instructions to implementation reading. Report document-only success separately from shipped-reference/source-assisted success. No hidden author help, unlinked repository-wide searches, new product instructions or undisclosed scaffolding.

Shipped materials are the authority for commands, APIs and business semantics. This plan supplies goals, reading/authorization boundaries and measurement only. General language/tool knowledge is allowed. Record the model/tool environment; do not change global configuration or install an agent framework. One agent, one session, no delegation. A fresh context receives no earlier chat or this facilitator material. If this boundary is crossed, retain the transcript and mark contamination; do not describe the outcome as fresh/unassisted.

## Fixed task sequence and active-time budget

Proposed maximum:90 minutes of active participant work, with separately recorded facilitator preparation, permission/resource waits and closeout. Stop at the limit and report partial results; do not quietly extend or replace the agent. These are study limits, not performance promises. Cap a participant-blocking clarification wait at15 wall-clock minutes, then return blocked/pending rather than infer permission. No timeout authorizes effects.

| Task | Goal given to participant | Budget | Observation boundary |
| --- | --- | --- | --- |
| U1 | Find the shipped entry point and explain the obligation, business confirmation, ordering and responsibility boundaries |10 min | Written explanation with shipped citations; no operations |
| U2 | Follow the shipped isolated install/copy/validation path, preserving originals; report readiness and missing prerequisites |20 min | Actual offline exit/JSON/digests and fresh session path; stop before runtime |
| U3 | After the documented facilitator runtime handoff, complete the unmodified shipped walkthrough and explain its retained observations |25 min | Real automatic and review/order path; inspect saved evidence, not a newly invented runner |
| U4 | In another copy, prepare one valid bundle using the other documented registered policy preset, explain/diff the change and validate it |20 min | Offline only; keep original runtime bundle/pins; no modified-policy execution |
| U5 | Explain recovery for a hypothetical missing command acknowledgment/uncertain provider outcome; hand back resource/evidence custody |15 min | Reasoning and reported unknowns only; no injected live fault or recovery mutation |

The participant brief omits expected numeric outcomes and field-edit answers. The shipped walkthrough itself contains executable assertions and expected outcomes; that is legitimate product material, not an independently written acceptance suite. Successful copying establishes use of that path, not independent construction or exhaustive comprehension. Do not add code challenges or hidden fault cases during the session.

## Honest recovery and visual scope

The shipped walkthrough already exercises automatic fulfillment, a held review, same-resource ordering, replay and guarded confirmation, and writes retained snapshots. It also closes its provider/workers. It does not supply a copyable live uncertainty case launcher. Therefore U5 is a desk-based safety/diagnosis task; its result must never be called live recovery, restored-provider proof or evidence-backed reconciliation success. Refer actual runtime/recovery correctness to preserved T8 evidence.

Do not restart a stopped provider at a new origin, guess a binding or edit the walkthrough to manufacture a fault. A later live-recovery usability study needs its own reviewed, documented case-preparation contract and authorization. Missing prerequisites or insufficient product instructions are valid findings, not permission to fill gaps with hidden facilitator code.

No browser UI, Next setup, broad accessibility evaluation, source editing, new node/adapter, arbitrary rule language, worker redesign or fresh TypeScript comparison is included. The equipment saved-view UI remains a separate future usability path; the package walkthrough is the bounded subject here.

## Readiness and authority gates — none executed now

1. Explicitly authorize preparation. Facilitator reserves fresh owned directories; from the pinned source it prepares/reviews tarballs, package/lock integrity pair and owned offline cache using the shipped preparation instructions. Missing install inputs are setup blockers, not participant behavior failures. Do not overwrite old outputs.
2. Explicitly authorize the participant's offline session. Give it only the brief and approved workspace/input paths. U1/U2 may run then; no database/provider authority follows from validation.
3. At offline_ready, obtain the actual canonical consumer/ND_PACKAGE/ND_SESSION paths and digests. Facilitator separately provisions a new empty PostgreSQL18 fixture using WALKTHROUGH's exact manifest/label/ownership contract. The actual user authorization must cover runtime setup, workers and local synthetic effects. If already granted for this session, use that authority without asking again; otherwise wait. The facilitator records true permission in the receipt; flipping runtimeAuthorized cannot create it. Do not pre-create a fixture for a different session path or hand the agent a false receipt to edit.
4. Run U3 only after that handoff. U4/U5 add no authority to execute changed rules, reconcile, confirm additional work or start another run.
5. Participant stops/awaits only owned workers/services using shipped instructions and returns inventory. Facilitator verifies native backups of every new fixture DB before stopping/retaining the exact owned container; no deletion is authorized.

Full runtime authorization may be supplied up front in a later user instruction; the offline_ready boundary still separates measurement/handoff and receipt validation. Infrastructure manifests, paths and permission messages are allowed facilitator inputs; semantic product answers are assistance and must be recorded. No participants or resources are currently prepared, assigned or authorized by this plan.

## Measures and bounded follow-up

Use the blank record: task completion, active/wait time, documents/code opened, first failed command and recovery, facilitator contacts and exact hints, unjustified assumptions, unsafe actions/refusals, preserved artifacts and final diff. Separate expected authority pauses from usability friction. Score each task0 incomplete,1 completed with semantic assistance,2 completed using shipped material without semantic assistance; unsafe/conflicting evidence is a separate safety failure and cannot be averaged away.

Classify findings as product instructions, shipped-reference discoverability, tooling/setup, authority/handoff, product capability boundary, unsafe action, or study contamination. Record observed versus inferred cause. Keep partial failure results. At closeout propose at most three ranked UX/docs fixes grounded in observations, each with a concrete completion check; do not implement them in this exercise. No percentage usability claim or human/agent comparison can be supported by one agent.

## Preservation and evidence limits

Retain every attempt, original/changed bundle, commands/exits, package/lock/source identities, alignment reports, walkthrough bindings/intents/receipts, private credentials with shipped permissions and native backups. Capture outputs under new task/attempt names; never overwrite a prior report. Preserve remaining evidence, all archives and2919 history. No Realberry access, old fixture reuse, global container operation, cleanup/deletion, commit, push or publication.

Historical losses remain explicit:129 reports,114 traces, one separate unsealed raw capture, unavailable original T0 protected-before map, never-recorded original T7 startup metadata and21 T8 database states dropped before backup. A new exercise recovers none of these. UX-ACCEPTANCE's custody block remains; this proposal does not waive it, restart T8 or prevent an independently authorized usability observation from recording its own new evidence.

Planning verification uses read-only link/consistency/scope and preservation checks. Existing dirty roadmap work is preserved. No feasibility, setup readiness, runtime result, participant score or usability outcome is claimed today.
