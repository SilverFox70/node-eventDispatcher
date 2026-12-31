// These are equipment-specific selection lists, not schemas supplied by an inventory.
const origin = prefix => Object.fromEntries(['revisionId', 'profileVersion', 'executionDigest',
  'adapterDigest', 'effectDigest'].map(key => [prefix + key,
  key === 'profileVersion' ? 'revision' : key.endsWith('Digest') ? 'digest' : 'id']));
const request = {'request.requestId': 'id', 'request.currentRevision': 'revision',
  'request.admittedRevision': 'revision', 'request.confirmedRevision': 'nullable-revision',
  'request.domainReadVersion': 'id'};
const execution = {'execution.jobId': 'id', 'execution.runId': 'id', 'execution.status': 'id',
  'execution.readAt': 'time', 'execution.readVersion': 'id', ...origin('execution.origin.')};
const snapshot = {...request, ...execution};
const envelope = format => ({format, version: 1});
const view = {required: envelope('nodeflow.equipment-view'), objects: ['request', 'execution'], fields: {
  ...snapshot, 'request.outcome': 'id', 'request.reason': 'nullable-id',
  'projection.coverage': 'id', 'topology.status': 'id',
  'order.positionId': 'id', 'order.state': 'id', 'order.blockedByEarlier': 'bool', 'order.reason': 'nullable-id',
  'fulfillment.operationId': 'id', 'fulfillment.resolutionRevision': 'int',
  'fulfillment.state': 'id', 'fulfillment.finalization': 'id',
  'fulfillment.resultPacketId': 'nullable-id', 'fulfillment.confirmation': 'id'
}};
const confirmationSnapshot = {required: {source: 'host.readView'}, objects: ['request', 'execution'],
  fields: Object.fromEntries(Object.entries(snapshot).filter(([field]) => field !== 'execution.jobId')),
  unavailable: 'unavailableFields'};
const logical = fields => ({array: {required: ['database'], fields}, fields: {}});

export const roles = Object.freeze({
  'preflight-started': {required: {...envelope('nodeflow.equipment-preflight'), stage: 'started'},
    fields: {stage: 'id', runtimeReached: 'runtime-reached'}},
  'preflight-check': {required: {runtimeReached: false, ownershipChecked: false},
    present: ['stage'], fields: {stage: 'id', runtimeReached: 'runtime-reached', ownershipChecked: 'bool'}},
  'preflight-result': {required: {...envelope('nodeflow.equipment-preflight'), runtimeReached: false}, present: ['stage', 'ok', 'exit'],
    fields: {stage: 'id', ok: 'bool', exit: 'int', ownershipChecked: 'bool', runtimeReached: 'runtime-reached', commandExit: 'nullable-int'}},
  'preflight-entry': {required: {stage: 'database-access-starting', runtimeReached: 'unknown'},
    fields: {stage: 'id', runtimeReached: 'runtime-reached', databaseAccessMayHaveStarted: 'bool'}},
  'preflight-reached': {required: {stage: 'first-database-query-returned', runtimeReached: true},
    fields: {stage: 'id', runtimeReached: 'runtime-reached'}},
  'runtime-intent': {required: {operation: 'T7 copied commands'}, present: ['manifest', 'database'], fields: {
    manifest: 'ref', database: 'id', preflightAttempt: 'ref'
  }},
  'execution-observation': {required: {source: 'host.readView'}, objects: ['request', 'execution'],
    fields: {...snapshot, resultPacketId: 'id'}},
  'confirmation-before': confirmationSnapshot,
  'confirmation-after': confirmationSnapshot,
  'confirmation-intent': {objects: ['scope', 'target', 'output'], present: ['resultPacketId'],
    unavailable: 'unavailableOutputFields', unavailablePrefix: 'output.', fields: {
      'actor.workspaceId': 'id', 'actor.actorId': 'id', 'scope.workspaceId': 'id', 'scope.runId': 'id',
      'target.requestId': 'id', 'target.runId': 'id', resultPacketId: 'id',
      'output.jobId': 'nullable-id', 'output.requestId': 'nullable-id', 'output.businessRevision': 'nullable-revision', before: 'ref'
    }},
  'confirmation-result': {required: {source: 'host.confirmResult return'}, objects: ['response'], fields: {
    'response.runId': 'id', 'response.resultPacketId': 'id', 'response.requestId': 'id', 'response.revision': 'revision',
    'response.disposition': ['confirmed', 'obsolete', 'rejected', 'declined'], intent: 'ref'
  }},
  'confirmation-failure': {present: ['stage', 'acknowledgment'], fields: {
    stage: ['before-observation', 'intent-storage', 'confirmation-call', 'result-storage', 'after-observation'],
    acknowledgment: ['not-invoked', 'unknown', 'retained']
  }},
  view, 'blocked-view': view,
  node: {required: envelope('nodeflow.equipment-node-view'), present: ['runId', 'nodeId'], fields: {
    requestId: 'id', admittedRevision: 'revision', jobId: 'id', runId: 'id', nodeId: 'id', ...origin('origin.'),
    readAt: 'time', readVersion: 'id', 'source.status': 'id', 'source.component': 'component', truncated: 'bool'
  }, arrays: {steps: {required: ['stepId', 'nodeId'], fields: {
    stepId: 'id', nodeId: 'id', stage: 'id', 'wait.generation': 'id', 'wait.revision': 'revision', 'wait.state': 'id',
    'operation.operationId': 'id', 'operation.revision': 'int', 'operation.state': 'id', actions: 'capabilities'
  }}}},
  'runtime-binding': {required: envelope('nodeflow.equipment-runtime-binding'), objects: ['pin'], fields: {
    descriptorDigest: 'digest', semanticBundleDigest: 'digest', 'pin.format': ['nodeflow.durable-profile'],
    'pin.version': 'revision', 'pin.executionDigest': 'digest', 'pin.adapterDigest': 'digest', 'pin.effectDigest': 'digest',
    providerBinding: 'ref', bundleDirectory: 'ref'
  }},
  'provider-binding': {required: envelope('nodeflow.equipment-provider-binding'), present: ['origin'], fields: {
    origin: 'origin', journal: 'ref', credentialFile: 'ref', installationDirectory: 'ref'
  }},
  'review-intent': {required: envelope('nodeflow.equipment-command-intent'), objects: ['actor', 'target', 'command'], fields: {
    'actor.workspaceId': 'id', 'actor.actorId': 'id', 'target.requestId': 'id', 'target.runId': 'id',
    'command.kind': ['review'], 'command.nodeId': 'id', 'command.generation': 'id',
    'command.expectedRevision': 'revision', 'command.commandKey': 'id', 'command.decision': ['approve', 'decline']
  }},
  'review-acknowledgment': {objects: ['receipt'], present: ['commandKey'], fields: {
    commandKey: 'id', 'receipt.commandKey': 'id', 'receipt.requestId': 'id', 'receipt.runId': 'id',
    'receipt.state': 'id', 'receipt.result.code': 'id', 'receipt.result.referenceId': 'nullable-id'
  }},
  'runtime-result': {present: ['ok'], fields: {ok: 'bool', automaticRevision: 'revision', orderedRevisions: 'ints',
    providerRequests: 'int', providerEffects: 'int', forbiddenEffectsObserved: 'count', checks: 'count'}},
  'runtime-closeout': {present: ['ownedWorkersStopped', 'providerStopped', 'poolClosed'], fields: {
    ownedWorkersStopped: 'bool', providerStopped: 'bool', poolClosed: 'bool', resourcesRetained: 'bool', errors: 'count'
  }},
  fixture: {required: {format: 'nodedispatcher-t7-fixture-v1'}, present: ['container', 'volume'], fields: {
    id: 'id', manifest: 'ref', session: 'ref', consumer: 'ref', container: 'id', name: 'id', volume: 'id',
    database: 'id', port: 'port', dockerEndpoint: 'endpoint', state: 'id', runtimeAuthorized: 'bool',
    participantExecutionAuthorized: 'bool', authorization: 'authorization-recorded'
  }},
  'custody-i01': {present: ['container', 'volume', 'stopped', 'retained'], fields: {
    container: 'id', volume: 'id', stopped: 'bool', retained: 'bool', logicalDumps: 'int',
    clusterFilesVerified: 'int', nativeRestoreRehearsal: 'bool', deletionsPerformed: 'bool', allOriginalDatabasesRetained: 'bool'
  }},
  'logical-i01': logical({database: 'id', file: 'ref', sha256: 'digest', pgRestoreListVerified: 'bool'}),
  'cluster-i01': {present: ['pgVerifybackupExit'], fields: {
    pgBasebackupExit: 'int', pgVerifybackupExit: 'int', includesTemplate0: 'bool', containerDirectory: 'ref',
    copiedFiles: 'int', checksums: 'count', nativeRestoreRehearsal: 'bool'
  }},
  'custody-i03': {present: ['container', 'volume', 'containerStatus'], fields: {
    mode: 'id', container: 'id', volume: 'id', database: 'id', session: 'ref', finishedAt: 'time',
    containerStatus: 'id', containerExitCode: 'int', containerRetained: 'bool', volumeRetained: 'bool',
    databasesRetained: 'bool', logicalDumps: 'int', clusterCopiedFiles: 'int', proofPassed: 'bool', deletionsPerformed: 'bool'
  }},
  'logical-i03': logical({database: 'id', file: 'ref', sha256: 'digest', pgDumpExit: 'int', pgRestoreListExit: 'int'}),
  'cluster-i03': {present: ['pgVerifybackupExit'], fields: {
    pgBasebackupExit: 'int', pgVerifybackupExit: 'int', includesTemplate0: 'bool', containerDirectory: 'ref',
    localDirectory: 'ref', copiedFileCount: 'int', sha256AllMatched: 'bool'
  }}
});
