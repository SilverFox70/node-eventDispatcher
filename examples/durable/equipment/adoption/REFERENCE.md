# Equipment source and API reference

Read [shared instructions](starter/INSTRUCTIONS.md) for the six-file meanings, policies, limits and authority. [Walkthrough](WALKTHROUGH.md) is the command owner; [recovery](RECOVERY.md) owns the response to uncertainty. AF1-r2/AI1-r2 in repository planning docs remain historical design revisions; these packaged pages describe the implemented local candidate.

## Find the implementation

| Concern | Existing owner |
| --- | --- |
| File/JSON/schema/preset/path validation and alignment report | [adoption/loader.mjs](loader.mjs), [documents.mjs](documents.mjs), [files.mjs](files.mjs), [index-schema.mjs](index-schema.mjs) |
| Offline command and exit mapping | [cli/main.mjs](../cli/main.mjs) |
| Trusted registrations, passive index and source identity | [registry/definition.mjs](../registry/definition.mjs), [build-index.mjs](../registry/build-index.mjs), [descriptor-index.json](../registry/descriptor-index.json), [installation.mjs](../registry/installation.mjs) |
| Policy/stock/capacity, roots, joins and route semantics | [graph/nodes.mjs](../graph/nodes.mjs), [runtime.mjs](../graph/runtime.mjs), [node map](../graph/README.md), [actual GraphSpec](starter/graph.json) |
| Atomic admission/revision and saved definition | [host/admission.mjs](../host/admission.mjs), [saved-definition.mjs](../host/saved-definition.mjs) |
| Saved view/node identity and independent snapshots | [host/projection.mjs](../host/projection.mjs), [view-facts.mjs](../host/view-facts.mjs) |
| Strict action shapes, authorization, pending/terminal receipts | [host/command-contract.mjs](../host/command-contract.mjs), [commands.mjs](../host/commands.mjs), [access.mjs](../host/access.mjs) |
| Provider payload/evidence, HTTP redirect refusal | [provider/adapter.mjs](../provider/adapter.mjs), [local fixture service](../provider/service.mjs) |
| Separate guarded confirmation | [host/confirmation.mjs](../host/confirmation.mjs) |
| Walkthrough-only confirmation observations/intent/returned outcomes | [walkthrough-confirmation.mjs](walkthrough-confirmation.mjs); [artifact meanings](WALKTHROUGH.md#inspect-execution-and-confirmation-separately) |
| Offline retained metadata presentation | [usage/input/output contract](EVIDENCE.md), [CLI](../cli/summarize-evidence.mjs), [role selection lists](evidence/roles.mjs) |
| Native schema12 fixture lifecycle only | [environment/README.md](../environment/README.md) — not a schema13 application launcher |

`identities.json` feeds the reusable durable ordering declaration: namespace/family/resource/revision selectors are validated and pinned, and native admission derives positions before any external claim/permit. Once registered, matching-resource revisions cannot bypass an earlier open position by changing graph layout. FIFO wiring alone is only per connection. Business resource correctness, authentic provider evidence, runtime authorization and adapter implementation remain separate obligations. No per-application ordering scheduler belongs in these files.

## Public example host

Import `openHost` and `installEquipment` from the installed example's `host/index.mjs`. Install only into a newly owned disposable database; it migrates durable to schema13 and installs equipment tables. It does not seed requests or grant principals. `openHost({connectionString,bundle,service:{origin,token}})` resolves a validated bundle against exact installed registrations and service binding; it does not migrate or start workers. The synthetic HTTP adapter is loopback-only. A real provider requires trusted adapter/contract registration and proof; it cannot be enabled with a URL in provider.json.

| Call | Input / result / effect |
| --- | --- |
| host.admit(actor, command) | Command jobId/requestId/expectedRevision/sku/units/zone only. Same workspace/job plus same bytes replays saved response; differing input conflicts. Actor is trusted workspaceId/actorId/capabilities. |
| host.start({workspaceId,runId}) | Initializes steps and starts pure/external workers for an exact saved profile; returns `{stop}`. Explicit runtime authority is required. Always stop/await owned workers. |
| host.readView(actor, {requestId,runId}, {after?,limit?}) | Saved equipment-view: request marker/outcome, execution origin/read identity, topology status, paginated steps/actions, order/fulfillment. Missing exact code is unavailable, never substituted current topology. |
| host.readNode(actor, target, nodeId) | Separate node-view readAt/readVersion and full run/origin identity. Payload capability controls evidence. A page readVersion does not label this independent snapshot. |
| host.command(actor, target, command) | Strict review/cancel/lookup/reconcile command; reserves pending identity, then commits one native action and terminal host receipt atomically. Provider evidence is prefetched outside that SQL transaction. |
| host.commandStatus(actor, target, commandKey) | Reads only the caller's authorized retained command receipt. Unknown key is NOT_FOUND, not proof no provider invocation occurred. |
| host.confirmResult(actor, scope, resultPacketId) | Checks immutable output/binding/provider acceptance and current revision; confirmed/rejected/declined/obsolete are distinct. No provider send. |
| host.close() | Stops owned workers and closes its store; does not delete database/provider evidence. Stop the separately owned provider/pool too. |

`cli/runtime.mjs` consumes a **private trusted config** `{connectionString,bundle,service,principal}`. Its invocation is `node <installed-example>/cli/runtime.mjs <admit|confirm|view|node|command|status> <absolute-config.json> '<JSON>'`. Top-level JSON wrappers are: admit = admission command; confirm = `{scope,resultPacketId}`; view = `{target,options?}`; node = `{target,nodeId}`; command = `{target,command}`; status = `{target,commandKey}`. It opens/closes a host per invocation; it cannot provision fixtures or run workers and does not retain older activated profiles between processes. Use a long-lived host retaining exact bindings for old/new policy journeys. Do not put secrets in command arguments or adoption files.

## View versus action

A step's `actions` are typed targets. Review target: kind/nodeId/generation/expectedRevision/choices. Create a command by removing choices and adding a new commandKey and the selected decision. Cancel uses lifecycleRevision; lookup/reconcile use stepId/operationId/expectedRevision. A target is not authority or a future success promise. Never add choices, workspace, provider URL, mode or payload fields to a command. Keep exact bytes for retries. Read status/replay with the same actor/key after a dropped reply. A lookup result does not make reconciliation automatic.

In the Next fixture, `/equipment` uses explicit server-configured principal aliases, expiring cookie sessions and CSRF. Browser queries cannot select role/workspace/bundle/provider. Read/action DTOs are browser-safe; adapters, tokens and SQL stay server-side. The page doesn't start workers or confirm results automatically. Production authentication/session design and arbitrary source browsing are outside this demo. See the repository's Next guide for fixture setup.

## Proof boundaries

Offline alignment checks schemas, preset/index/source consistency and supported graph shape. Runtime tests verify actual workers/transactions/provider behavior. T7 verifies copied documentation commands on new packed fixtures; T8 owns full composed acceptance. A screenshot, layout, digest or successful offline report proves neither independent usability nor exactly-once delivery. All historical coverage-loss disclosures remain in the execution journals; a new report cannot restore them.
