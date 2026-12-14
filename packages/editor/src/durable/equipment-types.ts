import type { GraphSpec } from 'event-driven-design/model';
export type EquipmentBusinessState='checking'|'review'|'rejected'|'declined'|'awaiting-effect'|'uncertain'|'confirmed'|'obsolete'|'stopped';
export type EquipmentOrigin = Readonly<{revisionId:string;profileVersion:1|2;executionDigest:string;adapterDigest:string;effectDigest:string|null}>;
export type EquipmentCommandTarget = Readonly<
  {kind:'review';nodeId:string;generation:string;expectedRevision:number;choices:readonly ['approve','decline']} |
  {kind:'cancel';lifecycleRevision:string} |
  {kind:'lookup';stepId:string;operationId:string;expectedRevision:number} |
  {kind:'reconcile';stepId:string;operationId:string;expectedRevision:number}>;
export type EquipmentCommand = Readonly<{commandKey:string}&(
  {kind:'review';nodeId:string;generation:string;expectedRevision:number;decision:'approve'|'decline'} |
  {kind:'cancel';lifecycleRevision:string} |
  {kind:'lookup';stepId:string;operationId:string;expectedRevision:number} |
  {kind:'reconcile';stepId:string;operationId:string;expectedRevision:number})>;
export type EquipmentCommandReceipt = Readonly<{commandKey:string;requestId:string;runId:string;state:'pending'|'completed'|'refused';result:Readonly<{code:'REVIEW_RECORDED'|'CANCEL_RECORDED'|'EVIDENCE_OBSERVED'|'RECONCILED'|'INCONCLUSIVE'|'MISMATCH'|'STALE_TARGET'|'RUN_TERMINATED'|'OPERATION_HELD'|'INVALID_PROVIDER_EVIDENCE';referenceId:string|null}>|null}>;
export type EquipmentSource = Readonly<{status:'exact'|'unavailable';component:string;implementationDigest:string;referenceId:string|null}>;
export type EquipmentStep = Readonly<{stepId:string;nodeId:string;attempts:number;maxClaims:number;stage:'ready'|'running'|'retry-held'|'retry-delayed'|'routing'|'waiting'|'uncertain'|'failed'|'completed';failureCode:string|null;
  wait:Readonly<{generation:string;revision:number;state:'waiting'|'consumed'|'closed'}>|null;operation:Readonly<{operationId:string;revision:number;state:string}>|null;actions:readonly EquipmentCommandTarget[]}>;
export type EquipmentView = Readonly<{
  format:'nodeflow.equipment-view';version:1;
  request:Readonly<{requestId:string;currentRevision:number;admittedRevision:number;confirmedRevision:number|null;outcome:EquipmentBusinessState;reason:string|null;domainReadVersion:string}>;
  execution:Readonly<{jobId:string;runId:string;phase:'equipment';origin:EquipmentOrigin;status:'queued'|'completed'|'failed'|'cancelled'|'timed-out';lifecycleRevision:string;deadlineAt:string|null;readVersion:string;readAt:string}>;
  topology:Readonly<{status:'matched'|'unavailable'|'mismatch';origin:EquipmentOrigin|null;graph:GraphSpec|null;nodes:readonly Readonly<{nodeId:string;component:string;execution:'pure'|'broadcast'|'filter'|'merge'|'join-by-key'|'wait'|'external';purpose:string;source:EquipmentSource}>[]}>;
  projection:Readonly<{coverage:'page'|'complete';nextCursor:string|null;readVersion:string;totalSteps:number|null}>;
  steps:readonly EquipmentStep[];
  order:Readonly<{positionId:string;state:'open'|'released';blockedByEarlier:boolean;reason:'earlier-open'|'possible-invocation'|null}>|null;
  fulfillment:Readonly<{operationId:string;resolutionRevision:number;state:'prepared'|'abandoned'|'invocation-intent'|'uncertain'|'succeeded'|'mismatch';finalization:'absent'|'pending-routing'|'committed'|'mismatch';resultPacketId:string|null;confirmation:'pending'|'confirmed'|'obsolete'|'ineligible'}>|null;
}>;
export type EquipmentNodeDetail = Readonly<{format:'nodeflow.equipment-node-view';version:1;requestId:string;admittedRevision:number;jobId:string;runId:string;nodeId:string;origin:EquipmentOrigin;readVersion:string;readAt:string;steps:readonly EquipmentStep[];
  evidence:readonly Readonly<{kind:'input'|'output'|'decision';status:'available'|'uncaptured'|'oversize'|'evicted'|'unavailable';value:unknown}>[];source:EquipmentSource;truncated:boolean}>;
/** Targets describe choices; commands carry one explicit choice and one retained key. */
export function equipmentCommand(target:EquipmentCommandTarget,commandKey:string,decision?:'approve'|'decline'):EquipmentCommand {
  if(target.kind==='review') {
    if(!decision)throw Error('A review choice is required');
    const {choices,...command}=target;void choices;return {...command,commandKey,decision};
  }
  return {...target,commandKey};
}

/** A malformed or unrelated acknowledgment cannot clear the retained command. */
export function matchesEquipmentReceipt(value:EquipmentCommandReceipt,commandKey:string,requestId:string,runId:string){
  if(!value||value.commandKey!==commandKey||value.requestId!==requestId||value.runId!==runId)return false;
  if(value.state==='pending')return value.result===null;
  if(!['completed','refused'].includes(value.state)||!value.result)return false;
  const completed=['REVIEW_RECORDED','CANCEL_RECORDED','EVIDENCE_OBSERVED','RECONCILED','INCONCLUSIVE','MISMATCH'];
  const refused=['STALE_TARGET','RUN_TERMINATED','OPERATION_HELD','INVALID_PROVIDER_EVIDENCE'];
  return (value.state==='completed'?completed:refused).includes(value.result.code)&&(value.result.referenceId===null||typeof value.result.referenceId==='string');
}
