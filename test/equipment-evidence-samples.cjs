// Newly created synthetic records based on the shipped I01/I03 producers and
// documented custody profiles. No original receipt, token or live state is copied.
const digest = 'a'.repeat(64), owner = 'a'.repeat(24), container = 'a'.repeat(64);
const volume = 'nd-t7-' + owner + '-pg', time = '2026-12-16T12:00:00.000Z';
const origin = {revisionId: 'identity', profileVersion: 2, executionDigest: digest, adapterDigest: digest, effectDigest: digest};
const request = {requestId: 'identity', currentRevision: 2, admittedRevision: 2, confirmedRevision: null, domainReadVersion: 'identity'};
const execution = {runId: 'identity', status: 'completed', origin, readAt: time, readVersion: 'identity'};
const observation = {source: 'host.readView', request, execution, unavailableFields: []};
const view = {format: 'nodeflow.equipment-view', version: 1,
  request: {...request, outcome: 'checking', reason: null}, execution: {...execution, jobId: 'identity'},
  projection: {coverage: 'complete'}, topology: {status: 'matched'},
  order: {positionId: 'identity', state: 'open', blockedByEarlier: true, reason: null},
  fulfillment: {operationId: 'identity', resolutionRevision: 2, state: 'succeeded', finalization: 'committed', resultPacketId: null, confirmation: 'pending'}};

module.exports = {
  'preflight-started': {format: 'nodeflow.equipment-preflight', version: 1, stage: 'started', runtimeReached: false},
  'preflight-check': {stage: 'container-access-and-ownership', runtimeReached: false, ownershipChecked: false},
  'preflight-result': {format: 'nodeflow.equipment-preflight', version: 1, stage: 'passed', ok: true, exit: 0, ownershipChecked: true, runtimeReached: false},
  'preflight-entry': {stage: 'database-access-starting', runtimeReached: 'unknown', databaseAccessMayHaveStarted: true},
  'preflight-reached': {stage: 'first-database-query-returned', runtimeReached: true},
  'runtime-intent': {manifest: '/owned/session/fixture.json', operation: 'T7 copied commands', database: 'database', preflightAttempt: '/owned/session/preflight-attempt'},
  'execution-observation': {...observation, execution: {...execution, jobId: 'identity'}, resultPacketId: 'identity'},
  'confirmation-before': observation,
  'confirmation-after': observation,
  'confirmation-intent': {actor: {workspaceId: 'identity', actorId: 'identity'}, scope: {workspaceId: 'identity', runId: 'identity'},
    target: {requestId: 'identity', runId: 'identity'}, resultPacketId: 'identity', output: {jobId: 'identity', requestId: 'identity', businessRevision: 2},
    unavailableOutputFields: [], before: 'confirmation-automatic-before.json'},
  'confirmation-result': {source: 'host.confirmResult return', response: {runId: 'identity', resultPacketId: 'identity', requestId: 'identity', revision: 2, disposition: 'confirmed'}, intent: 'confirmation-automatic-intent.json'},
  'confirmation-failure': {stage: 'before-observation', acknowledgment: 'not-invoked'},
  view,
  'blocked-view': view,
  node: {format: 'nodeflow.equipment-node-view', version: 1, requestId: 'identity', admittedRevision: 2, jobId: 'identity', runId: 'identity', nodeId: 'identity',
    origin, readAt: time, readVersion: 'identity', source: {status: 'exact', component: 'equipment.dispatch@1'}, truncated: false,
    steps: [{stepId: 'identity', nodeId: 'identity', stage: 'completed', wait: null,
      operation: {operationId: 'identity', revision: 2, state: 'succeeded'}, actions: [{kind: 'lookup', stepId: 'identity', operationId: 'identity', expectedRevision: 2}]}]},
  'runtime-binding': {format: 'nodeflow.equipment-runtime-binding', version: 1, descriptorDigest: digest, semanticBundleDigest: digest,
    pin: {format: 'nodeflow.durable-profile', version: 2, executionDigest: digest, adapterDigest: digest, effectDigest: digest},
    providerBinding: 'provider-binding.json', bundleDirectory: '/owned/session/bundle'},
  'provider-binding': {format: 'nodeflow.equipment-provider-binding', version: 1, origin: 'http://127.0.0.1:12345',
    journal: '/owned/session/evidence/provider.jsonl', credentialFile: '/owned/session/private/provider-credentials.json', installationDirectory: '/owned/installation'},
  'review-intent': {format: 'nodeflow.equipment-command-intent', version: 1, actor: {workspaceId: 'identity', actorId: 'identity'},
    target: {requestId: 'identity', runId: 'identity'}, command: {kind: 'review', nodeId: 'identity', generation: 'identity', expectedRevision: 1, commandKey: 'identity', decision: 'approve'}},
  'review-acknowledgment': {commandKey: 'identity', receipt: {commandKey: 'identity', requestId: 'identity', runId: 'identity', state: 'completed', result: {code: 'REVIEW_RECORDED', referenceId: 'identity'}}},
  'runtime-result': {ok: true, automaticRevision: 2, orderedRevisions: [2, 3], providerRequests: 3, providerEffects: 3, forbiddenEffectsObserved: [], checks: ['no preapproval send', 'exact replay', 'older confirmation obsolete', 'no extra request/effect']},
  'runtime-closeout': {ownedWorkersStopped: true, providerStopped: true, poolClosed: true, resourcesRetained: true, errors: []},
  fixture: {format: 'nodedispatcher-t7-fixture-v1', id: owner, manifest: '/owned/session/fixture.json', session: '/owned/session', consumer: '/owned/consumer',
    container, name: 'nd-t7-' + owner, volume, database: 'database', port: 12345, dockerEndpoint: 'unix:///owned/docker.sock', state: 'ready', runtimeAuthorized: true,
    authorization: 'ACTUAL_AUTHORIZATION_TEXT_MUST_NOT_PRINT'},
  'custody-i01': {container, volume, stopped: true, retained: true, logicalDumps: 3, clusterFilesVerified: 1411, nativeRestoreRehearsal: false, deletionsPerformed: false, allOriginalDatabasesRetained: true},
  'logical-i01': [{database: 'database', file: '/owned/native/database.dump', sha256: digest, pgRestoreListVerified: true}],
  'cluster-i01': {pgBasebackupExit: 0, pgVerifybackupExit: 0, includesTemplate0: true, containerDirectory: '/owned/internal-backup', copiedFiles: 1411, checksums: [], nativeRestoreRehearsal: false},
  'custody-i03': {mode: 'normal', container, volume, database: 'database', session: '/owned/session', finishedAt: time, containerStatus: 'exited', containerExitCode: 0,
    containerRetained: true, volumeRetained: true, databasesRetained: true, logicalDumps: 3, clusterCopiedFiles: 1411, proofPassed: true, deletionsPerformed: false},
  'logical-i03': [{database: 'database', file: '/owned/native/database.dump', sha256: digest, pgDumpExit: 0, pgRestoreListExit: 0}],
  'cluster-i03': {pgBasebackupExit: 0, pgVerifybackupExit: 0, includesTemplate0: true, containerDirectory: '/owned/internal-backup', localDirectory: '/owned/native/cluster', copiedFileCount: 1411, sha256AllMatched: true}
};
