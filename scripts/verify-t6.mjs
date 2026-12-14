import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { realpathSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, symlinkSync, existsSync, readdirSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from './t6/process.mjs';
import { snapshot, baseline } from './t6/source.mjs';
import { backup } from './t6/backup.mjs';

const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);let ref='04c340d961ec8042b1fe4ff7d723ae6deb79377c';
if(args.length) { assert(args.length===2&&args[0]==='--schema12-ref','Usage: npm run verify:t6 -- [--schema12-ref <exact Git commit>]');ref=args[1]; }
assert.equal(process.version,'v'+JSON.parse(readFileSync(join(repo,'package.json'))).engines.node);
const root=realpathSync(mkdtempSync(join(tmpdir(),'nodedispatcher-t6-verify-')));
for(const name of ['evidence','recovery','runtime-tmp','npm-cache','tool-evidence/v8-server','tool-evidence/v8-test'])mkdirSync(join(root,name),{recursive:true});
console.log('T6 verification root:',root);
const node=process.execPath,npm=process.env.npm_execpath??resolve(dirname(node),'../lib/node_modules/npm/bin/npm-cli.js');
const endpoint=execFileSync('docker',['context','inspect','--format','{{.Endpoints.docker.Host}}']).toString().trim();assert(endpoint.startsWith('unix://'),'Require a local Docker socket');
const env={PATH:dirname(node)+':/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin',HOME:process.env.HOME,TMPDIR:join(root,'runtime-tmp'),npm_config_cache:join(root,'npm-cache'),npm_execpath:npm,DOCKER_HOST:endpoint,NEXT_TELEMETRY_DISABLED:'1'};
const source=join(root,'candidate'),baselineRoot=join(root,'schema12-runtime');
const manifestPath=join(root,'fresh-t0-manifest-2.json'),tools=join(root,'t0-tools');
let manifest,complete=false;
const write=(name,value)=>writeFileSync(join(root,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const lifecycle=async(action,label=action)=>{
  await run(root,'t0-'+label,node,[join(tools,'cli.mjs'),action,'--manifest',manifestPath],{cwd:source,env:{...env,FBP_T0_RUNTIME_ROOT:baselineRoot,NODE_V8_COVERAGE:join(root,'tool-evidence/v8-server')}});
  manifest=JSON.parse(readFileSync(manifestPath));
};
try {
  snapshot(repo,source);baseline(repo,baselineRoot,ref,join(source,'node_modules'),join(root,'recovery'));
  await run(root,'baseline-core',node,[join(baselineRoot,'scripts/build.mjs')],{cwd:baselineRoot,env});
  // The durable workspace's optional peer must resolve to this exact isolated core build.
  symlinkSync('..',join(baselineRoot,'node_modules/event-driven-design'),'dir');
  await run(root,'baseline-durable',node,[npm,'run','build:durable'],{cwd:baselineRoot,env});
  cpSync(join(source,'examples/durable/equipment/environment'),tools,{recursive:true});
  await lifecycle('setup');
  const info=JSON.parse(execFileSync('docker',['inspect',manifest.container],{env}))[0];
  assert.equal(info.Config.Labels['nodedispatcher.t0.owner'],manifest.id);assert.equal(info.Config.Labels['nodedispatcher.t0.manifest'],manifestPath);
  assert(!info.HostConfig.Binds?.length);assert(info.Mounts.every(m=>m.Type==='volume'&&m.Destination.startsWith('/var/lib/postgresql')));
  assert(info.NetworkSettings.Ports['5432/tcp'].every(p=>p.HostIp==='127.0.0.1'));
  write('fixture.json',{format:'nodedispatcher-t6-verification-v1',manifest:join(root,'fixture.json'),state:'ready',id:manifest.id,container:manifest.container,name:manifest.name,dockerEndpoint:endpoint,image:manifest.image,postgresManifest:manifestPath});
  await lifecycle('status');
  const nextReceipt=join(root,'next-result.json');
  await run(root,'next',node,[npm,'run','test:next'],{cwd:source,env:{...env,FBP_POSTGRES_TEST_URL:'postgresql://postgres@127.0.0.1:'+manifest.port+'/postgres',FBP_T6_KEEP_DATABASES:'1',FBP_T6_NEXT_RECEIPT:nextReceipt}});
  const next=JSON.parse(readFileSync(nextReceipt));assert(next.testsPassed&&next.coveragePassed);
  symlinkSync(next.app,join(root,'app'),'dir');
  cpSync(tools,join(next.app,'lib/equipment-source/environment'),{recursive:true});
  await run(root,'stage',node,[join(source,'test/next/equipment-coverage/stage.cjs'),root],{cwd:source,env});
  await lifecycle('snapshot');await lifecycle('restore');
  const count=backup(root,manifest,env);await lifecycle('stop');await lifecycle('status','status-stopped');
  const marker=JSON.parse(readFileSync(join(root,'fixture.json')));renameSync(join(root,'fixture.json'),join(root,'recovery/fixture-before-stop.json'));write('fixture.json',{...marker,state:'stopped'});
  for(const name of ['environment-guards','provider-guards','environment-faults']) {
    await run(root,name,node,['--test',join(root,name+'.mjs')],{cwd:source,env:{...env,NODE_V8_COVERAGE:join(root,'tool-evidence/v8-test')}});
  }
  const final=join(root,'evidence/final');mkdirSync(final);
  const {copyCaptures}=await import('./next/capture-files.mjs');copyCaptures(next.evidence,final,'next-');copyCaptures(join(root,'tool-evidence'),final,'t0-');
  const aliases=Object.fromEntries(readdirSync(tools).filter(name=>name.endsWith('.mjs')).map(name=>[realpathSync(join(tools,name)),realpathSync(join(next.app,'lib/equipment-source/environment',name))]));
  write('evidence/source-aliases.json',aliases);
  const {measureFixture}=await import('./next/coverage.mjs');await measureFixture(next.app,final,aliases);
  write('evidence/result.json',{status:'passed',root,baselineRef:ref,next:nextReceipt,coverage:join(final,'fixture-coverage.json'),freshCaptureInputsOnly:true,backupDatabases:count,t0Restore:manifest.restores,resourcesRetained:true,coverageThreshold:95});complete=true;
} finally {
  if(existsSync(manifestPath)) {
    manifest=JSON.parse(readFileSync(manifestPath));
    if(manifest.container&&manifest.state!=='stopped') {
      if(!existsSync(join(root,'recovery/database-receipt.json')))backup(root,manifest,env);
      await lifecycle('stop','stop-after-failure');
    }
  }
  if(existsSync(join(root,'fixture.json')) && manifest?.state==='stopped') {
    const marker=JSON.parse(readFileSync(join(root,'fixture.json')));
    if(marker.state!=='stopped'){renameSync(join(root,'fixture.json'),join(root,'recovery/fixture-before-stop.json'));write('fixture.json',{...marker,state:'stopped'});}
  }
  write('evidence/closeout.json',{complete,resourcesRetained:true,manifest:manifestPath,historicalLoss:{reports:129,traces:114,additionalInitialHookCapture:1},noAcceptedPreservationBaseline:true});
  console.log('Retained T6 verification:',root);
}
