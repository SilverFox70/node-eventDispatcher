const assert=require('node:assert/strict');
const {mkdtempSync,writeFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const {spawnSync}=require('node:child_process');
module.exports=function verifyEquipmentTypes(){
  const app=process.env.FBP_NEXT_APP,dir=mkdtempSync(join(app,'.equipment-types-'));
  const program=`
import {equipmentCommand,type EquipmentCommandTarget,type EquipmentCommand} from 'event-driven-design-editor';
import {queryRunInTransaction,type DurableReadTransaction,openPostgresStore} from 'event-driven-design-durable/postgres';
const target:EquipmentCommandTarget={kind:'review',nodeId:'review',generation:'generation',expectedRevision:1,choices:['approve','decline']};
const command:EquipmentCommand=equipmentCommand(target,'key','approve');
// @ts-expect-error command cannot expose choices as an authority field.
command.choices;
// @ts-expect-error target cannot carry the user's decision or command key.
const bad:EquipmentCommandTarget={kind:'review',nodeId:'review',generation:'g',expectedRevision:1,decision:'approve'};
// @ts-expect-error review choice is a closed enum.
equipmentCommand(target,'key','reject');
// @ts-expect-error public query functions and object literals cannot forge the private brand.
const fake:DurableReadTransaction={workspaceId:'w',query:async()=>({rows:[],rowCount:0})};
void bad;void fake;
declare const store:ReturnType<typeof openPostgresStore>;
void store.withReadOnlyTransaction('w',async tx=>{
  tx.workspaceId satisfies string;
  // @ts-expect-error mutation not available on the read capability.
  tx.stage({});
  // @ts-expect-error no pool/client access.
  tx.connect();
  await queryRunInTransaction(tx,{workspaceId:'w',runId:'r'},{actorId:'a'},()=>true);
});
`;
  const file=join(dir,'consumer.mts');writeFileSync(file,program);
  const result=spawnSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'--ignoreConfig','--strict','--noEmit','--skipLibCheck','--target','ES2022','--module','NodeNext','--moduleResolution','NodeNext','--jsx','react-jsx',file],{cwd:app,encoding:'utf8'});
  assert.equal(result.status,0,result.stdout+result.stderr);
  for(const [name,body]of [['consumer.mjs',"import assert from 'node:assert/strict';import {queryRunInTransaction} from 'event-driven-design-durable/postgres';assert.equal(typeof queryRunInTransaction,'function');"],['consumer.cjs',"const assert=require('node:assert/strict');import('event-driven-design-durable/postgres').then(m=>assert.equal(typeof m.queryRunInTransaction,'function'));"]]){
    writeFileSync(join(dir,name),body);const runtime=spawnSync(process.execPath,[join(dir,name)],{cwd:app,encoding:'utf8'});assert.equal(runtime.status,0,runtime.stdout+runtime.stderr);
  }
};
