# EU1-I02 — compact recovery and custody evidence handoff

Prepared December 16, 2026. **Planning only. No I02 implementation, runtime or fixture provisioning is authorized by this handoff.** A later actual user execution request owns authority; use authorization already supplied in the executor conversation without asking again. This file is an implementation plan, not a participant exercise or a service-access receipt.

Canonical repository path: `/Users/william.brinkert/Desktop/projects/node-eventDispatcher/docs/cursor_plans/EU1-I02-handoff.md`.

Identical executor copy: `/private/tmp/nodedispatcher-eu1-inputs-6_0hb8g4/I02_IMPLEMENTATION_HANDOFF.md`.

## Scope, source and deliverables

Owning scope: [EU1 improvement tickets](equipment-agent-usability-improvements.md), section EU1-I02. Predecessors [I01 execution](EU1-I01-execution.md) and [I03 execution](EU1-I03-execution.md) are verified locally, uncommitted on `codex/eu1-i01-preflight`, HEAD `28a7737e11370a8f53aea59286da95228de6615f`. Their product changes are an uncommitted overlay: HEAD alone omits both helpers and the revised walkthrough. Preserve all current user changes; no reset/stash/commit.

Navigation portability amendment: the three repository links above now use relative targets. Their original machine-specific targets, retained as historical text, were `/Users/william.brinkert/Desktop/projects/node-eventDispatcher/docs/cursor_plans/equipment-agent-usability-improvements.md`, `/Users/william.brinkert/Desktop/projects/node-eventDispatcher/docs/cursor_plans/EU1-I01-execution.md` and `/Users/william.brinkert/Desktop/projects/node-eventDispatcher/docs/cursor_plans/EU1-I03-execution.md`. This changes navigation only; the dated predecessor claims, unavailable temporary evidence references and all loss disclosures remain unchanged.

Read repository AGENTS.md, documentation map, architecture/status and scope/contract/verification/readability rules, then package.json, development guide and verification-isolation procedure. Read the actual shipped equipment README, adoption/WALKTHROUGH.md, REFERENCE.md, RECOVERY.md, walkthrough-preflight.mjs and walkthrough-confirmation.mjs. The latter two modules own the current artifact shapes. Source/installed bytes and exact receipts establish truth; stale planning labels do not supersede actual local journals.

Deliver one bounded **offline read-only formatter** over explicitly supplied equipment evidence, plus shared human/agent usage instructions, compact text/structured equivalents, focused tests and an execution journal. Reuse existing projection meanings. Prefer one small projection/parser with thin text/JSON renderers; avoid a general evidence framework or a second runtime. Record the formatter's input/output/path/error contract before implementation. Example-level offline invocation is the intended surface; no new core/host/browser API, persistence schema, graph semantics or browser UI is implied. A required wider contract change is outside I02.

## Proposed input, ownership and output contract

The executor should settle this formatter-local contract in the implementation journal, using the boundaries below. Routine file/module naming and CLI organization are implementation choices, not another approval gate.

- Accept an explicit inventory of approved canonical input roots and individually named files, each with an artifact role, case/session label and, where relevant, confirmation group automatic/older/newest. Optional expected identity fields can constrain correlations. Use a bounded documented input size/count. No recursive discovery or inferred “latest” attempt.
- Roots must be within the user's approved NodeDispatcher scope and verified as owned from its own records. A path in JSON grants no access. Do not broaden to parent directories, HOME, global temp, another project or an unrelated service. Reject traversal, symlink escape, unsupported/nonregular inputs, invalid role/shape and oversized files before unsafe reads.
- Only explicitly selected nonsecret JSON metadata may be read. Embedded `before`, `intent`, `providerBinding`, `credentialFile`, journal, bundle, source, dump and installation paths are **references only**. Do not open them automatically or expand the inventory. Reject explicit credential/private-file inputs, dump/cluster payloads, executable modules and raw stdout/stderr. Validate provider/fixture metadata without loading adapters, tokens or host modules.
- Build an allowlisted projection; never echo whole JSON objects, captured packets, command payloads, tokens, connection strings, arbitrary error messages or unknown extension fields. Output only required IDs/state/version/digest/reference metadata, sanitized issue codes and fixed explanations. Parse/path failures must not quote secret input fragments.
- Return the same facts/provenance/gaps in compact text and structured output. Each claim carries source file/field and its case/subject, including independent snapshot identity where present. Missing, unavailable, malformed, incompatible, contradictory and not-supplied are distinct from a negative business result.
- Document tool success/error exits separately from business/evidence status. Producing a valid partial summary must not imply successful execution, safe resend, complete custody or authorization. Explicit file-read/parse/refusal errors must be visible to machine callers. Do not silently discard an invalid declared input to obtain success.
- Default output is stdout. Any optional saved output requires a new explicit owned path with exclusive creation, outside existing evidence/input files. It must not overwrite a supplied source, follow an output symlink to an existing file or mutate/correct old records. No automatic report/receipt creation in old sessions.

## Actual I01 preflight formats

Artifacts below are emitted by `adoption/walkthrough-preflight.mjs`; do not infer a different global run-state model.

| Artifact | Actual fields and meaning |
| --- | --- |
| session/preflight-*/started.json | format `nodeflow.equipment-preflight`, version1, stage started, runtimeReached false, limitation. Attempt-local checkpoint only |
| container-check-started.json / volume-check-started.json | stage, runtimeReached false, ownershipChecked false; the check was starting, not evidence it passed |
| result.json | format/version, stage, ok, exit, ownershipChecked, runtimeReached false, limitation; failed results additionally have commandExit (integer/null). exit0 means preflight passed, not final process success |
| runtime-entry.json | stage database-access-starting, runtimeReached string `unknown`, databaseAccessMayHaveStarted true, limitation; written before first DB query |
| runtime-reached.json | stage first-database-query-returned, runtimeReached true; a query returned, not evidence all runtime/confirmation succeeded |
| evidence/runtime-intent.json | manifest, operation, database, preflightAttempt; intention/reference only, not authority, invocation or completion |

Enumerating `preflight-*` is not permitted by default: caller supplies the exact attempts. A passed result retains runtimeReached false forever as its own checkpoint; later entry/reached facts do not rewrite it. Missing started/result/entry/reached is incomplete evidence, not proof of no access or an unused database. Preserve false/true/unknown as distinct values. A failed invocation does not establish previous fixture use or permit a retry.

## Actual I03 execution and confirmation formats

The successful session uses labels automatic, older and newest; all artifact names below are under its `evidence/` directory. Accept missing old-session files explicitly; never synthesize them from successful assertions.

| Artifact | Actual fields and meaning |
| --- | --- |
| execution-completed-unconfirmed.json | source `host.readView`, request, execution, resultPacketId. Actual request includes outcome/reason/domainReadVersion; execution includes job/run/status/origin/readAt/readVersion/lifecycle metadata. Select only summary fields |
| confirmation-<group>-before.json / -after.json | source `host.readView`; request {requestId,currentRevision,admittedRevision,confirmedRevision,domainReadVersion}; execution {runId,status,origin,readAt,readVersion}; unavailableFields. Separate reads, never an atomic transaction pair |
| confirmation-<group>-intent.json | actor {workspaceId,actorId}, scope, target {requestId,runId}, resultPacketId, output {jobId,requestId,businessRevision}, unavailableOutputFields, before reference, limitation. No native commandKey/target revision applies to confirmResult |
| confirmation-<group>-result.json | source `host.confirmResult return`, response {runId,resultPacketId,requestId,revision,disposition}, intent reference. An actual returned response, not a current live marker read |
| confirmation-<group>-failure.json | stage and acknowledgment: not-invoked, unknown or retained; limitation. An intent-storage failure is not-invoked. Result-storage failure is unknown even if a separately supplied later proof observes commitment |

Correlate only the same explicit case/group and actual request/run/resultPacket identities. Response revision corresponds to intent.output.businessRevision; it need not equal the current request revision for an obsolete older result. Before/after execution.readVersion may legitimately stay equal while request.domainReadVersion changes. Do not invent monotonicity or reject independent snapshots merely because execution metadata is unchanged.

The completed/unconfirmed artifact usually concerns request-a; the final saved view concerns request-b. Those are different subjects in the same scenario, not an automatic mismatch. Automatic/older/newest are display labels, not business keys. Validate actual identities and declared relationships before combining evidence.

## Existing view, binding, command and runtime inputs

| Artifact | Projection boundary |
| --- | --- |
| saved-view.json / blocked-view.json | equipment-view format/version; request.*; execution.{jobId,runId,status,origin,readAt,readVersion}; order.{positionId,state,blockedByEarlier,reason}; fulfillment.{operationId,resolutionRevision,state,finalization,resultPacketId,confirmation}. Preserve projection/topology status where available; omit full graph/steps/payloads by default |
| saved-node.json | Independent requestId/admittedRevision/jobId/runId/nodeId/origin/readAt/readVersion; steps have stepId/nodeId/stage/wait/operation/actions. Select exact operation identity/revision/status and descriptive capabilities only; no payload evidence or executable action generation |
| runtime-binding.json | format `nodeflow.equipment-runtime-binding`, version1; descriptorDigest, semanticBundleDigest, pin {format,version,executionDigest,adapterDigest,effectDigest}, providerBinding and bundleDirectory references. Do not substitute current code/bundle for the saved pin |
| provider-binding.json | format/version, origin, journal, credentialFile, installationDirectory, credentialPolicy. Paths are references; no token reads, reachability checks, URL requests or adapter imports. Origin can be displayed only as sanitized nonsecret metadata; reject/redact URL credentials/query secrets |
| review-intent.json | format/version, actor, target and command {kind,nodeId,generation,expectedRevision,commandKey,decision}. Select needed identity/outcome fields; review target revision is distinct from admitted business revision |
| review-acknowledgment.json | commandKey, receipt {commandKey,requestId,runId,state,result}. No new status query or replay. Missing acknowledgment remains unknown unless a separately supplied matching receipt establishes the recorded result |
| runtime-result.json | ok, automaticRevision, orderedRevisions, providerRequests, providerEffects, forbiddenEffectsObserved, checks. Label these as recorded copied-script assertions/counts, not an independent complete trace proof |
| runtime-closeout.json | ownedWorkersStopped, providerStopped, poolClosed, resourcesRetained, errors. Recorded script closeout, not present liveness; project error presence/count, not arbitrary error text |
| fixture.json | format `nodedispatcher-t7-fixture-v1`, exact fixture/session/consumer/container/volume/database/port/endpoint IDs and historical authorization/state. Select metadata/reference fields only; ready/runtimeAuthorized true is an old observation, never permission for this formatter or later execution |

Do not require or ingest raw provider.jsonl for the initial bounded formatter: runtime-result counts are labeled recorded assertions. The caller may cite the journal path as a reference without opening it. Independent request/effect matching and trace completeness are not added in I02. If later scope needs raw journal processing, define a separate explicit redaction/bounds contract first.

Compare common origin/pin/digest fields only for a declared applicable binding relationship. A policy-v2 offline copy is not a replacement for the original runtime bundle. Surface mismatches, stale or separately versioned references; do not “repair” inputs or infer a fresh host/provider.

## Actual native-custody formats: support explicit profiles

I01 and I03 custody files are unversioned and have different key names. Require the declared artifact role/profile; do not guess a new universal database schema from filenames. Preserve missing fields rather than assuming equivalents not actually recorded.

| Source/profile | Actual fields |
| --- | --- |
| I01 evidence/fixture-closeout.json | container, volume, stopped, retained, logicalDumps, clusterFilesVerified, nativeRestoreRehearsal false, deletionsPerformed, allOriginalDatabasesRetained |
| I01 recovery/native/logical-verification.json | Array of {database,file,sha256,pgRestoreListVerified}. It has no pgDumpExit field: do not fabricate exit0 |
| I01 recovery/native/cluster-verification.json | pgBasebackupExit, pgVerifybackupExit, includesTemplate0, containerDirectory, copiedFiles, checksums, nativeRestoreRehearsal false. Summarize count/status; no full checksum inventory dump |
| I03 live-<case>/closeout.json | mode, container, volume, database, session, finishedAt, containerStatus, containerExitCode, containerRetained, volumeRetained, databasesRetained, logicalDumps, clusterCopiedFiles, proofPassed, deletionsPerformed |
| I03 live-<case>/native-logical-verification.json | Array of {database,file,sha256,pgDumpExit,pgRestoreListExit}; exits are recorded, not rerun by summary |
| I03 live-<case>/native-cluster-verification.json | pgBasebackupExit, pgVerifybackupExit, includesTemplate0, containerDirectory, localDirectory, copiedFileCount, sha256AllMatched |

Never open dumps or cluster files, run pg_dump/pg_restore/pg_verifybackup, rehash backup payloads, probe Docker/DB/service state, or turn declared counts into fresh verification. Display recorded command/list/hash/manifest success and original source paths separately from “not reverified now” and “restore rehearsal not evidenced.” Missing restore evidence stays not-evidenced, not proof that a restore never happened. A later timestamp or historical ready flag is not automatic precedence over an explicitly correlated stopped closeout.

## Retained examples, for authorized read-only copies later

These are exact nonsecret metadata sources, not permission to execute in old fixtures. The executor should copy only explicitly selected JSON inputs into a new owned offline test root and retain original hashes/provenance. Never open private credential files or scan native backup directories.

- I01 owning root: `/private/tmp/nodedispatcher-eu1-i01-8fbsa3qh`; source profiles: `runtime-tmp/nd-equipment-guide-6SdAzC/preflight-4Vjnhu/`, that session's `evidence/`, `evidence/fixture-closeout.json`, and `recovery/native/{logical-verification,cluster-verification}.json`.
- I03 normal session: `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-xh5ndb`; use its explicit evidence filenames above. Custody metadata: `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/live-normal/{closeout,native-logical-verification,native-cluster-verification}.json`.
- I03 intent-storage partial session: `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-eQmw4f`; result-storage partial session: `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-g2zgFv`. Their confirmation-automatic-failure.json and retained intents/results show distinct not-invoked/unknown cases. Do not fill missing files from the normal case.
- Original pre-I03 EU1 session: `/private/tmp/nodedispatcher-eu1-inputs-6_0hb8g4/tmp/nd-equipment-guide-298LSf`; use only specifically approved nonsecret copies to demonstrate missing standalone confirmation receipts. Do not rerun or reconstruct them.

The initial preflight and outcome helpers have no universal artifact envelope for every file. Validate the actual role-specific fields; report unknown versions/shapes without loading code or silently accepting raw JSON as trustworthy evidence. This formatter summarizes retained claims; it does not authenticate a provider, authorize an operator or recover historical losses.

## Bounded implementation and proof order after separate execution authorization

1. Record actual authority, current source/dirty overlay and protected file inventories. Preserve I01/I03 and all user changes. Reserve a new NodeDispatcher-owned source/test/output/cache root; no build or coverage commands in the protected primary checkout. Use current candidate bytes, not HEAD-only export. Keep a local execution journal and no external Notion writes under local-only scope.
2. Specify and implement the explicit-input/role/path/size/redaction projection and thin shared text/structured renderers. Add a usable documented example-level invocation in the existing equipment organization; no generic task runner or browser UI. Import no host/provider/SQL modules and generate no executable recovery actions.
3. Use fresh **filesystem fixtures**, with copied selected nonsecret metadata and synthetic malformed/stale/mismatch/secret cases. Prove both successful rendering and refusal/gap behavior before calling the implementation complete. Existing I01/I03 JSON may be read as approved source evidence; their services/DBs remain untouched.
4. Verify complete, missing, truncated/corrupt, unknown-version and role-mismatch inputs; legitimate multi-run cases; digest/identity conflicts; false/unknown versus true; unavailable field lists; unknown acknowledgment despite separate commitment proof; stable execution version with changed domain version; pre-I03 missing receipt files; and both actual custody profiles.
5. Prove canonical path/role validation, symlink/traversal escape refusal, explicit credential input rejection, unknown-field/secret redaction, safe parse-error messages, bounded oversized input handling and no follow-up reads of embedded references. Prove original bytes/modes stay unchanged and output collisions refuse. Test that formatting does not dispatch commands, load a host, spawn services/processes or make network/DB calls.
6. Run focused tests/lint/syntax/docs checks with the unchanged per-file95% coverage gate and assertions for all meaningful reachable changed conditions. A fresh isolated packed install must include the formatter/docs and produce text/structured output from explicit offline copies without PG/Docker configuration. Keep failed setups/results in distinct paths. Reuse valid I01/I03 runtime proof; do not rerun broad core/Next/PostgreSQL acceptance without a changed boundary reason.
7. Record actual source/input/output hashes, observed assertions, exits, coverage, package identity, redaction/path limits and preservation comparisons. Mark I02 verified locally only from actual proof; do not claim merge/publication, new human usability or complete custody. Stop after I02; no participant exercise or other ticket is released.

## Runtime and approval boundary

**No PostgreSQL fixture receipt is needed for the planned I02 work.** Do not wait for runtimeAuthorized, ND_FIXTURE or Docker access to format explicit offline files. Do not provision a container/database, start a provider/worker/host/browser, perform lookup/status/replay/reconcile/confirm, back up/restore or stop an old fixture. This planning request authorizes none of those actions. If a genuine live integration requirement is discovered later, describe the narrow reason and obtain the missing actual user scope first; use a new separately owned fixture with native backup/retained shutdown, never an old evidence DB.

The current request authorizes only this handoff and static documentation verification. Do not start coding, builds, installs, formatter tests or fixture copying from this preparation instruction. A later explicit “execute EU1-I02” request can authorize its bounded reversible implementation/offline proof without repeated routine permission questions. Preserve actual user authority and tool/OS boundaries separately.

## Preservation, losses and handback

Realberry remains wholly outside scope: no repositories/files/databases/containers/services/dependencies/configuration. Never probe it to prove isolation. Preserve2919 evidence, every kit/archive, original EU1/I01/I03 sessions, all failed/successful attempts, native backups and user documents. No cleanup/deletion, global config/permission changes, commits, pushes, package/site publication or external roadmap edits.

Historical losses remain unresolved:129 overwritten reports,114 cleared raw traces,one separate unsealed raw capture,the unavailable original T0 protected-before map,never-recorded original T7 startup metadata and21 T8 database states dropped before native backup. New summaries/receipts/backups recover none of them and do not create an accepted replacement preservation baseline. UX-ACCEPTANCE remains custody-Blocked; PRODUCT-USABILITY remains In progress.

Return the later implementation's journal and concise proof/preservation summary, distinguishing produced presentation, recorded evidence claims, independent offline checks and unknown current service state. No native restore rehearsal or live recovery can be claimed from formatting metadata. This preparation finishes with identical repository/executor handoff copies and no I02 execution.
