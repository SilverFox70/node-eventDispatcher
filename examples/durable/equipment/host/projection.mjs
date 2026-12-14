import { savedDefinition,sameOrigin } from './saved-definition.mjs';
import { queryRunInTransaction } from 'event-driven-design-durable/postgres';
import { canonical,digest,freeze } from '../adoption/issues.mjs';
import { id } from '../registry/contracts.mjs';
import { fail,principal } from './admission.mjs';
import { access,scopeOf,targetOf } from './access.mjs';
import { originOf,stepView,runFacts,outcome,fulfillment } from './view-facts.mjs';
function definition(host,admitted,origin) {
  const saved=savedDefinition(admitted);
  const expected={revisionId:saved?.origin.revisionId??'equipment-automatic-v1',profileVersion:admitted.pin.version,executionDigest:admitted.pin.executionDigest,adapterDigest:admitted.pin.adapterDigest,effectDigest:admitted.pin.effectDigest??null};
  if(!saved||!sameOrigin(origin,expected)||!sameOrigin(saved.origin,origin))return {status:'mismatch',origin:null,graph:null,nodes:[]};
  const exact=host.exactBinding(admitted);
  if(!exact)return {status:'unavailable',origin:null,graph:null,nodes:[]};
  return {status:'matched',origin,graph:admitted.bundle.graph,nodes:saved.nodes};
}
async function baseRead(host,actor,input,work) {
  principal(actor);const target=targetOf(input),scope=scopeOf(actor,target);
  // Immutable catalog/bindings are prepared before SQL, never compiled from mutable files during a read.
  return host.store.withReadOnlyTransaction(actor.workspaceId,async tx=>{
    const admitted=await access(tx,actor,target);
    const readAt=(await tx.query('SELECT transaction_timestamp() AS read_at')).rows[0].read_at.toISOString();
    return freeze(await work({tx,admitted,scope,readAt}));
  });
}
export async function readView(host,actor,target,options={}) {
  if(!options||typeof options!=='object'||Array.isArray(options)||Object.keys(options).some(k=>!['after','limit'].includes(k)))fail('INVALID_COMMAND');
  return baseRead(host,actor,target,async({tx,admitted,scope,readAt})=>{
    const page=await queryRunInTransaction(tx,scope,{actorId:actor.actorId,limit:options.limit??100,...(options.after!==undefined?{after:options.after}:{})},()=>true);
    const facts=await runFacts(tx,scope),origin=originOf(page),topology=definition(host,admitted,origin),state=outcome(admitted,page,facts);
    const request={requestId:admitted.request_id,currentRevision:admitted.current_revision,admittedRevision:admitted.revision,confirmedRevision:admitted.confirmed_revision,...state,
      domainReadVersion:digest([admitted.current_revision,admitted.confirmed_revision,state,facts.receipt??null])};
    return {format:'nodeflow.equipment-view',version:1,request,
      execution:{jobId:admitted.job_id,runId:scope.runId,phase:'equipment',origin,status:page.status,lifecycleRevision:page.lifecycleRevision,deadlineAt:page.deadlineAt,readVersion:page.readVersion,readAt},topology,
      projection:{coverage:options.after===undefined&&!page.nextCursor?'complete':'page',nextCursor:page.nextCursor,readVersion:page.readVersion,totalSteps:options.after===undefined&&!page.nextCursor?page.steps.length:null},
      steps:page.steps.map(s=>stepView(s,actor,page)),order:facts.order?{positionId:facts.order.position_id,state:facts.order.state,blockedByEarlier:facts.order.blocked,reason:facts.order.blocked?'earlier-open':facts.operation&&['uncertain','invocation-intent'].includes(facts.operation.state)?'possible-invocation':null}:null,
      fulfillment:fulfillment(facts)};
  });
}
const selectedSQL=`SELECT s.step_id AS "stepId",s.node_id AS "nodeId",s.epoch AS attempts,s.max_claims AS "maxClaims",so.failure_code AS "failureCode",
  CASE WHEN w.state='waiting' THEN 'waiting' WHEN o.state IN ('uncertain','invocation-intent') AND (o.state='uncertain' OR s.lease_expires_at<=transaction_timestamp()) THEN 'uncertain'
    WHEN s.status<>'ready' THEN s.status WHEN s.lease_expires_at>transaction_timestamp() THEN 'running' WHEN s.epoch>=s.max_claims THEN 'retry-held'
    WHEN s.not_before>transaction_timestamp() THEN 'retry-delayed' ELSE 'ready' END AS stage,
  CASE WHEN w.generation IS NOT NULL THEN json_build_object('generation',w.generation,'revision',w.revision,'state',w.state) END AS wait,
  CASE WHEN o.operation_id IS NOT NULL THEN json_build_object('operationId',o.operation_id,'revision',o.resolution_revision,'state',o.state) END AS operation
  FROM nodeflow_durable.steps s LEFT JOIN nodeflow_durable.waits w ON(w.run_id,w.generation)=(s.run_id,s.step_id)
  LEFT JOIN nodeflow_durable.step_outcomes so USING(step_id) LEFT JOIN nodeflow_durable.external_step_operations l USING(step_id)
  LEFT JOIN nodeflow_durable.external_operations o USING(operation_id) WHERE s.run_id=$1 AND s.node_id=$2 ORDER BY s.created_at,s.step_id LIMIT 101`;
export async function readNode(host,actor,target,nodeId) {
  if(!id.safeParse(nodeId).success)fail('NOT_FOUND');
  return baseRead(host,actor,target,async({tx,admitted,scope,readAt})=>{
    if(!admitted.bundle.graph.nodes.some(n=>n.id===nodeId))fail('NOT_FOUND');
    const page=await queryRunInTransaction(tx,scope,{actorId:actor.actorId,limit:1},()=>true),origin=originOf(page),topology=definition(host,admitted,origin);
    const rows=(await tx.query(selectedSQL,[scope.runId,nodeId])).rows,steps=rows.slice(0,100).map(s=>stepView(s,actor,page));
    const packets=(await tx.query(`SELECT p.envelope FROM nodeflow_durable.steps s JOIN nodeflow_durable.step_packets p ON(p.run_id,p.packet_id)=(s.run_id,s.input_packet_id)
      WHERE s.run_id=$1 AND s.node_id=$2 ORDER BY s.created_at,s.step_id LIMIT 33`,[scope.runId,nodeId])).rows;
    const evidence=packets.slice(0,32).map(p=>{
      if(!actor.capabilities?.includes('payload'))return {kind:'input',status:'uncaptured',value:null};
      const value=JSON.parse(p.envelope).value;
      return Buffer.byteLength(canonical(value))>16384?{kind:'input',status:'oversize',value:null}:{kind:'input',status:'available',value};
    });
    const component=admitted.bundle.graph.nodes.find(n=>n.id===nodeId).component;
    const retained=savedDefinition(admitted)?.nodes.find(n=>n.nodeId===nodeId);
    if(!retained)fail('VERSION_UNAVAILABLE');
    const source=topology.nodes.find(n=>n.nodeId===nodeId)?.source??{status:'unavailable',component,implementationDigest:retained.source.implementationDigest,referenceId:null};
    const body={requestId:admitted.request_id,admittedRevision:admitted.revision,jobId:admitted.job_id,runId:scope.runId,nodeId,origin,steps,evidence,source,truncated:rows.length>100||packets.length>32};
    return {format:'nodeflow.equipment-node-view',version:1,...body,readAt,readVersion:digest(body)};
  });
}
