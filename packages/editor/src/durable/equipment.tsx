'use client';
import { useRef,useState } from 'react';
import type { CSSProperties } from 'react';
import { equipmentPorts } from './equipment-ports.js';
import { EquipmentCanvas } from './equipment-canvas.js';
import { equipmentCommand } from './equipment-types.js';
import type { EquipmentCommandTarget,EquipmentStep } from './equipment-types.js';
import { useEquipment } from './use-equipment.js';
export type EquipmentInspectorProps=Readonly<{endpoint:string;csrf:string;positions:Readonly<Record<string,{x:number;y:number}>>}>;
/** Read-only saved topology; every action is a separately authorized host command. */
export function EquipmentInspector({endpoint,csrf,positions}:EquipmentInspectorProps){
  const state=useEquipment(endpoint,csrf),heading=useRef<HTMLHeadingElement>(null),lastButton=useRef<HTMLElement|undefined>(undefined);
  const [pane,setPane]=useState(50);
  const enabled=state.connection==='live'&&!state.busy&&!state.pending;
  const cancelTarget=state.view?.steps.flatMap(step=>step.actions).find(target=>target.kind==='cancel');
  function select(id:string,button?:HTMLElement){lastButton.current=button;state.select(id);requestAnimationFrame(()=>heading.current?.focus());}
  function close(){state.select(undefined);lastButton.current?.focus();}
  function action(target:EquipmentCommandTarget,decision?:'approve'|'decline'){
    void state.send(equipmentCommand(target,crypto.randomUUID(),decision));
  }
  function actions(step:EquipmentStep){return step.actions.filter(target=>target.kind!=='cancel').map((target,index)=>target.kind==='review'?<span key={index}>{target.choices.map(choice=><button key={choice} type="button" disabled={!enabled} onClick={()=>action(target,choice)}>{choice==='approve'?'Approve review':'Decline review'}</button>)}</span>:<button key={index} type="button" disabled={!enabled} onClick={()=>action(target)}>{target.kind==='lookup'?'Look up provider evidence':'Reconcile saved evidence'}</button>);}
  return <section className="equipment-inspector" aria-label="Saved equipment run" onKeyDown={event=>{if(event.key==='Escape')close();}}>
    <p role="status">Connection: {state.connection}{state.connection!=='live'&&state.view?' · Stale: showing the last successful observation':''}</p>
    <p>Last successful view read: {state.lastSuccessfulReadAt??'none'}</p>
    <button type="button" onClick={state.refresh}>Refresh saved view</button>
    {cancelTarget&&<button type="button" disabled={!enabled} onClick={()=>action(cancelTarget)}>Cancel run</button>}
    {state.message&&<p role="status">{state.message}</p>}
    {state.pending&&<div><p>Retained command key: <code>{state.pending.commandKey}</code></p><button type="button" disabled={state.busy||state.connection!=='live'} onClick={()=>void state.status()}>Check command receipt</button><button type="button" disabled={state.busy||state.connection!=='live'} onClick={()=>void state.send(state.pending!)}>Replay same command</button></div>}
    {!state.view?<p>No authorized saved view loaded. Reads never start work.</p>:<>
      <h2>{state.view.request.requestId} · {state.view.request.outcome}</h2>
      <p>Admitted revision {state.view.request.admittedRevision} · current {state.view.request.currentRevision} · confirmed {state.view.request.confirmedRevision??'none'}</p>
      <p>Run {state.view.execution.status} · observed {state.view.execution.readAt} · {state.view.projection.coverage==='complete'?'Complete bounded view':'Partial page; other steps are not loaded'}</p>
      <p>Read version <code>{state.view.execution.readVersion}</code></p>
      {state.view.order&&<p>Resource order: {state.view.order.state}{state.view.order.blockedByEarlier?' · blocked by earlier work':''}</p>}
      {state.view.fulfillment&&<p>Provider operation: {state.view.fulfillment.state} · finalization {state.view.fulfillment.finalization} · confirmation {state.view.fulfillment.confirmation}</p>}
      <EquipmentCanvas key={JSON.stringify([state.view.request.requestId,state.view.request.admittedRevision,state.view.execution.jobId,state.view.execution.runId,state.view.execution.origin,state.view.topology.status])} view={state.view} positions={positions} selectedNode={state.node} select={(id,element)=>select(id,element)}/>
      <label>Details pane share <input aria-label="Details pane share" type="range" min={30} max={70} value={pane} onChange={event=>setPane(Number(event.target.value))}/></label>
      <div className="equipment-panes" style={{'--equipment-list':(100-pane)+'fr','--equipment-detail':pane+'fr'} as CSSProperties}>
        <section aria-label="Saved node and port list"><h3>Saved nodes and ports</h3><p>Keyboard alternative to the graph. Selecting a node only reads details.</p>
          <ul>{state.view.topology.nodes.map(node=><li key={node.nodeId}><button type="button" aria-pressed={state.node===node.nodeId} onClick={event=>select(node.nodeId,event.currentTarget)}>{node.nodeId}: {node.purpose}</button><span> · {state.view!.steps.filter(s=>s.nodeId===node.nodeId).map(s=>s.stage).join(', ')||'Not loaded'}</span><small> {state.view!.topology.graph&&equipmentPorts(state.view!.topology.graph,node.nodeId).inputs.map(port=>'In '+port).join('; ')} {state.view!.topology.graph&&equipmentPorts(state.view!.topology.graph,node.nodeId).outputs.map(port=>'Out '+port).join('; ')}</small></li>)}</ul>
          <h3>Persisted steps in this page</h3><ul>{state.view.steps.map(step=><li key={step.stepId}><button type="button" aria-pressed={state.node===step.nodeId} onClick={event=>select(step.nodeId,event.currentTarget)}>{step.nodeId}</button> · {step.stage} · {step.attempts}/{step.maxClaims}{actions(step)}</li>)}</ul>
          <button type="button" onClick={()=>state.setCursor(undefined)}>First page</button>{state.view.projection.nextCursor&&<button type="button" onClick={()=>state.setCursor(state.view!.projection.nextCursor!)}>Next page</button>}
        </section>
        <section aria-label="Selected node details"><h3 tabIndex={-1} ref={heading}>Node details{state.node?' · '+state.node:''}</h3><button type="button" onClick={close}>Close node details</button>
          {!state.detail?<p>Select a node to read its saved evidence.</p>:<>
            <p>Independent node observation: {state.detail.readAt}</p><p>Node read version <code>{state.detail.readVersion}</code></p>{state.detail.truncated&&<p>Partial node details: bounds omitted data.</p>}
            <p>Source: {state.detail.source.status} · reference {state.detail.source.referenceId??'unavailable'} · implementation <code>{state.detail.source.implementationDigest}</code></p>
            <ul>{state.detail.steps.map(step=><li key={step.stepId}>{step.stage} · {step.attempts}/{step.maxClaims}{actions(step)}</li>)}</ul>
            <ul>{state.detail.evidence.map((entry,index)=><li key={index}>{entry.kind}: {entry.status}{entry.status==='available'&&<pre>{JSON.stringify(entry.value,null,2)}</pre>}</li>)}</ul>
          </>}
        </section>
      </div>
    </>}
  </section>;
}
