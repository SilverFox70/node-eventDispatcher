import { z } from 'zod';
import { validateRoutedProfileDefinition } from 'event-driven-design-durable/model';
import { AdoptionIssue, digest, canonical, requireValue as need, parse } from './issues.mjs';
import { unique } from './index.mjs';
import { manifestSchema, rulesSchema, identitiesSchema, providerSchema, scenariosSchema } from './documents.mjs';
import { presets } from '../registry/contracts.mjs';
export function assemble(documents, index) {
    const bundle = {
        manifest: parse(manifestSchema, documents.manifest, 'manifest.json'), rules: parse(rulesSchema, documents.rules, 'business-rules.json'), identities: parse(identitiesSchema, documents.identities, 'identities.json'), provider: parse(providerSchema, documents.provider, 'provider.json'), graph: documents.graph, scenarios: parse(scenariosSchema, documents.scenarios, 'scenarios.json')
    };
    const { manifest, rules, provider, graph, scenarios } = bundle;
    need(canonical(manifest.registry) === canonical({
        id: index.id, revision: index.revision, descriptorDigest: index.descriptorDigest
    }), 'REGISTRY_MISMATCH', 'manifest.json');
    const ruleSet = index.ruleSets.find(r => r.id === rules.ruleSetId);
    need(ruleSet, 'REFERENCE_UNAVAILABLE', 'business-rules.json');
    const policy = ruleSet.policies.find(p => p.id === rules.policyId), preset = presets.find(p => p.id === rules.policyId);
    need(policy && preset && canonical(policy) === canonical(preset) && canonical(rules.parameters) === canonical(policy.parameters) && rules.policyId === provider.policyVersion && policy.adapterId === provider.adapterId, 'POLICY_CONFLICT', 'business-rules.json');
    need(unique(rules.examples, e => e.id) && unique(rules.parameters.deniedSkus), 'INVALID_BUNDLE', 'business-rules.json');
    const declared = index.providers.find(p => p.adapterId === provider.adapterId);
    need(declared, 'REFERENCE_UNAVAILABLE', 'provider.json');
    need(['provider', 'requestContractId', 'resultContractId'].every(k => declared[k] === provider[k]) && provider.timeoutMs <= declared.timeoutCeilingMs, 'POLICY_CONFLICT', 'provider.json');
    const semanticBundleDigest = digest(bundle), units = new Map(index.sourceUnits.map(u => [u.id, u]));
    const templates = new Map(index.components.map(c => [c.component, c]));
    const contracts = new Map(index.contracts.map(c => [c.id, c]));
    const implementation = sourceUnitId => digest({
        codeDigest: units.get(sourceUnitId).codeDigest, semanticBundleDigest, parameters: rules.parameters
    });
    need(graph && Array.isArray(graph.nodes), 'GRAPH_INELIGIBLE', 'graph.json');
    const adapters = [], bindings = [];
    for (const component of new Set(graph.nodes.map(n => n.component))) {
        const template = templates.get(component);
        need(template, 'REFERENCE_UNAVAILABLE', 'graph.json');
        const implementationDigest = implementation(template.sourceUnitId), descriptor = index.catalog.components.find(c => c.id + '@' + c.version === component);
        bindings.push({
            component, implementationDigest, contractsDigest: digest({
                in: descriptor.in, out: descriptor.out, configuration: descriptor.configuration ?? null
            })
        });
        if (template.execution === 'pure')
            adapters.push({
                component, implementationDigest, adapterVersion: 1, replayPolicy: 'pure', ...(template.operator ? {
                    operator: template.operator
                } : {})
            });
        else {
            need(template.adapterId === provider.adapterId && graph.nodes.filter(n => n.component === component).every(n => n.taskTimeoutMs === provider.timeoutMs), 'POLICY_CONFLICT', 'graph.json');
            adapters.push({
                component, implementationDigest, adapterVersion: 2, execution: 'external', order: bundle.identities.order, binding: {
                    provider: provider.provider, policyVersion: provider.policyVersion, requestContractDigest: digest(contracts.get(provider.requestContractId)), resultContractDigest: digest(contracts.get(provider.resultContractId)), adapterImplementationDigest: implementation(declared.sourceUnitId), prePermitClaimLimit: 3
                }
            });
        }
    }
    const native = validateRoutedProfileDefinition(graph, index.catalog, adapters);
    if (!native.ok) {
        const first = native.issues[0];
        const error = new AdoptionIssue('GRAPH_INELIGIBLE', 'graph.json', first.path);
        error.nativeCode = first.code;
        throw error;
    }
    // Native eligibility is shared; this is the equipment host's explicit I/O boundary.
    for (const [direction, name, contractId] of [
        ['inputs', 'in', 'equipment-request@1'],
        ['outputs', 'result', 'equipment-business@1'],
    ]) {
        const exposed = graph[direction];
        need(Object.keys(exposed).length === 1 && Object.hasOwn(exposed, name),
            'GRAPH_INELIGIBLE', 'graph.json', '$.' + direction);
        const endpoint = exposed[name], node = graph.nodes.find(n => n.id === endpoint.node);
        const descriptor = index.catalog.components.find(c => c.id + '@' + c.version === node.component);
        const port = descriptor[direction === 'inputs' ? 'in' : 'out'][endpoint.port];
        need(port.contractId === contractId, 'GRAPH_INELIGIBLE', 'graph.json', '$.' + direction + '.' + name);
    }
    const mapping = [];
    for (const rule of ruleSet.rules) {
        const nodes = graph.nodes.filter(n => n.component === rule.component).map(n => n.id);
        need(nodes.length >= rule.minNodes && nodes.length <= rule.maxNodes, 'RULE_GRAPH_MISMATCH', 'graph.json');
        mapping.push({
            ruleId: rule.id, component: rule.component, nodes, cases: []
        });
    }
    need(unique(scenarios.cases, c => c.id), 'INVALID_BUNDLE', 'scenarios.json');
    for (const c of scenarios.cases) {
        const fixture = index.fixtures.find(f => f.id === c.fixtureId);
        need(fixture && fixture.ruleSetId === ruleSet.id, 'REFERENCE_UNAVAILABLE', 'scenarios.json');
        const pair = fixture.policySchemas.find(p => p.policyId === rules.policyId);
        need(pair, 'POLICY_CONFLICT', 'scenarios.json');
        need(unique(c.ruleIds) && c.ruleIds.every(id => fixture.ruleIds.includes(id) && ruleSet.rules.some(r => r.id === id)), 'REFERENCE_UNAVAILABLE', 'scenarios.json');
        parse(z.fromJSONSchema(contracts.get(pair.inputContractId).schema), c.inputs, 'scenarios.json');
        const expected = parse(z.fromJSONSchema(contracts.get(pair.expectedContractId).schema), c.expected, 'scenarios.json');
        need(expected.providerRequests >= expected.providerEffects && unique(expected.effectOrder, e => e.requestId) && unique(expected.forbiddenEffects), 'INVALID_BUNDLE', 'scenarios.json');
        let effects = 0;
        for (const e of expected.effectOrder) {
            need(e.revisions.every((v, i) => !i || e.revisions[i - 1] < v), 'INVALID_BUNDLE', 'scenarios.json');
            effects += e.revisions.length;
        }
        need(effects === expected.providerEffects && effects <= 100 && (!Array.isArray(c.inputs.jobIds) || unique(c.inputs.jobIds)), 'INVALID_BUNDLE', 'scenarios.json');
        for (const row of mapping)
            if (c.ruleIds.includes(row.ruleId))
                row.cases.push(c.id);
    }
    need(mapping.every(row => row.cases.length), 'RULE_COVERAGE_MISSING', 'scenarios.json');
    return {
        bundle, semanticBundleDigest, adapters, bindings, mapping
    };
}
