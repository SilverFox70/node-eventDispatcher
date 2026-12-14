import { checkScope } from '../steps/model.js';
import { FlowError } from 'event-driven-design';
import type { openPostgresStore } from '../postgres/index.js';
import { runWorker } from './lifecycle.js';
import type { WorkerCommon } from './lifecycle.js';
type Store = Pick<ReturnType<typeof openPostgresStore>, 'claimSteps' | 'heartbeatStep' | 'prepareRoutedExternalOperation' | 'invokeRoutedExternalOperation' | 'recoverExternalOperation' | 'listPendingExternalFinalizations' | 'finalizeExternalStep'>;
export type ExternalWorkerOptions = WorkerCommon & Readonly<{
  store: Store;
}>;
/** Own external leases and guarded sends; never retries a possible invocation. */
export function startExternalWorker(options: ExternalWorkerOptions) {
  const { store, profile, timeoutMs } = options;
  const scope = checkScope(options.scope);
  if (profile.pin.version !== 2)
    throw new FlowError('PROFILE_INELIGIBLE');
  return runWorker({ ...options, scope }, 'external', async () => {
    for (const command of await store.listPendingExternalFinalizations(scope, profile))
      await store.finalizeExternalStep(scope, profile, command);
  }, async (claim, lease) => {
    const prepared = await store.prepareRoutedExternalOperation(scope, profile, claim);
    if (prepared.status === 'failed-before-permit' || lease.signal.aborted)
      return;
    const { operationId } = prepared.operation;
    try {
      const result = await store.invokeRoutedExternalOperation(scope, profile, claim, operationId, { timeoutMs, signal: lease.signal });
      await lease.finishHeartbeat();
      if (result.state === 'succeeded') {
        for (const command of await store.listPendingExternalFinalizations(scope, profile))
          await store.finalizeExternalStep(scope, profile, command);
      }
    }
    catch (error) {
      await lease.finishHeartbeat();
      await store.recoverExternalOperation(scope, operationId);
      throw error;
    }
  });
}
