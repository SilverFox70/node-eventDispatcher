import { defineComponent, FlowError } from 'event-driven-design';
import type { Component, Contract, Json, Packet, RegistryComponent } from 'event-driven-design';
import type { ReconciliationBinding, ReconciliationCommand } from '../reconciliation/model.js';
import type { ExternalOperationRequest } from '../operations/model.js';
import type { EffectRequestIdentity } from '../model/index.js';
import { exact } from '../model/order-declaration.js';

export type ExternalAdapter = Readonly<{
  implementationDigest: string; requestContract: Contract<Json>; resultContract: Contract<Json>;
  request(input: Packet, identity: EffectRequestIdentity): ExternalOperationRequest;
  send(request: ExternalOperationRequest, signal: AbortSignal): Promise<unknown>;
  validateResult(value: unknown, request: ExternalOperationRequest): Json;
  readEvidence(binding: ReconciliationBinding, command: ReconciliationCommand): Promise<unknown>;
}>;
const externalComponents = new WeakSet<object>();
/** Declare an external boundary. Only a later durable worker may execute its adapter. */
export function defineExternalTask(spec: Readonly<{
  id: string; version: number; title: string; description: string; in: Contract<Json>; out: Contract<Json>;
}>): Component<{ in: Contract<Json> }, { out: Contract<Json> }> {
  try {
    exact(spec, ['id', 'version', 'title', 'description', 'in', 'out']);
    const component = defineComponent({ id: spec.id, version: spec.version, title: spec.title, description: spec.description,
      in: { in: spec.in }, out: { out: spec.out },
      create: () => async () => { throw new FlowError('EXTERNAL_EXECUTION_REQUIRED'); },
    });
    externalComponents.add(component);
    return component;
  } catch { throw new FlowError('INVALID_ARGUMENT'); }
}
export function isExternalTask(component: RegistryComponent): boolean { return externalComponents.has(component); }
