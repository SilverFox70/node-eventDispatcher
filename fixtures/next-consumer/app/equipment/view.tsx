'use client';
import { useEffect,useState } from 'react';
import { EquipmentInspector } from 'event-driven-design-editor';
import 'event-driven-design-editor/styles.css';
type Recipe={id:string;expected:string;command:{sku:string;units:number;zone:string}};
export function EquipmentHome({recipes,positions}:{recipes:readonly Recipe[];positions:Record<string,{x:number;y:number}>}){
  const [csrf,setCsrf]=useState(''),[token,setToken]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [requestId,setRequestId]=useState(''),[runId,setRunId]=useState(''),[revision,setRevision]=useState(1),[recipe,setRecipe]=useState(recipes[0]?.id??'');
  const [endpoint,setEndpoint]=useState('');
  useEffect(()=>{const params=new URLSearchParams(window.location.search);setRequestId(params.get('request')??'');setRunId(params.get('run')??'');void fetch('/api/equipment/session',{cache:'no-store'}).then(async response=>{if(response.ok)setCsrf((await response.json() as {csrf:string}).csrf);}).catch(()=>{});},[]);
  async function login(){
    setBusy(true);
    try{const response=await fetch('/api/equipment/session',{method:'POST',headers:{authorization:'Bearer '+token}});if(!response.ok)throw Error();setCsrf((await response.json() as {csrf:string}).csrf);setToken('');setMessage('Local session ready.');}catch{setMessage('Local session unavailable. Check the host-issued credential.');}finally{setBusy(false);}
  }
  function inspect(request:string,run:string){const next='/api/equipment/requests/'+encodeURIComponent(request)+'/runs/'+encodeURIComponent(run);setEndpoint(next);window.history.replaceState(null,'','/equipment?'+new URLSearchParams({request,run}).toString());}
  async function admit(){
    const selected=recipes.find(c=>c.id===recipe);if(!selected||busy)return;setBusy(true);
    try{
      const response=await fetch('/api/equipment/admissions',{method:'POST',headers:{'content-type':'application/json','x-equipment-csrf':csrf},body:JSON.stringify({jobId:crypto.randomUUID(),requestId,expectedRevision:revision,sku:selected.command.sku,units:selected.command.units,zone:selected.command.zone})});
      if(!response.ok){const body=await response.json() as {error:{code:string}};throw Error(body.error.code);}
      const result=await response.json() as {requestId:string;runId:string};setRunId(result.runId);inspect(result.requestId,result.runId);setMessage('New obligation admitted. The separately authorized fixture workers execute it.');
    }catch(error){setMessage('Admission refused: '+String((error as Error).message));}finally{setBusy(false);}
  }
  return <main className="equipment-home" style={{maxWidth:1600,margin:'auto',padding:16,minWidth:0}}><h1>Equipment obligations</h1><p>Fresh scenarios create work only when you choose Admit new obligation. Saved-run navigation is read-only.</p>
    {!csrf?<section aria-label="Local session"><label>Host-issued local credential <input type="password" value={token} onChange={e=>setToken(e.target.value)}/></label><button type="button" disabled={busy} onClick={()=>void login()}>Start local session</button></section>:<p>Host-issued session active. Capabilities are checked by the server on every action.</p>}
    <p role="status">{message}</p><section aria-label="Fresh equipment scenario"><h2>Fresh scenario</h2>
      <label>Recipe <select value={recipe} onChange={e=>setRecipe(e.target.value)}>{recipes.map(c=><option key={c.id} value={c.id}>{c.id} · expected {c.expected}</option>)}</select></label>
      <p>The forbidden recipe requires a viewer session. Requests must already belong to this disposable fixture; this screen cannot create database resources.</p>
      <label>Request ID <input value={requestId} onChange={e=>setRequestId(e.target.value)}/></label><label>Expected business revision <input type="number" min={1} value={revision} onChange={e=>setRevision(Number(e.target.value))}/></label>
      <button type="button" disabled={!csrf||busy||!requestId} onClick={()=>void admit()}>Admit new obligation</button>
    </section><section aria-label="Saved work"><h2>Inspect saved work</h2><label>Saved run ID <input value={runId} onChange={e=>setRunId(e.target.value)}/></label><button type="button" disabled={!csrf||!requestId||!runId} onClick={()=>inspect(requestId,runId)}>Open saved run</button></section>
    {endpoint&&csrf&&<EquipmentInspector key={endpoint} endpoint={endpoint} csrf={csrf} positions={positions}/>}
  </main>;
}
