# Read retained equipment evidence offline

Humans and agents use the same explicit inventory and formatter. Start from the [shared instructions](starter/INSTRUCTIONS.md); [recovery](RECOVERY.md) owns the meaning of uncertainty and any later authorized actions. This formatter reads metadata and prints recorded claims. It does not inspect live state, authorize an operator or decide that a resend is safe.

From an installed package, run:

```sh
node "$ND_PACKAGE/cli/summarize-evidence.mjs" --root /approved/canonical/owned-root /approved/canonical/owned-root/inputs.json
node "$ND_PACKAGE/cli/summarize-evidence.mjs" --root /approved/canonical/owned-root /approved/canonical/owned-root/inputs.json --json
```

The paths above are placeholders: supply your actual approved canonical paths. Verify ownership from your own custody records first. Command-line `--root` may repeat for up to eight explicitly approved roots. An inventory cannot grant path access or add roots. No PostgreSQL/Docker configuration, fixture runtime permission, host or provider is needed. Do not start services to fill evidence gaps.

## Explicit inventory

Create a new inventory in your owned offline working directory. Do not alter an old session to create one. Name each selected nonsecret JSON file individually; no directories, recursive discovery or “latest attempt” selection. For example:

```json
{
  "format": "nodeflow.equipment-evidence-inputs",
  "version": 1,
  "inputs": [
    {
      "id": "run-assertions",
      "role": "runtime-result",
      "case": "session-a",
      "subject": "walkthrough",
      "file": "/approved/canonical/owned-root/runtime-result.json"
    },
    {
      "id": "old-result-not-supplied",
      "role": "confirmation-result",
      "case": "old-session",
      "subject": "request-a",
      "group": "automatic",
      "file": null
    }
  ],
  "links": []
}
```

IDs/case/subject/group are bounded display labels, not business identities. `file:null` explicitly means not-supplied; a named missing file is an I/O error, not a negative business outcome. Do not reconstruct old confirmation receipts from successful script assertions. `expected` may constrain known scalar projection fields, for example `{"execution.runId":"exact-run-id","execution.readVersion":"expected-read-version"}` on a view. Expectations do not add selectors or discover other files; a mismatch is visible, with an explicit expected-version mismatch labeled stale. Timestamps alone never select a preferred snapshot.

Each artifact reports its declared case/subject/group, source file, role, selected facts and issues. Each fact's `field` names its original source field; the enclosing artifact supplies its source/case/subject/group. Arrays use explicit indices. Independent execution `readAt`/`readVersion` and request `domainReadVersion` stay separate. Counts and authorization-text presence are marked as derived representations, not quoted raw arrays or a permission grant. Known null markers, false, true, unknown, unavailable, not-applicable and redacted remain distinct.

Text prints the source file once per artifact; every following `#field` line inherits that exact file and case/subject/group. JSON uses the same enclosing provenance, so compact presentation does not invent a merged snapshot or lose field-level attribution.

## Supported roles and provenance

| Roles | Selected meaning and limits |
| --- | --- |
| preflight-started, preflight-check, preflight-result, preflight-entry, preflight-reached | Exact I01 stage/checkpoint fields. A passed result's runtimeReached:false remains that checkpoint; an entry's unknown means access may have started; reached:true only records a returned query. Missing files do not prove an unused database or retry authority |
| runtime-intent | Database/manifest/preflight references only; not invocation or completion |
| execution-observation | I03 completed/unconfirmed request/execution snapshot plus actual resultPacketId |
| confirmation-before, confirmation-intent, confirmation-result, confirmation-after, confirmation-failure | Exact I03 observations, output/business/run identity, returned disposition and acknowledgment state. No native command key or command target revision is invented |
| view, blocked-view | Request/run/read/origin, order, fulfillment, projection/topology status. Full graph, raw steps and captured payloads omitted |
| node | Independent node/run/read identity and selected step/wait/operation IDs/revisions/state. Action kinds are descriptive capabilities only; payloads and executable actions omitted |
| runtime-binding, provider-binding | Saved digests/pin and service/reference metadata. Embedded bundle/index/source/journal/credential paths are never followed. URL credentials/query/fragment/path secrets are redacted |
| review-intent, review-acknowledgment | Recorded actor/target/key/generation/decision and receipt outcome. Review target revision is separate from business or operation revision; no live status/replay |
| runtime-result | Recorded copied-script counts/assertions; requests and effects remain separate. This is not independent trace completeness proof; raw provider.jsonl is not accepted |
| runtime-closeout | Recorded worker/provider/pool stops, resourcesRetained and error count. Error text omitted; no current liveness conclusion |
| fixture | Historical ownership/reference/ready/runtimeAuthorized fields; authorization prose omitted. Nothing in it authorizes this formatter or future runtime |
| custody-i01, logical-i01, cluster-i01 | Original I01 custody fields. No pgDumpExit is fabricated where only pgRestoreListVerified was recorded |
| custody-i03, logical-i03, cluster-i03 | I03 custody/dump/cluster metadata. Native exits/hash/count claims are recorded, never rerun. Missing restore evidence stays not-evidenced; it is not proof no restore ever occurred |

Roles are explicit profiles, not guesses from filenames. Unknown versions, incompatible envelopes, malformed selected values and unknown roles are visible refusals. Unknown extension fields are omitted, never rendered. A declared input error cannot be silently discarded to obtain tool success.

A refused review receipt retains its recorded state/code and null reference ID; refusal is a business outcome, not malformed evidence. Operation resolution revisions in views and nodes can start at zero. Business and wait revisions remain positive. When a confirmation observation marks an entire origin unavailable, its selected descendant fields remain unavailable too, with null values and explicit gap issues. This differs from an optional null object without an unavailable marker, whose descendants are not-applicable.

## Declare relationships, preserve independent facts

Optional `links` contain `{"kind":"confirmation","inputs":["before-id","intent-id","result-id","after-id"]}`. Confirmation members must share case/group and have distinct confirmation roles, optionally including an execution-observation; actual request/run/job/resultPacket and business revision are checked. Older result revision2 can legitimately differ from current request revision3 and return obsolete. Stable execution readVersion with changed domainReadVersion is valid. A failure's unknown acknowledgment remains unknown even beside separate later commitment evidence. Equal explicit domain snapshot identities with different marker values are contradictory, not silently merged.

`binding` links compare common pin/profile versions, origin IDs and digests for an explicitly applicable runtime-binding with view/blocked-view/node or another runtime-binding. `review` links pair intent and acknowledgment identities. `custody` links compare declared fixture/custody container/volume IDs. All relationships require one case. Different subjects in a case are not automatically mismatched or joined; the usual automatic completed snapshot and final reviewed view are different runs. No link repairs a digest, substitutes a policy-v2 bundle, synthesizes missing receipts or rewrites a historical ready flag after a recorded stop.

## Bounds, errors and output

Limits are 128 inputs, 64 links (2–16 members each), 512KiB per artifact, 64KiB inventory, 8MiB total input bytes, JSON depth128 and selected per-record arrays512. Inputs must be canonical regular JSON files inside explicit canonical roots. Traversal, symlinks (including within a root), private/credential/token/secret paths, executable/raw-output/provider-journal inputs and dump/cluster payloads are refused. Private credential references inside public metadata can be displayed but never opened. Duplicate JSON keys, corrupt JSON, invalid UTF-8 and excessive depth are refused without quoting input fragments. Roots must be quiescent and caller-owned; these checks are not an operating-system sandbox against a hostile concurrent filesystem mutation, authenticity proof or general secret detector.

Use canonical native path separators. Windows metadata inputs require local drive-qualified paths; UNC/network and device paths, alternate data streams, reserved device names and trailing-dot/space aliases are refused. Drive roots, home directories and global temporary roots cannot be approved as input roots. Private and cluster components remain forbidden on Windows; only the leading POSIX `/private` namespace prefix is exempt from the private-component rule.

Receipt writers request exclusive creation with mode0600 and preflight directories request mode0700. POSIX checks verify those actual permission bits. Windows mode bits do not establish owner-only ACLs: the caller must supply an independently secured private directory. Portable offline checks verify the requested flags/modes, collision refusal and retention failures; they do not verify Windows ACL enforcement or authorize a runtime walkthrough.

Text and JSON render the same selected claims, provenance, gaps and fixed issue codes. An issue uses the input ID and known field/code, never an arbitrary parser/OS exception. Refused or unreadable paths are not echoed. Exit0 means the declared inputs were processed; valid partial/mismatched/unknown business evidence may still yield exit0. Exit1 means an inventory, path, parse, role or shape refusal; exit2 means unavailable I/O. Structured `exit` matches process exit. Evidence status is recorded-claims-only or partial, never a declaration of complete custody, authority or current service state.

The verification header always labels currentServiceState and backupPayloads as not-reverified-now. Restore rehearsal is not-evidenced unless a supported input explicitly records a rehearsal flag; then it is recorded-claims-present, with each actual true/false flag still attached to its own source/case. This does not infer a restore from successful dump/list/hash/manifest checks or combine different cases into a universal restore claim.

Output is stdout only. There is no `--output` option or automatic artifact creation. Retain stdout in a new exclusively created owned destination using your own custody procedure; do not redirect over inputs or old reports. Merely formatting cannot verify a dump, restore a database, refresh a view, reconcile an operation, confirm a result or restart a provider. Keep every original receipt, backup, failed attempt and loss disclosure unchanged.
