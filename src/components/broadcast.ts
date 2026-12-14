import { operatorIdentity } from './shared/operator-identity.js';
import type { OperatorIdentity } from './shared/operator-identity.js';
import { markRoutingOperator } from './shared/routing-identity.js';
import type { Component } from '../component.js';
import { defineComponent } from '../component.js';
import type { Contract } from '../contracts.js';
import type { Json } from '../packet.js';
import { derivePacket } from '../packet.js';
import { namedPorts } from './shared/named-ports.js';

/** Await each declared branch in order; partial delivery is never rolled back or replayed. */
export function broadcast<T extends Json, const N extends readonly string[]>(input: Contract<T>, names: N, identity?: OperatorIdentity) {
  const captured = namedPorts(input, names);
  const outputs: Readonly<Record<string, Contract<T>>> = captured.ports;
  const order = captured.order;
  return markRoutingOperator(defineComponent({
    ...operatorIdentity(identity, 'broadcast'), title: 'Broadcast', description: 'Explicit bounded fan-out', in: { in: input }, out: outputs,
    create: () => async ctx => {
      for await (const packet of ctx.inputs.in) {
        for (const name of order) await ctx.send(name, derivePacket(packet.value, [packet]));
      }
    }
  }), 'broadcast') as Component<{ in: Contract<T> }, { readonly [K in N[number]]: Contract<T> }>;
}
