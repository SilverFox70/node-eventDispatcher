# T5-P01 — proposed prerequisite: distinct routing operator definitions

December 10, 2026. Status: **ready for review; not approved for implementation**. This is a bounded amendment to [ED1-r4 task T5](AD1-DECIDE-plan-r4.md), not a replacement for ED1-r4/AF1-r2. Preserve all previous revisions/evidence. The user authorized T5 only, local, no UI/commits/push/publication. Its allowed equipment graph/host/metadata/test scope does not authorize this core public API change.

## Observed prerequisite failure

ED1-r4 requires a three-check join and a different review-context/decision join, distinct accepted and business-result merges, and differently typed/filtered branch definitions in one native graph. Current `broadcast`, `filter`, `merge` and `joinByKey` constructors always define respectively `broadcast@1`, `filter@1`, `merge@1` and `join-by-key@1`. A registry has one entry per identity. `describeRegistry` requires its key to equal the captured component id/version (`src/component.ts`, `describeRegistry`). Aliasing a second definition therefore returns INVALID_ARGUMENT. Overwriting the first entry changes the ports/contracts or predicate for every node referring to that identity.

These are component-definition identities, distinct from graph node IDs. Giving two nodes different node IDs does not solve the registry collision. Multiple nodes can already reuse one definition when behavior and port contracts match; T5 requires several different definitions of the same operator kind.

Evidence: `/private/tmp/nodedispatcher-ed1-t5-uic5z601/operator-identity.mjs` and its installed counterpart. In both source-build and previously packed installations, all four individually-valid/default-collision/alias-refusal controls pass, and all four desired-coexistence assertions fail at INVALID_ARGUMENT. Exit1 is a meaningful unmet prerequisite, not eight failing product tests. The constructed probes use valid supported constructors and public registry validation; no SQL or provider is involved. Source owners: `src/components/{broadcast,filter,merge,join-by-key}.ts`, `src/component.ts` and `src/components/shared/routing-identity.ts`.

Cloning/relabeling objects is not a supported substitute: captured descriptors and routing/join policy marks are private object identities, and `prepareBoundedTasks` requires the actual routing mark. A second graph interpreter/app scheduler or erasing the frozen value contracts to force every operator into one shape would violate ED1. The fix belongs in the reusable library.

## Proposed exact API and preservation

Introduce one exported immutable type `OperatorIdentity = Readonly<{id:string;version:number}>`. Add optional identity metadata when defining these four existing operators:

```ts
broadcast(contract, portNames, identity?: OperatorIdentity)
filter(contract, predicate, identity?: OperatorIdentity)
merge(contract, portNames, identity?: OperatorIdentity)
joinByKey(portContracts, { outputId, maxKeys?, completedGroupLimit?, identity?: OperatorIdentity })
```

Omitting identity preserves current ids, version1, descriptors, behavior and existing call sites. Supplying it uses that exact captured id/version through the existing `defineComponent` metadata validation. Both fields are required when supplied; invalid/missing/unknown identity fields refuse INVALID_ARGUMENT. Capture/detach the identity data; mutating the caller's object cannot relabel an existing definition. No arbitrary executable callback/module lookup or registry alias permission is added. Existing callback purity/eligibility duties remain unchanged. Keep the same public operator semantics, routing identity marks, join policy, contract validation, packet lineage and native interpreter; change metadata construction only. No new operator, DB migration, worker or durable schema/profile-version change.

The default singleton wait definition is sufficient for T5's one review wait; changing the wait API is excluded from this prerequisite. A future multiple-wait use case remains separately scoped.

## T5-P01 bounded execution contract (proposal)

Prerequisite: explicit approval of this amendment and T5's existing T4 predecessor. Allow changes only to the four core operator constructors, cohesive private identity-option validation/capture if needed, join options/types, deliberate existing public exports, owning core/type/packaged tests, a durable profile composition test, and relevant existing operator authoring docs. Do not expose the private routing marker, weaken `describeRegistry`, copy runtime logic, generalize every component API or change worker/store semantics.

1. Add failing contract tests for the exact proposed calls, with positive existing-call controls. Name distinct definitions for the two joins, two merges, two forks and route predicates. Valid differently named operator definitions must coexist, compile and retain their distinct contract/predicate behavior. Invalid identity/mutable-object tests assert the approved failure/capture behavior. Type fixtures cover old and new signatures.
2. Implement metadata options through `defineComponent` while preserving each operator's original routing/join marks and default descriptors. Use one small shared metadata helper only if it removes the identical capture/shape policy; no general component wrapper or alias framework.
3. Prove a composed real core graph and a real durable prepared profile using the named definitions; assert passive/live descriptor parity, independent join policies/output IDs and real selected routing. A helper-only descriptor check is insufficient. No new PostgreSQL is needed for metadata/profile capability; if a DB proof is added, it must use newly owned disposable resources.
4. Run affected core tests, type/lint/build, local packed consumer and the owning coverage collector on every changed executable file, per-file statements/lines/branches at least95% plus meaningful condition assertions. Prove default-call regressions stay green and the new identity assertion fails without the production option. Preserve exact source/package hashes and all old evidence. No package publication or commit.
5. Review the result before treating it as T5's native prerequisite. Then resume the already authorized T5 equipment work under ED1-r4/AF1-r2; this approval must explicitly state whether continuation is included. T5 will construct actual named component/source/catalog IDs and layout through the existing loader and runtime, regenerate only its new candidate index/starter bindings, and verify all eight recipes, review/decline ordering and exact saved payload/policy behavior on fresh fixtures.

Return to planning if named metadata affects routing semantics, old default descriptors/pins, a worker/store/schema interface or any other public API. Never modify old archived graphs, package identities or pins to match the new candidate.

## Requirement and proof ownership

This prerequisite discharges the previously unverified representation assumption behind ED1-r4 R2/L3, C07/C17/C18/C26 and T5's full graph. It does not itself prove approval authority, waits, multi-run order or complete business recipes; T5 still owns those runtime assertions. T6 UI, T7 human/agent walkthrough and T8 full acceptance stay excluded. No new product business policy is introduced.

G1: proposed API/failure/default behavior settled above, awaiting approval. G2: core owns constructor metadata; native runtime remains the executor; T5 consumes it. G3: named positive/default/refusal/composition assertions above. G4: no new external effect; retained defaults preserved. G5: bounded files and return conditions above. G6: actual core/type/package/coverage owners from package.json; exact commands/report paths recorded during implementation. G7: real core and durable composition before T5 reuse. Status is a complete proposed solution for review, not approved-for-execution or a passing implementation.
