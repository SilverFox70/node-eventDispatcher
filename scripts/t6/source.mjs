import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { constants, cpSync, copyFileSync, mkdirSync, lstatSync, readdirSync, readlinkSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, relative, isAbsolute, resolve } from 'node:path';

export function snapshot(repo, target) {
  mkdirSync(target);
  const names=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:repo}).toString().split('\0');
  for(const name of new Set(names)) {
    if(!name||name.split('/').some(part=>['.git','node_modules','coverage','dist','.next','.DS_Store'].includes(part))||name.split('/').at(-1).startsWith('.env'))continue;
    const source=join(repo,name);let info;try{info=lstatSync(source);}catch{continue;}
    assert(!info.isSymbolicLink(),'Source links require explicit review: '+name);if(!info.isFile())continue;
    const output=join(target,name);mkdirSync(dirname(output),{recursive:true});copyFileSync(source,output,constants.COPYFILE_EXCL);
  }
  dependencies(join(repo,'node_modules'),join(target,'node_modules'),target);
}
export function dependencies(source, target, owner) {
  function inspect(directory, boundary) {
    for(const entry of readdirSync(directory,{withFileTypes:true})) {
      const file=join(directory,entry.name);
      if(entry.isSymbolicLink()) {
        const resolved=resolve(dirname(file),readlinkSync(file)),fromOwner=relative(boundary,resolved);
        assert(!fromOwner.startsWith('..')&&!isAbsolute(fromOwner),'Dependency escapes isolated owner: '+file);
      }else if(entry.isDirectory())inspect(file,boundary);
    }
  }
  inspect(source,dirname(source));
  cpSync(source,target,{recursive:true,verbatimSymlinks:true,mode:constants.COPYFILE_FICLONE});
  inspect(target,owner);
}
export function baseline(repo, target, ref, cacheFrom, recovery) {
  assert(/^[a-f0-9]{40}$/.test(ref),'Use an exact baseline Git commit');
  const meta=JSON.parse(execFileSync('git',['show',ref+':packages/durable/package.json'],{cwd:repo}));
  assert.equal(meta.version,'1.0.0-next.1','T0 requires the declared schema12 package');
  const tree=execFileSync('git',['ls-tree','-r',ref],{cwd:repo}).toString();assert(!/^120000 /m.test(tree),'Baseline links require review');
  const archive=execFileSync('git',['archive','--format=tar',ref],{cwd:repo,maxBuffer:256*1024*1024});
  const file=join(recovery,'schema12-source.tar');writeFileSync(file,archive,{flag:'wx'});
  mkdirSync(target);execFileSync('tar',['-xf',file,'-C',target]);
  dependencies(cacheFrom,join(target,'node_modules'),target);
  writeFileSync(join(recovery,'baseline.json'),JSON.stringify({ref,version:meta.version,archive:file})+'\n',{flag:'wx'});
  assert(JSON.parse(readFileSync(join(target,'package.json'))).name==='event-driven-design');
}
