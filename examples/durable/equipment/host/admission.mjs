import { captureDefinition } from './saved-definition.mjs';
import { packet } from 'event-driven-design';
import { admission, id } from '../registry/contracts.mjs';
import { digest, freeze } from '../adoption/issues.mjs';
export function fail(code) { throw Object.assign(Error(code), {
    code
}); }
export function principal(value) {
    if (!value || !id.safeParse(value.workspaceId).success || !id.safeParse(value.actorId).success || !Array.isArray(value.capabilities) || value.capabilities.some(c=>typeof c!=='string'))
        fail('NOT_FOUND');
    return value;
}
/** The principal and runtime are server-owned; neither comes from command JSON. */
export async function admit(host, actor, value) {
    const parsed = admission.safeParse(value);
    if (!parsed.success)
        fail('INVALID_COMMAND');
    const command = parsed.data, scope = principal(actor), fingerprint = digest(command);
    return host.store.withDurableTransaction(scope.workspaceId, async (tx) => {
        const { rows: [request] } = await tx.query('SELECT * FROM equipment.requests WHERE workspace_id=$1 AND request_id=$2 FOR UPDATE', [scope.workspaceId, command.requestId]);
        if (!request || request.requester_id !== scope.actorId)
            fail('NOT_FOUND');
        if (!scope.capabilities?.includes('admit'))
            fail('FORBIDDEN');
        const { rows: [old] } = await tx.query('SELECT fingerprint,response FROM equipment.admissions WHERE workspace_id=$1 AND job_id=$2', [scope.workspaceId, command.jobId]);
        if (old) {
            if (old.fingerprint !== fingerprint)
                fail('INPUT_CONFLICT');
            return freeze(old.response);
        }
        if (request.revision !== command.expectedRevision)
            fail('REVISION_CONFLICT');
        const runtime = host.current();
        if (!runtime)
            fail('VERSION_UNAVAILABLE');
        const rootValue = {
            workspaceId: scope.workspaceId, requestId: command.requestId, revision: request.revision + 1, sku: command.sku, units: command.units, zone: command.zone, catalogRevision: 'catalog-v1', availableUnits: 6, deliveryCapacity: command.zone === 'north' ? 6 : 0, policyVersion: runtime.policyId
        };
        const root = packet(rootValue, {
            jobId: command.jobId, key: 'eqp1:' + digest({
                workspaceId: scope.workspaceId, requestId: command.requestId, revision: rootValue.revision
            })
        });
        const revisionId='equipment-automatic-v1';
        const sourceManifest=captureDefinition(runtime,revisionId);
        const staged = await tx.stageRouted({
            jobId: command.jobId, revisionId, timing: {
                timeoutMs: 120000
            }, inputs: {
                in: [root]
            }
        }, runtime.profile);
        const response = {
            jobId: command.jobId, requestId: command.requestId, revision: rootValue.revision, runId: staged.runId, rootPacketId: root.packetId, pin: runtime.profile.pin
        };
        await tx.query(`INSERT INTO equipment.admissions (workspace_id,job_id,request_id,revision,run_id,fingerprint,command,root,pin,bundle,semantic_digest,response,source_manifest)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`, [scope.workspaceId, command.jobId, command.requestId, rootValue.revision, staged.runId, fingerprint, JSON.stringify(command), JSON.stringify(root), JSON.stringify(runtime.profile.pin), JSON.stringify(runtime.snapshot), runtime.semanticBundleDigest, JSON.stringify(response),JSON.stringify(sourceManifest)]);
        await tx.query('UPDATE equipment.requests SET revision=$3 WHERE workspace_id=$1 AND request_id=$2', [scope.workspaceId, command.requestId, rootValue.revision]);
        return freeze(response);
    });
}
