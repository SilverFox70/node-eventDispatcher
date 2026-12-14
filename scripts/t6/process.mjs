import { spawn } from 'node:child_process';
import { openSync, closeSync, writeSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function run(root, label, file, args, options = {}) {
  const log = join(root, 'evidence', label + '.log');
  const fd = openSync(log, 'wx', 0o600);
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { ...options, stdio:['ignore','pipe','pipe'] });
    let tail='',closed=false;
    const close=()=>{if(!closed){closeSync(fd);closed=true;}};
    const capture = value => { writeSync(fd,value);tail=(tail+value).slice(-8000); };
    child.stdout.on('data',capture);child.stderr.on('data',capture);
    child.once('error',error=>{close();reject(error);});
    child.once('close',(code,signal)=>{
      close();
      writeFileSync(join(root,'evidence',label+'.json'),JSON.stringify({file,args,cwd:options.cwd,code,signal,log},null,2)+'\n',{flag:'wx'});
      if(code===0)resolve(tail);else reject(Error(label+' failed ('+code+'): '+tail));
    });
  });
}
