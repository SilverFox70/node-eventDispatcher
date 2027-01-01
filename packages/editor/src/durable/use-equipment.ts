'use client';
import { savedEquipmentCommand,rememberEquipmentCommand,forgetEquipmentCommand } from './equipment-command-memory.js';
import { useEffect,useRef,useState } from 'react';
import { EquipmentReadScheduler } from './equipment-scheduler.js';
import { matchesEquipmentReceipt } from './equipment-types.js';
import type { EquipmentView,EquipmentNodeDetail,EquipmentCommand,EquipmentCommandReceipt } from './equipment-types.js';
const sameOrigin=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const selectionIdentity=(view:EquipmentView)=>[view.request.requestId,view.request.admittedRevision,view.execution.jobId,view.execution.runId,view.execution.origin];
export function useEquipment(endpoint:string,csrf:string) {
  const [view,setView]=useState<EquipmentView>(),[detail,setDetail]=useState<EquipmentNodeDetail>(),[node,setNode]=useState<string>(),[cursor,setCursor]=useState<string>();
  const [connection,setConnection]=useState<'connecting'|'live'|'disconnected'>('connecting'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [pending,setPending]=useState<EquipmentCommand>();
  const [lastSuccessfulReadAt,setLastSuccessfulReadAt]=useState<string|null>(null);
  const busyRef=useRef(false);
  const reader=useRef<EquipmentReadScheduler|undefined>(undefined),epoch=useRef(0),current=useRef<EquipmentView|undefined>(undefined),selected=useRef<string|undefined>(undefined),refresh=useRef<()=>void>(()=>{});
  const previousEndpoint=useRef<string|undefined>(undefined);
  useEffect(()=>{
    reader.current=new EquipmentReadScheduler();
    return()=>{epoch.current++;reader.current?.close();reader.current=undefined;};
  },[]);
  useEffect(()=>{
    const activeReader=reader.current;if(!activeReader)return;const scheduler=activeReader;let disposed=false,timer:ReturnType<typeof setTimeout>|undefined,failures=0;
    epoch.current++;setDetail(undefined);setConnection('connecting');
    if(previousEndpoint.current!==endpoint){
      previousEndpoint.current=endpoint;current.current=undefined;selected.current=undefined;setNode(undefined);setView(undefined);setLastSuccessfulReadAt(null);setBusy(false);busyRef.current=false;setMessage('');
    }
    try{setPending(savedEquipmentCommand(sessionStorage,endpoint));}catch{setMessage('Retained command storage is unavailable; no new action will be sent.');}
    function poll(){
      const captured=epoch.current;
      scheduler.replace(async signal=>{
        try {
          const url=endpoint+(cursor?'?after='+encodeURIComponent(cursor):'');
          const response=await fetch(url,{signal,cache:'no-store'});
          if([401,403,404].includes(response.status)){current.current=undefined;setView(undefined);setDetail(undefined);selected.current=undefined;setNode(undefined);epoch.current++;throw Error('NOT_FOUND');}
          if(!response.ok)throw Error('Read unavailable');
          const next=await response.json() as EquipmentView;
          if(disposed||signal.aborted||captured!==epoch.current)return;
          if(current.current&&!sameOrigin(selectionIdentity(current.current),selectionIdentity(next))||
            selected.current&&(next.topology.status!=='matched'||!next.topology.graph?.nodes.some(node=>node.id===selected.current))){
            epoch.current++;selected.current=undefined;setNode(undefined);setDetail(undefined);
          }
          if(failures){epoch.current++;setCursor(undefined);setDetail(undefined);}
          failures=0;current.current=next;setView(next);setLastSuccessfulReadAt(new Date().toISOString());setConnection('live');
        } catch {
          if(disposed)return;if(!signal.aborted||signal.reason?.name==='TimeoutError'){failures++;setConnection('disconnected');if(cursor)setCursor(undefined);}
        } finally {
          if(!disposed)timer=setTimeout(poll,failures?[1000,2000,5000][Math.min(failures-1,2)]:1000);
        }
      },false);
    }
    refresh.current=()=>{if(timer)clearTimeout(timer);poll();};poll();
    return()=>{disposed=true;epoch.current++;scheduler.interrupt();if(timer)clearTimeout(timer);};
  },[endpoint,cursor]);
  function select(nodeId:string|undefined){
    const selection=++epoch.current;selected.current=nodeId;setNode(nodeId);setDetail(undefined);
    const expected=current.current;
    if(!nodeId){reader.current?.interrupt();refresh.current();return;}
    if(!expected)return;
    reader.current?.replace(async signal=>{
      try {
        const response=await fetch(endpoint+'/nodes/'+encodeURIComponent(nodeId),{signal,cache:'no-store'});
        if([401,403,404].includes(response.status)){if(selection===epoch.current){setDetail(undefined);selected.current=undefined;setNode(undefined);current.current=undefined;setView(undefined);setConnection('disconnected');}return;}
        if(!response.ok)throw Error('Node unavailable');
        const next=await response.json() as EquipmentNodeDetail;
        if(signal.aborted||selection!==epoch.current||selected.current!==nodeId)return;
        if(next.requestId!==expected.request.requestId||next.admittedRevision!==expected.request.admittedRevision||next.jobId!==expected.execution.jobId||next.runId!==expected.execution.runId||next.nodeId!==nodeId||!sameOrigin(next.origin,expected.execution.origin))return;
        setDetail(next);
      }catch{if(selection===epoch.current&&!signal.aborted)setMessage('Node details unavailable; saved run state is unchanged.');}
      finally{if(selection===epoch.current)refresh.current();}
    });
  }
  async function transmit(command:EquipmentCommand){
    if(busyRef.current||connection!=='live')return;
    const expected=current.current;if(!expected)return;
    try{rememberEquipmentCommand(sessionStorage,endpoint,command);}catch(error){setMessage(String((error as Error).message));return;}
    busyRef.current=true;setBusy(true);setPending(command);
    try {
      const response=await fetch(endpoint+'/commands',{method:'POST',headers:{'content-type':'application/json','x-equipment-csrf':csrf},body:JSON.stringify(command),signal:AbortSignal.timeout(5000)});
      const receipt=await response.json() as EquipmentCommandReceipt;
      if(!matchesEquipmentReceipt(receipt,command.commandKey,expected.request.requestId,expected.execution.runId))throw Error('Command unavailable');
      setMessage(receipt.state==='pending'?'Outcome not yet known':receipt.result?.code??'Outcome not yet known');
      if(receipt.state!=='pending'){forgetEquipmentCommand(sessionStorage,endpoint,command);setPending(undefined);}refresh.current();
    }catch{setMessage('Outcome not yet known. Check the saved receipt or replay this exact command.');}
    finally{busyRef.current=false;setBusy(false);}
  }
  async function status(){
    if(!pending||busyRef.current||connection!=='live'||!current.current)return;const expected=current.current;busyRef.current=true;setBusy(true);
    try {
      const response=await fetch(endpoint+'/commands/'+encodeURIComponent(pending.commandKey),{signal:AbortSignal.timeout(5000),cache:'no-store'});
      if(!response.ok)throw Error();const receipt=await response.json() as EquipmentCommandReceipt;
      if(!matchesEquipmentReceipt(receipt,pending.commandKey,expected.request.requestId,expected.execution.runId))throw Error('Receipt unavailable');
      setMessage(receipt.state==='pending'?'Outcome not yet known':receipt.result?.code??'Outcome not yet known');
      if(receipt.state!=='pending'){forgetEquipmentCommand(sessionStorage,endpoint,pending);setPending(undefined);}refresh.current();
    }catch{setMessage('Outcome not yet known. Keep this command key.');}finally{busyRef.current=false;setBusy(false);}
  }
  return {view,detail,node,connection,lastSuccessfulReadAt,message,busy,pending,select,setCursor,refresh:()=>refresh.current(),send:transmit,status};
}
