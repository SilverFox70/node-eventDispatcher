import { z } from 'zod';
import { id, reference } from '../registry/contracts.mjs';
const digest = z.string().regex(/^[a-f0-9]{64}$/), list = value => z.array(value).max(4096);
const contract = z.strictObject({
    id: reference, representationId: z.literal('json@1'), schema: z.record(z.string(), z.unknown())
});
const port = z.strictObject({
    contractId: reference, representationId: z.literal('json@1'), schema: z.record(z.string(), z.unknown())
});
const component = z.strictObject({
    id, version: z.number().int().positive(), title: z.string(), description: z.string(), in: z.record(z.string(), port), out: z.record(z.string(), port), configuration: port.optional(), effects: z.array(z.string()).optional(), requiredDependencies: z.array(z.string()).optional(), examples: z.array(z.unknown()).optional()
});
const pure = z.strictObject({
    component: reference, sourceUnitId: id, execution: z.literal('pure'), operator: z.enum(['broadcast', 'filter', 'merge', 'join-by-key', 'wait']).nullable()
});
const external = z.strictObject({
    component: reference, sourceUnitId: id, execution: z.literal('external'), adapterId: id
});
const schemaPair = z.strictObject({
    policyId: id, inputContractId: reference, expectedContractId: reference
});
export const indexSchema = z.strictObject({
    format: z.literal('nodeflow.adoption-descriptors'), version: z.literal(1), id, revision: id, descriptorDigest: digest, sourceDigest: digest,
    sourceUnits: list(z.strictObject({
        id, files: list(z.strictObject({
            path: z.string().min(1), sha256: digest
        })), codeDigest: digest
    })),
    catalog: z.strictObject({
        version: z.union([z.literal(1), z.literal(2)]), components: list(component)
    }), components: list(z.union([pure, external])), contracts: list(contract),
    ruleSets: z.array(z.strictObject({
        id, parameterContractId: reference, rules: list(z.strictObject({
            id, component: reference, minNodes: z.number().int().min(1).max(32), maxNodes: z.number().int().min(1).max(32)
        })), policies: list(z.strictObject({
            id, parameters: z.unknown(), adapterId: id
        })), fixtureIds: list(id)
    })).max(64),
    providers: z.array(z.strictObject({
        adapterId: id, provider: id, sourceUnitId: id, requestContractId: reference, resultContractId: reference, policyIds: list(id), timeoutCeilingMs: z.number().int().min(1).max(5000)
    })).max(64),
    fixtures: z.array(z.strictObject({
        id, ruleSetId: id, ruleIds: list(id), policySchemas: list(schemaPair), sourceUnitId: id
    })).max(128),
});
