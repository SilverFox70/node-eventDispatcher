# Structured adoption framework — AF1-r2

December 6, 2026. **Proposed design, documentation only; no loader, schemas, generated app or new CLI is implemented.** User source L10: give end users an opinionated set of structured files for business rules, identities and provider adapters, with one human/agent instruction file prescribing how to align a graph to their needs. This implements that idea as a reviewable specification alongside [ED1-r4](nodedispatcher-durable-demo-execution-contract-r4.md) and its [task/proof plan](AD1-DECIDE-plan-r4.md). It does not grant execution authority.

Preserved predecessor: [AF1-r1](nodedispatcher-adoption-framework-r1.md) and [RVR3 ER12–ER16](AD1-DECIDE-review-r3.md). This version resolves ER14–ER16 alongside the native ER12/ER13 amendment. All APIs and files below remain proposed.

## One bundle and one execution path

Choose strict UTF-8 JSON for structured data, the existing JSON `GraphSpec` for wiring, and Markdown for instructions. No YAML parser, embedded JavaScript, expression evaluator, new workflow DSL or second graph interpreter. JSON is validated before use; TypeScript views derive from the same schemas. Rules are bounded typed parameters consumed by explicitly registered pure node implementations. A provider specification describes a required adapter; it cannot create trusted executable code or credentials from prose.

Future consumer layout (these are proposed artifacts, not existing files to run):

| Relative path | Owner / prescribed contents | Validation and consumer |
| --- | --- | --- |
| `adoption/INSTRUCTIONS.md` | Shared human/agent workflow, editable scope, meanings, stop conditions and evidence handoff | Human/agent reads first; never executable authority |
| `adoption/manifest.json` | Format/version, bundle identity, schema reference and fixed relative data paths | Strict bundle validator; no arbitrary module path or environment access |
| `adoption/business-rules.json` | Policy identity, registered rule-set ID, typed parameters, precedence and bounded examples | App-owned parameter schema and pure rule factory; graph uses those functions |
| `adoption/identities.json` | ED1 effect-order declaration, original domain identity meanings and revision-allocation description | Durable declaration validator; domain descriptions are documentation, selectors are machine data |
| `adoption/provider.json` | Provider/policy/registered adapter ID, request/result contract IDs, evidence requirements and bounded timeout | Server registry resolves exact adapter/contracts; data never supplies URL, credential or executable |
| `adoption/graph.json` | Existing GraphSpec and node/component/port/config references | Existing core compiler plus durable eligibility checks |
| `adoption/scenarios.json` | Concrete admission/decision inputs, expected outcome/order/effect counts and negative cases | Offline fixture checks, then explicitly authorized owned-runtime acceptance |
| `adoption/alignment.md` | Generated review report: paths/digests, rule→node→scenario mapping, assumptions, missing bindings and limits | Evidence only; never silently rewrites source or grants approval |

The manifest uses `format:'nodeflow.adoption'`, `version:2`, `id`, `revision`, `schemaId:'nodeflow.adoption.v2'`, `registry:{id,revision,descriptorDigest}` and exactly `files:{rules:'business-rules.json',identities:'identities.json',provider:'provider.json',graph:'graph.json',scenarios:'scenarios.json'}`. The registry digest shown in the example is illustrative 64hex; the actual generated index supplies it, never this sample. IDs/revisions use existing durable identifier syntax. All listed fields are required; extra fields refuse. The instruction/alignment files are fixed names, not configurable executable entry points. Each JSON document has its own listed format/version and required fields. Max eight files, 256KiB per JSON document and 1MiB total structured bytes; one manifest directory, no symlinks, absolute paths, traversal, URLs, remote schema fetching or includes. Reject duplicate JSON keys before ordinary parsing; reject unknown keys, unsafe integers and unsupported versions. Only manifest version2 is accepted by this proposed loader; preserved AF1-r1 manifest version1 returns UNSUPPORTED_VERSION, with no automatic conversion. Business-rules, identities, provider and effect-order document formats remain version1; scenarios becomes version2 below. These are future validator requirements, not a new parser implemented here.

```json
{
  "format": "nodeflow.adoption",
  "version": 2,
  "id": "equipment-request",
  "revision": "bundle-v1",
  "schemaId": "nodeflow.adoption.v2",
  "registry": {"id": "equipment-registry", "revision": "registry-v1", "descriptorDigest": "9e0f000000000000000000000000000000000000000000000000000000000001"},
  "files": {"rules": "business-rules.json", "identities": "identities.json", "provider": "provider.json", "graph": "graph.json", "scenarios": "scenarios.json"}
}
```

## Business rules without a second language

Rule-set `equipment-checks-v1` has strict parameter schema below. These exact names are the equipment example, not a mandatory vocabulary for every adopter. Another app registers a different parameter schema and pure factory, while using the same bundle loading/validation and graph runtime. The registry supplies schema/implementation digests; file authors cannot self-certify a digest.

```json
{
  "format": "nodeflow.business-rules",
  "version": 1,
  "policyId": "policy-v1",
  "ruleSetId": "equipment-checks-v1",
  "parameters": {
    "automaticUnitsMax": 2,
    "deniedSkus": ["restricted-kit"],
    "rejectionPrecedence": ["policy", "stock", "capacity"]
  },
  "examples": [
    {"id": "boundary-auto", "sku": "starter-kit", "units": 2, "availableUnits": 6, "deliveryCapacity": 6, "expected": "automatic"},
    {"id": "boundary-review", "sku": "starter-kit", "units": 3, "availableUnits": 6, "deliveryCapacity": 6, "expected": "review"},
    {"id": "precedence", "sku": "restricted-kit", "units": 7, "availableUnits": 6, "deliveryCapacity": 6, "expected": "policy-denied"}
  ]
}
```

Validate broad field types/ranges first: automaticUnitsMax integer1–10; deniedSkus a nonempty unique subset of starter-kit/restricted-kit; rejectionPrecedence exactly [policy,stock,capacity]. Each of1–32 unique examples has exact fields id/sku/units/availableUnits/deliveryCapacity/expected: identifier id, known SKU, units integer1–10, facts integers0–2147483647, and expected automatic/review/policy-denied/insufficient-stock/unavailable-capacity. Unknown keys/types refuse before compatibility. Then validate the **trusted named-policy preset**. For equipment-checks-v1 the only accepted pairs are policy-v1 with `{automaticUnitsMax:2,deniedSkus:['restricted-kit'],rejectionPrecedence:['policy','stock','capacity']}` and policy-v2 with the identical object except automaticUnitsMax1. Require canonical equality of parameters to the selected index policy row; no extra parameters or different denied-SKU set. Both graphs retain ED1's policy/stock/capacity semantics and saved facts. Examples remain1–32 uniquely named strict records; v2's boundary examples use units1 automatic/units2 review. A changed example is reviewed independently; it is not an executable rule.

Before producing a valid alignment report or preparing a live profile, require rules.policyId = provider.policyVersion = selected policy preset ID = selected external binding policyVersion; host writes that same policy into SavedRequest. Provider adapter and contract IDs must match that policy's registered provider descriptor. Inconsistent but individually well-shaped documents return POLICY_CONFLICT (exit1) before any profile/stage/effect. A new digest alone never makes a conflicting meaning valid. Unsupported equipment policy IDs or parameter sets also give POLICY_CONFLICT. A future app registers a different explicit rule-set/schema/policy identity; the library does not impose equipment's vocabulary on all graphs.

Rule files do not contain commands to invoke endpoints, allocate revisions or alter terminal policy. New business conditions requiring code need an explicit pure implementation, contract and proof; the framework must report that gap instead of improvising semantics from a description. Production credentials/authentication and arbitrary rule languages remain excluded.

## Identities and order

`identities.json` has exact top-level `{format:'nodeflow.identities',version:1,description,revisionAllocation,order}`. description and revisionAllocation are nonempty text ≤2048 characters each; they explain what the identity represents and how the host serializes revision allocation. `order` is the exact [EffectOrderDeclaration](nodedispatcher-durable-demo-execution-contract-r4.md) schema. No document-supplied workspace value overrides the trusted host scope.

For equipment, namespace is `equipment-request-v1`, resource field name is `requestId`, root paths are workspaceId/requestId/revision, effect paths are request.workspaceId/request.requestId/request.revision. The library derives bounded resource/business keys and verifies the accepted effect packet against the saved root. Application authors choose the true business resource and allocate monotonically increasing revisions under their domain-row lock. The framework cannot infer whether two different names mean the same physical resource. Users must use the same provider/namespace/canonical resource-field meanings across graphs that share order. Changing namespace to avoid a held obligation is not recovery.

```json
{
  "format": "nodeflow.identities",
  "version": 1,
  "description": "One equipment request within the trusted workspace, shared across all dispatch graphs.",
  "revisionAllocation": "Host locks the request row, checks expectedRevision, and increments once in the admission transaction.",
  "order": {
    "format": "nodeflow.effect-order", "version": 1,
    "namespace": "equipment-request-v1",
    "root": {"workspace": ["workspaceId"], "resource": {"requestId": ["requestId"]}, "revision": ["revision"]},
    "effect": {"workspace": ["request", "workspaceId"], "resource": {"requestId": ["request", "requestId"]}, "revision": ["request", "revision"]},
    "releasePolicy": "never-permitted-or-validated-v1"
  }
}
```

The ordering-family digest freezes canonical identity field names/types and release semantics across graphs, while selectors may differ for distinct payload layouts. Wrong workspace, missing field, wrong type, changed family or root/effect mismatch refuses as ED1 specifies. No custom hashing, sorting scheduler, retry loop or release callback belongs in this file.

## Provider contract and server implementation

`provider.json` exact fields: `format:'nodeflow.provider'`, `version:1`, `provider`, `policyVersion`, `adapterId`, `requestContractId`, `resultContractId`, `timeoutMs`, `evidence:{mode:'read-only-exact-binding',absence:'inconclusive',acceptance:'exact-intent',terminalSettlement:'forbidden'}`. Identifiers use existing grammar; timeoutMs integer1–5000 and≤the indexed provider ceiling. Trusted host copies it into the external node taskTimeoutMs before compilation; invoke is further capped by worker/run budgets. A graph file specifying a different timeout for that node gives POLICY_CONFLICT rather than silently changing either value. Unknown fields, URLs, commands, credentials and alternate evidence policies refuse.

```json
{
  "format": "nodeflow.provider", "version": 1,
  "provider": "equipment-dispatch-v1", "policyVersion": "policy-v1",
  "adapterId": "equipment-dispatch-adapter-v1",
  "requestContractId": "equipment-dispatch-request-v1", "resultContractId": "equipment-dispatch-result-v1",
  "timeoutMs": 5000,
  "evidence": {"mode": "read-only-exact-binding", "absence": "inconclusive", "acceptance": "exact-intent", "terminalSettlement": "forbidden"}
}
```

The authoritative server registry entry for adapterId holds implementationDigest, actual Contract objects and the ED1 `request`, `send`, `validateResult`, `readEvidence` functions. A trusted module is registered by host code; bundle data never imports a module by path. The bundle validator receives only passive registry descriptors and cannot execute adapter factories, send, lookup, SQL or shell commands. Runtime host preparation explicitly supplies the actual server registry after authorization and digest verification.

The instruction file prescribes filling an adapter implementation checklist: request copies library-derived identity; endpoint/credential lookup is server-controlled; send honors AbortSignal without automatic resend; result validation binds full original intent; evidence lookup is read-only and exact; ABSENT/UNAVAILABLE/PENDING remain inconclusive; tests count attempts and effects separately. A service lacking usable evidence needs a documented unsupported capability, not invented success or replacement send permission. Pure provider-description prose cannot certify provider behavior.

## Trusted passive descriptor index (ER15)

There is one producer: T4's explicit trusted build preparation `examples/durable/equipment/registry/build-index.mjs`, reading a passive `registry/definition.mjs` plus an explicitly allowlisted source-file manifest. It emits `registry/descriptor-index.json`; it does not import adapter implementations, invoke factories or inspect arbitrary paths from the adoption bundle. The normal pack/Next-copy preparation step ships this exact index with source hashes. Offline validate-adoption reads only this fixed installed index, never the executable server registry. Runtime `registry/server.mjs` consumes the same definition/index, then separately imports the explicitly registered code after runtime authorization. No module path is accepted from user JSON.

Index format `nodeflow.adoption-descriptors`, version1, has exact fields: `id`, `revision`, `descriptorDigest`, `sourceDigest`, `sourceUnits`, `catalog`, `components`, `contracts`, `ruleSets`, `providers`, `fixtures`, plus format/version. The entire index is≤4MiB; arrays≤4096 except ruleSets/providers≤64 and fixtures≤128. Duplicate IDs/keys/unknown fields reject. DescriptorDigest is H(the complete index without descriptorDigest), so it includes sourceDigest/catalog/relationships. sourceDigest is H(sourceUnits sorted by id with their explicit files sorted by path); a source unit is `{id,files:[{path,sha256}],codeDigest}`, where codeDigest is H({files:sortedFiles}). Paths are build-owned package-relative no-traversal entries, not runtime includes. Files record trusted source/copy identities; byte hashes are consistency checks, not signatures or execution authority.

Source units include only original allowlisted implementation/definition/fixture source inputs, never the generated index, generated copies, bundle documents or alignment output. This keeps code/index/bundle digests acyclic. Imports of generated metadata do not make that output a code-hash input; metadata is bound separately by descriptorDigest. The build and pack tests verify that every executable registration's explicit source unit and its shipped/generated copy agree; there is no claim of automatically proving arbitrary dependency or JavaScript semantics.

| Index field / entry | Exact passive relationship and consumer |
| --- | --- |
| catalog | Existing Catalog, using existing descriptor/contract/configuration grammar; no executable handlers |
| components | Pure entry `{component,sourceUnitId,execution:'pure',operator}` with operator null or `broadcast`/`filter`/`merge`/`join-by-key`/`wait`; external entry `{component,sourceUnitId,execution:'external',adapterId}`; catalog/source resolve; no extra keys |
| contracts | Existing ContractBase objects `{id,representationId,schema}`; unique IDs/meanings; includes parameter, fixture input/expected and provider request/result schemas; local references only, no remote fetch |
| ruleSets | `{id,parameterContractId,rules:[{id,component,minNodes,maxNodes}],policies:[{id,parameters,adapterId}],fixtureIds}`; rule IDs unique within set, minNodes/maxNodes integers1–32; policy parameters validate against parameterContractId and the fixed equipment presets; all referenced entries resolve |
| providers | `{adapterId,provider,sourceUnitId,requestContractId,resultContractId,policyIds,timeoutCeilingMs}`; IDs/contracts/source resolve, policyIds unique and agree with rule-set policy rows; timeoutCeilingMs integer1–5000 |
| fixtures | `{id,ruleSetId,ruleIds,policySchemas:[{policyId,inputContractId,expectedContractId}],sourceUnitId}`; case identity is separate; policy selects exactly one schema pair; rule-set/contracts/source resolve to fixed trusted fixtures |

All identifiers use the durable1–128 grammar; digests64hex. Rule-set fixtureIds equal the set of fixtures declaring that ruleSetId; policy/provider references agree in both directions. Rule/component mappings are declarative *requirements*, not inferred from names or a new graph field: each rule's component must occur in graph.nodes within minNodes/maxNodes, every reference must use that component's catalog contracts/configuration, and a scenario claiming that rule must select a fixture that covers it. Existing validateGraph enforces graph structure; the loader compares these explicit metadata relationships. No custom GraphSpec parser or rule evaluator is added.

Equipment's three rule IDs are policy, stock, capacity, mapped respectively to `equipment.policy@1`, `equipment.stock@1`, `equipment.capacity@1` with minNodes=maxNodes1. Existing configured graph node IDs may vary; comparison uses component identity and preserves node IDs in the alignment report. New adopter components require deliberate descriptor/implementation/fixture registrations. A rule mentioned only in scenarios but absent from graph gives RULE_GRAPH_MISMATCH; unknown rule/component/contract/fixture reference gives REFERENCE_UNAVAILABLE. Parameter/schema/adapter/provider-policy disagreement gives POLICY_CONFLICT or REGISTRY_MISMATCH as appropriate.

Assembly is fixed data binding: select graph components from catalog; resolve each component's source-unit codeDigest; compute the combined implementation binding below; pure/operator templates yield existing v1 declarations, external templates yield the one v2 declaration with identities.order, selected provider/policy, computed contract digests and prePermitClaimLimit3. Require provider.adapterId to equal the external component template's adapterId. Pass those **complete** declarations and the catalog to T1 validateRoutedProfileDefinition. This transformation is the shared T4 index-to-profile-data function used by offline validation and runtime preparation. It runs no handler/factory/provider operation and is not a second interpreter.

Manifest registry id/revision/descriptorDigest must exactly match the fixed trusted installed index and its recomputed digest; otherwise REGISTRY_MISMATCH, exit1. Missing installed index is REFERENCE_UNAVAILABLE; unreadable index is IO_UNAVAILABLE/exit2. Index creation is an explicit build/pack step, never silently triggered by validate-adoption. Runtime host also compares the installed index to its trusted registered component/adapter source-unit identities, actual contracts and operator declarations; mismatch gives VERSION_UNAVAILABLE before staging. Runtime computes the same complete declarations from the same detached bundle/index snapshot; it never trusts only an old alignment report or resolves edited files for old runs. Changed code/definitions require a new index revision/digest and a new exact profile; retain old registries/snapshots for old pins.

T4 owns definition/index generation, bounded schema/loader/data assembly and pack/Next-copy hash parity; T1 owns the shared passive native validator; T5 owns business semantics; T7 consumes verified files/instructions. T8 proves installed index→runtime registration→actual graph agreement. An offline index digest cannot prove arbitrary code semantics or provider honesty; actual tests and trusted installation establish that separate boundary. No new dependency on T7 or runtime service is introduced.

## Alignment and binding

One future offline validator entry in the existing equipment CLI, **`validate-adoption --directory <absolute-bundle-directory>`**, loads bounded data through one loader and the existing core validateGraph plus ED1 durable validateRoutedProfileDefinition. Its only write is `alignment.md` after successful path/symlink preflight; it performs no install, build, code generation, DB, worker, HTTP, provider lookup, cleanup or publication. This command does not exist today. Offline success means structurally aligned with registered descriptors, not runtime verified or authorized.

Report format `nodeflow.adoption-alignment`, version1, includes bundle ID/revision, semanticBundleDigest, file byte hashes, schema/version IDs, registry descriptor digests, explicit rule→component/node→scenario coverage, selected resource/sequence meanings, supported graph restrictions, issues `{file,jsonPath,code,message}`, verification level and authority reminder. Issues sorted file/path/code; exit0 only with no issues, exit1 for validation/alignment issues, exit2 for access/tool errors. No partial “valid” report after read failure; retain a clearly invalid report if safe output can be written. No environment values or packet payloads in diagnostics. Rule data and small synthetic examples are not credentials.

Issue codes are `INVALID_BUNDLE` (syntax/shape/type/range), `UNSUPPORTED_VERSION`, `UNKNOWN_FIELD`, `DUPLICATE_KEY`, `UNSAFE_PATH`, `INPUT_TOO_LARGE`, `REFERENCE_UNAVAILABLE`, `RULE_COVERAGE_MISSING`, `RULE_GRAPH_MISMATCH`, `POLICY_CONFLICT`, `REGISTRY_MISMATCH`, `GRAPH_INELIGIBLE`, `INPUT_CHANGED` and `IO_UNAVAILABLE`. Map native graph/profile issues to GRAPH_INELIGIBLE with their original code/path in the sanitized message; retain the finite top-level issue contract. IO_UNAVAILABLE uses exit2, other listed issues exit1. Read a bounded detached snapshot with descriptor-based no-symlink access and check source identity/hashes again before writing alignment; concurrent input changes give INPUT_CHANGED, never a stale valid report. Runtime preparation revalidates and pins that same snapshot rather than independently reloading edited files.

`semanticBundleDigest` is SHA256 of canonical `{manifest,rules,identities,provider,graph,scenarios}`, excluding instructions/alignment and formatting. Each file's byte hash is also reported. Trusted build preparation incorporates semanticBundleDigest, registered implementation/contract digests and detached rule parameters into the saved adapter/execution binding. Any semantic change creates a new exact profile; instruction wording alone does not change execution identity. Tool output is not an approval record. Keep the original data/snapshots/digests for old runs; never resolve an old pin from current edited files.

For this example, each registered pure/external component implementation binding is H({codeDigest:resolvedSourceUnit.codeDigest,semanticBundleDigest,parameters:detachedRuleParameters}); the runtime registration and identity.bindings use that identical computed value. External adapterImplementationDigest uses that same formula with the provider adapter source-unit codeDigest; placeholder component and provider adapter need not have the same source unit. The shared assembly function supplies both sides identically. Contract digests retain ED1's separate schema meaning. Compute in trusted host preparation, never accept a digest asserted by bundle prose. Exact old registries/parameters must remain resolvable for old pins.

## Scenario fixture identity and typed observations (ER16)

`scenarios.json` has exact `{format:'nodeflow.adoption-scenarios',version:2,cases:[...]}`. Each of1–64 cases is `{id,fixtureId,ruleIds,procedure,inputs,expected}`. id is a unique user case label; fixtureId resolves a trusted index fixture independently, so multiple cases may use one fixture. ruleIds is1–32 unique rule IDs, all in the selected rule-set, selected fixture and graph mapping. procedure is nonempty text≤4096, descriptive only. inputs/expected validate against the fixture's indexed local schemas; they cannot choose modules or execute procedure text. Unknown fixtureId is REFERENCE_UNAVAILABLE; an extra case/expectation field is UNKNOWN_FIELD. Across cases, every rule in the selected rule-set must be represented or RULE_COVERAGE_MISSING.

For equipment every expected object has exact fields `{businessOutcome,providerRequests,providerEffects,confirmedRevision,effectOrder,forbiddenEffects}`. Outcome uses ED1 BusinessState; counts are integers0–100 with requests≥effects; confirmedRevision null or positive int32. effectOrder is0–32 entries `{requestId,revisions}` with distinct request IDs and0–100 positive int32 strictly increasing revisions per entry, total revisions≤100 and equal to providerEffects. Entries compare by requestId; revision arrays compare in exact order to the owned provider's accepted-effect trace. No global ordering between independent resources is implied. This is an expected observation, not a command to send those effects. reversed revision arrays refuse INVALID_BUNDLE; a real reversed trace against a valid expectation fails runtime acceptance.

forbiddenEffects is a unique subset of fixed tokens: `unlisted-provider-effect` (accepted effect outside effectOrder's request/revision set), `resend-after-possible-permit` (any dispatch other than the single original invocation authorized by that operation's permit, including a later owner/recovery attempt even when the provider observed no original request), `postterminal-output` (new output admitted after run terminal fence), `stale-confirmation` (old result advances a newer domain marker). Each token has a fixed trusted fixture assertion over retained provider/DB/receipt evidence. Unknown tokens refuse INVALID_BUNDLE; no expressions, callbacks or condition language are evaluated. Runtime tests assert total attempts/effects **and** exact per-resource order and the requested absences. Offline validation checks shape/mapping only and cannot claim those observations occurred.

The fixed `equipment-auto-v1` fixture accepts the six-field ED1 Admission as inputs, seeds that request at expectedRevision, uses saved catalog facts6/6 and the chosen policy preset, then runs the automatic path through confirmation. The fixed `equipment-reviewed-order-v1` fixture inputs are exactly `{requestId,jobIds:[first,second],expectedRevision:1,firstUnits:3,secondUnits:2,zone:'north',firstDecision:'approve'|'decline'}` with distinct valid job IDs and valid requestId. Under policy-v1 it admits revision2 waiting for review, then revision3, verifies revision3 blocked, supplies the named first decision and confirms current revision3. These are two trusted fixture implementations, not a generic action interpreter. Other recipes require their own registered fixed fixture/schema and owned assertions before users can reference them.

```json
{
  "format": "nodeflow.adoption-scenarios", "version": 2,
  "cases": [
    {
      "id": "my-auto-boundary", "fixtureId": "equipment-auto-v1",
      "ruleIds": ["policy", "stock", "capacity"],
      "procedure": "Admit the named request and inspect the saved provider and confirmation evidence.",
      "inputs": {"jobId": "auto-job", "requestId": "request-a", "expectedRevision": 1, "sku": "starter-kit", "units": 2, "zone": "north"},
      "expected": {"businessOutcome": "confirmed", "providerRequests": 1, "providerEffects": 1, "confirmedRevision": 2, "effectOrder": [{"requestId": "request-a", "revisions": [2]}], "forbiddenEffects": ["unlisted-provider-effect", "resend-after-possible-permit", "postterminal-output", "stale-confirmation"]}
    },
    {
      "id": "my-reviewed-order", "fixtureId": "equipment-reviewed-order-v1",
      "ruleIds": ["policy", "stock", "capacity"],
      "procedure": "Keep the older review open while the newer request reaches its effect, then approve the older review.",
      "inputs": {"requestId": "request-b", "jobIds": ["review-job", "newer-job"], "expectedRevision": 1, "firstUnits": 3, "secondUnits": 2, "zone": "north", "firstDecision": "approve"},
      "expected": {"businessOutcome": "confirmed", "providerRequests": 2, "providerEffects": 2, "confirmedRevision": 3, "effectOrder": [{"requestId": "request-b", "revisions": [2, 3]}], "forbiddenEffects": ["unlisted-provider-effect", "resend-after-possible-permit", "postterminal-output", "stale-confirmation"]}
    }
  ]
}
```

These examples use policy-v1 and synthetic resources. The reviewed-order fixture is registered as policy-v1-only; its passive input/policy compatibility refuses a different preset with POLICY_CONFLICT. The auto fixture's indexed input/policy compatibility requires starter-kit and units≤the selected preset threshold; below-threshold data is an assertion fixture, not a guarantee arbitrary admissions skip review. Compatible fixture policies/input constraints are validated as passive schema data in the index (fixture input schema may discriminate preset through a separate per-policy schema reference below). No hidden fixture callback is invoked by offline validation.

Each fixture has one required policySchemas list: unique policy IDs select exact input/expected schema pairs; an absent pair gives POLICY_CONFLICT. There is no fallback schema or optional alternate shape. T4 starter ships full actual graph/descriptor references plus all six data files; T7's copyable guide uses that generated/tested starter. The partial digests/examples here are documentation examples, not a claim that the full app exists now.

Generic schemas/loader belong to one future equipment adoption module, with domain parameter validation supplied by the registry. T4 owns this bounded offline loader/CLI/report before integrating data into admission; T1 owns shared reusable ordering-declaration/passive-profile validation; T5 owns branch/pure-rule integration; T7 documents the verified interfaces afterwards. There is no backwards dependency on T7 to run T4. The bundle passes data into those owners; it neither replaces nor recompiles the graph runtime. Do not add an executable code generator, general application framework or second app.

## Validation and proof levels

| Level | What can pass | What it does not establish |
| --- | --- | --- |
| Document examples, now | JSON parses, declared fields/links agree, extracted types/golden values agree | Loader/schema implementation, runtime behavior or usability |
| Offline bundle validation, future T4 | Strict schemas, preset/index parity, rule-to-node/fixture coverage and supported wiring | Permission to run, real provider guarantees or recovery |
| Native SDK proof, future T1–T3 | Same declaration/runtime across different graph layouts; cross-run order, budget and lifecycle fences | Equipment domain authorization/confirmation |
| Owned equipment runtime proof, future T4–T8 | Real rules/graph/provider/commands/confirmation, failures and recovery | Independent human usability, arbitrary graphs or exactly-once delivery |

Extend C26 in the single ED1 plan: missing/unknown/version/duplicate-key input, traversal/symlink, inconsistent named policy, stale index, rule-to-node/fixture gap, mismatched registered contract/adapter and changed semantic binding refuse before runtime; whitespace-only edits preserve semantic digest; instructions never authorize services. Test two separate JSON shapes selecting the same resource fields and independent resources; T3 proves actual ordering, T4 loader alignment and T7 copied instructions. A human path and agent path use the same input files and assertions, with clear environment/runtime handoffs. A synthetic agent walkthrough is not independent human evidence.

## Adoption procedure

The [shared instruction document](nodedispatcher-adoption-instructions-r2.md) prescribes discovery, editing, alignment review, offline validation, explicit runtime handoff, owned verification and recovery. It is the template for `adoption/INSTRUCTIONS.md` once the planned capabilities exist. Until then it is a design artifact and a structured questionnaire; no command in it grants authorization.
