import path from 'node:path';
import {writeJson} from './walkthrough-preflight.mjs';

/** A readView observation, never an atomic before/after transaction snapshot. */
function observation(view) {
  const unavailableFields = [];
  const select = (source, fields, prefix) => Object.fromEntries(fields.map(key => {
    if (source?.[key] === undefined) unavailableFields.push(prefix + '.' + key);
    return [key, source?.[key] ?? null];
  }));
  return {
    source: 'host.readView',
    request: select(view.request, ['requestId', 'currentRevision', 'admittedRevision',
      'confirmedRevision', 'domainReadVersion'], 'request'),
    execution: select(view.execution, ['runId', 'status', 'origin', 'readAt', 'readVersion'], 'execution'),
    unavailableFields
  };
}

/**
 * Retain demonstration evidence around one existing confirmResult call.
 * Failed intent storage prevents invocation; lost response storage never retries.
 * This is not a native command receipt or a new confirmation protocol.
 */
export async function retainConfirmation({host, actor, scope, requestId, output, name, evidence}) {
  const save = (suffix, value) => writeJson(path.join(evidence, 'confirmation-' + name + '-' + suffix + '.json'), value);
  const target = {requestId, runId: scope.runId};
  let stage = 'before-observation', acknowledgment = 'not-invoked';
  try {
    const before = observation(await host.readView(actor, target));
    save('before', before);
    stage = 'intent-storage';
    save('intent', {
      actor: {workspaceId: actor.workspaceId, actorId: actor.actorId}, scope, target,
      resultPacketId: output.packetId,
      output: {jobId: output.jobId ?? null, requestId: output.value.requestId ?? null,
        businessRevision: output.value.revision ?? null},
      unavailableOutputFields: ['jobId', 'value.requestId', 'value.revision'].filter(field =>
        field.split('.').reduce((value, key) => value?.[key], output) === undefined),
      before: 'confirmation-' + name + '-before.json',
      limitation: 'Intent is not invocation, success or confirmation; no native command key/target revision applies.'
    });
    stage = 'confirmation-call';
    acknowledgment = 'unknown';
    const response = await host.confirmResult(actor, scope, output.packetId);
    stage = 'result-storage';
    save('result', {source: 'host.confirmResult return', response,
      intent: 'confirmation-' + name + '-intent.json'});
    acknowledgment = 'retained';
    stage = 'after-observation';
    save('after', observation(await host.readView(actor, target)));
    return {response, before};
  } catch {
    try {
      save('failure', {stage, acknowledgment,
        limitation: 'Preserve prior artifacts and stderr; stop without automatic confirmation retry. Missing result/after does not prove no committed confirmation.'});
    } catch {
      // A storage failure can also prevent its failure receipt; prior evidence remains.
    }
    throw new Error('Confirmation evidence stopped at ' + stage + '; acknowledgment ' + acknowledgment + '. Preserve evidence; do not automatically retry.');
  }
}
