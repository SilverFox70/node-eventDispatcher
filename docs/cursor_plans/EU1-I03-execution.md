# EU1-I03 — inspectable confirmation outcomes

December 16, 2026. **Implemented and verified locally; uncommitted.** User authority in this executor conversation: “Proceed with EU1-I03 using I03_IMPLEMENTATION_HANDOFF.md and fresh isolated fixtures. Preserve all evidence, archives and loss disclosures; keep it local, don’t touch Realberry, start I02, commit, push or publish.” Earlier explicit user scope includes fresh isolated fixture provisioning, local synthetic runtime verification, verified native backups and retained shutdown. The preparation handoff is not the source of authority.

Owning scope: [EU1-I03](equipment-agent-usability-improvements.md#eu1-i03--save-inspectable-confirmation-outcomes). Reused `codex/eu1-i01-preflight` at `28a7737e11370a8f53aea59286da95228de6615f`, preserving uncommitted I01 and user documentation. No I02 or participant exercise is started.

## Isolation and preserved inputs

New owned root: `/private/tmp/nodedispatcher-eu1-i03-7F3kkc`. `evidence/primary-before.json` records primary hashes/status and actual authority before edits. `recovery/head-source.tar`, `recovery/current-source.tar` and `evidence/working-overlay.json` preserve HEAD plus current I01 product/document inputs; additional untracked linked user documents are inventoried separately. Tests/builds/coverage/cache/packages/consumer/runtime fixtures are confined to this new root. Original EU1 and I01 fixtures remain evidence, never execution targets. No Docker-wide inventory, pulls, engine restarts, global permissions or deletion.

## Delivered implementation

- [Confirmation evidence helper](../../examples/durable/equipment/adoption/walkthrough-confirmation.mjs) writes exclusive/flushed before/intent/result/after artifacts around one existing host.confirmResult invocation. It selects nonsecret view fields, labels independent snapshots and preserves actual output/business/run identities. It does not add a native command receipt or change host semantics.
- [Walkthrough](../../examples/durable/equipment/adoption/WALKTHROUGH.md) retains the completed/unconfirmed observation and automatic/older/newest confirmation evidence, preserving the existing flow, stale-result guards and 3-request/3-effect assertions.
- Shared instructions, reference and recovery documentation explain returned disposition versus application-marker observations, missing metadata, unknown acknowledgments and old-session gaps. I01's helper/stage/used-session/redaction behavior is preserved.
- [Focused tests](../../test/equipment-walkthrough-confirmation.test.js) exercise exact identities, stale disposition, independent snapshots, missing fields, pre-call storage/read failures, post-call unknown acknowledgment, failed failure-storage, overwrite refusal and no automatic retry.

## Proof checkpoint

The baseline confirmation section successfully called confirmResult but failed a standalone-result assertion (behavioral red, exit1). Initial focused checks passed34/34; a final completed-observation storage gate regression brought the total to35/35:13 I03 and22 I01. Final c8 reports100% statements/branches/functions/lines for both shipped helpers; the unchanged per-file95% gate passed. Scoped lint, copied-script syntax and documentation link/order checks passed. All failed setup checks are retained: initially omitted untracked linked documents in the isolated export; c8's camelCase report-directory option left its report in fresh isolated source/coverage, so the first gate path was unavailable; both copied caches lacked metadata for unlocked consumer resolution. No product behavior was relaxed.

Core/durable builds and packs passed. Consumer manifests/locks are generated from I01's reviewed exact dependency graph, with only actual candidate tarball integrity entries replaced after checking packed versions/dependencies; registry dependency entries remain unchanged. Two failed offline metadata attempts remain in `consumer/` and `consumer-02/`; successful installed consumer is `consumer-03/`. Shipped offline installation/copy/validation passed and created `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-xh5ndb`. No product lock/index or registered runtime code was changed. `installed-candidate-identity.json` proves primary/source/installed shipped file fidelity.

## Fresh runtime and fault proof

Each case used an independent newly owned cached PostgreSQL18 container/volume/empty database, loopback-only dynamic port, reserved custody/fixture intent and exact ownership verification. Each ran the installed shipped JavaScript verbatim once. Existing EU1/I01 fixtures were not reused. `live-proof.mjs` is retained verification orchestration, not another application runtime; only the shipped host/workers/provider execute the graph. Deliberate storage faults reserve an existing evidence target with a retained sentinel to exercise exclusive-write refusal; no provider fault or uncertain-effect resend is introduced.

| Case | Actual observation | Retained proof |
| --- | --- | --- |
| Normal | Walkthrough exit0; completed execution with null marker saved separately; automatic result confirmed revision2; older result obsolete revision2 while current3 and marker still null; newest result confirmed revision3 and marker3 | `live-normal/confirmation-observations.json`; session `nd-equipment-guide-xh5ndb/evidence/confirmation-{automatic,older,newest}-{before,intent,result,after}.json` and `execution-completed-unconfirmed.json` |
| Normal business flow |3 requests/3 effects; request-b effects2→3; exact replay, old-confirmation guard, saved graph/node origin and existing DB marker assertions pass | Session runtime-result/provider journal; `live-normal/walkthrough-exit.json` |
| Intent storage refusal | Expected walkthrough exit1; preserved sentinel unchanged; failure says not-invoked; independent native read shows0 confirmation receipts and null marker. Exactly1 provider request/effect from already completed automatic dispatch | `live-intent-storage/fault-observations.json`; session `nd-equipment-guide-eQmw4f` |
| Result storage refusal | Expected walkthrough exit1 after call; intent retained; failure says unknown; independent native read shows1 committed result receipt and marker2. Exactly1 provider request/effect; no automatic retry | `live-result-storage/fault-observations.json`; session `nd-equipment-guide-g2zgFv` |

The post-call fault's independent proof query can observe the committed state; it does not rewrite the demonstration failure's unknown acknowledgment or resolve an actual uncertain provider invocation. Unit call counters separately establish one invocation/no retry. Both faults preserve partial sessions rather than rerunning them. All three runtime closeouts report owned workers/provider/pool stopped, errors empty. No native confirmation/command/schema/graph behavior changed.

Evidence retains actual runId/resultPacketId/requestId/business revision and returned response. Review command revisions remain separate. Before/after readAt/readVersion/domainReadVersion are independent observations; equal execution readVersion values can legitimately describe an unchanged completed run while domainReadVersion changes after confirmation. No invented atomic observation or unavailable field is substituted. Raw credential contents are never printed or included in reports.

## Native backup and retained shutdown

| Case | Exact retained container | Named volume | Retained session |
| --- | --- | --- | --- |
| Normal | `ad18ee04f9f3d784c06d1d2b33765a1341c9c37abf399964f67465852add2e88` | `nd-t7-079cead5643811543deba372-pg` | `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-xh5ndb` |
| Intent storage | `b6878d53f340c24c3e2f3e9bfc7aa91f55685b1e6719d2af9d422f76a67824ae` | `nd-t7-a7d1194fd019e8bd0e6f4568-pg` | `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-eQmw4f` |
| Result storage | `b12023772d4c529d7fb6df3ee1e10ba1261f2885c4b4edce7e52210ed8f8550c` | `nd-t7-3d02c00aae392c05407a95be-pg` | `/private/tmp/nodedispatcher-eu1-i03-7F3kkc/tmp/nd-equipment-guide-g2zgFv` |

Each server's DB inventory is retained. Nine total custom logical dumps (application/postgres/template1 on each server) passed native pg_dump, SHA256 and pg_restore--list checks. Each full native pg_basebackup includes nonconnectable template0 without changing its connection policy; pg_verifybackup passed. Copied file hashes and counts matched1411/1408/1408 respectively. Each exact container was stopped only after verified backups, then independently inspected as exited/not-running with exit0; exact volume labels/existence and retained mount were checked. No container/volume/database removal or restore rehearsal occurred.

Per-case `native/` directories and `native-logical-verification.json`, `native-cluster-verification.json`, `container-after.json`, `volume-after.json`, `closeout.json` retain the proof. Numbered command receipts and raw stdout/stderr retain every actual exit, readiness wait and exact target. Private provider credential files remain in each session's private directory; only reference paths belong in handoff. Ready fixture flags are historical authorization observations after closeout, not permission to reuse a stopped/used fixture.

## Final boundary

Implementation, scoped behavioral proof, quality/coverage gates and native custody are complete locally. Final primary/preservation comparisons and condition coverage are retained under `evidence/`; only the I03 helper/test, walkthrough/shared/reference/recovery docs and this owning journal/ticket status are authorized changes beyond the preserved I01/user state. No expensive unrelated core/UI/full-PostgreSQL suite was repeated because runtime contracts did not change: scoped fault checks plus actual installed normal/fault execution cover this boundary. No publication requested/performed; no merge claim. I02 remains unstarted. Old sessions retain their missing standalone confirmation artifacts; none were reconstructed.

## Preservation and limits

129 overwritten reports,114 cleared raw traces,one separate unsealed capture,the unavailable original T0 protected-before map,never-recorded original T7 startup metadata and21 T8 DB states dropped before native backup remain unresolved. New receipts/backups neither recover nor waive them; no replacement preservation baseline is accepted. UX-ACCEPTANCE remains custody-Blocked; PRODUCT-USABILITY remains In progress. No live uncertain-effect recovery, human usability, policy-v2 runtime behavior, exactly-once delivery or broad release readiness is claimed. Notion remains unchanged under this local-only request.
