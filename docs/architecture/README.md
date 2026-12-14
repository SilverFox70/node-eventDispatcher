# Architecture documentation

## Current state

The numbered roadmap is merged through S51. Core provides a typed JSON/DAG graph compiler and in-memory streaming runtime, independent synchronous dispatchers, and public node and graph tests. The Next fixture exercises live packet and event inspection, bounded payload capture and causal explanations.

| Boundary | Delivered responsibility |
| --- | --- |
| [Core runtime](fbp-runtime.md) | Contracts, immutable packet lineage, FIFO channels, streaming execution, retry policies and tests |
| [Next.js and editor](../nextjs.md) | Live inspection, causal diagnostics, visual authoring and controlled graph tests |
| [Graph artifacts](../artifact-storage.md) | SQLite drafts, immutable graph revisions, portable bundles, readable TypeScript and version-pinned subflows |
| [Optional durable host](../runbooks/operate-durable-host.md) | PostgreSQL transactions, worker claims, retained joins and waits, reconciled provider outcomes, progress, retention and restore |

See [system boundaries](system-boundaries.md), the [decision register](decision-register.md), the [extension merge index](../cursor_plans/fbp-extensions/INDEX.md) and the [roadmap beyond S51](roadmap.md).

## Merged durable equipment candidate

[PR #76](https://github.com/SilverFox70/node-eventDispatcher/pull/76) merged the ED1-r4 / AF1-r2 / ER17-A1 implementation and bounded adoption/restore qualification fix into master at `fd3491fac4a48191a5bc2b6622081a349ab37bf5` on December 14, 2026. Durable is now the unpublished `1.0.0-next.2` / schema13 candidate. It includes reusable per-resource effect ordering, native external execution/finalization, atomic commands and scoped reads, the multipath equipment-request example, a saved-execution graph/actions view and structured human/agent adoption instructions. The external-execution contract remains one external node/delivery in a bounded acyclic graph; business identities, rules and adapter/provider guarantees remain adopter responsibilities.

All five PR CI jobs passed on final head `443c86c4ae41f5712c8b7da3f2c54f9f2d7bcf19`, including the corrected schema13 native adoption/restore qualification. This is an unnumbered product increment; the numbered roadmap remains through S51. It is not package publication or proof of independent human usability. The [T8 acceptance journal](../cursor_plans/AD1-DECIDE-T8-execution.md), [schema qualification fix](../cursor_plans/PR76-adoption-schema-fix-execution.md) and [primary reconciliation](../cursor_plans/PR76-primary-reconciliation-execution.md) retain proof boundaries and unresolved custody losses. CI success does not recover the 129 reports, 114 traces, one raw capture or 21 T8 database states; the unavailable T0 map and never-recorded original T7 startup metadata also remain explicit.

## Historical schema-12 consolidation

[PR #74](https://github.com/SilverFox70/node-eventDispatcher/pull/74) merged the verified schema-12 consolidation and Next fixture 16.4.6 repair into master at `eeed404e2e028f24a8f9813fc4ab950c92ba0117`. Durable is `1.0.0-next.1` / schema 012, with caller-owned PostgreSQL staging, safe prepared abandonment and attributable mismatch settlement. All five hosted CI jobs passed before merge. The numbered roadmap remains through S51; this is the subsequent unnumbered consolidation, not a new numbered slice or package publication.

The [combined execution journal](../cursor_plans/nodedispatcher-schema12-next-candidate-execution.md) retains the earlier local acceptance history. The [primary reconciliation receipt](../cursor_plans/nodedispatcher-primary-reconciliation-execution.md) records the current checkout, preserved documentation and completed temporary-worktree cleanup. Durability remains optional; customer migration/backward API support is not required for this unreleased product. No new application has started.

## Authority and maintenance

User instruction defines scope; accepted decisions and the approved feature contract settle behavior. Proposed plans are reviewable design, not implementation approval. For execution order SP1 supersedes old broad T task groupings. The [identity contract](../cursor_plans/fbp-identity-contract.md) distinguishes packet, job, run and correlation identities.

After a feature merges, update only relevant current-state facts and decision status with its evidence link. Keep detailed historical plans/receipts in their existing locations; do not copy all55 conditions into an architecture overview. If an accepted ADR changes a shared interface, amend affected plans/consumers and proof owners together using [the runbook](../runbooks/change-contract.md).

## Delivery history

The following entries retain the sequence at delivery time; later slices named as future in an earlier entry are delivered as described above.

S05 defines [typed contracts, reusable components and safe catalogs](contracts-and-components.md). Graph execution remains a later slice.

S06 adds [graph validation and compilation](graphs.md): JSON wiring becomes an immutable server handle or deterministic issues before factories execute. Streaming execution remains S08.

S07 adds [typed graph construction](graph-builder.md), emitting the same GraphSpec for S06 compilation. S08 still owns execution.

S08 adds [streaming execution](runtime.md): per-run processes/channels, real packet flow, bounded duplicate protection, baseline cancellation and safe backend verdicts. Deadlines remain S09.

S09 adds [deadlines and lifecycle verification](lifecycle.md), preserving the same streaming runtime and bounded backend verdicts.

S09A adds [node-operation deadlines and explicit retries](node-operations.md). S09B adds [ordinary function nodes](function-nodes.md) with automatic operation scoping before S10.

S10 adds [stream components](stream-components.md): serial map/filter callbacks, explicit bounded broadcast and readiness-ordered merge. Keyed result collation remains S11.

S11 adds [keyed joins](keyed-joins.md): bounded job/key collation into strict typed products, with non-reusable completed groups.

S12 adds [scoped inspection and Mermaid export](inspection.md): explicit live/idle graph inventory, run association and current dispatcher relationships, with detached browser-safe metadata.

S13 adds [node-authoring recipes and templates](../node-authoring.md), reusing S09B rather than replacing the function adapter or runtime.

S14 adds [public testing helpers](../node-authoring.md#test-one-node-or-a-complete-flow): typed one-node tests and dynamic compiled-graph tests on the same runtime, with bounded collection and cleanup.

S17 adds [the packaged Next consumer](../nextjs.md): a fixed Node route, browser-safe metadata, backend verdict attribution, current-request suppression and production HTTP/browser/asset proof. S18 adds the read-only graphical inspector, automatic topology notifications and owned live delivery; see the same guide.

S18A adds [optional live packet inspection](execution-inspection.md): actual channel events, bounded opt-in capture, semantic node cards and the meaningful sample account workflow. Default scope snapshots and execution policy remain unchanged.

S18B adds an application-level [live Pokémon graph and HTTP stress harness](../nextjs.md#s18b-live-pokémon-http-graph). It uses the same compiler/runtime, keyed joins and EX1 trace; no core API or durable execution is added. Public traffic is explicit and cached; stress stays on an owned loopback provider.
