import { checkScope } from '../steps/model.js';
import { FlowError } from 'event-driven-design';
import type { openPostgresStore } from '../postgres/index.js';
import type { StepClaim, StepResult } from '../steps/model.js';
import { profileDefinition } from '../profile/definition.js';
import { isJoinRefusal } from '../operators/join/refusals.js';
import { runWorker } from './lifecycle.js';
import type { WorkerCommon } from './lifecycle.js';
type Store = Pick<ReturnType<typeof openPostgresStore>, 'claimSteps' | 'heartbeatStep' | 'commitStep' | 'scheduleStepRetry' | 'commitRoutingStep' | 'flushRouting' | 'registerWait'>;
export type StepWorkerOptions = WorkerCommon & Readonly<{
  store: Store;
}>;
function failure(code: string): StepResult {
  switch (code) {
    case 'OUTPUT_CONTRACT':
    case 'NODE_TIMEOUT':
    case 'TIMEOUT':
    case 'CANCELLED':
      return { kind: 'failed', code };
    default:
      return { kind: 'failed', code: 'COMPONENT_FAILED' };
  }
}
/** Execute pure tasks only; external nodes retain their separate durable worker. */
export function startStepWorker(options: StepWorkerOptions) {
  const { store, profile, workerId, timeoutMs } = options;
  const scope = checkScope(options.scope);
  async function commitJoin(claim: StepClaim) {
    const identity = { stepId: claim.stepId, workerId, epoch: claim.epoch };
    try {
      await store.commitRoutingStep(scope, profile, { ...identity, outputs: {} });
    }
    catch (error) {
      if (!(error instanceof FlowError) || !(isJoinRefusal(error.code) || error.code === 'OUTPUT_CONTRACT'))
        throw error;
      await store.commitStep(scope, profile, { ...identity, commitKey: claim.stepId, result: { kind: 'failed', code: error.code } });
    }
  }
  return runWorker({ ...options, scope }, 'compute', async () => {
    if (profile.routed)
      await store.flushRouting(scope, profile);
  }, async (claim, lease) => {
    const definition = profileDefinition(profile), waiting = definition.waits.has(claim.nodeId);
    const persisted = waiting || definition.joins.has(claim.nodeId);
    const invocation = { timeoutMs, signal: lease.signal };
    const computed = persisted ? null : profile.routed
      ? await profile.invokeDelivery(claim.nodeId, claim.input, invocation, claim.inputPort)
      : await profile.invokeOnce(claim.nodeId, claim.input, invocation);
    await lease.finishHeartbeat();
    if (lease.signal.aborted)
      return;
    if (computed === null) {
      if (waiting)
        await store.registerWait(scope, profile, claim);
      else
        await commitJoin(claim);
      return;
    }
    if (computed.status === 'stopped' && computed.retryCode && await store.scheduleStepRetry(scope, profile, claim, computed.retryCode))
      return;
    if (computed.status === 'computed' && 'outputs' in computed) {
      await store.commitRoutingStep(scope, profile, { stepId: claim.stepId, workerId, epoch: claim.epoch, outputs: computed.outputs });
      return;
    }
    const result: StepResult = computed.status === 'computed' ? { kind: 'computed', packet: computed.packet } : failure(computed.terminal.code);
    await store.commitStep(scope, profile, { stepId: claim.stepId, workerId, epoch: claim.epoch, commitKey: claim.stepId, result });
  });
}
