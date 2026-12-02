import { URL, fileURLToPath } from 'node:url';
import { defineFunction, describeRegistry, contract } from 'event-driven-design';
import { z } from 'zod';
import { sourceIndex } from '../source-index.mjs';
import { greeting } from './greeting.mjs';

export function exampleDocument(root = fileURLToPath(new URL('../../../', import.meta.url))) {
  const input = contract('greeting-input@1', z.object({ name: z.string() }).strict());
  const output = contract('greeting-output@1', z.object({ message: z.string() }).strict());
  const component = defineFunction({ id: 'greeting', version: 1, title: 'Greeting', description: 'Normalize a name and format a greeting', input, output, handler: greeting });
  const index = sourceIndex(root);
  const id = index.ref('scripts/source-inspector/example/greeting.mjs', 'greeting');
  index.expand([id]);
  return {
    version: 1, generatedAt: new Date().toISOString(), title: 'Greeting implementation',
    notice: 'Static source definitions; no function has been invoked and no runtime values captured.',
    flows: [{ id: 'greeting', title: 'Greeting', source: {
      kind: 'graph', id: 'greeting', run: null,
      spec: { version: 1, nodes: [{ id: 'greet', component: 'greeting@1' }], edges: [],
        inputs: { request: { node: 'greet', port: 'in' } }, outputs: { result: { node: 'greet', port: 'out' } } },
      catalog: describeRegistry({ 'greeting@1': component }),
    }, nodes: { greet: { functionIds: [id], contracts: ['GreetingInput', 'GreetingOutput'],
      context: 'The component handler is the named greeting function.',
      output: 'Returns a message after validating the normalized name.' } } }],
    schemas: { GreetingInput: { json: input.schema }, GreetingOutput: { json: output.schema } },
    ...index.snapshot(),
  };
}
