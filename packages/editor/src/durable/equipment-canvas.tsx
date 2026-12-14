'use client';
import { useMemo,useState } from 'react';
import { Background,Controls,Handle,Position,ReactFlow } from '@xyflow/react';
import type { Node,NodeProps } from '@xyflow/react';
import { equipmentPorts } from './equipment-ports.js';
import type { EquipmentView } from './equipment-types.js';
type SavedNode=Node<{label:string;stage:string;inputs:string[];outputs:string[]}>;
function SavedCard({data}:NodeProps<SavedNode>){return <div className="nodeflow-card"><strong>{data.label}</strong><p>{data.stage}</p>
  {data.inputs.map((port,index)=><small key={port} className="nodeflow-port"><Handle type="target" id={port} position={Position.Left} style={{top:50+index*16}}/>{port}</small>)}
  {data.outputs.map((port,index)=><small key={port} className="nodeflow-port"><Handle type="source" id={port} position={Position.Right} style={{top:50+index*16}}/>{port}</small>)}
</div>;}
const types={saved:SavedCard};
export function EquipmentCanvas({view,positions,select}:{view:EquipmentView;positions:Readonly<Record<string,{x:number;y:number}>>;select:(id:string,element?:HTMLElement)=>void}){
  const [arranged,setArranged]=useState(false);
  const graph=view.topology.status==='matched'?view.topology.graph:null;
  const nodes=useMemo(()=>graph?.nodes.map((node,index)=>({id:node.id,type:'saved',position:arranged?{x:(index%5)*240,y:Math.floor(index/5)*180}:(Object.hasOwn(positions,node.id)?positions[node.id]!:{x:(index%5)*240,y:Math.floor(index/5)*180}),
    data:{label:node.id,stage:view.steps.filter(s=>s.nodeId===node.id).map(s=>s.stage).join(', ')||'Not loaded',
      ...equipmentPorts(graph,node.id)}}))??[],[graph,positions,arranged,view.steps]);
  if(!graph)return <p>Saved topology {view.topology.status}. The persisted text list remains available.</p>;
  return <div><p>Saved run · observed states only. Unobserved nodes are Not loaded.</p><button type="button" onClick={()=>setArranged(true)}>Arrange inspection layout</button>
    <div className="equipment-canvas" aria-label="Saved equipment graph"><ReactFlow nodes={nodes} nodeTypes={types} edges={graph.edges.map((edge,index)=>({id:String(index),source:edge.from.node,target:edge.to.node,sourceHandle:edge.from.port,targetHandle:edge.to.port,animated:false}))}
      onNodeClick={(event,node)=>select(node.id,event.currentTarget as HTMLElement)} nodesDraggable={false} nodesConnectable={false} edgesFocusable={false} deleteKeyCode={null} fitView>
      <Background/><Controls showInteractive={false}/>
    </ReactFlow></div></div>;
}
