import cp from'node:child_process';import{syncBuiltinESMExports}from'node:module';import fs from'node:fs';
const fault=process.env.T6_ENV_FAULT,root=process.env.T6_CLOSURE_ROOT;let name,manifest,calls=[];const id='e'.repeat(64);const result=(data,status=0)=>({status,stdout:Buffer.from(typeof data==='string'?data:JSON.stringify(data)),stderr:Buffer.alloc(0)});
cp.spawnSync=(bin,args)=>{
 if(bin!=='docker')throw Error('UNEXPECTED_EXTERNAL_COMMAND');calls.push(args);fs.writeFileSync(root+'/evidence/fault-'+fault+'-calls.json',JSON.stringify(calls));
 if(args[0]==='image')return result([{Id:JSON.parse(fs.readFileSync(root+'/fixture.json')).image}]);
 if(args[0]==='create'){name=args[args.indexOf('--name')+1];manifest=args.find(x=>x.startsWith('nodedispatcher.t0.manifest=')).split('=').slice(1).join('=');return result(id);}
 if(args[0]==='inspect'){
  if(!manifest){const m=JSON.parse(fs.readFileSync(process.argv.at(-1)));manifest=m.manifest;name=m.name;}
  const m=JSON.parse(fs.readFileSync(manifest));return result([{Id:m.container??id,Name:'/'+name,Config:{Labels:{'nodedispatcher.t0.owner':m.id,'nodedispatcher.t0.manifest':manifest}},NetworkSettings:{Ports:{'5432/tcp':[{HostIp:fault==='port'?'0.0.0.0':'127.0.0.1',HostPort:'55555'}]}},State:{Running:true}}]);
 }
 if(args[0]==='start')return result('started');
 if(args[0]==='exec'){
  if(args.includes('pg_isready')){if(args[args.indexOf('-h')+1]!=='127.0.0.1')throw Error('READINESS_MUST_USE_FINAL_TCP_SERVER');return result('',fault==='not-ready'?1:0);}
  if(args.includes('psql')){
   const sql=args[args.indexOf('-c')+1];if(sql.includes('pg_tables'))return result(fault==='table'?'public."unsafe-name"':'public.safe_table');if(sql.includes('schema_version'))return result(fault==='schema'?'13':'12');if(sql.includes('count(*)'))return result('1');return result('simulated-observation');
  }
  if(args.includes('createdb')||args.includes('pg_restore'))return result('');
 }
 throw Error('UNEXPECTED_DOCKER_CALL '+JSON.stringify(args));
};syncBuiltinESMExports();
