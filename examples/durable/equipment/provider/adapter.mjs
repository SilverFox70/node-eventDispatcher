import { validateContext } from '../graph/nodes.mjs';
import { id } from '../registry/contracts.mjs';
import { digest } from '../adoption/issues.mjs';
export function externalAdapter({ origin, token, implementationDigest, contracts, parameters }) {
    const endpoint = new URL(origin);
    if (endpoint.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(endpoint.hostname) || endpoint.pathname !== '/' || endpoint.search || endpoint.username || endpoint.password || endpoint.hash)
        throw Error('VERSION_UNAVAILABLE');
    const requestContract = contracts['equipment-dispatch-request-v1@1'], resultContract = contracts['equipment-dispatch-result-v1@1'];
    return {
        implementationDigest, requestContract, resultContract,
        request(input, identity) {
            validateContext(input.value, parameters);
            const { request, checks, route } = input.value;
            if (route !== (checks.policy.reviewRequired ? 'review-approved' : 'automatic') || Object.values(checks).some(c => !c.passed) || request.policyVersion !== identity.policyVersion)
                throw Error('CONTEXT_MISMATCH');
            const { workspaceId, requestId, revision, sku, units, zone } = request;
            return {
                ...identity, policy: 'reconcile-required', payload: {
                    workspaceId, requestId, revision, sku, units, zone, businessKey: identity.businessKey
                }
            };
        },
        async send(request, signal) {
            const response = await fetch(new URL('/dispatch', endpoint), {
                method: 'POST', redirect: 'manual', headers: {
                    authorization: 'Bearer ' + token, 'content-type': 'application/json'
                }, body: JSON.stringify(request.payload), signal
            });
            if (!response.ok)
                throw Error('PROVIDER_UNAVAILABLE');
            return response.json();
        },
        validateResult(value, request) {
            if (!resultContract.validate(value) || !id.safeParse(value?.receiptId).success || ['workspaceId', 'requestId', 'revision', 'businessKey'].some(k => value[k] !== request.payload[k]))
                throw Error('INVALID_PROVIDER_EVIDENCE');
            return value;
        },
        async readEvidence(binding) {
            const response = await fetch(new URL('/evidence/' + encodeURIComponent(binding.businessKey), endpoint), {
                redirect: 'manual', headers: {
                    authorization: 'Bearer ' + token
                }, signal: AbortSignal.timeout(5000)
            });
            if (response.status === 404)
                return {
                    kind: 'inconclusive', binding, evidenceRef: 'equipment-absent', reason: 'ABSENT', reviewAfterMs: 1000
                };
            if (!response.ok)
                return {
                    kind: 'inconclusive', binding, evidenceRef: 'equipment-unavailable', reason: 'UNAVAILABLE', reviewAfterMs: 1000
                };
            const { value, payload } = await response.json();
            const exact = payload.businessKey === binding.businessKey && payload.revision === binding.resourceRevision && digest({
                provider: binding.provider, businessKey: binding.businessKey, resourceKey: binding.resourceKey, revision: binding.resourceRevision, policyVersion: binding.policyVersion, policy: 'reconcile-required', payload
            }) === binding.fingerprint && resultContract.validate(value) && id.safeParse(value?.receiptId).success && ['workspaceId', 'requestId', 'revision', 'businessKey'].every(k => value[k] === payload[k]);
            if (!exact)
                throw Error('INVALID_PROVIDER_EVIDENCE');
            return {
                kind: 'succeeded', binding, evidenceRef: value.receiptId, value
            };
        },
    };
}
