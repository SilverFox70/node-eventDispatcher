# Copyable equipment walkthrough

Read [shared instructions](starter/INSTRUCTIONS.md) first. Humans follow its business story, agents follow its inventory path; both then run these same commands. [Reference](REFERENCE.md) maps APIs/source and [recovery](RECOVERY.md) handles uncertainty. This is a local packed-consumer documentation exercise, not independent developer evidence or T8 acceptance.

## Prepare an isolated installed consumer

Use the repository's pinned Node 26.13.0/npm 11.20.0. A facilitator supplies reviewed **local** core 1.0.0 and durable 1.0.0-next.2 tarballs, a matching consumer package.json/package-lock.json pair referencing those exact tarballs/integrities, and an owned offline npm cache containing their locked dependencies. These packages are unpublished; do not substitute registry versions. Build/pack in an independently owned source copy (`npm run build`, `npm run build:durable`, `npm pack --offline --ignore-scripts --pack-destination <new packs>`, and the same pack command with `--workspace event-driven-design-durable`). Never build in a checkout containing protected coverage. Retain tarballs, package listings, hashes, source/lock identity and original files. Missing cache/package/lock/build is setup failure, not behavior proof; stop rather than fetch, regenerate a lock or upgrade silently. A cache of tarballs alone need not contain metadata for an unlocked npm install; the reviewed lock is a required input.

Place that reviewed manifest/lock pair in a **new consumer directory**, otherwise empty. Set ND_CACHE to the new owned cache's canonical absolute path, then run:

```sh
{
  : "${ND_CACHE:?Set ND_CACHE to the reviewed owned cache}" &&
  npm ci --offline --ignore-scripts --no-audit --no-fund --cache "$ND_CACHE" &&
  ND_PACKAGE="$(node -e 'console.log(require("node:fs").realpathSync("node_modules/event-driven-design/examples/durable/equipment"))')" &&
  ND_SESSION="$(node -e 'const f=require("node:fs");const p=require("node:path");console.log(f.realpathSync(f.mkdtempSync(p.join(require("node:os").tmpdir(),"nd-equipment-guide-"))));')" &&
  export ND_PACKAGE ND_SESSION &&
  mkdir "$ND_SESSION/bundle" "$ND_SESSION/original" "$ND_SESSION/evidence" &&
  cp -R "$ND_PACKAGE/adoption/starter/." "$ND_SESSION/original/" &&
  cp -R "$ND_SESSION/original/." "$ND_SESSION/bundle/" &&
  node "$ND_PACKAGE/cli/main.mjs" validate-adoption --directory "$ND_SESSION/bundle" > "$ND_SESSION/evidence/alignment.json" &&
  cat "$ND_SESSION/evidence/alignment.json"
}
```

The brace group and && chain stop at the first failure and return that command's nonzero status, even when pasted into an ordinary shell without an external fail-fast option. Assignments are checked before export; successful task variables remain available in that shell. No global shell options are changed. Stop on failure and retain the partial session. The original copy remains unchanged; the working copy's alignment.md may be regenerated. Success JSON has ok:true, semanticBundleDigest and descriptorDigest. Review alignment.md's file hashes, rule→node→scenario mapping and limits; the generated report grants no runtime authority. All six JSON files and registry/descriptor-index.json must come from this same installation. Do not build/edit the index or replace manifest digests to bypass a mismatch.

For source-only validation in an **isolated built source copy**, the equivalent command is `node --import ./packages/durable/test/resolve-core.js examples/durable/equipment/cli/main.mjs validate-adoption --directory <canonical-copy>`. The installed command above needs no test loader. An invalid bundle exits1 with file/path/code issues; unavailable I/O exits2. Keep invalid variants in additional copies and preserve every output. Do not execute runtime merely because alignment passed.

## Runtime handoff — explicit permission and fresh ownership

Stop here unless the user authorized runtime setup, worker execution and local synthetic provider effects. A facilitator must provision a **new** cached PostgreSQL 18 container, newly owned volume and empty database, bound only to a dynamic 127.0.0.1 port. No pull/global reset/prune, old fixture reuse or Realberry access. Reserve the private fixture receipt/journal before resource creation; keep the container, volume and database after stop. Do not use the schema12-only T0 CLI with current schema13 code. Its exact historical commands remain in environment/README.md; it is a separate baseline tool, not this application launcher.

The facilitator places an absolute canonical `fixture.json` in ND_SESSION and exports ND_FIXTURE pointing to it. Required receipt fields are format `nodedispatcher-t7-fixture-v1`, id (24 lowercase hex), manifest (its own absolute path), session (ND_SESSION), consumer (current consumer's canonical directory), container (64hex exact ID), name `nd-t7-<id>`, volume (new owned name), dockerEndpoint (local unix:// socket), database (new lowercase identifier), port (actual loopback binding), runtimeAuthorized:true, authorization (the user's actual instruction/reference) and state:ready. Container and volume labels must be `nodedispatcher.t7.owner=<id>` and `nodedispatcher.t7.manifest=<manifest>`. This receipt is an observation of external permission and ownership; an agent must not invent permission by editing it. If the facilitator has not supplied it, hand back the missing prerequisite. Do not guess a database URL.

The following script verifies the exact receipt/container/volume before opening the database, refuses pre-existing equipment schemas, then explicitly migrates schema13 and seeds synthetic requests/principal. Database setup is outside admission; this is not an end-user authorization system. The installed loopback provider is started with a fresh journal/token, and only actual host/workers execute the graph. It uses two fixed registered scenarios, not scenario procedure text or a new interpreter.

The next command saves the JavaScript block below **verbatim**, using exclusive creation. Run it once from the consumer directory, then run `node "$ND_SESSION/walkthrough.mjs"`. The script refuses reused evidence outputs. Do not rerun after a partial runtime failure in that database: preserve it, diagnose and provision a new fixture. Unknown external outcomes require RECOVERY.md, never a blanket retry.

```sh
node --input-type=module -e 'import fs from "node:fs"; const text=fs.readFileSync(process.env.ND_PACKAGE+"/adoption/WALKTHROUGH.md","utf8"); const code=text.split("```js\n")[1].split("\n```")[0]; fs.writeFileSync(process.env.ND_SESSION+"/walkthrough.mjs",code+"\n",{flag:"wx",mode:0o600});'
```

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
const require=createRequire(path.resolve('package.json'));
const {Pool}=require('pg');
const session=fs.realpathSync(process.env.ND_SESSION);
const example=fs.realpathSync(process.env.ND_PACKAGE);
const manifest=fs.realpathSync(process.env.ND_FIXTURE);
const m=JSON.parse(fs.readFileSync(manifest));
assert.equal(m.format,'nodedispatcher-t7-fixture-v1');
assert.equal(m.manifest,manifest);assert.equal(path.dirname(manifest),session);
assert.equal(m.session,session);assert.equal(m.consumer,fs.realpathSync('.'));
assert.equal(m.state,'ready');assert.equal(m.runtimeAuthorized,true);
assert(typeof m.authorization==='string'&&m.authorization.length>0);
assert(/^[a-f0-9]{24}$/.test(m.id)&&/^[a-f0-9]{64}$/.test(m.container));
assert.equal(m.name,'nd-t7-'+m.id);assert(m.dockerEndpoint.startsWith('unix://'));
assert(/^[a-z][a-z0-9_]{0,62}$/.test(m.database));
const dockerEnv={PATH:process.env.PATH,HOME:process.env.HOME,DOCKER_HOST:m.dockerEndpoint};
const inspect=args=>JSON.parse(execFileSync('docker',args,{env:dockerEnv}))[0];
const owned=info=>{
  assert.equal(info.Labels['nodedispatcher.t7.owner'],m.id);
  assert.equal(info.Labels['nodedispatcher.t7.manifest'],manifest);
};
const info=inspect(['inspect',m.container]);
assert.equal(info.Id,m.container);assert.equal(info.Name,'/'+m.name);
owned({Labels:info.Config.Labels});assert.equal(info.State.Running,true);
assert(!info.HostConfig.Binds?.length);
assert.equal(info.Mounts.length,1);assert.equal(info.Mounts[0].Type,'volume');
assert.equal(info.Mounts[0].Name,m.volume);assert.equal(info.Mounts[0].Destination,'/var/lib/postgresql');
owned(inspect(['volume','inspect',m.volume]));
const ports=info.NetworkSettings.Ports['5432/tcp'];
assert.equal(ports.length,1);assert.equal(ports[0].HostIp,'127.0.0.1');
assert.equal(Number(ports[0].HostPort),m.port);
const connectionString='postgresql://postgres@127.0.0.1:'+m.port+'/'+m.database;
const bundle=path.join(session,'bundle'),evidence=path.join(session,'evidence');
const writeJson=(file,value)=>{
  const fd=fs.openSync(file,'wx',0o600);
  try{fs.writeFileSync(fd,JSON.stringify(value,null,2)+'\n');fs.fsyncSync(fd);}
  finally{fs.closeSync(fd);}
};
const save=(name,value)=>writeJson(path.join(evidence,name+'.json'),value);
for(const name of ['runtime-intent.json','runtime-result.json','runtime-closeout.json','runtime-failure.json','provider.jsonl','provider-binding.json','runtime-binding.json','review-intent.json','review-acknowledgment.json'])assert(!fs.existsSync(path.join(evidence,name)));
save('runtime-intent',{manifest,operation:'T7 copied commands',database:m.database});
fs.writeFileSync(path.join(evidence,'provider.jsonl'),'',{flag:'wx',mode:0o600});
const load=file=>import(pathToFileURL(path.join(example,file)).href);
const {installEquipment,openHost}=await load('host/index.mjs');
const {startProvider}=await load('provider/service.mjs');
const pool=new Pool({connectionString});let host,provider,failure;
const active=new Set(),actor={workspaceId:'guide-workspace',actorId:'guide-requester',capabilities:['admit','confirm','view','review','operate']};
const scope=a=>({workspaceId:actor.workspaceId,runId:a.runId});
const target=(requestId,a)=>({requestId,runId:a.runId});
const until=async read=>{
  const end=Date.now()+45000;
  for(;;){const value=await read();if(value)return value;assert(Date.now()<end,'Observation deadline; preserve fixture and diagnose');await new Promise(r=>setTimeout(r,25));}
};
const start=async a=>{const w=await host.start(scope(a));active.add(w);return w;};
const stop=async w=>{await w.stop();active.delete(w);};
const finish=async a=>{
  const w=await start(a);
  try{await until(async()=> (await host.readView(actor,target(a.requestId,a))).execution.status==='completed');}
  finally{await stop(w);}
  const outputs=await host.store.readRoutedOutputs(scope(a));assert.equal(outputs.length,1);return outputs[0].packet;
};
const seed=async requestId=>pool.query('INSERT INTO equipment.requests VALUES($1,$2,$3,1,NULL)',[actor.workspaceId,requestId,actor.actorId]);
try{
  assert.equal((await pool.query("SELECT count(*) FROM pg_namespace WHERE nspname IN ('equipment','nodeflow_durable')")).rows[0].count,'0','Need a new empty database');
  await installEquipment(connectionString);
  // Private credential custody precedes service startup; never print this file.
  const privateDirectory=path.join(session,'private');fs.mkdirSync(privateDirectory,{mode:0o700});
  const credentialFile=path.join(privateDirectory,'provider-credentials.json');
  const token=randomBytes(24).toString('hex');
  writeJson(credentialFile,{format:'nodeflow.equipment-private-credentials',version:1,token});
  provider=await startProvider({journal:path.join(evidence,'provider.jsonl'),token});
  save('provider-binding',{format:'nodeflow.equipment-provider-binding',version:1,origin:provider.origin,journal:path.join(evidence,'provider.jsonl'),credentialFile,installationDirectory:example,credentialPolicy:'retain-private-file; no automatic rotation or resend'});
  host=await openHost({connectionString,bundle,service:{origin:provider.origin,token}});
  const runtime=host.current();
  save('runtime-binding',{format:'nodeflow.equipment-runtime-binding',version:1,providerBinding:'provider-binding.json',bundleDirectory:bundle,descriptorDigest:runtime.index.descriptorDigest,semanticBundleDigest:runtime.semanticBundleDigest,pin:runtime.profile.pin});
  const cases=JSON.parse(fs.readFileSync(path.join(bundle,'scenarios.json'))).cases;
  const auto=cases.find(c=>c.fixtureId==='equipment-auto-v1');
  const ordered=cases.find(c=>c.fixtureId==='equipment-reviewed-order-v1');
  assert(auto&&ordered,'Use the unchanged policy-v1 starter for this walkthrough');
  await seed(auto.inputs.requestId);
  const a=await host.admit(actor,auto.inputs);assert.equal(a.revision,2);
  assert.deepEqual(await host.admit(actor,auto.inputs),a,'Exact admission replay');
  const output=await finish({...a,requestId:auto.inputs.requestId});
  assert.equal((await host.readView(actor,target(auto.inputs.requestId,a))).request.confirmedRevision,null,'Execution is not confirmation');
  assert.equal((await host.confirmResult(actor,scope(a),output.packetId)).disposition,'confirmed');
  const q=ordered.inputs;await seed(q.requestId);
  const base={requestId:q.requestId,sku:'starter-kit',zone:q.zone};
  const older=await host.admit(actor,{...base,jobId:q.jobIds[0],expectedRevision:q.expectedRevision,units:q.firstUnits});
  const oldTarget=target(q.requestId,older),oldWorker=await start(older);
  const waiting=await until(async()=>{
    const view=await host.readView(actor,oldTarget);return view.steps.flatMap(s=>s.actions).find(a=>a.kind==='review');
  });await stop(oldWorker);
  const newer=await host.admit(actor,{...base,jobId:q.jobIds[1],expectedRevision:older.revision,units:q.secondUnits});
  const newTarget=target(q.requestId,newer),newWorker=await start(newer);
  await until(async()=> (await host.readView(actor,newTarget)).steps.some(s=>s.nodeId==='dispatch'));
  const blocked=await host.readView(actor,newTarget);assert.equal(blocked.order.blockedByEarlier,true);
  assert.equal(provider.observations().filter(e=>e.kind==='request').length,1,'No reviewed-resource request before approval');
  await stop(newWorker);save('blocked-view',blocked);
  const {choices,...reviewTarget}=waiting;assert(choices.includes(q.firstDecision));
  const command={...reviewTarget,commandKey:'guide-review-approve',decision:q.firstDecision};
  save('review-intent',{format:'nodeflow.equipment-command-intent',version:1,actor,target:oldTarget,command});
  const receipt=await host.command(actor,oldTarget,command);
  save('review-acknowledgment',{commandKey:command.commandKey,receipt});
  assert.equal(receipt.result.code,'REVIEW_RECORDED');
  assert.deepEqual(await host.commandStatus(actor,oldTarget,command.commandKey),receipt);
  assert.deepEqual(await host.command(actor,oldTarget,command),receipt,'Exact command replay');
  const oldOutput=await finish({...older,requestId:q.requestId});
  assert.equal((await host.confirmResult(actor,scope(older),oldOutput.packetId)).disposition,'obsolete','Never advance a newer marker');
  const newOutput=await finish({...newer,requestId:q.requestId});
  assert.equal((await host.confirmResult(actor,scope(newer),newOutput.packetId)).disposition,'confirmed');
  const events=provider.observations(),requests=events.filter(e=>e.kind==='request'),effects=events.filter(e=>e.kind==='effect');
  assert.equal(requests.length,3);assert.equal(effects.length,3,'No replay/extra/unlisted effects');
  for(const [id,revisions,marker]of [[auto.inputs.requestId,[2],2],[q.requestId,[2,3],3]]){
    assert.deepEqual(effects.filter(e=>e.payload.requestId===id).map(e=>e.payload.revision),revisions);
    assert.deepEqual(requests.filter(e=>e.payload.requestId===id).map(e=>e.payload.revision),revisions);
    assert.equal((await pool.query('SELECT confirmed_revision FROM equipment.requests WHERE request_id=$1',[id])).rows[0].confirmed_revision,marker);
  }
  const view=await host.readView(actor,newTarget),node=await host.readNode(actor,newTarget,'dispatch');
  assert.equal(view.topology.status,'matched');assert.equal(node.runId,newer.runId);assert.deepEqual(node.origin,view.execution.origin);
  save('saved-view',view);save('saved-node',node);save('review-command',{target:oldTarget,command,receipt});
  save('runtime-result',{ok:true,automaticRevision:2,orderedRevisions:[2,3],providerRequests:3,providerEffects:3,forbiddenEffectsObserved:[],checks:['no preapproval send','exact replay','older confirmation obsolete','no extra request/effect']});
}catch(error){failure=error;save('runtime-failure',{name:error.name,code:error.code??null,message:error.message});}
finally{
  const errors=[];
  for(const w of active)try{await w.stop();}catch(e){errors.push(e.message);}
  for(const close of [()=>host?.close(),()=>provider?.stop(),()=>pool.end()])try{await close();}catch(e){errors.push(e.message);}
  save('runtime-closeout',{ownedWorkersStopped:errors.length===0,providerStopped:errors.length===0,poolClosed:errors.length===0,resourcesRetained:true,errors});
  assert.equal(errors.length,0,'Owned shutdown failed; preserve resources');
}
if(failure)throw failure;
console.log('T7 walkthrough passed: automatic2; reviewed order2,3; 3 requests/3 effects; owned services stopped.');
```

Expected: automatic request confirms revision 2; older reviewed revision 2 cannot send before approval, newer 3 is blocked, then effects occur 2→3 and only 3 becomes the current confirmation. Admission/command replay causes no extra send. Saved graph/node origin matches. Before first admission, provider-binding.json records origin/journal/private credential reference and runtime-binding.json records the exact pin/index/bundle relationship. The private credential file is0600 inside a0700 directory; retain it privately with the fixture, never copy its token to reports. Do not automatically rotate credentials or change origin to resume old work. Opening a new host from retained inputs can validate the binding without starting workers or invoking the provider; restarting/rebinding an actual provider needs separate authorized ownership checks.

review-intent.json is written exclusively and flushed **before** host.command; inability to retain it prevents invocation. Acknowledgment is a separate immutable file, while review-command.json remains the later success summary. After a lost reply, use the retained intent for commandStatus/exact replay under existing authorization; never rerun the entire walkthrough in a used database. The script stops owned workers/provider/pool, **not** PostgreSQL. These assertions cover the named walkthrough, not every forbidden-effect/fault condition of T8.

Return custody to the facilitator: back up all new fixture databases with native custom pg_dump, verify hashes and pg_restore --list, then stop only the exact owned container. Retain volume/databases/manifests/dumps and all source/packages/logs. Do not delete anything. A second human/agent walkthrough needs a new session/receipt/database, not a rerun against this state. Historical 129-report/114-trace/one-hook-capture losses remain unresolved; fresh results do not erase them.
