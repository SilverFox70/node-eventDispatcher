# Structured adoption framework — AF1-r1

December 5, 2026. **Proposed design, documentation only; no loader, schemas, generated app or new CLI is implemented.** User source L10: give end users an opinionated set of structured files for business rules, identities and provider adapters, with one human/agent instruction file prescribing how to align a graph to their needs. This implements that idea as a reviewable specification alongside [ED1-r3](nodedispatcher-durable-demo-execution-contract-r3.md) and its [task/proof plan](AD1-DECIDE-plan-r3.md). It does not grant execution authority.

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

The manifest uses `format:'nodeflow.adoption'`, `version:1`, `id`, `revision`, `schemaId:'nodeflow.adoption.v1'` and exactly `files:{rules:'business-rules.json',identities:'identities.json',provider:'provider.json',graph:'graph.json',scenarios:'scenarios.json'}`. IDs/revisions use existing durable identifier syntax. All listed fields are required; extra fields refuse. The instruction/alignment files are fixed names, not configurable executable entry points. Each JSON document has its own listed format/version and required fields. Max eight files, 256KiB per JSON document and 1MiB total structured bytes; one manifest directory, no symlinks, absolute paths, traversal, URLs, remote schema fetching or includes. Reject duplicate JSON keys before ordinary parsing; reject unknown keys, unsafe integers and unsupported versions. These are future validator requirements, not a new parser implemented here.

```json
{
  "format": "nodeflow.adoption",
  "version": 1,
  "id": "equipment-request",
  "revision": "bundle-v1",
  "schemaId": "nodeflow.adoption.v1",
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

Require automaticUnitsMax integer1–10, deniedSkus a nonempty unique subset of the two known SKUs, rejectionPrecedence exactly the fixed three-entry order, and 1–32 uniquely named examples with strict SKU/units/fact/outcome types. Validate examples against the registered pure checks and the actual graph in later proof; an example expectation is an independent reviewed oracle, not generated from a production ternary. Stock/capacity use saved facts; only passing policy may require review. Policy-v2 changes automaticUnitsMax to1 under a new immutable bundle/profile binding. Existing admitted work retains the prior parameter snapshot and implementation.

Rule files do not contain commands to invoke endpoints, allocate revisions or alter terminal policy. New business conditions requiring code need an explicit pure implementation, contract and proof; the framework must report that gap instead of improvising semantics from a description. Production credentials/authentication and arbitrary rule languages remain excluded.

## Identities and order

`identities.json` has exact top-level `{format:'nodeflow.identities',version:1,description,revisionAllocation,order}`. description and revisionAllocation are nonempty text ≤2048 characters each; they explain what the identity represents and how the host serializes revision allocation. `order` is the exact [EffectOrderDeclaration](nodedispatcher-durable-demo-execution-contract-r3.md) schema. No document-supplied workspace value overrides the trusted host scope.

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

`provider.json` exact fields: `format:'nodeflow.provider'`, `version:1`, `provider`, `policyVersion`, `adapterId`, `requestContractId`, `resultContractId`, `timeoutMs`, `evidence:{mode:'read-only-exact-binding',absence:'inconclusive',acceptance:'exact-intent',terminalSettlement:'forbidden'}`. Identifiers use existing grammar; timeoutMs integer1–5000, further capped by pinned node/worker/run budgets. Unknown fields, URLs, commands, credentials and alternate evidence policies refuse.

The authoritative server registry entry for adapterId holds implementationDigest, actual Contract objects and the ED1 `request`, `send`, `validateResult`, `readEvidence` functions. A trusted module is registered by host code; bundle data never imports a module by path. The bundle validator receives only passive registry descriptors and cannot execute adapter factories, send, lookup, SQL or shell commands. Runtime host preparation explicitly supplies the actual server registry after authorization and digest verification.

The instruction file prescribes filling an adapter implementation checklist: request copies library-derived identity; endpoint/credential lookup is server-controlled; send honors AbortSignal without automatic resend; result validation binds full original intent; evidence lookup is read-only and exact; ABSENT/UNAVAILABLE/PENDING remain inconclusive; tests count attempts and effects separately. A service lacking usable evidence needs a documented unsupported capability, not invented success or replacement send permission. Pure provider-description prose cannot certify provider behavior.

## Alignment and binding

One future offline validator entry in the existing equipment CLI, **`validate-adoption --directory <absolute-bundle-directory>`**, loads bounded data through one loader and the existing core validateGraph plus ED1 durable validateRoutedProfileDefinition. Its only write is `alignment.md` after successful path/symlink preflight; it performs no install, build, code generation, DB, worker, HTTP, provider lookup, cleanup or publication. This command does not exist today. Offline success means structurally aligned with registered descriptors, not runtime verified or authorized.

Report format `nodeflow.adoption-alignment`, version1, includes bundle ID/revision, semanticBundleDigest, file byte hashes, schema/version IDs, registry descriptor digests, explicit rule→component/node→scenario coverage, selected resource/sequence meanings, supported graph restrictions, issues `{file,jsonPath,code,message}`, verification level and authority reminder. Issues sorted file/path/code; exit0 only with no issues, exit1 for validation/alignment issues, exit2 for access/tool errors. No partial “valid” report after read failure; retain a clearly invalid report if safe output can be written. No environment values or packet payloads in diagnostics. Rule data and small synthetic examples are not credentials.

Issue codes are `INVALID_BUNDLE` (syntax/shape/type/range), `UNSUPPORTED_VERSION`, `UNKNOWN_FIELD`, `DUPLICATE_KEY`, `UNSAFE_PATH`, `INPUT_TOO_LARGE`, `REFERENCE_UNAVAILABLE`, `RULE_COVERAGE_MISSING`, `GRAPH_INELIGIBLE`, `INPUT_CHANGED` and `IO_UNAVAILABLE`. Map native graph/profile issues to GRAPH_INELIGIBLE with their original code/path in the sanitized message; retain the finite top-level issue contract. IO_UNAVAILABLE uses exit2, other listed issues exit1. Read a bounded detached snapshot with descriptor-based no-symlink access and check source identity/hashes again before writing alignment; concurrent input changes give INPUT_CHANGED, never a stale valid report. Runtime preparation revalidates and pins that same snapshot rather than independently reloading edited files.

`semanticBundleDigest` is SHA256 of canonical `{manifest,rules,identities,provider,graph,scenarios}`, excluding instructions/alignment and formatting. Each file's byte hash is also reported. Trusted build preparation incorporates semanticBundleDigest, registered implementation/contract digests and detached rule parameters into the saved adapter/execution binding. Any semantic change creates a new exact profile; instruction wording alone does not change execution identity. Tool output is not an approval record. Keep the original data/snapshots/digests for old runs; never resolve an old pin from current edited files.

For this example, each registered pure/external implementation binding is H({codeDigest:registeredImplementationDigest,semanticBundleDigest,parameters:detachedRuleParameters}); the runtime registration and identity.bindings use that identical computed value. External adapterImplementationDigest uses its corresponding combined binding. Contract digests retain ED1's separate schema meaning. Compute in trusted host preparation, never accept a digest asserted by bundle prose. Exact old registries/parameters must remain resolvable for old pins.

`scenarios.json` has exact `{format:'nodeflow.adoption-scenarios',version:1,cases:[...]}`. Each of1–64 cases is `{id,ruleIds,procedure,inputs,expected}`: unique identifier id;1–32 unique registered rule IDs; procedure nonempty text≤4096; inputs/expected bounded JSON validated by the registered scenario schema. For equipment expected fields are exact `{businessOutcome,providerRequests,providerEffects,confirmedRevision}`, with outcome from ED1 BusinessState, request/effect counts nonnegative integers≤100 and confirmedRevision null or positive int32. Inputs use a named fixture's admission/decision schema. Every registered rule must map to at least one case; unknown rule/fixture IDs refuse. Registered scenario schemas/fixtures own executable tests; procedure text is reviewed guidance, never a general action-script interpreter. The rule-set descriptor names its rules and scenario schemas, so an offline report can check coverage without executing handlers.

Generic schemas/loader belong to one future equipment adoption module, with domain parameter validation supplied by the registry. T4 owns this bounded offline loader/CLI/report before integrating data into admission; T1 owns shared reusable ordering-declaration/passive-profile validation; T5 owns branch/pure-rule integration; T7 documents the verified interfaces afterwards. There is no backwards dependency on T7 to run T4. The bundle passes data into those owners; it neither replaces nor recompiles the graph runtime. Do not add an executable code generator, general application framework or second app.

## Validation and proof levels

| Level | What can pass | What it does not establish |
| --- | --- | --- |
| Document examples, now | JSON parses, declared fields/links agree, extracted types/golden values agree | Loader/schema implementation, runtime behavior or usability |
| Offline bundle validation, future T4 | Strict schemas, reference/descriptor resolution, rule coverage and supported wiring | Permission to run, real provider guarantees or recovery |
| Native SDK proof, future T1–T3 | Same declaration/runtime across different graph layouts; cross-run order, budget and lifecycle fences | Equipment domain authorization/confirmation |
| Owned equipment runtime proof, future T4–T8 | Real rules/graph/provider/commands/confirmation, failures and recovery | Independent human usability, arbitrary graphs or exactly-once delivery |

Extend C26 in the single ED1 plan: missing/unknown/version/duplicate-key input, traversal/symlink, mismatched registered contract/adapter, rule gap and changed semantic binding refuse before runtime; whitespace-only edits preserve semantic digest; instructions never authorize services. Test two separate JSON shapes selecting the same resource fields and independent resources; T3 proves actual ordering, T4 loader alignment and T7 copied instructions. A human path and agent path use the same input files and assertions, with clear environment/runtime handoffs. A synthetic agent walkthrough is not independent human evidence.

## Adoption procedure

The [shared instruction document](nodedispatcher-adoption-instructions-r1.md) prescribes discovery, editing, alignment review, offline validation, explicit runtime handoff, owned verification and recovery. It is the template for `adoption/INSTRUCTIONS.md` once the planned capabilities exist. Until then it is a design artifact and a structured questionnaire; no command in it grants authorization.
