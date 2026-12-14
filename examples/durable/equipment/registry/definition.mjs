import { fixtures } from './fixtures.mjs';
import { graphComponents } from './graph-components.mjs';
import { descriptors, presets } from './contracts.mjs';
const port = id => ({
    contractId: id, representationId: 'json@1', schema: descriptors[id].schema
});
const component = (id, title, inputs, outputs) => ({
    id, version: 1, title, description: '', in: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, port(v)])), out: Object.fromEntries(Object.entries(outputs).map(([k, v]) => [k, port(v)]))
});
const names = ['policy', 'stock', 'capacity'];
const operatorText = {
    broadcast: ['Broadcast', 'Explicit bounded fan-out'], filter: ['Filter', 'Serial predicate routing'], merge: ['Merge', 'Bounded readiness-ordered fan-in'], 'join-by-key': ['Join by key', 'Bounded job/key result collation'], wait: ['Durable wait', 'Wait for an authorized signal']
};
export const catalog = {
    version: 1, components: graphComponents.map(c => {
        const input = c.inputs ?? (c.operator === 'merge' ? Object.fromEntries(c.ports.map(n => [n, c.input])) : {
            in: c.input
        });
        const output = c.operator === 'broadcast' ? Object.fromEntries(c.ports.map(n => [n, c.input])) : {
            out: c.output ?? c.input
        };
        const [title, description] = operatorText[c.operator] ?? [c.id.split('.').at(-1), ''];
        return {
            ...component(c.id, title, input, output), description
        };
    })
};
export const sourceManifest = [
    {
        id: 'rules', files: ['registry/contracts.mjs', 'graph/nodes.mjs']
    },
    {
        id: 'graph', files: ['graph/runtime.mjs', 'registry/graph-components.mjs']
    },
    {
        id: 'provider', files: ['provider/adapter.mjs']
    },
    {
        id: 'fixtures', files: ['registry/fixtures.mjs']
    },
    {
        id: 'adoption-host', files: ['adoption/issues.mjs', 'adoption/json.mjs', 'adoption/files.mjs', 'adoption/documents.mjs', 'adoption/index-schema.mjs', 'adoption/index.mjs', 'adoption/assemble.mjs', 'adoption/loader.mjs', 'registry/definition.mjs', 'registry/build-index.mjs', 'registry/server.mjs', 'registry/installation.mjs', 'host/admission.mjs', 'host/confirmation.mjs', 'host/index.mjs', 'host/review.mjs', 'host/access.mjs', 'host/command-contract.mjs', 'host/commands.mjs', 'host/view-facts.mjs', 'host/projection.mjs', 'host/saved-definition.mjs', 'host/schema.sql', 'provider/service.mjs', 'cli/main.mjs', 'cli/runtime.mjs']
    },
];
export function definition() {
    return {
        format: 'nodeflow.adoption-descriptors', version: 1, id: 'equipment-registry', revision: 'registry-v1', catalog,
        contracts: Object.values(descriptors),
        components: graphComponents.map(c => ({
            component: c.id + '@1', sourceUnitId: c.operator || c.external ? 'graph' : 'rules', execution: c.external ? 'external' : 'pure', ...(c.external ? {
                adapterId: 'equipment-dispatch-adapter-v1'
            } : {
                operator: c.operator ?? null
            })
        })),
        ruleSets: [{
                id: 'equipment-checks-v1', parameterContractId: 'equipment-parameters@1', rules: names.map(n => ({
                    id: n, component: 'equipment.' + n + '@1', minNodes: 1, maxNodes: 1
                })), policies: presets, fixtureIds: fixtures.map(f => f.id)
            }],
        providers: [{
                adapterId: 'equipment-dispatch-adapter-v1', provider: 'equipment-dispatch-v1', sourceUnitId: 'provider', requestContractId: 'equipment-dispatch-request-v1@1', resultContractId: 'equipment-dispatch-result-v1@1', policyIds: presets.map(p => p.id), timeoutCeilingMs: 5000
            }],
    };
}
