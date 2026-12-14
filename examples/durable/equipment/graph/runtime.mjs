import { contract, defineFunction, broadcast, filter, merge, joinByKey } from 'event-driven-design';
import { defineExternalTask, durableWait } from 'event-driven-design-durable';
import { schemas } from '../registry/contracts.mjs';
import { graphComponents } from '../registry/graph-components.mjs';
import * as nodes from './nodes.mjs';
/** One trusted construction path; passive definitions never execute handlers. */
export function graphRegistry(parameters) {
    const used = new Set(graphComponents.flatMap(c => [c.input, c.output, ...Object.values(c.inputs ?? {})]));
    used.add('equipment-dispatch-request-v1@1');
    used.add('equipment-dispatch-result-v1@1');
    const contracts = Object.fromEntries(Object.entries(schemas).filter(([id]) => used.has(id)).map(([id, schema]) => [id, contract(id, schema)])), registry = {};
    for (const c of graphComponents) {
        const identity = {
            id: c.id, version: 1
        }, input = contracts[c.input];
        let component;
        if (c.operator === 'broadcast')
            component = broadcast(input, c.ports, identity);
        else if (c.operator === 'filter')
            component = filter(input, value => c.route ? value.route === c.route : value.decision.decision === c.decision, identity);
        else if (c.operator === 'merge')
            component = merge(input, c.ports, identity);
        else if (c.operator === 'join-by-key') {
            component = joinByKey(Object.fromEntries(Object.entries(c.inputs).map(([port, id]) => [port, contracts[id]])), {
                outputId: c.output, identity
            });
            contracts[c.output] = component.out.out;
        }
        else if (c.operator === 'wait')
            component = durableWait(input, contracts[c.output], 'equipment-review');
        else if (c.external)
            component = defineExternalTask({
                ...identity, title: c.id.split('.').at(-1), description: '', in: input, out: contracts[c.output]
            });
        else
            component = defineFunction({
                ...identity, title: c.id.split('.').at(-1), description: '', input, output: contracts[c.output], handler: value => ['policy', 'stock', 'capacity'].includes(c.handler) ? nodes.checkRequest(value, c.handler, parameters) : nodes[c.handler](value, parameters)
            });
        registry[c.id + '@1'] = component;
    }
    return {
        contracts, registry
    };
}
