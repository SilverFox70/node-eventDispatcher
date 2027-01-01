# Durable equipment request

This local example checks policy, stock and delivery capacity in parallel, joins the saved results, then rejects, dispatches automatically or waits for approval. Approval rejoins original context before dispatch; confirmation is a separate guarded business write.

Start with [shared instructions](adoption/starter/INSTRUCTIONS.md). Humans can read the business story first; agents can inventory files first. Both use the same six JSON documents, validator and execution contract. Then follow the [copyable walkthrough](adoption/WALKTHROUGH.md), [source/API reference](adoption/REFERENCE.md) and [recovery guide](adoption/RECOVERY.md).

The [actual graph](adoption/starter/graph.json), [node/source map](graph/README.md) and [initial layout](graph/layout.json) describe the same saved graph. The Next fixture's `/equipment` page displays saved execution and server-authorized actions; it is not a graph editor. Next-specific setup is in `docs/nextjs.md` in a source checkout; that repository guide is not included in the tarball. The packaged walkthrough uses the installed host directly.

In the saved equipment viewer, choose a node in the text list or graph to see the same selection in the graph and details. Press Enter or Space on a focused graph card to select it. **Show selected node** brings that card into the canvas without changing the saved layout; ordinary refreshes leave your view in place. Escape or **Close node details** clears selection and returns focus. Unobserved nodes still say **Not loaded**. Reveal is disabled until the selected card is available in a matching graph.

Core is `event-driven-design` 1.0.0; this local durable candidate is `event-driven-design-durable` 1.0.0-next.2 / schema13. It is unpublished. Use reviewed local tarballs, not assumptions about registry 1.0.0. Native external execution supports one external node/delivery in a bounded acyclic graph, without compensation or shared-stock reservation.

Resource order is declared in identities.json and enforced across matching graphs/runs. The graph cannot establish adapter honesty, business identity correctness or provider evidence guarantees; those remain adopter responsibilities. Unrelated requests are independent, not globally ordered.

Offline validation does not start workers or authorize runtime. Fresh disposable setup, execution and later cleanup are distinct permissions. Never use Realberry, 2919 evidence, old participant databases or archived fixtures. Preserve receipts/backups; stop only owned resources. T7 copied-command proof, T8 full acceptance and independent human usability are separate.

The walkthrough's runtime handoff explains three prerequisites separately: actual user authority, tool/OS access to the supplied Docker socket, and verified owned service state. Each invocation retains private preflight stage/result receipts before database activity. A denied socket is an infrastructure prerequisite to hand back, never permission for an automatic retry or global configuration change. Keep external stdout/stderr as well as the retained attempt. The offline consumer may contain its reviewed manifest, lock and referenced local tarballs.

For a compact offline presentation of explicitly selected retained metadata, use the [evidence formatter](adoption/EVIDENCE.md). Humans and agents use the same inventory, text/JSON facts and source references. It reads no credentials, follows no embedded paths and performs no runtime or custody operations.
