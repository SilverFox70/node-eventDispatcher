import { packet } from 'event-driven-design';
import { prepareDurableProfile, deriveEffectOrder } from '../../dist/index.js';
import { externalOptions } from './external-profile.mjs';

/** Neutral SDK fixture only; no equipment/application admission or business rules. */
export function routedCase(name, revision = 2, resource = name) {
  const options = externalOptions(), observations = { attempts: [], effects: [] };
  options.graph.nodes[0].taskTimeoutMs = 1000;
  options.externalAdapters['external@1'] = { ...options.externalAdapters['external@1'],
    request: (input, identity) => ({ ...identity, policy: 'reconcile-required', payload: input.value }),
    send: async request => { observations.attempts.push(request); observations.effects.push(request.revision); return 7; },
    validateResult: value => value,
    readEvidence: async binding => ({ kind: 'succeeded', binding, evidenceRef: 'sdk-proof', value: 7 }),
  };
  const profile = prepareDurableProfile(options), root = packet({ workspaceId: 'workspace', requestId: resource, revision }, { jobId: name });
  return { options, observations, profile, root, input: { jobId: name, revisionId: 'sdk-external', inputs: { in: [root] } },
    order: deriveEffectOrder(profile, 'workspace', root) };
}
export async function stageCase(store, c) {
  const { runId } = await store.withDurableTransaction('workspace', tx => tx.stageRouted(c.input, c.profile));
  const scope = { workspaceId: 'workspace', runId }; await store.initializeSteps(scope, c.profile); return scope;
}
export const externalClaim = (store, scope, profile, workerId = 'sdk', leaseMs = 60000) =>
  store.claimSteps(scope, profile, { workerId, leaseMs, limit: 1, execution: 'external' });

export async function waitingCase(store, name, timing) {
  const { durableWait } = await import('../../dist/index.js');
  const c = routedCase(name), type = c.options.registry['external@1'].in.in;
  c.options.registry['durable-wait@1'] = durableWait(type,type,'proceed');
  c.options.graph.nodes.unshift({ id: 'review',component:'durable-wait@1' });
  c.options.graph.inputs.in = { node:'review',port:'in' };
  c.options.graph.edges = [{ from:{ node:'review',port:'out' },to:{ node:'effect',port:'in' } }];
  c.options.adapters.push({ component:'durable-wait@1',implementationDigest:'e'.repeat(64),adapterVersion:1,replayPolicy:'pure',operator:'wait' });
  c.options.identity.bindings.push({ component:'durable-wait@1',implementationDigest:'e'.repeat(64),contractsDigest:'b'.repeat(64) });
  if (timing) { c.options.graph.nodes.find(n => n.id === 'effect').taskTimeoutMs=25; c.input.timing=timing; }
  c.profile=prepareDurableProfile(c.options);
  const scope=await stageCase(store,c);
  const [claim]=await store.claimSteps(scope,c.profile,{workerId:'wait',leaseMs:60000,limit:1});
  await store.registerWait(scope,c.profile,claim);
  return {...c,scope,command:{ generation:claim.stepId,nodeId:'review',signalName:'proceed',expectedRevision:1,
    actorId:'operator',commandKey:name,payload:c.root.value }};
}

export async function alternateCase(name, revision, resource) {
  const { contract } = await import('event-driven-design'), { z } = await import('zod');
  const { defineExternalTask } = await import('../../dist/index.js');
  const { sha } = await import('./external-profile.mjs');
  const c=routedCase(name,revision,resource);
  const input=contract('alternate-subject@1',z.strictObject({subject:z.strictObject({workspaceId:z.string(),requestId:z.string(),revision:z.number().int()})}));
  const output=c.options.registry['external@1'].out.out, executable=c.options.externalAdapters['external@1'];
  c.options.registry={'alternate@1':defineExternalTask({id:'alternate',version:1,title:'Alternate',description:'',in:input,out:output})};
  c.options.graph={version:1,nodes:[{id:'dispatch-alternate',component:'alternate@1',taskTimeoutMs:1000}],edges:[],
    inputs:{subject:{node:'dispatch-alternate',port:'in'}},outputs:{result:{node:'dispatch-alternate',port:'out'}}};
  const adapter=c.options.adapters[0];adapter.component='alternate@1';
  const selection={workspace:['subject','workspaceId'],resource:{requestId:['subject','requestId']},revision:['subject','revision']};
  adapter.order.root=structuredClone(selection);adapter.order.effect=structuredClone(selection);
  adapter.binding.requestContractDigest=sha({id:input.id,representationId:input.representationId,schema:input.schema});
  c.options.externalAdapters={'alternate@1':{...executable,requestContract:input}};
  c.options.identity.bindings[0].component='alternate@1';
  c.profile=prepareDurableProfile(c.options);c.root=packet({subject:{workspaceId:'workspace',requestId:resource,revision}},{jobId:name});
  c.input={jobId:name,revisionId:'alternate-sdk',inputs:{subject:[c.root]}};c.order=deriveEffectOrder(c.profile,'workspace',c.root);
  return c;
}

export async function continuationCase(name,capacity=16) {
  const {defineFunction}=await import('event-driven-design'),c=routedCase(name),type=c.options.registry['external@1'].out.out;
  c.options.registry['after@1']=defineFunction({id:'after',version:1,title:'After',description:'',input:type,output:type,handler:value=>value});
  c.options.graph.nodes.push({id:'after',component:'after@1',taskTimeoutMs:100});
  c.options.graph.edges=[{from:{node:'effect',port:'out'},to:{node:'after',port:'in'},capacity}];c.options.graph.outputs.out={node:'after',port:'out'};
  c.options.adapters.push({component:'after@1',implementationDigest:'e'.repeat(64),adapterVersion:1,replayPolicy:'pure'});
  c.options.identity.bindings.push({component:'after@1',implementationDigest:'e'.repeat(64),contractsDigest:'b'.repeat(64)});
  c.profile=prepareDurableProfile(c.options);c.order=deriveEffectOrder(c.profile,'workspace',c.root);return c;
}
