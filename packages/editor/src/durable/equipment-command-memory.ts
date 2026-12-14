import type { EquipmentCommand } from './equipment-types.js';
const key='nodeflow-equipment-pending-v1';
type Saved=Readonly<{endpoint:string;command:EquipmentCommand}>;
function read(storage:Storage):Saved[]{
  const raw=storage.getItem(key);if(raw===null)return [];
  const value:unknown=JSON.parse(raw);
  if(!Array.isArray(value)||value.length>8||value.some(row=>!row||typeof row.endpoint!=='string'||!row.command||typeof row.command.commandKey!=='string'))throw Error('Retained commands unavailable');
  return value as Saved[];
}
export function savedEquipmentCommand(storage:Storage,endpoint:string){return read(storage).find(row=>row.endpoint===endpoint)?.command;}
/** Persist exact command bytes before transport; never evict an unresolved command. */
export function rememberEquipmentCommand(storage:Storage,endpoint:string,command:EquipmentCommand){
  const rows=read(storage),old=rows.find(row=>row.endpoint===endpoint);
  if(old){if(JSON.stringify(old.command)!==JSON.stringify(command))throw Error('Resolve the retained command first');return;}
  if(rows.length===8)throw Error('Resolve a retained command receipt first');
  storage.setItem(key,JSON.stringify([...rows,{endpoint,command}]));
}
export function forgetEquipmentCommand(storage:Storage,endpoint:string,command:EquipmentCommand){
  const rows=read(storage);storage.setItem(key,JSON.stringify(rows.filter(row=>row.endpoint!==endpoint||row.command.commandKey!==command.commandKey)));
}
