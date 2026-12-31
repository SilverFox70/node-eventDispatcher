# Equipment adoption — shared human and agent instructions

This file travels with the complete six-JSON-file starter for the local ED1-r4/AF1-r2 candidate. It is not a published package or execution authority. Both reading paths use the same structured values, validator, public host and assertions.

## Human path: understand the obligation

We owe dispatch of one accepted revision of an equipment request. Policy, stock and capacity checks run independently and join their full saved results. Rejection finishes without dispatch. An ordinary request dispatches automatically. A larger request waits for a reviewer; approval rejoins original context, while decline finishes without dispatch. Provider success is distinct from guarded business confirmation of the current revision.

Policy-v1 automatically accepts up to 2 units; policy-v2 up to 1. Both deny restricted-kit; rejection precedence is policy, stock, capacity. These are registered presets, not arbitrary expressions. The synthetic host saves stock 6 and north capacity 6/south capacity 0 at admission; it does not reserve real inventory.

Read the files below, explain resource identity and rule examples, then follow the installed package's `examples/durable/equipment/adoption/WALKTHROUGH.md`. `REFERENCE.md` and `RECOVERY.md` beside that page explain source and recovery. Review offline alignment before requesting runtime work.

## Agent path: inventory, explain, then act

Read this file and manifest.json. Inventory the six JSON files, versions, registry identity/digest and installed package/schema identity. State the obligation, resource meaning, selected preset, expected outcomes, authorized edit scope and unresolved questions. Explain the same business story as the human path. Never silently choose business identity, adapter, namespace or capability.

Editable adoption scope is six JSON files in a **new copy** and explanatory notes. New meanings needing code/registrations/provider behavior/schemas are missing implementation: stop that work and name its owner. Do not create another loader/scheduler, edit generated metadata or change global agent configuration. No special agent framework is required.

## Edit in dependency order

| File | Meaning and obligations |
| --- | --- |
| identities.json | Workspace/request/provider namespace identifies the same resource across graphs. Host locks the request, checks expectedRevision and increments once. Keep root/effect selectors aligned. Never rename identity/family/namespace to escape a hold. |
| business-rules.json | Select indexed equipment-checks-v1 and exact policy-v1/v2 preset. Supply passing/failing/threshold/precedence examples. Examples do not change implementation; custom policy needs trusted registration/code/tests. |
| provider.json | Indexed adapter, request/result contracts, policy and evidence requirements. policyVersion agrees with rules; timeout equals dispatch.taskTimeoutMs and respects the index ceiling. No URLs, credentials or code here. |
| graph.json | Existing typed GraphSpec, complete roots across joins, explicit accepted/rejected/declined paths and declared effect identity. One external node/delivery, bounded acyclic wiring, no compensation. Drawing a serial path does not establish order. |
| scenarios.json | Version 2 case id differs from registered fixtureId. Exact inputs/decisions/outcome/requests/effects/confirmedRevision, per-request effectOrder and forbiddenEffects. Procedure text never executes. Reviewed-order is policy-v1-only. |
| manifest.json | Version 2/schema nodeflow.adoption.v2, fixed five data references and exact installed generated registry identity/digest. Never copy a design document's illustrative digest. Preserve original id/revision snapshots. |

Rules/identities/provider formats stay version 1; graph is GraphSpec; scenarios/manifest are version 2. Strict UTF-8 JSON, no duplicate/unknown keys, expressions, includes, traversal, symlinks or remote schemas. Limits: 256KiB per JSON, 1MiB structured total. Preserve an original bundle copy before validation: only alignment.md is generated/replaced in the working copy. Instructions and alignment.md are outside semanticBundleDigest; JSON meaning contributes. Whitespace preserves semantic identity, not raw file hashes.

## Validate and review

The installed offline CLI is `cli/main.mjs validate-adoption --directory <canonical absolute bundle>`. Use WALKTHROUGH.md's exact setup/copy commands. Exit0 is structural alignment, exit1 invalid input/reference, exit2 unavailable I/O. Inspect current exit/JSON first: alignment.md left after a failed validation can be stale. Review every issue file/path/code, rule→node→scenario mapping and semanticBundleDigest/descriptorDigest. Offline validation performs no SQL/provider/worker operations.

Trusted build produces registry/descriptor-index.json from fixed registrations/source files. Offline validation does not build it or import an adapter to invent metadata. Missing/stale/inconsistent index is a setup/alignment issue; do not hand-edit it to pass. New code/index generation requires a fresh process. Preserve old profiles, bundle/index/source and service binding for old pins; latest edited files cannot resume old work.

Before runtime handoff, provide bundle/version/digests, structured diff, business meanings/questions, planned assertions, fixture ownership, allowed actions and retention limits. User/facilitator permission must name runtime work/resources. `runtimeAuthorized` records that permission; flipping a flag cannot create it. If ownership/permission is uncertain, stop before database access or service startup.

## Runtime and authorized actions

Use only fresh disposable fixtures and real host/workers/provider as in WALKTHROUGH.md. Synthetic request/principal creation is explicit fixture setup, not authority from JSON. Actor/workspace/capabilities and provider origin/token are trusted server configuration. Public commands cannot choose them. Next uses server-issued sessions and CSRF, not query-string roles.

View/node detail are independently read snapshots: compare saved run/origin/read identity, not current editor topology. Source references identify registered implementation metadata, not arbitrary files. Server-provided targets describe possible actions; authorization/freshness still decide. Review supplies only approve/decline, never replacement request data.

Unknown command acknowledgment: keep exact key/bytes; read saved status or replay exactly, never mint a new key to guess. Possible provider invocation: stop automatic resend, inspect exact saved operation/binding and matching evidence. ABSENT is inconclusive. Lookup does not reconcile; reconciliation does not confirm. Follow RECOVERY.md, without ad hoc SQL updates to receipts/order. VERSION_UNAVAILABLE requires exact code/binding restoration. Deterministic pre-permit invalid input can fail/release never-invoked order; possible invocation stays held. Never delete or rename around a hold.

The walkthrough retains provider-binding.json and runtime-binding.json before admission, including the original origin, journal reference and exact pin/index/bundle relationship. Private credentials stay in session/private/provider-credentials.json (0600, directory0700), outside adoption JSON and public reports. Retain that private file; neither credential rotation nor provider restart is automatic recovery. review-intent.json retains the exact actor reference/target/command before invocation; review-acknowledgment.json is separate. If intent storage fails, no command is sent. The pasted setup block propagates the first failed command without changing global shell options.

The walkthrough also retains `execution-completed-unconfirmed.json` and separate `confirmation-automatic-*`, `confirmation-older-*` and `confirmation-newest-*` before/intent/result/after files. See [the walkthrough's confirmation evidence section](../WALKTHROUGH.md#inspect-execution-and-confirmation-separately) for fields and limits. Intent precedes each confirmation call; failed intent storage prevents it. A returned disposition is saved separately from the later marker read, with independent snapshot identities and explicit unavailable metadata. Failed post-call receipt storage leaves acknowledgment unknown: preserve evidence and stop without automatic retry. Completed execution/provider success does not itself set the application's confirmation marker. These are demonstration artifacts over existing APIs, not native command receipts; old sessions remain missing rather than reconstructed. The [offline evidence formatter](../EVIDENCE.md) can present explicitly selected nonsecret copies without supplying runtime authority.

## Evidence and limits

Use the [offline evidence formatter](../EVIDENCE.md) to present explicitly named nonsecret JSON inputs from approved owned roots. Its text/JSON outputs retain exact source fields and independent snapshots; missing receipts, unknown acknowledgments, stale/mismatched bindings and recorded custody gaps stay explicit. A partial summary is not successful execution, current liveness or permission. Never supply private files/raw logs/dumps or use the formatter to discover, repair or recreate old evidence.

Record tarball/source/lock identity, bundle/index/pins, commands/exits, saved views, diagnosis before authorized recovery, provider requests **and** effects per resource/revision, confirmation marker and forbidden effects. Stop owned workers/services and retain manifests, logs and verified native backups. Cleanup/publication require separate authorization.

Never touch Realberry or reuse 2919, archived kits or earlier participant/verification databases. Historical losses remain 129 reports, 114 raw traces and one separate initial raw hook capture. A new walkthrough recovers none of them and accepts no new preservation baseline. Synthetic copied-command proof is not independent human comprehension, comparative advantage, arbitrary provider honesty or exactly-once delivery.
