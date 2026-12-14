import { contract } from 'event-driven-design';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { canonicalJson } from 'event-driven-design/model';
import { defineExternalTask } from '../../dist/index.js';

export const sha = value => createHash('sha256').update(canonicalJson(value)).digest('hex');
export function externalOptions() {
  const input = contract('external-subject@1', z.strictObject({ workspaceId: z.string(), requestId: z.string(), revision: z.number().int() }));
  const result = contract('external-result@1', z.number());
  const output = contract('external-envelope@1', z.strictObject({ operationId: z.string(), providerResult: z.number() }));
  const schemaDigest = c => sha({ id: c.id, representationId: c.representationId, schema: c.schema });
  const selected = { workspace: ['workspaceId'], resource: { requestId: ['requestId'] }, revision: ['revision'] };
  const adapter = { component: 'external@1', implementationDigest: 'a'.repeat(64), adapterVersion: 2, execution: 'external',
    order: { format: 'nodeflow.effect-order', version: 1, namespace: 'equipment', root: structuredClone(selected), effect: structuredClone(selected), releasePolicy: 'never-permitted-or-validated-v1' },
    binding: { provider: 'provider', policyVersion: 'policy-v1', requestContractDigest: schemaDigest(input), resultContractDigest: schemaDigest(result), adapterImplementationDigest: 'd'.repeat(64), prePermitClaimLimit: 3 } };
  const calls = [];
  const unexpected = kind => () => { calls.push(kind); throw Error('Unexpected adapter call: ' + kind); };
  return { calls, graph: { version: 1, nodes: [{ id: 'effect', component: 'external@1' }], edges: [],
    inputs: { in: { node: 'effect', port: 'in' } }, outputs: { out: { node: 'effect', port: 'out' } } },
    registry: { 'external@1': defineExternalTask({ id: 'external', version: 1, title: 'External', description: '', in: input, out: output }) },
    identity: { bindings: [{ component: 'external@1', implementationDigest: 'a'.repeat(64), contractsDigest: 'b'.repeat(64) }], runtimeVersion: 'core@1', policyVersion: 'policy@1', serviceProfileDigest: 'c'.repeat(64) },
    adapters: [adapter], externalAdapters: { 'external@1': { implementationDigest: 'd'.repeat(64), requestContract: input, resultContract: result,
      request: unexpected('request'), send: unexpected('send'), validateResult: unexpected('validateResult'), readEvidence: unexpected('readEvidence') } } };
}
