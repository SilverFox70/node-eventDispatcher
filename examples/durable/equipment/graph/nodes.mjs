import { canonical } from '../adoption/issues.mjs';
export function checkRequest(request, name, parameters) {
    const passed = name === 'policy' ? !parameters.deniedSkus.includes(request.sku) : request.units <= (name === 'stock' ? request.availableUnits : request.deliveryCapacity);
    return {
        request, result: {
            subject: {
                workspaceId: request.workspaceId, requestId: request.requestId, revision: request.revision
            }, check: name, passed, reviewRequired: name === 'policy' && passed && request.units > parameters.automaticUnitsMax, reason: passed ? null : name === 'policy' ? 'policy-denied' : name === 'stock' ? 'insufficient-stock' : 'unavailable-capacity'
        }
    };
}
export function automaticContext(joined) {
    const { request, checks } = checkedContext(joined);
    // T4's explicit automatic subset stops safely on other routes; T5 supplies their business graph.
    if (Object.values(checks).some(c => !c.passed) || checks.policy.reviewRequired)
        throw Error('AUTOMATIC_SUBSET_ONLY');
    return {
        request, checks, route: 'automatic'
    };
}
export function summarize({ operationId, providerResult }) {
    return {
        requestId: providerResult.requestId, revision: providerResult.revision, kind: 'fulfilled', operationId, receiptId: providerResult.receiptId
    };
}
/** Restore only the saved immutable values; never consult current application facts. */
export function checkedContext(joined) {
    const request = joined.policy.request, subject = {
        workspaceId: request.workspaceId, requestId: request.requestId, revision: request.revision
    }, checks = {};
    for (const name of ['policy', 'stock', 'capacity']) {
        const branch = joined[name];
        if (canonical(branch.request) !== canonical(request) || branch.result.check !== name || canonical(branch.result.subject) !== canonical(subject))
            throw Error('CONTEXT_MISMATCH');
        checks[name] = branch.result;
    }
    return {
        request, checks
    };
}
export function validateContext(context, parameters) {
    for (const name of ['policy', 'stock', 'capacity'])
        if (canonical(context.checks[name]) !== canonical(checkRequest(context.request, name, parameters).result))
            throw Error('CONTEXT_MISMATCH');
    return context;
}
function selectedRoute(context) {
    return Object.values(context.checks).some(c => !c.passed) ? 'rejected' : context.checks.policy.reviewRequired ? 'review' : 'automatic';
}
export function classify(joined, parameters) {
    const context = validateContext(checkedContext(joined), parameters);
    return {
        ...context, route: selectedRoute(context)
    };
}
function selected(value, route, parameters) {
    validateContext(value, parameters);
    if (value.route !== route || selectedRoute(value) !== route)
        throw Error('CONTEXT_MISMATCH');
    return {
        request: value.request, checks: value.checks
    };
}
export function acceptAutomatic(value, parameters) { return {
    ...selected(value, 'automatic', parameters), route: 'automatic'
}; }
export function reviewContext(value, parameters) { return selected(value, 'review', parameters); }
export function reject(value, parameters) {
    const { request, checks } = selected(value, 'rejected', parameters);
    const reason = checks[parameters.rejectionPrecedence.find(n => !checks[n].passed)].reason;
    return {
        requestId: request.requestId, revision: request.revision, kind: 'rejected', reason, checks
    };
}
function reviewedContext(value, decision, parameters) {
    const context = validateContext(value.context, parameters);
    if (value.decision.decision !== decision || selectedRoute(context) !== 'review')
        throw Error('CONTEXT_MISMATCH');
    return context;
}
export function approve(value, parameters) { return {
    ...reviewedContext(value, 'approve', parameters), route: 'review-approved'
}; }
export function decline(value, parameters) {
    const { request, checks } = reviewedContext(value, 'decline', parameters);
    return {
        requestId: request.requestId, revision: request.revision, kind: 'declined', checks
    };
}
