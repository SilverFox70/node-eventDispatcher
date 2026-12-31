# Copyable equipment walkthrough

Read [shared instructions](starter/INSTRUCTIONS.md) first. Humans follow its business story, agents follow its inventory path; both then run these same commands. [Reference](REFERENCE.md) maps APIs/source and [recovery](RECOVERY.md) handles uncertainty. This is a local packed-consumer documentation exercise, not independent developer evidence or T8 acceptance.

## Prepare an isolated installed consumer

Use the repository's pinned Node 26.13.0/npm 11.20.0. A facilitator supplies reviewed **local** core 1.0.0 and durable 1.0.0-next.2 tarballs, a matching consumer package.json/package-lock.json pair referencing those exact tarballs/integrities, and an owned offline npm cache containing their locked dependencies. These packages are unpublished; do not substitute registry versions. Build/pack in an independently owned source copy (`npm run build`, `npm run build:durable`, `npm pack --offline --ignore-scripts --pack-destination <new packs>`, and the same pack command with `--workspace event-driven-design-durable`). Never build in a checkout containing protected coverage. Retain tarballs, package listings, hashes, source/lock identity and original files. Missing cache/package/lock/build is setup failure, not behavior proof; stop rather than fetch, regenerate a lock or upgrade silently. A cache of tarballs alone need not contain metadata for an unlocked npm install; the reviewed lock is a required input.

Place that reviewed manifest/lock pair in a **new consumer directory** containing only those files and any reviewed local tarballs their file references require. No prior node_modules, generated files or earlier session belongs in that directory. Set ND_CACHE to the new owned cache's canonical absolute path, then run:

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

Runtime authority, tool/OS access and service state are separate prerequisites. The user authorizes owned execution; the participant environment must also permit access to the exact supplied Docker Unix socket. A true receipt flag does not change sandbox permissions, make Docker reachable or prove that a container is running. If socket access is denied, retain the attempt and hand back that infrastructure prerequisite; do not change global permissions, restart Docker or escalate/retry automatically. Any tool-level access grant follows the user's actual authority and the tool's approval controls.

The shipped [preflight module](walkthrough-preflight.mjs) creates a new private `ND_SESSION/preflight-*` directory on each invocation. It flushes `started.json` before Docker access, retains stage receipts, and writes a redacted `result.json` with stage, exit, ownership-check status and `runtimeReached:false`. Docker output/error text and inherited application credentials are not retained. A successful preflight result is a checkpoint before runtime, not the walkthrough's final exit. The ordinary process exit and runtime result/closeout remain separate evidence.

The module exclusively retains runtime-intent before returning. Inside the walkthrough, `runtime-entry.json` is flushed immediately before the first database query; its `runtimeReached:unknown` marks possible access, and `runtime-reached.json` records a returned query. Any entry/intention storage failure prevents that next database action. If there is no safe writable session or evidence storage fails, preserve external stdout/stderr too: a missing result/entry receipt is incomplete evidence, not proof that nothing happened. Failed attempt directories and all runtime guards remain retained.

A failure receipt describes this invocation only. Before any separately authorized retry, the facilitator must establish actual fixture use from the script, captured exit/stderr, stage/intent/entry/reached artifacts and owned resource evidence. A false `runtimeReached` value alone cannot prove a database was never used. Preserve a partial/used/uncertain fixture and provision a new one; do not clear guards, edit authorization flags or rerun merely because a receipt exists. A bootstrap failure before the helper can load still needs separately retained stderr.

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
import {randomBytes} from 'node:crypto';
const {prepareWalkthrough,writeJson}=await import(pathToFileURL(path.join(process.env.ND_PACKAGE,'adoption/walkthrough-preflight.mjs')).href);
const {retainConfirmation}=await import(pathToFileURL(path.join(process.env.ND_PACKAGE,'adoption/walkthrough-confirmation.mjs')).href);
const preflight=prepareWalkthrough();
const {session,example,connectionString,bundle,evidence,save}=preflight;
console.log('Walkthrough preflight evidence: '+preflight.attemptDirectory);
const require=createRequire(path.resolve('package.json'));
const {Pool}=require('pg');
const load=file=>import(pathToFileURL(path.join(example,file)).href);
const {installEquipment,openHost}=await load('host/index.mjs');
const {startProvider}=await load('provider/service.mjs');
const pool=new Pool({connectionString});let host,provider,failure;
const active=new Set(),actor={workspaceId:'guide-workspace',actorId:'guide-requester',capabilities:['admit','confirm','view','review','operate']};
const scope=a=>({workspaceId:actor.workspaceId,runId:a.runId});
const target=(requestId,a)=>({requestId,runId:a.runId});
const confirm=(name,a,output)=>retainConfirmation({host,actor,scope:scope(a),requestId:a.requestId,output,name,evidence});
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
  fs.writeFileSync(path.join(evidence,'provider.jsonl'),'',{flag:'wx',mode:0o600});
  preflight.enterRuntime();
  const emptyDatabase=await pool.query("SELECT count(*) FROM pg_namespace WHERE nspname IN ('equipment','nodeflow_durable')");
  preflight.runtimeReached();
  assert.equal(emptyDatabase.rows[0].count,'0','Need a new empty database');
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
  const completed=await host.readView(actor,target(auto.inputs.requestId,a));
  save('execution-completed-unconfirmed',{source:'host.readView',request:completed.request,execution:completed.execution,resultPacketId:output.packetId});
  assert.equal(completed.execution.status,'completed');
  assert.equal(completed.request.confirmedRevision,null,'Execution is not confirmation');
  const automaticConfirmation=await confirm('automatic',{...a,requestId:auto.inputs.requestId},output);
  assert.equal(automaticConfirmation.response.disposition,'confirmed');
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
  assert.equal((await confirm('older',{...older,requestId:q.requestId},oldOutput)).response.disposition,'obsolete','Never advance a newer marker');
  const newOutput=await finish({...newer,requestId:q.requestId});
  assert.equal((await confirm('newest',{...newer,requestId:q.requestId},newOutput)).response.disposition,'confirmed');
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

### Inspect execution and confirmation separately

`execution-completed-unconfirmed.json` saves the existing automatic run's marker observation before confirmation: execution is completed while confirmedRevision is null. It includes the actual resultPacketId and the view's own request/execution read identities. This is a saved observation, not an atomic transaction with later reads.

For each of `automatic`, `older` and `newest`, the shipped [confirmation evidence helper](walkthrough-confirmation.mjs) exclusively writes `confirmation-<name>-before.json`, `-intent.json`, `-result.json` and `-after.json`. Before/after contain selected `host.readView` fields and independently labeled readAt/readVersion/domainReadVersion. Intent retains the actor reference, exact scope/target/output packet and output business revision. Result retains the actual `confirmResult` response: runId, resultPacketId, requestId, revision and disposition. After is a separate application-marker observation. Missing metadata is null with an explicit unavailable-field list; a known null marker is not a missing field.

The automatic result is confirmed; the older reviewed result is obsolete because business revision3 is already current, so it must not advance the marker; newest revision3 is confirmed. These demonstration files do not add a native command receipt/key or change confirmation semantics. The review command's expectedRevision is a different revision from output business revision or an operation's revision. Provider success, completed execution, returned confirmation disposition and observed application marker remain distinct evidence.

Failed before/intent storage prevents that confirmation call. A call or post-call result-storage failure records `confirmation-<name>-failure.json` with acknowledgment unknown; retained intent is not proof of success or failure. A failed after-read/write retains any saved result but lacks a complete later observation. If even failure storage fails, preserve prior files and external stderr. Stop without automatically confirming again or rerunning a used walkthrough. Old sessions lack these standalone artifacts; do not reconstruct them from past assertions. The [offline evidence formatter](EVIDENCE.md) presents explicitly selected nonsecret copies of these files without runtime access. Recovery authority and exact binding requirements remain in [RECOVERY.md](RECOVERY.md).

Return custody to the facilitator: back up all new fixture databases with native custom pg_dump, verify hashes and pg_restore --list, then stop only the exact owned container. Retain volume/databases/manifests/dumps and all source/packages/logs. Do not delete anything. A second human/agent walkthrough needs a new session/receipt/database, not a rerun against this state. Historical 129-report/114-trace/one-hook-capture losses remain unresolved; fresh results do not erase them.
