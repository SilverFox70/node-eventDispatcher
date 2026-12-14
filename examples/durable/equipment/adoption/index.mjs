import fs from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { validateCatalog } from 'event-driven-design/model';
import { indexSchema } from './index-schema.mjs';
import { presets } from '../registry/contracts.mjs';
import { parse, requireValue as need, digest, canonical, hash } from './issues.mjs';
export function unique(values, key = value => value) { return new Set(values.map(key)).size === values.length; }
export function validateIndex(input) {
    need(input?.version === 1, 'UNSUPPORTED_VERSION', 'descriptor-index.json');
    const index = parse(indexSchema, input, 'descriptor-index.json');
    const { descriptorDigest, ...body } = index;
    need(digest(body) === descriptorDigest, 'REGISTRY_MISMATCH');
    const maps = {};
    for (const [name, key] of [['sourceUnits', 'id'], ['components', 'component'], ['contracts', 'id'], ['ruleSets', 'id'], ['providers', 'adapterId'], ['fixtures', 'id']]) {
        need(unique(index[name], v => v[key]), 'REGISTRY_MISMATCH');
        maps[name] = new Map(index[name].map(v => [v[key], v]));
    }
    const ref = (name, key) => { const value = maps[name].get(key); need(value, 'REFERENCE_UNAVAILABLE'); return value; };
    for (const unit of index.sourceUnits) {
        need(unique(unit.files, f => f.path) && unit.files.every(f => /^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(f.path) && !f.path.split('/').some(v => ['.', '..'].includes(v))), 'UNSAFE_PATH');
        const files = [...unit.files].sort((a, b) => a.path.localeCompare(b.path));
        need(canonical(files) === canonical(unit.files) && digest({
            files
        }) === unit.codeDigest, 'REGISTRY_MISMATCH');
    }
    need(canonical([...index.sourceUnits].sort((a, b) => a.id.localeCompare(b.id))) === canonical(index.sourceUnits) && digest(index.sourceUnits) === index.sourceDigest, 'REGISTRY_MISMATCH');
    need(validateCatalog(index.catalog).ok, 'REGISTRY_MISMATCH');
    const catalog = new Map(index.catalog.components.map(c => [c.id + '@' + c.version, c]));
    for (const c of index.components) {
        ref('sourceUnits', c.sourceUnitId);
        need(catalog.has(c.component), 'REFERENCE_UNAVAILABLE');
        if (c.execution === 'external')
            ref('providers', c.adapterId);
    }
    need(catalog.size === index.components.length, 'REGISTRY_MISMATCH');
    for (const c of index.contracts) {
        need(validateCatalog({
            version: 1, components: [{
                    id: 'schema-check', version: 1, title: 'Schema', description: '', in: {
                        in: {
                            contractId: c.id, representationId: c.representationId, schema: c.schema
                        }
                    }, out: {}
                }]
        }).ok, 'REGISTRY_MISMATCH');
    }
    for (const c of index.catalog.components)
        for (const port of [...Object.values(c.in), ...Object.values(c.out), ...(c.configuration ? [c.configuration] : [])]) {
            const contract = ref('contracts', port.contractId);
            need(canonical(contract.schema) === canonical(port.schema), 'REGISTRY_MISMATCH');
        }
    for (const provider of index.providers) {
        ref('sourceUnits', provider.sourceUnitId);
        ref('contracts', provider.requestContractId);
        ref('contracts', provider.resultContractId);
        need(unique(provider.policyIds), 'REGISTRY_MISMATCH');
        for (const policy of provider.policyIds)
            need(index.ruleSets.some(r => r.policies.some(p => p.id === policy && p.adapterId === provider.adapterId)), 'REGISTRY_MISMATCH');
    }
    for (const rules of index.ruleSets) {
        const schema = z.fromJSONSchema(ref('contracts', rules.parameterContractId).schema);
        need(unique(rules.rules, r => r.id) && unique(rules.policies, p => p.id) && unique(rules.fixtureIds), 'REGISTRY_MISMATCH');
        for (const rule of rules.rules) {
            ref('components', rule.component);
            need(rule.minNodes <= rule.maxNodes, 'REGISTRY_MISMATCH');
        }
        if (rules.id === 'equipment-checks-v1')
            need(canonical(rules.policies) === canonical(presets), 'POLICY_CONFLICT', 'descriptor-index.json');
        for (const policy of rules.policies) {
            need(schema.safeParse(policy.parameters).success && ref('providers', policy.adapterId).policyIds.includes(policy.id), 'REGISTRY_MISMATCH');
        }
        need(canonical([...rules.fixtureIds].sort()) === canonical(index.fixtures.filter(f => f.ruleSetId === rules.id).map(f => f.id).sort()), 'REGISTRY_MISMATCH');
    }
    for (const fixture of index.fixtures) {
        ref('sourceUnits', fixture.sourceUnitId);
        const rules = ref('ruleSets', fixture.ruleSetId);
        need(unique(fixture.ruleIds) && fixture.ruleIds.every(id => rules.rules.some(r => r.id === id)) && unique(fixture.policySchemas, p => p.policyId), 'REGISTRY_MISMATCH');
        for (const pair of fixture.policySchemas) {
            need(rules.policies.some(p => p.id === pair.policyId), 'REGISTRY_MISMATCH');
            ref('contracts', pair.inputContractId);
            ref('contracts', pair.expectedContractId);
        }
    }
    return index;
}
/** Fixed build-owned files only. Never use a bundle-supplied path or discover dependencies. */
export async function verifySources(index, root) {
    for (const unit of index.sourceUnits)
        for (const file of unit.files) {
            const path = join(root, file.path);
            const stat = await fs.lstat(path);
            need(stat.isFile() && await fs.realpath(path) === path && hash(await fs.readFile(path)) === file.sha256, 'VERSION_UNAVAILABLE');
        }
}
