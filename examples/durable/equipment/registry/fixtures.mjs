import './installation.mjs';
/** Passive fixture/schema registrations; owning tests execute these fixed recipes. */
export const fixtures = [
    {
        id: 'equipment-auto-v1', ruleSetId: 'equipment-checks-v1', ruleIds: ['policy', 'stock', 'capacity'], sourceUnitId: 'fixtures', policySchemas: [
            {
                policyId: 'policy-v1', inputContractId: 'equipment-auto-v1-input@1', expectedContractId: 'equipment-observations@1'
            },
            {
                policyId: 'policy-v2', inputContractId: 'equipment-auto-v2-input@1', expectedContractId: 'equipment-observations@1'
            },
        ]
    },
    {
        id: 'equipment-reviewed-order-v1', ruleSetId: 'equipment-checks-v1', ruleIds: ['policy', 'stock', 'capacity'], sourceUnitId: 'fixtures', policySchemas: [{
                policyId: 'policy-v1', inputContractId: 'equipment-reviewed-input@1', expectedContractId: 'equipment-observations@1'
            }]
    },
];
export const recipeFixtures = ['policy-reject', 'stock-reject', 'capacity-reject', 'review-approve', 'review-decline', 'invalid', 'forbidden'].map(name => ({
    id: 'equipment-' + name + '-v1', ruleSetId: 'equipment-checks-v1', ruleIds: ['policy', 'stock', 'capacity'], sourceUnitId: 'fixtures', policySchemas: ['policy-v1', 'policy-v2'].map(policyId => ({
        policyId, inputContractId: name.startsWith('review-') ? 'equipment-review-recipe-input@1' : name === 'invalid' ? 'equipment-invalid-input@1' : name === 'forbidden' ? 'equipment-forbidden-input@1' : 'equipment-recipe-input@1', expectedContractId: 'equipment-observations@1'
    }))
}));
fixtures.push(...recipeFixtures);
