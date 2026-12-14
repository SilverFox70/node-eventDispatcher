import type { SubmissionQuery } from './stage.js';

/** Serialize with prepares and invokes, including those from another linked run. */
export async function lockRunResources(query: SubmissionQuery, runId: string, extra?: { workspaceId: string; provider: string; resourceKey: string }): Promise<void> {
  await query(`
    SELECT resource.resource_key FROM nodeflow_durable.external_resources resource
    WHERE (resource.workspace_id, resource.provider, resource.resource_key) IN (
      SELECT o.workspace_id, o.provider, o.resource_key
      FROM nodeflow_durable.steps s
      JOIN nodeflow_durable.external_step_operations link USING (step_id)
      JOIN nodeflow_durable.external_operations o USING (operation_id)
      WHERE s.run_id=$1::uuid
      UNION SELECT p.workspace_id,p.provider,p.resource_key FROM nodeflow_durable.effect_order_positions p WHERE p.run_id=$1::uuid
      UNION SELECT $2::text,$3::text,$4::text WHERE $2::text IS NOT NULL
    )
    ORDER BY resource.workspace_id, resource.provider, resource.resource_key
    FOR UPDATE OF resource
  `, [runId, extra?.workspaceId ?? null, extra?.provider ?? null, extra?.resourceKey ?? null]);
}

/** The cancelled run and its resources must already be locked. */
export async function releasePreparedOperations(query: SubmissionQuery, runId: string): Promise<void> {
  await query(`
    UPDATE nodeflow_durable.external_operations o
    SET state='abandoned', resolution_revision=resolution_revision+1
    WHERE o.state='prepared' AND EXISTS (
      SELECT 1 FROM nodeflow_durable.external_step_operations link
      JOIN nodeflow_durable.steps s USING (step_id)
      WHERE link.operation_id=o.operation_id AND s.run_id=$1::uuid
    ) AND NOT EXISTS (
      SELECT 1 FROM nodeflow_durable.external_step_operations link
      JOIN nodeflow_durable.steps s USING (step_id)
      JOIN nodeflow_durable.workflow_runs r USING (run_id)
      WHERE link.operation_id=o.operation_id AND r.status='queued'
    )
  `, [runId]);
}
