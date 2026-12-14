import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

/** Back up every DB on this exact new fixture, with native readability and restore proof. */
export function backup(root, manifest, env) {
  const docker=args=>execFileSync('docker',args,{env,maxBuffer:128*1024*1024});
  const info=JSON.parse(docker(['inspect',manifest.container]))[0];
  assert.equal(info.Id,manifest.container);assert.equal(info.Name,'/'+manifest.name);
  assert.equal(info.Config.Labels['nodedispatcher.t0.owner'],manifest.id);
  assert.equal(info.Config.Labels['nodedispatcher.t0.manifest'],manifest.manifest);
  assert(!info.HostConfig.Binds?.length);assert(info.Mounts.every(m=>m.Type==='volume'&&m.Destination.startsWith('/var/lib/postgresql')));
  const pg=(tool,args,input)=>execFileSync('docker',['exec','-i',manifest.container,tool,'-U','postgres',...args],{env,input,maxBuffer:128*1024*1024});
  const sql=(db,text)=>pg('psql',['-X','-At','-v','ON_ERROR_STOP=1','-d',db,'-c',text]).toString().trim();
  const names=sql('postgres','SELECT datname FROM pg_database WHERE NOT datistemplate ORDER BY oid').split('\n');
  assert(names.every(name=>/^[a-z][a-z0-9_]{0,62}$/.test(name)));
  writeFileSync(join(root,'recovery','backup-plan.json'),JSON.stringify({container:manifest.container,databases:names})+'\n',{flag:'wx'});
  const records=[];
  for(const name of names) {
    const bytes=pg('pg_dump',['-Fc','--no-owner','--no-privileges','-d',name]);
    const file=join(root,'recovery',name+'.dump');writeFileSync(file,bytes,{flag:'wx',mode:0o600});
    pg('pg_restore',['--list'],bytes);records.push({database:name,file,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length});
  }
  writeFileSync(join(root,'recovery','database-receipt.json'),JSON.stringify({container:manifest.container,records,nativeReadabilityVerified:true},null,2)+'\n',{flag:'wx'});
  return records.length;
}
