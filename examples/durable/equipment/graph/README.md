# Equipment graph: T5 runtime handoff

The saved [GraphSpec](../adoption/starter/graph.json) is executed by the existing durable runtime. [graph-components.mjs](../registry/graph-components.mjs) declares the component IDs, port contracts and operator kinds used by both the passive catalog and [runtime construction](runtime.mjs). [layout.json](layout.json) records initial presentation positions against these node IDs; it grants no execution authority. The local T6 view renders saved graph state and server-authorized actions.

| Saved nodes | Responsibility / source |
| --- | --- |
| fork; policy, stock, capacity; checks | Broadcast the original request, compute all three results and join complete snapshots; nodes.mjs |
| classify; routes; automatic-only, rejected-only, review-only | Validate common root/subjects and select one route using pinned parameters; nodes.mjs |
| automatic; reject; context | Produce accepted automatic context, a rejected result, or retained review context; nodes.mjs |
| review-fork; review; review-context | Send context only on the review path; persist equipment-review wait and join its decision with saved context |
| decisions; approve-only, decline-only; approve, decline | Select the exact decision and produce accepted context or declined result; nodes.mjs |
| accepted; dispatch; summarize; result | Merge one accepted route, execute one external obligation, summarize its retained result, merge the one final business output |

Approval never supplies replacement request data. The low-level host review mapping in [review.mjs](../host/review.mjs) authenticates workspace/capability and translates an exact saved target into a native signal with only `{decision}`. Operator/browser journeys use [host.command](../host/commands.mjs), which commits the native action and retained host receipt atomically; a low-level native receipt is a different boundary. The provider adapter validates saved facts, checks and route before constructing the exact original payload. Rejected/declined results finish and receive business receipts without advancing confirmed_revision. Obsolete results never advance a newer marker.

Same-resource ordering comes from the graph's existing declared effect identity and the native order/permit lifecycle, not an equipment scheduler. Earlier review approval dispatches revisions2 then3; decline releases the never-invoked position and only revision3 dispatches. Independent resources progress. The owning equipment tests exercise both decisions after host restart and validate request values after the two joins.

The starter scenarios declare the eight fixed business recipes plus the two-revision order case. JSON scenarios are descriptive data; tests execute their registered behavior. The [shared instructions](../adoption/starter/INSTRUCTIONS.md) and [copied-command walkthrough](../adoption/WALKTHROUGH.md) provide T7's human/agent paths. T8 still owns complete integrated acceptance; this source map does not claim it.
