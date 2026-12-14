# Durable equipment request

This local example checks policy, stock and delivery capacity in parallel, joins the saved results, then rejects, dispatches automatically or waits for approval. Approval rejoins original context before dispatch; confirmation is a separate guarded business write.

Start with [shared instructions](adoption/starter/INSTRUCTIONS.md). Humans can read the business story first; agents can inventory files first. Both use the same six JSON documents, validator and execution contract. Then follow the [copyable walkthrough](adoption/WALKTHROUGH.md), [source/API reference](adoption/REFERENCE.md) and [recovery guide](adoption/RECOVERY.md).

The [actual graph](adoption/starter/graph.json), [node/source map](graph/README.md) and [initial layout](graph/layout.json) describe the same saved graph. The Next fixture's `/equipment` page displays saved execution and server-authorized actions; it is not a graph editor. Next-specific setup is in `docs/nextjs.md` in a source checkout; that repository guide is not included in the tarball. The packaged walkthrough uses the installed host directly.

Core is `event-driven-design` 1.0.0; this local durable candidate is `event-driven-design-durable` 1.0.0-next.2 / schema13. It is unpublished. Use reviewed local tarballs, not assumptions about registry 1.0.0. Native external execution supports one external node/delivery in a bounded acyclic graph, without compensation or shared-stock reservation.

Resource order is declared in identities.json and enforced across matching graphs/runs. The graph cannot establish adapter honesty, business identity correctness or provider evidence guarantees; those remain adopter responsibilities. Unrelated requests are independent, not globally ordered.

Offline validation does not start workers or authorize runtime. Fresh disposable setup, execution and later cleanup are distinct permissions. Never use Realberry, 2919 evidence, old participant databases or archived fixtures. Preserve receipts/backups; stop only owned resources. T7 copied-command proof, T8 full acceptance and independent human usability are separate.
