import './installation.mjs';
import { z } from 'zod';
export const id = z.string().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/);
export const reference = z.string().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/);
export const integer = z.number().int().min(0).max(2147483647);
export const revision = integer.min(1);
export const policyId = z.enum(['policy-v1', 'policy-v2']);
export const admission = z.strictObject({
    jobId: id, requestId: id, expectedRevision: revision.max(2147483646), sku: z.enum(['starter-kit', 'restricted-kit']), units: integer.min(1).max(10), zone: z.enum(['north', 'south'])
});
const wireId = z.string().min(1).max(128);
export const request = z.strictObject({
    workspaceId: wireId, requestId: wireId, revision, sku: z.enum(['starter-kit', 'restricted-kit']), units: integer.min(1).max(10), zone: z.enum(['north', 'south']), catalogRevision: z.literal('catalog-v1'), availableUnits: integer, deliveryCapacity: integer, policyVersion: policyId
});
export const subject = z.strictObject({
    workspaceId: wireId, requestId: wireId, revision
});
export const check = z.strictObject({
    subject, check: z.enum(['policy', 'stock', 'capacity']), passed: z.boolean(), reviewRequired: z.boolean(), reason: z.enum(['policy-denied', 'insufficient-stock', 'unavailable-capacity']).nullable()
});
export const checked = z.strictObject({
    request, result: check
});
export const joined = z.strictObject({
    policy: checked, stock: checked, capacity: checked
});
export const checks = z.strictObject({
    policy: check, stock: check, capacity: check
});
export const context = z.strictObject({
    request, checks
});
export const decision = z.strictObject({
    decision: z.enum(['approve', 'decline'])
});
export const reviewed = z.strictObject({
    context, decision
});
export const classified = z.strictObject({
    request, checks, route: z.enum(['automatic', 'rejected', 'review'])
});
export const accepted = z.strictObject({
    request, checks, route: z.enum(['automatic', 'review-approved'])
});
export const payload = z.strictObject({
    workspaceId: wireId, requestId: wireId, revision, sku: z.enum(['starter-kit', 'restricted-kit']), units: integer.min(1).max(10), zone: z.enum(['north', 'south']), businessKey: wireId
});
export const success = z.strictObject({
    accepted: z.literal(true), workspaceId: wireId, requestId: wireId, revision, businessKey: wireId, receiptId: wireId
});
export const envelope = z.strictObject({
    operationId: wireId, providerResult: success
});
export const business = z.union([
    z.strictObject({
        requestId: wireId, revision, kind: z.literal('fulfilled'), operationId: wireId, receiptId: wireId
    }),
    z.strictObject({
        requestId: wireId, revision, kind: z.literal('rejected'), reason: z.enum(['policy-denied', 'insufficient-stock', 'unavailable-capacity']), checks
    }),
    z.strictObject({
        requestId: wireId, revision, kind: z.literal('declined'), checks
    }),
]);
export const parameters = z.strictObject({
    automaticUnitsMax: integer.min(1).max(10), deniedSkus: z.array(z.enum(['starter-kit', 'restricted-kit'])).min(1).max(2), rejectionPrecedence: z.array(z.enum(['policy', 'stock', 'capacity'])).length(3)
});
export const expected = z.strictObject({
    businessOutcome: z.enum(['checking', 'review', 'rejected', 'declined', 'awaiting-effect', 'uncertain', 'confirmed', 'obsolete', 'stopped']), providerRequests: integer.max(100), providerEffects: integer.max(100), confirmedRevision: revision.nullable(), effectOrder: z.array(z.strictObject({
        requestId: id, revisions: z.array(revision).max(100)
    })).max(32), forbiddenEffects: z.array(z.enum(['unlisted-provider-effect', 'resend-after-possible-permit', 'postterminal-output', 'stale-confirmation'])).max(4)
});
export const reviewedInput = z.strictObject({
    requestId: id, jobIds: z.array(id).length(2), expectedRevision: z.literal(1), firstUnits: z.literal(3), secondUnits: z.literal(2), zone: z.literal('north'), firstDecision: z.enum(['approve', 'decline'])
});
export const schemas = {
    'equipment-recipe-input@1': admission, 'equipment-review-recipe-input@1': z.strictObject({
        command: admission, decision
    }), 'equipment-invalid-input@1': admission.extend({
        units: z.literal(0)
    }), 'equipment-forbidden-input@1': z.strictObject({
        command: admission, principal: z.enum(['viewer', 'foreign'])
    }), 'equipment-context@1': context, 'equipment-decision@1': decision, 'equipment-reviewed@1': reviewed, 'equipment-classified@1': classified, 'equipment-request@1': request, 'equipment-check@1': check, 'equipment-checked@1': checked, 'equipment-joined@1': joined, 'equipment-accepted@1': accepted, 'equipment-dispatch-request-v1@1': payload, 'equipment-dispatch-result-v1@1': success, 'equipment-envelope@1': envelope, 'equipment-business@1': business, 'equipment-parameters@1': parameters, 'equipment-auto-v1-input@1': admission.extend({
        sku: z.literal('starter-kit'), units: integer.min(1).max(2)
    }), 'equipment-auto-v2-input@1': admission.extend({
        sku: z.literal('starter-kit'), units: z.literal(1)
    }), 'equipment-reviewed-input@1': reviewedInput, 'equipment-observations@1': expected
};
export const descriptors = Object.fromEntries(Object.entries(schemas).map(([id, schema]) => [id, {
        id, representationId: 'json@1', schema: JSON.parse(JSON.stringify(z.toJSONSchema(schema, {
            target: 'draft-2020-12', unrepresentable: 'throw', cycles: 'throw', reused: 'inline', metadata: z.registry()
        })))
    }]));
export const presets = ['policy-v1', 'policy-v2'].map((id, index) => ({
    id, parameters: {
        automaticUnitsMax: index === 0 ? 2 : 1, deniedSkus: ['restricted-kit'], rejectionPrecedence: ['policy', 'stock', 'capacity']
    }, adapterId: 'equipment-dispatch-adapter-v1'
}));
descriptors['equipment-joined@1'].schema = {
    type: 'object', additionalProperties: false, properties: Object.fromEntries(['policy', 'stock', 'capacity'].map(name => [name, descriptors['equipment-checked@1'].schema])), required: ['policy', 'stock', 'capacity']
};
descriptors['equipment-reviewed@1'].schema = {
    type: 'object', additionalProperties: false, properties: {
        context: descriptors['equipment-context@1'].schema, decision: descriptors['equipment-decision@1'].schema
    }, required: ['context', 'decision']
};
