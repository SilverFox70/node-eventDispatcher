'use client';
import { useEffect,useId,useMemo,useState } from 'react';
import { Background,Controls,Handle,Position,ReactFlow } from '@xyflow/react';
import type { Node,NodeProps,ReactFlowInstance } from '@xyflow/react';
import { equipmentMeasurements } from './equipment-measurements.js';
import { equipmentPorts } from './equipment-ports.js';
import type { EquipmentView } from './equipment-types.js';

type SavedNode=Node<{label:string;stage:string;inputs:string[];outputs:string[]}>;
function SavedCard({data,selected}:NodeProps<SavedNode>){
  return <div className="nodeflow-card" data-selected={selected}>
    <strong>{data.label}</strong>{selected&&<span> · Selected</span>}<p>{data.stage}</p>
    {data.inputs.map((port,index)=><small key={port} className="nodeflow-port"><Handle type="target" id={port} position={Position.Left} style={{top:50+index*16}}/>{port}</small>)}
    {data.outputs.map((port,index)=><small key={port} className="nodeflow-port"><Handle type="source" id={port} position={Position.Right} style={{top:50+index*16}}/>{port}</small>)}
  </div>;
}
const types={saved:SavedCard};
type EquipmentCanvasProps={
  view:EquipmentView;
  positions:Readonly<Record<string,{x:number;y:number}>>;
  selectedNode:string|undefined;
  select:(id:string,element?:HTMLElement)=>void;
};
export function EquipmentCanvas({view,positions,selectedNode,select}:EquipmentCanvasProps){
  const [arranged,setArranged]=useState(false);
  const [measurements,setMeasurements]=useState<Readonly<Record<string,Readonly<{width:number;height:number}>>>>({});
  const [canvas,setCanvas]=useState<ReactFlowInstance<SavedNode>|null>(null);
  const [announcement,setAnnouncement]=useState<{nodeId:string;message:string}>();
  const revealHelpId=useId();
  useEffect(()=>setAnnouncement(undefined),[selectedNode]);
  const graph=view.topology.status==='matched'?view.topology.graph:null;
  const nodes=useMemo(()=>graph?.nodes.map((node,index)=>({
    id:node.id,type:'saved',selected:node.id===selectedNode,measured:measurements[node.id],
    position:arranged?{x:(index%5)*240,y:Math.floor(index/5)*180}:(Object.hasOwn(positions,node.id)?positions[node.id]!:{x:(index%5)*240,y:Math.floor(index/5)*180}),
    data:{label:node.id,stage:view.steps.filter(s=>s.nodeId===node.id).map(s=>s.stage).join(', ')||'Not loaded',...equipmentPorts(graph,node.id)}
  }))??[],[graph,positions,arranged,view.steps,selectedNode,measurements]);
  const canReveal=!!canvas&&nodes.some(node=>node.id===selectedNode&&!!node.measured);
  async function reveal(){
    // Explicit inspection action only: polling and selection never move the viewport.
    const id=selectedNode!;
    await canvas!.fitView({nodes:[{id}],padding:0.5,maxZoom:1,duration:0});
    setAnnouncement({nodeId:id,message:'Shown selected node '+id+' in the graph.'});
  }
  const revealHelp=!graph?'A matching saved topology is required.':!selectedNode?'Select a saved node to show it in the graph.':!canReveal?'The selected node is not available in this graph yet.':'';
  return <div>
    <p>Saved run · observed states only. Unobserved nodes are Not loaded.</p>
    <button type="button" disabled={!canReveal} aria-describedby={revealHelpId} onClick={reveal}>Show selected node</button>
    <p id={revealHelpId}>{revealHelp}</p>
    <p role="status" aria-live="polite">{selectedNode?'Selected node: '+selectedNode:'No saved node selected.'} {announcement?.nodeId===selectedNode?announcement?.message:''}</p>
    {!graph?<p>Saved topology {view.topology.status}. The persisted text list remains available.</p>:<>
      <button type="button" onClick={()=>setArranged(true)}>Arrange inspection layout</button>
      <div className="equipment-canvas" aria-label="Saved equipment graph" onKeyDownCapture={event=>{const target=event.target as HTMLElement;if((event.key==='Enter'||event.key===' ')&&target.matches('.react-flow__node')){event.preventDefault();select(target.dataset.id!,target);}}}><ReactFlow<SavedNode>
        nodes={nodes} nodeTypes={types} onInit={setCanvas}
        onNodesChange={changes=>setMeasurements(previous=>equipmentMeasurements(previous,changes))}
        edges={graph.edges.map((edge,index)=>({id:String(index),source:edge.from.node,target:edge.to.node,sourceHandle:edge.from.port,targetHandle:edge.to.port,animated:false}))}
        onNodeClick={(event,node)=>select(node.id,event.currentTarget as HTMLElement)}
        nodesDraggable={false} nodesConnectable={false} nodesFocusable={true} elementsSelectable={false} autoPanOnNodeFocus={false} edgesFocusable={false} deleteKeyCode={null} fitView>
        <Background/><Controls showInteractive={false}/>
      </ReactFlow></div>
    </>}
  </div>;
}
