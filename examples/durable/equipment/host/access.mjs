import { z } from 'zod';
import { id } from '../registry/contracts.mjs';
import { fail, principal } from './admission.mjs';
export const targetSchema = z.strictObject({ requestId: id, runId: z.uuid() });
export function targetOf(input) { const parsed = targetSchema.safeParse(input); if (!parsed.success) fail('NOT_FOUND'); return parsed.data; }
export function may(actor, kind) { return actor.capabilities?.includes(kind === 'review' ? 'review' : 'operate') === true; }
/** All equipment paths bind workspace, request and saved run before exposing state. */
export async function access(tx, actor, target, kind) {
  principal(actor);
  const { rows: [row] } = await tx.query(`SELECT a.*,q.revision AS current_revision,q.confirmed_revision,q.requester_id
    FROM equipment.admissions a JOIN equipment.requests q USING(workspace_id,request_id)
    WHERE a.workspace_id=$1 AND a.request_id=$2 AND a.run_id=$3`, [actor.workspaceId,target.requestId,target.runId]);
  if (!row) fail('NOT_FOUND');
  if (!actor.capabilities?.some(c=>['view','review','operate'].includes(c)) && row.requester_id!==actor.actorId) fail('NOT_FOUND');
  if (kind ? !may(actor,kind) : !actor.capabilities?.some(c => ['view','admit','confirm','review','operate'].includes(c))) fail('FORBIDDEN');
  return row;
}
export const scopeOf = (actor,target) => ({ workspaceId:actor.workspaceId,runId:target.runId });
