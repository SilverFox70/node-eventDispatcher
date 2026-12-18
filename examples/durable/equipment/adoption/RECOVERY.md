# Equipment recovery and stop guide

Read [shared instructions](starter/INSTRUCTIONS.md), [API reference](REFERENCE.md) and [walkthrough](WALKTHROUGH.md). These steps describe supported actions; they do not authorize recovery, a resend, cleanup or changes to another application. Realberry and historical2919/participant fixtures are never recovery targets.

## Preserve before deciding

The [offline evidence formatter](EVIDENCE.md) can present explicitly supplied retained metadata with source references and gaps. It makes no live reads or recovery decisions. Unknown acknowledgment stays unknown; ready/runtimeAuthorized and stopped/backup flags remain recorded historical claims. Formatting does not supply lookup/reconciliation/confirmation authority, verify a dump or establish current service state. Never supply private credentials, raw provider journals or backup payloads.

Stop starting workers for the affected run; stop/await those you own. Keep bundle/index/source/profile/service binding, exact command bytes/key, saved view/node reads and provider journal. Write an initial diagnosis **before** recovery, with resource/run/operation identity, local uncertainty, authoritative provider evidence and the proposed next action. Do not expose tokens/credentials in reports. Distinguish provider requests from effects and provider success from domain confirmation.

For new walkthroughs, provider-binding.json is the nonsecret startup receipt (original origin, journal and private credential-file reference); runtime-binding.json records the exact pin, descriptorDigest and semanticBundleDigest before admission. Retain session/private/provider-credentials.json privately with mode0600 inside its0700 directory. Never publish or print the token. Reopen a host from those retained inputs and compare its pin/index/bundle identity before resolving saved work. Reconstructing an in-memory host does not restart the provider or authorize a send. The provider service selects a new dynamic port on startup: starting it again is not restoration of the old origin. Do not guess an endpoint, change the binding or rotate credentials to bypass an unavailable old service.

review-intent.json is the pre-write client journal: actor reference, exact target and command/key. Read it after a lost acknowledgment and use commandStatus first; if an exact replay is already authorized, use that same actor/target/command. Keep any recovered receipt as another new immutable artifact; do not overwrite intent or infer success from a missing acknowledgment. review-acknowledgment.json is the immediate reply; review-command.json is only a later success summary. Failed intent persistence must prevent the host command, not fall through into recovery guessing.

Confirmation has separate demonstration evidence: `confirmation-<automatic|older|newest>-intent.json` precedes the existing confirmResult invocation; `-result.json` saves its actual returned disposition, and `-before.json`/`-after.json` retain independent marker snapshots. See [the walkthrough](WALKTHROUGH.md#inspect-execution-and-confirmation-separately). These are not host.command receipts: do not query commandStatus with an invented confirmation key. Missing result after a possible call is unknown acknowledgment, not permission to confirm again. A retained result with missing after-read still lacks that later marker observation. Preserve intent/result/failure and exact output/run/binding; separately authorize any subsequent investigation or confirmation. No automatic retry, changed binding or reconstruction of old sessions.

Original T7 sessions created before this correction lack the startup binding receipt; preserve them as-is and disclose that missing metadata. This correction does not retroactively recreate it. New binding/intent proofs use new fixtures, never those evidence databases.

| Observation | Supported response / forbidden shortcut |
| --- | --- |
| Command reply missing or browser reload | Read `host.commandStatus(actor,target,key)`, then if needed replay **exact** original command with same actor/key. Pending remains unknown; terminal receipt is immutable. A new key or changed decision is not a retry. |
| VERSION_UNAVAILABLE | Restore exact installed source/index, saved bundle/profile and original service binding in an authorized host. Do not resume with latest rules, regenerate a replacement pin or edit retained data. |
| Earlier open resource position | Inspect older run/order/operation and its saved binding. Legitimate review/terminal/reconciliation protocols determine release. Do not rename resource/namespace/family, advance revision or delete the position. |
| Provider possibly invoked, local uncertain | No automatic resend. Read exact saved operation identity and matching provider evidence; ABSENT, timeout and unavailable evidence are inconclusive. Read-only lookup and state-changing reconciliation require their respective authorization. |
| Deterministic invalid effect before any permit | Inspect retained failed-before-permit outcome. Native runtime releases never-invoked order without output; this is not business rejection or resend permission. Missing pin/transient store faults have different recovery paths. |
| Terminal but unresolved operation | It can hold later work. Native reconciliation may settle evidence without producing postterminal output. Never clear a hold manually. |
| Saved fulfilled output, no business marker | Separately authorized confirmResult must validate exact output and current revision. A stale output becomes obsolete, never advances a newer marker. |
| Stale/foreign/not-authorized target | Refuse; do not guess a generation/revision or broaden principal capabilities. Refresh saved view, check identity, obtain any missing authority. |

## Exact operation protocol

1. Read a fresh authorized view/node detail for the saved request/run. Record its origin and independent readAt/readVersion. Get the exact lookup/reconcile target (stepId, operationId, expectedRevision), not a current editor node or another run's operation.
2. For **lookup**, send `{kind:'lookup',commandKey,stepId,operationId,expectedRevision}` through `host.command`. The host fetches exact evidence outside SQL and commits EVIDENCE_OBSERVED plus an observation reference. It does not resolve the operation.
3. After diagnosis and explicit **reconciliation** authorization, use the same target fields with kind reconcile and a distinct key for this distinct action. The host prefetches evidence again, then runs one transaction-bound native mutation with an atomic host receipt. It can return RECONCILED, MISMATCH, INCONCLUSIVE or a retained refusal. Do not use a client-supplied success boolean or evidence payload.
4. Preserve returned receipts; a dropped acknowledgment uses commandStatus/exact replay. Accepted native evidence wins over a later changed prefetch for that same command. A replay is not another dispatch.
5. Only if separately authorized, run remaining workers to expose the immutable result and call confirmResult. Verify actual provider request/effect counts remain unchanged during evidence recovery. Reconciliation alone is not confirmation and does not grant permission to start unrelated work.

Review and cancel follow the same retained-command protocol. Review sends only the decision against the exact saved wait generation/revision. Cancel sends the saved lifecycleRevision; possible external invocation can remain held. Native callbacks allow one awaited mutator, with no parallel native SQL/second mutator; ordinary callers use host methods instead of composing their own transaction algorithm.

## Finish without deleting history

Await owned worker stops and host.close; stop the exact separately owned provider, and close fixture pools. Before stopping a newly provisioned database server, capture a new native pg_dump, verify SHA256 and pg_restore --list, and retain fixture manifests/labels/volume/database/dump receipts. Stop only the exact owned container after verified backups. Stopped does not mean deleted. Failed backups stop the affected shutdown/cleanup path for investigation, not permission to erase the database. No prune/reset/global Docker operation is allowed.

The old schema12 T0 CLI has its own explicit manifest, snapshot/restore/stop protocol and refuses current schema13 migration. It is not a restart/cleanup tool for this walkthrough. Do not borrow an old fixture or point it at this application to work around a missing setup step. The facilitator supplies a newly owned runtime fixture as documented in WALKTHROUGH.md.

Historical losses remain 129 reports, 114 raw traces and one separate initial raw hook capture; the original T0 preservation map is unavailable. Preserve remaining evidence and all archives. This guide neither recovers nor accepts those losses. Full recovery/restore and fault campaigns belong to separately authorized T8, not the bounded T7 happy-path/order walkthrough.
