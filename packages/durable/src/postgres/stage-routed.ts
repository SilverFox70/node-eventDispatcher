import { randomUUID } from 'node:crypto';
import { canonicalJson } from 'event-driven-design/model';
import { FlowError } from 'event-driven-design';
import { prepareSubmission, validIdentifier } from '../submission/input.js';
import type { Submission, StagedRun } from '../submission/input.js';
import { manifestFor } from './effect-manifest.js';
import { registerOrder } from './effect-order.js';
import { profileDefinition } from '../profile/definition.js';
import { sha } from '../profile/effect.js';
import type { DurableProfile } from '../steps/model.js';
import type { SubmissionQuery } from './stage.js';

export type RoutedSubmission = Omit<Submission, 'profilePin'>;
export async function stageRoutedInTransaction(query: SubmissionQuery, workspaceId: string,
  input: RoutedSubmission, profile: DurableProfile): Promise<StagedRun & { orderPositionId: string }> {
  if (!validIdentifier(workspaceId)) throw new FlowError('INVALID_WORKSPACE');
  const definition = profileDefinition(profile);
  if (profile.pin.version !== 2 || !definition.external) throw new FlowError('PROFILE_INELIGIBLE');
  let prepared: ReturnType<typeof prepareSubmission>, manifest: ReturnType<typeof manifestFor>;
  const runId = randomUUID();
  try {
    const row = JSON.parse(canonicalJson(input, 10 * 1024 * 1024)) as RoutedSubmission;
    if (Object.keys(row).some(k => !['jobId','revisionId','timing','inputs'].includes(k))) throw Error();
    prepared = prepareSubmission({ ...row, profilePin: profile.pin }, true);
    const rootName = Object.keys(definition.spec.inputs)[0]!;
    if (Object.keys(row.inputs).length !== 1 || !Array.isArray(row.inputs[rootName]) || row.inputs[rootName]!.length !== 1) throw Error();
    manifest = manifestFor(profile, workspaceId, row.inputs[rootName]![0], runId);
  } catch { throw new FlowError('INVALID_SUBMISSION'); }
  const { jobId, revisionId, pin, inputJson, timing } = prepared;
  const { runId: omittedRun, ...identity } = manifest.order;
  void omittedRun;
  const fingerprint = sha({ format: 'nodeflow.routed-submission', version: 2, revisionId, pin, inputs: JSON.parse(inputJson),
    manifest: { ...manifest, order: identity }, timing });
  const { rows: [created] } = await query<{ run_id: string }>(`INSERT INTO nodeflow_durable.workflow_runs
    (run_id,workspace_id,job_id,revision_id,execution_digest,adapter_digest,input_fingerprint,input_json,timeout_ms,deadline_at,not_before,
     profile_version,effect_digest,effect_manifest)
    SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,stamp+$9::integer*interval '1 millisecond',stamp+$10::integer*interval '1 millisecond',2,$11,$12
    FROM (SELECT clock_timestamp() AS stamp) clock ON CONFLICT (workspace_id,job_id) DO NOTHING RETURNING run_id`,
  [runId, workspaceId, jobId, revisionId, pin.executionDigest, pin.adapterDigest, fingerprint, inputJson,
    timing?.timeoutMs ?? null, timing?.notBeforeMs ?? null, manifest.effectDigest, canonicalJson(manifest)]);
  if (!created) {
    const { rows: [old] } = await query<{ run_id: string; input_fingerprint: string; position_id: string }>(`SELECT r.run_id,r.input_fingerprint,p.position_id
      FROM nodeflow_durable.workflow_runs r LEFT JOIN nodeflow_durable.effect_order_positions p USING(run_id)
      WHERE r.workspace_id=$1 AND r.job_id=$2`, [workspaceId, jobId]);
    if (!old || old.input_fingerprint !== fingerprint || !old.position_id) throw new FlowError('INPUT_CONFLICT');
    return Object.freeze({ runId: old.run_id, created: false, orderPositionId: old.position_id });
  }
  const orderPositionId = await registerOrder(query, workspaceId, manifest);
  return Object.freeze({ runId, created: true, orderPositionId });
}
