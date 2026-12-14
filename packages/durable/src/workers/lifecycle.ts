import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { FlowError } from 'event-driven-design';
import type { openPostgresStore } from '../postgres/index.js';
import { checkScope } from '../steps/model.js';
import type { DurableProfile, StepClaim, StepScope } from '../steps/model.js';
import { validIdentifier } from '../submission/input.js';
export type WorkerCommon = Readonly<{
  scope: StepScope;
  profile: DurableProfile;
  workerId: string;
  timeoutMs: number;
  leaseMs?: number;
  heartbeatMs?: number;
  pollMs?: number;
  concurrency?: number;
  onError?: (error: unknown) => void;
}>;
type LeaseStore = Pick<ReturnType<typeof openPostgresStore>, 'claimSteps' | 'heartbeatStep'>;
export type LeaseExecution = {
  signal: AbortSignal;
  remainingMs: number | null;
  finishHeartbeat(): Promise<void>;
};
const integerIn = (value: number, min: number, max: number) => Number.isSafeInteger(value) && value >= min && value <= max;
async function pause(ms: number, signal: AbortSignal) { await delay(ms, undefined, { signal }).catch(() => { }); }
/** Shared scheduler/lease owner. Execution policies remain in the pure/external workers. */
export function runWorker(options: WorkerCommon & {
  store: LeaseStore;
}, execution: 'compute' | 'external', sweep: () => Promise<unknown>, execute: (claim: StepClaim, lease: LeaseExecution) => Promise<void>) {
  const { store, profile, workerId, timeoutMs, leaseMs = 30000, heartbeatMs = 10000, pollMs = 5000, concurrency = 8, onError = () => { } } = options;
  const scope = checkScope(options.scope);
  if (!validIdentifier(workerId) || !integerIn(timeoutMs, 1, 2147483647) || !integerIn(leaseMs, 2, 300000) ||
    !integerIn(heartbeatMs, 1, leaseMs - 1) || !integerIn(pollMs, 1, 60000) || !integerIn(concurrency, 1, 100))
    throw new FlowError('INVALID_WORKER_OPTIONS');
  const shutdown = new globalThis.AbortController();
  async function leased(claim: StepClaim, started: number) {
    const stopPulse = new globalThis.AbortController(), lost = new globalThis.AbortController();
    const pulseSignal = globalThis.AbortSignal.any([shutdown.signal, stopPulse.signal]);
    const pulse = (async () => {
      while (!pulseSignal.aborted) {
        await pause(heartbeatMs, pulseSignal);
        if (pulseSignal.aborted)
          break;
        try {
          await store.heartbeatStep(scope, claim, leaseMs);
        }
        catch (error) {
          lost.abort();
          onError(error);
          break;
        }
      }
    })();
    const finishHeartbeat = async () => { stopPulse.abort(); await pulse; };
    try {
      const remainingMs = claim.remainingMs === null ? null : Math.floor(claim.remainingMs - (performance.now() - started));
      if (remainingMs !== null && remainingMs <= 0)
        return;
      const signal = globalThis.AbortSignal.any([shutdown.signal, lost.signal,
        ...(remainingMs === null ? [] : [globalThis.AbortSignal.timeout(remainingMs)])]);
      await execute(claim, { signal, remainingMs, finishHeartbeat });
    }
    catch (error) {
      onError(error);
    }
    finally {
      await finishHeartbeat();
    }
  }
  const done = (async () => {
    while (!shutdown.signal.aborted) {
      try {
        await sweep();
        const started = performance.now();
        const claims = await store.claimSteps(scope, profile, { workerId, leaseMs, limit: concurrency, execution });
        if (!shutdown.signal.aborted)
          await Promise.all(claims.map(claim => leased(claim, started)));
      }
      catch (error) {
        onError(error);
      }
      await pause(pollMs, shutdown.signal);
    }
  })();
  return Object.freeze({ done, stop() { shutdown.abort(); return done; } });
}
