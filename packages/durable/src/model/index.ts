import { canonicalJson } from 'event-driven-design/model';
export { validateRoutedProfileDefinition } from './eligibility.js';

export type DurableProfilePin = EffectPin | Readonly<{
  format: 'nodeflow.durable-profile';
  version: 1;
  executionDigest: string;
  adapterDigest: string;
}>;

const digest = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

/** Read a detached version pin without loading handlers or server dependencies. */
export function readDurableProfilePin(value: unknown): DurableProfilePin {
  try {
    const row = JSON.parse(canonicalJson(value, 1024));
    if (row && row.format === 'nodeflow.durable-profile' &&
        ((row.version === 1 && Object.keys(row).length === 4) ||
         (row.version === 2 && Object.keys(row).length === 5 && digest(row.effectDigest))) &&
        digest(row.executionDigest) && digest(row.adapterDigest)) {
      return Object.freeze(row);
    }
  } catch {
    // Malformed or oversized metadata has the same passive-format refusal.
  }
  throw Error('INVALID_PROFILE_PIN');
}

/** Passive declarations contain no executable adapter or provider authority. */
export type OrderPath = readonly string[];
export type OrderSelection = Readonly<{
  workspace: OrderPath; resource: Readonly<Record<string, OrderPath>>; revision: OrderPath;
}>;
export type EffectOrderDeclaration = Readonly<{
  format: 'nodeflow.effect-order'; version: 1; namespace: string;
  root: OrderSelection; effect: OrderSelection;
  releasePolicy: 'never-permitted-or-validated-v1';
}>;
export type PureTaskAdapter = Readonly<{
  component: string; implementationDigest: string; adapterVersion: 1; replayPolicy: 'pure';
  operator?: 'broadcast' | 'filter' | 'merge' | 'join-by-key' | 'wait';
}>;
export type ExternalTaskAdapter = Readonly<{
  component: string; implementationDigest: string; adapterVersion: 2; execution: 'external';
  order: EffectOrderDeclaration;
  binding: Readonly<{
    provider: string; policyVersion: string; requestContractDigest: string; resultContractDigest: string;
    adapterImplementationDigest: string; prePermitClaimLimit: 3;
  }>;
}>;
export type DurableTaskAdapter = PureTaskAdapter | ExternalTaskAdapter;
export type EffectRequestIdentity = Readonly<{
  provider: string; resourceKey: string; businessKey: string; revision: number; policyVersion: string;
}>;
export type EffectOrder = Readonly<EffectRequestIdentity & { runId: string; nodeId: string; effectDigest: string }>;
export type EffectPin = Readonly<{
  format: 'nodeflow.durable-profile'; version: 2;
  executionDigest: string; adapterDigest: string; effectDigest: string;
}>;
