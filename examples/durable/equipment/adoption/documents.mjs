import { z } from 'zod';
import { id, integer, reference, parameters } from '../registry/contracts.mjs';
const format = (name, version, fields) => z.strictObject({
    format: z.literal(name), version: z.literal(version), ...fields
});
export const fixedFiles = {
    rules: 'business-rules.json', identities: 'identities.json', provider: 'provider.json', graph: 'graph.json', scenarios: 'scenarios.json'
};
export const manifestSchema = format('nodeflow.adoption', 2, {
    id, revision: id, schemaId: z.literal('nodeflow.adoption.v2'), registry: z.strictObject({
        id, revision: id, descriptorDigest: z.string().regex(/^[a-f0-9]{64}$/)
    }), files: z.strictObject(Object.fromEntries(Object.entries(fixedFiles).map(([key, file]) => [key, z.literal(file)])))
});
export const rulesSchema = format('nodeflow.business-rules', 1, {
    policyId: id, ruleSetId: id, parameters, examples: z.array(z.strictObject({
        id, sku: z.enum(['starter-kit', 'restricted-kit']), units: integer.min(1).max(10), availableUnits: integer, deliveryCapacity: integer, expected: z.enum(['automatic', 'review', 'policy-denied', 'insufficient-stock', 'unavailable-capacity'])
    })).min(1).max(32)
});
export const identitiesSchema = format('nodeflow.identities', 1, {
    description: z.string().min(1).max(2048), revisionAllocation: z.string().min(1).max(2048), order: z.unknown()
});
export const providerSchema = format('nodeflow.provider', 1, {
    provider: id, policyVersion: id, adapterId: id, requestContractId: reference, resultContractId: reference, timeoutMs: integer.min(1).max(5000), evidence: z.strictObject({
        mode: z.literal('read-only-exact-binding'), absence: z.literal('inconclusive'), acceptance: z.literal('exact-intent'), terminalSettlement: z.literal('forbidden')
    })
});
export const scenariosSchema = format('nodeflow.adoption-scenarios', 2, {
    cases: z.array(z.strictObject({
        id, fixtureId: id, ruleIds: z.array(id).min(1).max(32), procedure: z.string().min(1).max(4096), inputs: z.unknown(), expected: z.unknown()
    })).min(1).max(64)
});
