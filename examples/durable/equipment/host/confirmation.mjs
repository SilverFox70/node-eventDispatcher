import { z } from 'zod';
import { business } from '../registry/contracts.mjs';
import { canonical, freeze } from '../adoption/issues.mjs';
import { fail, principal } from './admission.mjs';
/** Only immutable exposed output from a completed exact run can cross boundary B8. */
export async function confirmResult(host, actor, scope, resultPacketId) {
    principal(actor);
    if (actor.workspaceId !== scope.workspaceId || !z.uuid().safeParse(scope.runId).success)
        fail('NOT_FOUND');
    if (!actor.capabilities?.includes('confirm'))
        fail('FORBIDDEN');
    if (!z.uuid().safeParse(resultPacketId).success)
        fail('RESULT_UNAVAILABLE');
    return host.store.withDurableTransaction(scope.workspaceId, async (tx) => {
        const { rows: [admitted] } = await tx.query('SELECT * FROM equipment.admissions WHERE workspace_id=$1 AND run_id=$2', [scope.workspaceId, scope.runId]);
        if (!admitted)
            fail('NOT_FOUND');
        const { rows: [request] } = await tx.query('SELECT * FROM equipment.requests WHERE workspace_id=$1 AND request_id=$2 FOR UPDATE', [scope.workspaceId, admitted.request_id]);
        if (request.requester_id !== actor.actorId)
            fail('NOT_FOUND');
        const { rows: [old] } = await tx.query('SELECT response FROM equipment.result_receipts WHERE workspace_id=$1 AND run_id=$2 AND result_packet_id=$3', [scope.workspaceId, scope.runId, resultPacketId]);
        if (old)
            return freeze(old.response);
        const { rows: [output] } = await tx.query(`SELECT r.status,r.profile_version,r.execution_digest,r.adapter_digest,r.effect_digest,p.envelope
      FROM nodeflow_durable.workflow_runs r JOIN nodeflow_durable.routed_outputs o USING(run_id)
      JOIN nodeflow_durable.step_packets p ON (p.run_id,p.packet_id)=(o.run_id,o.packet_id)
      WHERE r.workspace_id=$1 AND r.run_id=$2 AND o.port='result' AND o.packet_id=$3`, [scope.workspaceId, scope.runId, resultPacketId]);
        const pin = admitted.pin;
        if (!output || output.status !== 'completed' || output.profile_version !== pin.version || output.execution_digest !== pin.executionDigest || output.adapter_digest !== pin.adapterDigest || output.effect_digest !== pin.effectDigest)
            fail('RESULT_UNAVAILABLE');
        const envelope = JSON.parse(output.envelope), value = envelope.value;
        if (!business.safeParse(value).success || envelope.jobId !== admitted.job_id || envelope.key !== admitted.root.key || value.requestId !== admitted.request_id || value.revision !== admitted.revision)
            fail('RESULT_UNAVAILABLE');
        if (value.kind === 'fulfilled') {
            const { rows: [operation] } = await tx.query(`SELECT o.state,o.result_json,f.output_packet_id FROM nodeflow_durable.external_operations o
      JOIN nodeflow_durable.external_finalizations f USING(operation_id) JOIN nodeflow_durable.steps s USING(step_id)
      WHERE s.run_id=$1 AND o.operation_id=$2 AND f.disposition='succeeded'`, [scope.runId, value.operationId]);
            if (!operation || operation.state !== 'succeeded' || !operation.output_packet_id)
                fail('RESULT_UNAVAILABLE');
            const success = JSON.parse(operation.result_json);
            if (success.receiptId !== value.receiptId || success.workspaceId !== scope.workspaceId || success.requestId !== value.requestId || success.revision !== value.revision)
                fail('RESULT_UNAVAILABLE');
        }
        const disposition = request.revision === value.revision ? (value.kind === 'fulfilled' ? 'confirmed' : value.kind) : 'obsolete';
        if (disposition === 'confirmed')
            await tx.query('UPDATE equipment.requests SET confirmed_revision=$3 WHERE workspace_id=$1 AND request_id=$2', [scope.workspaceId, value.requestId, value.revision]);
        const response = {
            runId: scope.runId, resultPacketId, requestId: value.requestId, revision: value.revision, disposition
        };
        await tx.query('INSERT INTO equipment.result_receipts VALUES($1,$2,$3,$4)', [scope.workspaceId, scope.runId, resultPacketId, canonical(response)]);
        return freeze(response);
    });
}
export async function scanConfirmations(host, actor, limit = 100) {
    principal(actor);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        fail('INVALID_COMMAND');
    const rows = await host.store.withDurableTransaction(actor.workspaceId, async (tx) => (await tx.query(`SELECT a.run_id,o.packet_id FROM equipment.admissions a
    JOIN equipment.requests q ON (q.workspace_id,q.request_id)=(a.workspace_id,a.request_id)
    JOIN nodeflow_durable.workflow_runs r ON r.run_id=a.run_id JOIN nodeflow_durable.routed_outputs o ON o.run_id=r.run_id
    LEFT JOIN equipment.result_receipts c ON (c.workspace_id,c.run_id,c.result_packet_id)=(a.workspace_id,a.run_id,o.packet_id)
    WHERE a.workspace_id=$1 AND q.requester_id=$2 AND r.status='completed' AND o.port='result' AND c.run_id IS NULL
    ORDER BY a.run_id,o.output_sequence LIMIT $3`, [actor.workspaceId, actor.actorId, limit])).rows);
    const results = [];
    for (const row of rows)
        results.push(await confirmResult(host, actor, {
            workspaceId: actor.workspaceId, runId: row.run_id
        }, row.packet_id));
    return results;
}
