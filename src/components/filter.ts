import { operatorIdentity } from './shared/operator-identity.js';
import type { OperatorIdentity } from './shared/operator-identity.js';
import { markRoutingOperator } from './shared/routing-identity.js';
import { observeFilterResult } from '../runtime/diagnostics/decision-stream.js';
import { defineComponent } from '../component.js';
import type { Contract } from '../contracts.js';
import type { FunctionContext } from '../function.js';
import type { Json } from '../packet.js';
import { FlowError } from '../errors.js';

/** True forwards the original envelope; false intentionally consumes it. */
export function filter<T extends Json>(input: Contract<T>, predicate: (value: Readonly<NoInfer<T>>, context: FunctionContext) => boolean | Promise<boolean>, identity?: OperatorIdentity) {
  if (typeof predicate !== 'function') throw new FlowError('INVALID_ARGUMENT');
  return markRoutingOperator(defineComponent({
    ...operatorIdentity(identity, 'filter'), title: 'Filter', description: 'Serial predicate routing', in: { in: input }, out: { out: input },
    create: () => async ctx => {
      for await (const packet of ctx.inputs.in) {
        const { value, ...metadata } = packet;
        const keep = await ctx.task(async attempt => {
          const result = await predicate(value, Object.freeze({ ...attempt, packet: Object.freeze(metadata) }));
          observeFilterResult(attempt, result); return result;
        }, { inputs: [packet] });
        if (typeof keep !== 'boolean') throw new FlowError('OUTPUT_CONTRACT');
        if (keep) await ctx.send('out', packet);
      }
    }
  }), 'filter');
}
