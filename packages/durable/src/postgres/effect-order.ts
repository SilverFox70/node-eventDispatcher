import { randomUUID } from 'node:crypto';
import { FlowError } from 'event-driven-design';
import { sha } from '../profile/effect.js';
import type { EffectManifest } from './effect-manifest.js';
import type { SubmissionQuery } from './stage.js';

export function familyDigest(m: EffectManifest): string {
  return sha({ provider: m.binding.provider, namespace: m.orderDeclaration.namespace, keyFormat: 'canonical-sha256-v1',
    resourceFields: Object.keys(m.orderDeclaration.root.resource).sort(), resourceType: 'identifier-string',
    revisionType: 'positive-int32', releasePolicy: m.orderDeclaration.releasePolicy });
}
export async function registerOrder(query: SubmissionQuery, workspace: string, m: EffectManifest): Promise<string> {
  const family = [workspace, m.binding.provider, m.orderDeclaration.namespace], digest = familyDigest(m);
  await query('INSERT INTO nodeflow_durable.effect_order_families VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [...family, digest]);
  const { rows: [retained] } = await query<{ definition_digest: string }>(`SELECT definition_digest FROM nodeflow_durable.effect_order_families
    WHERE workspace_id=$1 AND provider=$2 AND namespace=$3 FOR UPDATE`, family);
  if (retained!.definition_digest !== digest) throw new FlowError('INPUT_CONFLICT');
  const { provider, resourceKey, revision, businessKey, runId, nodeId, policyVersion } = m.order;
  const resource = [workspace, provider, resourceKey];
  await query('INSERT INTO nodeflow_durable.external_resources VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', resource);
  await query(`SELECT resource_key FROM nodeflow_durable.external_resources WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3 FOR UPDATE`, resource);
  const { rows } = await query(`SELECT 1 FROM nodeflow_durable.effect_order_positions WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3 AND resource_revision >= $4
    UNION ALL SELECT 1 FROM nodeflow_durable.external_operations WHERE workspace_id=$1 AND provider=$2 AND resource_key=$3 AND resource_revision >= $4`, [...resource, revision]);
  if (rows.length) throw new FlowError('INPUT_CONFLICT');
  const id = randomUUID();
  await query(`INSERT INTO nodeflow_durable.effect_order_positions
    (position_id,workspace_id,provider,namespace,resource_key,resource_revision,business_key,run_id,node_id,policy_version,effect_digest)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
  [id, ...family, resourceKey, revision, businessKey, runId, nodeId, policyVersion, m.effectDigest]);
  return id;
}
/** Resource lock is owned by caller. This is checked at every permit, including legacy ones. */
export const earlierOpenPosition = `EXISTS (SELECT 1 FROM nodeflow_durable.effect_order_positions position
  WHERE position.workspace_id=o.workspace_id AND position.provider=o.provider AND position.resource_key=o.resource_key
    AND position.resource_revision<o.resource_revision AND position.state='open')`;
