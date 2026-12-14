import 'server-only';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
export type Principal=Readonly<{workspaceId:string;actorId:string;capabilities:readonly string[]}>;
export type EquipmentConfiguration=Readonly<{connectionString:string;bundle:string;service:Readonly<{origin:string;token:string}>;principals:Readonly<Record<string,Principal>>}>;
type Target={requestId:string;runId:string};
type Host=Readonly<{
  admit(actor:Principal,input:unknown):Promise<unknown>;
  readView(actor:Principal,target:Target,options:Record<string,unknown>):Promise<unknown>;
  readNode(actor:Principal,target:Target,node:string):Promise<unknown>;
  command(actor:Principal,target:Target,input:unknown):Promise<{state:string}>;
  commandStatus(actor:Principal,target:Target,key:string):Promise<unknown>;
  current():{snapshot:{scenarios:{cases:readonly {id:string;fixtureId:string;inputs:Record<string,unknown>;expected:{businessOutcome:string}}[]}}};
}>;
type Session={credential:string;principal:Principal;csrf:string;expires:number};
const globalSessions=globalThis as typeof globalThis&{equipmentSessions?:Map<string,Session>};
const sessions=globalSessions.equipmentSessions??=new Map<string,Session>();
let prepared:Promise<Host>|undefined;
export function configuration():EquipmentConfiguration|undefined {
  return (JSON.parse(process.env.FBP_DURABLE_FIXTURE??'{}') as {equipment?:EquipmentConfiguration}).equipment;
}
export function refuse(code:string):never{throw Object.assign(Error(code),{code});}
export async function host():Promise<Host>{
  const config=configuration();if(!config)refuse('VERSION_UNAVAILABLE');
  prepared??=(async()=>{const url=pathToFileURL(join(process.cwd(),'lib/equipment-source/host/index.mjs')).href;const module=await import(/* webpackIgnore: true */ url) as {openHost(config:EquipmentConfiguration):Promise<Host>};return module.openHost(config);})();
  try{return await prepared;}catch(error){prepared=undefined;throw error;}
}
function sameOrigin(request:Request){
  const incoming=new URL(request.url);
  const url=new URL(incoming.protocol+'//'+request.headers.get('host'));
  if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||request.headers.get('origin')!==url.origin)refuse('FORBIDDEN');
}
export function session(request:Request,mutating=false):Session {
  const key=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('equipment-session='))?.slice('equipment-session='.length);
  const saved=key?sessions.get(key):undefined;
  if(!saved||saved.expires<=Date.now())refuse('UNAUTHENTICATED');
  // Configuration remains the authority on every request, including role revocation.
  const config=configuration();const fresh=config&&Object.hasOwn(config.principals,saved.credential)?config.principals[saved.credential]:undefined;
  if(!fresh)refuse('UNAUTHENTICATED');
  if(mutating){sameOrigin(request);if(request.headers.get('x-equipment-csrf')!==saved.csrf)refuse('FORBIDDEN');}
  return {...saved,principal:fresh};
}
export function sessionResponse(request:Request):Response {
  try{
    if(request.method==='GET'){const saved=session(request);return Response.json({csrf:saved.csrf},{headers:{'cache-control':'no-store'}});}
    sameOrigin(request);const config=configuration();if(!config)refuse('VERSION_UNAVAILABLE');
    const token=request.headers.get('authorization')?.replace(/^Bearer /,'');
    const principal=token&&Object.hasOwn(config.principals,token)?config.principals[token]:undefined;
    if(!principal)refuse('UNAUTHENTICATED');
    for(const [key,saved]of sessions)if(saved.expires<=Date.now())sessions.delete(key);
    if(sessions.size>=64)refuse('UNAVAILABLE');
    const key=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex');sessions.set(key,{credential:token!,principal,csrf,expires:Date.now()+30*60*1000});
    return Response.json({csrf},{headers:{'set-cookie':`equipment-session=${key}; HttpOnly; SameSite=Strict; Path=/api/equipment; Max-Age=1800`,'cache-control':'no-store'}});
  }catch(error){return errorResponse(error);}
}
export async function jsonBody(request:Request):Promise<unknown>{
  const reader=request.body?.getReader(),chunks:Uint8Array[]=[];let size=0;
  if(reader)try{for(;;){const next=await reader.read();if(next.done)break;size+=next.value.length;if(size>65536){await reader.cancel();refuse('INVALID_COMMAND');}chunks.push(next.value);}}finally{reader.releaseLock();}
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{refuse('INVALID_COMMAND');}
}
export function errorResponse(error:unknown):Response{
  const source=String((error as {code?:string})?.code);
  const statuses:Record<string,number>={INVALID_COMMAND:400,INVALID_PROGRESS_PAGE:400,UNAUTHENTICATED:401,FORBIDDEN:403,NOT_FOUND:404,RUN_NOT_FOUND:404,INPUT_CONFLICT:409,REVISION_CONFLICT:409,STALE_TARGET:409,RUN_TERMINATED:409,OPERATION_HELD:409,INVALID_PROVIDER_EVIDENCE:409,VERSION_UNAVAILABLE:503,UNAVAILABLE:503};
  const code=Object.hasOwn(statuses,source)?source:'UNAVAILABLE';return Response.json({error:{code:code==='RUN_NOT_FOUND'?'NOT_FOUND':code}},{status:statuses[code]!,headers:{'cache-control':'no-store'}});
}
export async function equipmentResponse(request:Request,target?:Target,node?:string,key?:string):Promise<Response>{
  try{
    if(!configuration())refuse('VERSION_UNAVAILABLE');
    const actor=session(request,request.method==='POST').principal,instance=await host();let result:unknown,status=200;
    if(request.method==='POST'){
      const input=await jsonBody(request);
      if(target){const receipt=await instance.command(actor,target,input);result=receipt;if(receipt.state==='refused')status=409;}
      else result=await instance.admit(actor,input);
    }else if(target){
      const url=new URL(request.url);if([...url.searchParams.keys()].some(k=>!['after','limit'].includes(k)))refuse('INVALID_COMMAND');
      result=node?await instance.readNode(actor,target,node):key?await instance.commandStatus(actor,target,key):await instance.readView(actor,target,{...(url.searchParams.has('after')?{after:url.searchParams.get('after')}:{ }),limit:url.searchParams.has('limit')?Number(url.searchParams.get('limit')):100});
    }else refuse('NOT_FOUND');
    return Response.json(result,{status,headers:{'cache-control':'no-store'}});
  }catch(error){return errorResponse(error);}
}
