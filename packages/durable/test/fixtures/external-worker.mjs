import { createHash } from 'node:crypto';
import pg from 'pg';
import { packet } from 'event-driven-design';
import { canonicalJson } from 'event-driven-design/model';
import { openPostgresStore, stageInTransaction } from '../../dist/postgres/index.js';
import { stepProfile } from './step-profile.mjs';

async function stage(database, jobId) {
  const client = new pg.Client({ connectionString: database });
  await client.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const profile = stepProfile({ retry: true });
    const run = await stageInTransaction((sql, values) => client.query(sql, [...values]), 'workspace', {
      jobId, revisionId: 'two-step', profilePin: profile.pin, inputs: { request: [packet(1, { jobId })] },
    });
    await client.query('INSERT INTO worker_business VALUES ($1,1)', [jobId]);
    await client.query('COMMIT');
    return run;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { await client.end(); }
}

process.on('message', async ({ action = 'invoke', url, scope, claim, operationId, request, endpoint, jobId, revision }) => {
  const store = openPostgresStore(url);
  try {
    if (action === 'stage') {
      process.send(await stage(url, jobId));
    } else if (action === 'resolve') {
      const result = await store.reconcileExternalOperation(scope, stepProfile({ retry: true }), {
        operationId, stepId: claim.stepId, expectedRevision: revision,
        actorId: 'operator', commandKey: 'process-mismatch', mode: 'lookup',
      }, {
        provider: request.provider, policyVersion: request.policyVersion,
        authorize: (_scope, command) => command.actorId === 'operator',
        async readEvidence(binding) {
          const readback = await (await globalThis.fetch(endpoint + '/evidence')).json();
          if (canonicalJson(readback.binding) !== canonicalJson(binding)) throw Error('FOREIGN_EVIDENCE');
          return readback;
        },
      });
      process.send(result);
    } else {
      const binding = {
        operationId, provider: request.provider, businessKey: request.businessKey,
        resourceKey: request.resourceKey, resourceRevision: request.revision,
        fingerprint: createHash('sha256').update(canonicalJson(request)).digest('hex'), policyVersion: request.policyVersion,
      };
      const result = await store.invokeExternalOperation(scope, claim, operationId, request, async payload => {
        const response = await globalThis.fetch(endpoint, { method: 'POST', body: JSON.stringify(payload),
          headers: { 'x-fixture-binding': JSON.stringify(binding) } });
        if (!response.ok) throw Error('PROVIDER_REFUSED');
        return response.json();
      });
      process.send(result);
    }
  } catch (error) { process.send({ code: error.code ?? error.message }); }
  finally { await store.close(); }
});
