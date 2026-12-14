const { recipeIds, executeRecipe, reviewWait, reviewCommand } = require('./equipment-recipes.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { tmpdir } = require('node:os');
const { spawnSync } = require('node:child_process');
const base = process.env.FBP_NEXT_APP ? join(process.env.FBP_NEXT_APP, 'lib/equipment-source') : resolve('examples/durable/equipment');
const load = file => import(pathToFileURL(join(base, file)).href);
async function bundle() { const dir = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'equipment-bundle-'))); await fs.cp(join(base, 'adoption/starter'), dir, { recursive: true }); return dir; }
async function edit(dir, name, change) { const file = join(dir, name); const data = JSON.parse(await fs.readFile(file)); change(data); await fs.writeFile(file, JSON.stringify(data)); }
const clone = value => JSON.parse(JSON.stringify(value));

test('C26 six-file starter validates passively and snapshots are detached', async () => {
  const { validateAdoption } = await load('adoption/loader.mjs');
  const dir = await bundle(), a = await validateAdoption(dir);
  assert.equal(a.ok, true, JSON.stringify(a));
  assert.equal(Object.isFrozen(a.snapshot.bundle.rules.parameters), true);
  const manifestText=await fs.readFile(join(dir,'manifest.json'),'utf8');await fs.writeFile(join(dir,'manifest.json'),'  '+manifestText+'\n');
  const whitespace=await validateAdoption(dir,{write:false});assert.equal(whitespace.snapshot.semanticBundleDigest,a.snapshot.semanticBundleDigest);assert.notEqual(whitespace.snapshot.fileHashes[0].sha256,a.snapshot.fileHashes[0].sha256);
  await fs.writeFile(join(dir, 'INSTRUCTIONS.md'), 'Changed wording only');
  const b = await validateAdoption(dir); assert.equal(b.snapshot.semanticBundleDigest, a.snapshot.semanticBundleDigest);
  await edit(dir, 'identities.json', d => { d.description += ' Human meaning clarified.'; });
  const c = await validateAdoption(dir); assert.notEqual(c.snapshot.semanticBundleDigest, a.snapshot.semanticBundleDigest);
  assert.notDeepEqual(c.snapshot.adapters, a.snapshot.adapters);
  assert.equal(a.snapshot.bundle.identities.description.includes('clarified'), false);
  const report = await fs.readFile(join(dir, 'alignment.md'), 'utf8'); assert.match(report, /no runtime authority/);
});

const mutations = [
  ['old manifest', 'manifest.json', d => { d.version = 1; }, 'UNSUPPORTED_VERSION'],
  ['unknown field', 'provider.json', d => { d.endpoint = 'https://secret.invalid'; }, 'UNKNOWN_FIELD'],
  ['provider policy conflict', 'provider.json', d => { d.policyVersion = 'policy-v2'; }, 'POLICY_CONFLICT'],
  ['unsupported named policy', 'business-rules.json', d => { d.policyId = 'policy-unknown'; }, 'POLICY_CONFLICT'],
  ['named preset changed', 'business-rules.json', d => { d.parameters.automaticUnitsMax = 3; }, 'POLICY_CONFLICT'],
  ['registry mismatch', 'manifest.json', d => { d.registry.descriptorDigest = 'f'.repeat(64); }, 'REGISTRY_MISMATCH'],
  ['path injection', 'manifest.json', d => { d.files.graph = '../graph.json'; }, 'INVALID_BUNDLE'],
  ['rules unknown', 'business-rules.json', d => { d.ruleSetId = 'missing'; }, 'REFERENCE_UNAVAILABLE'],
  ['fixture unknown', 'scenarios.json', d => { d.cases[0].fixtureId = 'missing'; }, 'REFERENCE_UNAVAILABLE'],
  ['fixture fields', 'scenarios.json', d => { d.cases[0].inputs.endpoint = 'anything'; }, 'UNKNOWN_FIELD'],
  ['expectation fields', 'scenarios.json', d => { d.cases[0].expected.extra = 1; }, 'UNKNOWN_FIELD'],
  ['coverage missing', 'scenarios.json', d => { for (const c of d.cases) c.ruleIds = ['policy']; }, 'RULE_COVERAGE_MISSING'],
  ['duplicate cases', 'scenarios.json', d => { d.cases[1].id = d.cases[0].id; }, 'INVALID_BUNDLE'],
  ['effect total', 'scenarios.json', d => { d.cases[0].expected.providerEffects = 0; }, 'INVALID_BUNDLE'],
  ['descending order', 'scenarios.json', d => { d.cases[1].expected.effectOrder[0].revisions = [3,2]; }, 'INVALID_BUNDLE'],
  ['duplicate resources', 'scenarios.json', d => { d.cases[0].expected.effectOrder.push(clone(d.cases[0].expected.effectOrder[0])); }, 'INVALID_BUNDLE'],
  ['requests below effects', 'scenarios.json', d => { d.cases[0].expected.providerRequests = 0; }, 'INVALID_BUNDLE'],
  ['forbidden token', 'scenarios.json', d => { d.cases[0].expected.forbiddenEffects = ['fake']; }, 'INVALID_BUNDLE'],
  ['repeated forbidden token', 'scenarios.json', d => { d.cases[0].expected.forbiddenEffects = ['stale-confirmation','stale-confirmation']; }, 'INVALID_BUNDLE'],
  ['same review jobs', 'scenarios.json', d => { d.cases[1].inputs.jobIds = ['same','same']; }, 'INVALID_BUNDLE'],
  ['rule reference', 'scenarios.json', d => { d.cases[0].ruleIds = ['fake']; }, 'REFERENCE_UNAVAILABLE'],
  ['rule component missing', 'graph.json', d => { d.nodes.find(n => n.id === 'stock').component = 'equipment.capacity@1'; }, 'RULE_GRAPH_MISMATCH'],
  ['host input alias', 'graph.json', d => { d.inputs.command=d.inputs.in;delete d.inputs.in; }, 'GRAPH_INELIGIBLE'],
  ['host output alias', 'graph.json', d => { d.outputs.delivered=d.outputs.result;delete d.outputs.result; }, 'GRAPH_INELIGIBLE'],
  ['host result contract', 'graph.json', d => { d.outputs.result={node:'dispatch',port:'out'}; }, 'GRAPH_INELIGIBLE'],
  ['unknown component', 'graph.json', d => { d.nodes[1].component = 'missing@1'; }, 'REFERENCE_UNAVAILABLE'],
  ['external timeout mismatch', 'graph.json', d => { d.nodes.find(n => n.id === 'dispatch').taskTimeoutMs = 1; }, 'POLICY_CONFLICT'],
  ['graph unknown field', 'graph.json', d => { d.unowned = true; }, 'GRAPH_INELIGIBLE'],
  ['declaration invalid', 'identities.json', d => { d.order.root.revision = ['constructor']; }, 'GRAPH_INELIGIBLE'],
];
for (const [name, file, change, code] of mutations) test('C26 refuses ' + name, async () => {
  const { validateAdoption } = await load('adoption/loader.mjs'), dir = await bundle(); await edit(dir, file, change);
  const result = await validateAdoption(dir); assert.equal(result.ok, false); assert.equal(result.exit, 1); assert.equal(result.issues[0].code, code, JSON.stringify(result));
  assert.doesNotMatch(await fs.readFile(join(dir, 'alignment.md'), 'utf8'), /semanticBundleDigest:/);
});

test('C26 strict parser rejects duplicates, syntax, unsafe numbers and bounds', async () => {
  const { strictJson } = await load('adoption/json.mjs');
  for (const text of ['{"x":1,"x":2}', '{"x":{"a":1,"a":2}}', '{"\\u0078":1,"x":2}']) assert.throws(() => strictJson(Buffer.from(text)), { code: 'DUPLICATE_KEY' });
  for (const text of ['{', '"unfinished', '{"a" 1}', '[1,]', '{"a":01}', 'true false', '"bad\ntext"', '{"n":9007199254740992}', '{"n":1e999}', '['.repeat(130) + '0' + ']'.repeat(130)]) assert.throws(() => strictJson(Buffer.from(text)), { code: 'INVALID_BUNDLE' });
  assert.throws(() => strictJson(Buffer.from([0xff])), { code: 'INVALID_BUNDLE' });
  assert.throws(() => strictJson(Buffer.alloc(256 * 1024 + 1)), { code: 'INPUT_TOO_LARGE' });
  assert.deepEqual(strictJson(Buffer.from('{"a":[null,true,false,-1.2e2,"a\\"b"]}')), { a: [null,true,false,-120,'a"b'] });
});

test('C26 loader refuses unsafe directories, symlinks, extra files and changed snapshots', async () => {
  const { validateAdoption } = await load('adoption/loader.mjs'), { directory, readFile, verify, writeReport } = await load('adoption/files.mjs');
  assert.equal((await validateAdoption('relative')).issues[0].code, 'UNSAFE_PATH');
  assert.equal((await validateAdoption('/absent-equipment-bundle')).exit, 2);
  let dir = await bundle(); await fs.writeFile(join(dir, 'unexpected'), 'x'); assert.equal((await validateAdoption(dir)).ok, false);
  dir = await bundle(); await fs.rename(join(dir, 'provider.json'), join(dir, 'provider-real.json')); await fs.symlink(join(dir, 'provider-real.json'), join(dir, 'provider.json')); assert.equal((await validateAdoption(dir)).ok, false);
  dir = await bundle(); const alias = dir + '-alias'; await fs.symlink(dir, alias); assert.equal((await validateAdoption(alias)).issues[0].code, 'UNSAFE_PATH');
  dir = await bundle(); await fs.unlink(join(dir, 'alignment.md')); await fs.symlink('/dev/null', join(dir, 'alignment.md')); assert.equal((await validateAdoption(dir)).issues[0].code, 'UNSAFE_PATH');
  dir = await bundle(); const root = await directory(dir);
  try {
    await assert.rejects(readFile(root, '../escape'), { code: 'UNSAFE_PATH' });
    await readFile(root, 'manifest.json'); await fs.appendFile(join(dir, 'manifest.json'), ' '); await assert.rejects(verify(root), { code: 'INPUT_CHANGED' });
    await assert.rejects(writeReport(root, 'stale'), { code: 'INPUT_CHANGED' });
  } finally { await root.handle.close(); }
  dir = await bundle(); await fs.writeFile(join(dir, 'manifest.json'), ' '.repeat(256 * 1024 + 1)); assert.equal((await validateAdoption(dir)).issues[0].code, 'INPUT_TOO_LARGE');
});

test('C26 policy-v2 preset and fixture schemas agree', async () => {
  const { validateAdoption } = await load('adoption/loader.mjs'), dir = await bundle();
  await edit(dir, 'business-rules.json', d => { d.policyId = 'policy-v2'; d.parameters.automaticUnitsMax = 1; });
  await edit(dir, 'provider.json', d => { d.policyVersion = 'policy-v2'; });
  assert.equal((await validateAdoption(dir)).issues[0].code, 'INVALID_BUNDLE');
  await edit(dir, 'scenarios.json', d => { d.cases = [d.cases[0]]; d.cases[0].inputs.units = 1; });
  assert.equal((await validateAdoption(dir)).ok, true);
  await edit(dir, 'scenarios.json', d => { d.cases[0].inputs.units = 2; });
  assert.equal((await validateAdoption(dir)).ok, false);
});

test('C26 offline CLI cannot import runtime, SQL, provider or invoke factories', async () => {
  const dir = await bundle(), root = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'equipment-tripwire-'))), marker = join(root, 'runtime-imported');
  const hook = join(root, 'tripwire.mjs');
  await fs.writeFile(hook, `import{registerHooks}from'node:module';import fs from'node:fs';registerHooks({resolve(s,c,n){if(/(?:graph\\/runtime|registry\\/server|provider\\/adapter|host\\/|^pg$)/.test(s)){fs.writeFileSync(${JSON.stringify(marker)},s);throw Error('RUNTIME_TRIPWIRE')}return n(s,c)}});globalThis.fetch=()=>{throw Error('HTTP_TRIPWIRE')};`);
  const args = [...process.execArgv.filter((v,i,a) => !v.startsWith('--test') && !a[i-1]?.startsWith('--test')), '--import', hook, join(base, 'cli/main.mjs'), 'validate-adoption', '--directory', dir];
  const result = spawnSync(process.execPath, args, { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); assert.equal(JSON.parse(result.stdout).ok, true); await assert.rejects(fs.access(marker));
});

async function runtimeFixture(providerOptions = {}, adoptionDirectory, observationTimeoutMs = 20000) {
  const pg = require(process.env.FBP_NEXT_APP ? join(process.env.FBP_NEXT_APP, 'node_modules/pg') : 'pg');
  const admin = new pg.Pool({ connectionString: process.env.FBP_POSTGRES_TEST_URL });
  const name = 'equipment_t4_' + require('node:crypto').randomBytes(8).toString('hex');
  await admin.query('CREATE DATABASE ' + name); await admin.end();
  const url = new globalThis.URL(process.env.FBP_POSTGRES_TEST_URL); url.pathname = '/' + name;
  const connectionString = url.href, pool = new pg.Pool({ connectionString });
  const root = await fs.realpath(await fs.mkdtemp(join(tmpdir(), 'equipment-runtime-'))), dir = adoptionDirectory ?? await bundle();
  const { startProvider } = await load('provider/service.mjs'), { openHost, installEquipment } = await load('host/index.mjs');
  await installEquipment(connectionString);
  const token = 'local-owned-' + name, provider = await startProvider({ journal: join(root, 'provider.jsonl'), token, ...providerOptions });
  const config = { connectionString, bundle: dir, service: { origin: provider.origin, token } };
  let host;try{host=await openHost(config);}catch(error){await provider.stop();await pool.end();throw error;}
  const actor = { workspaceId: 'workspace-a', actorId: 'requester-a', capabilities: ['admit','confirm'] };
  const seed = async (requestId, revision = 1, workspace = actor.workspaceId, requester = actor.actorId) => pool.query('INSERT INTO equipment.requests VALUES ($1,$2,$3,$4,NULL)', [workspace, requestId, requester, revision]);
  const command = (jobId, requestId = 'request-a', expectedRevision = 1) => ({ jobId, requestId, expectedRevision, sku: 'starter-kit', units: 2, zone: 'north' });
  const until = async read => { const end = Date.now() + observationTimeoutMs; for (;;) { const result = await read(); if (result) return result; if (Date.now() > end) throw Error('T4 observation timed out'); await new Promise(r => globalThis.setTimeout(r, 25)); } };
  const complete = async (admitted, which = host) => {
    const scope = { workspaceId: actor.workspaceId, runId: admitted.runId }, worker = await which.start(scope);
    try { await until(async () => (await pool.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1', [scope.runId])).rows[0].status === 'completed'); }
    finally { await worker.stop(); }
    const outputs = await which.store.readRoutedOutputs(scope); assert.equal(outputs.length, 1); return outputs[0].packet;
  };
  const close = async (hostAlreadyClosed = false) => { try { if (!hostAlreadyClosed) await host.close(); } finally { await provider.stop(); await pool.end(); } };
  if (process.env.FBP_NEXT_EVIDENCE) await fs.writeFile(join(process.env.FBP_NEXT_EVIDENCE, name + '.json'), JSON.stringify({ database: name, root, bundle: dir, provider: provider.origin }));
  return { pg, pool, host, provider, actor, seed, command, until, complete, config, root, close };
}

test('C01–C03 native atomic admission, exact replay, authorization, long IDs and separate confirmation', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f = await runtimeFixture();
  try {
    await f.seed('request-a');
    const input = f.command('auto-1');
    for (const invalid of [{ ...input, workspaceId: 'spoof' }, { ...input, units: 0 }, { ...input, expectedRevision: 2147483647 }, { ...input, requestId: 'a/b' }, { ...input, jobId: 'j'.repeat(129) }, { ...input, requestId: 'r'.repeat(129) }, { ...input, sku:'unknown' }, { ...input, zone:'east' }, null]) await assert.rejects(f.host.admit(f.actor, invalid), { code: 'INVALID_COMMAND' });
    await assert.rejects(f.host.admit(null, input), { code: 'NOT_FOUND' });
    await assert.rejects(f.host.admit({ ...f.actor, workspaceId: 'foreign' }, input), { code: 'NOT_FOUND' });
    await assert.rejects(f.host.admit({ ...f.actor, actorId: 'other' }, input), { code: 'NOT_FOUND' });
    await assert.rejects(f.host.admit({ ...f.actor, capabilities: [] }, input), { code: 'FORBIDDEN' });
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'0');
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.effect_order_positions')).rows[0].count,'0');
    const [a,b] = await Promise.all([f.host.admit(f.actor,input),f.host.admit(f.actor,input)]); assert.deepEqual(a,b); assert.equal(a.revision,2);
    await assert.rejects(f.host.admit(f.actor, { ...input, units: 1 }), { code: 'INPUT_CONFLICT' });
    await assert.rejects(f.host.admit(f.actor, f.command('new-job')), { code: 'REVISION_CONFLICT' });
    const output = await f.complete(a); assert.equal(output.value.kind, 'fulfilled');
    assert.equal((await f.pool.query('SELECT confirmed_revision FROM equipment.requests WHERE request_id=$1', ['request-a'])).rows[0].confirmed_revision, null);
    await assert.rejects(f.host.start({workspaceId:f.actor.workspaceId,runId:require('node:crypto').randomUUID()}),{code:'NOT_FOUND'});
    await assert.rejects(f.host.confirmResult({...f.actor,workspaceId:'foreign'},{workspaceId:f.actor.workspaceId,runId:a.runId},output.packetId),{code:'NOT_FOUND'});
    await assert.rejects(f.host.confirmResult({...f.actor,capabilities:[]},{workspaceId:f.actor.workspaceId,runId:a.runId},output.packetId),{code:'FORBIDDEN'});
    await assert.rejects(f.host.confirmResult({...f.actor,actorId:'other'},{workspaceId:f.actor.workspaceId,runId:a.runId},output.packetId),{code:'NOT_FOUND'});
    await assert.rejects(f.host.confirmResult(f.actor,{workspaceId:f.actor.workspaceId,runId:require('node:crypto').randomUUID()},output.packetId),{code:'NOT_FOUND'});
    await assert.rejects(f.host.scanConfirmations(f.actor,0),{code:'INVALID_COMMAND'});
    const scope = { workspaceId: f.actor.workspaceId, runId: a.runId };
    await assert.rejects(f.host.confirmResult(f.actor, scope, 'missing'), { code: 'RESULT_UNAVAILABLE' });
    // Explicit corruption fixtures exercise defensive immutable-evidence checks, not SDK-reachable states.
    const saved=(await f.pool.query('SELECT pin,root FROM equipment.admissions WHERE run_id=$1',[a.runId])).rows[0];
    await f.pool.query('UPDATE equipment.admissions SET pin=$2 WHERE run_id=$1',[a.runId,JSON.stringify({...saved.pin,effectDigest:'f'.repeat(64)})]);
    await assert.rejects(f.host.confirmResult(f.actor,scope,output.packetId),{code:'RESULT_UNAVAILABLE'});
    await f.pool.query('UPDATE equipment.admissions SET pin=$2,root=$3 WHERE run_id=$1',[a.runId,JSON.stringify(saved.pin),JSON.stringify({...saved.root,key:'bad-key'})]);
    await assert.rejects(f.host.confirmResult(f.actor,scope,output.packetId),{code:'RESULT_UNAVAILABLE'});
    await f.pool.query('UPDATE equipment.admissions SET root=$2 WHERE run_id=$1',[a.runId,JSON.stringify(saved.root)]);
    const op=(await f.pool.query('SELECT result_json FROM nodeflow_durable.external_operations WHERE operation_id=$1',[output.value.operationId])).rows[0];
    await f.pool.query("UPDATE nodeflow_durable.external_operations SET state='uncertain',result_json=NULL WHERE operation_id=$1",[output.value.operationId]);
    await assert.rejects(f.host.confirmResult(f.actor,scope,output.packetId),{code:'RESULT_UNAVAILABLE'});
    await f.pool.query("UPDATE nodeflow_durable.external_operations SET state='succeeded',result_json=$2 WHERE operation_id=$1",[output.value.operationId,JSON.stringify({...JSON.parse(op.result_json),receiptId:'foreign-receipt'})]);
    await assert.rejects(f.host.confirmResult(f.actor,scope,output.packetId),{code:'RESULT_UNAVAILABLE'});
    await f.pool.query('UPDATE nodeflow_durable.external_operations SET result_json=$2 WHERE operation_id=$1',[output.value.operationId,op.result_json]);
    const [r1,r2] = await Promise.all([f.host.confirmResult(f.actor,scope,output.packetId),f.host.confirmResult(f.actor,scope,output.packetId)]); assert.deepEqual(r1,r2); assert.equal(r1.disposition,'confirmed');
    assert.equal((await f.host.scanConfirmations(f.actor)).length,0);
    assert.deepEqual(await f.host.admit(f.actor,input),a);
    const events=f.provider.observations(); assert.equal(events.filter(e=>e.kind==='request').length,1);assert.equal(events.filter(e=>e.kind==='effect').length,1);
    assert.deepEqual(events.find(e=>e.kind==='effect').payload, { workspaceId:f.actor.workspaceId,requestId:'request-a',revision:2,sku:'starter-kit',units:2,zone:'north',businessKey:events.find(e=>e.kind==='effect').payload.businessKey });
    await f.seed('missing-binding');
    const {admit}=await load('host/admission.mjs');await assert.rejects(admit({...f.host,current:()=>null},f.actor,f.command('missing-binding','missing-binding')),{code:'VERSION_UNAVAILABLE'});
    await f.seed('rollback');
    await f.pool.query(`CREATE FUNCTION equipment.fail_tail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.request_id='rollback' THEN RAISE EXCEPTION 'tail rollback'; END IF; RETURN NEW; END $$; CREATE TRIGGER fail_tail BEFORE INSERT ON equipment.admissions FOR EACH ROW EXECUTE FUNCTION equipment.fail_tail()`);
    await assert.rejects(f.host.admit(f.actor,f.command('rollback','rollback')),/tail rollback/);
    assert.equal((await f.pool.query("SELECT count(*) FROM nodeflow_durable.workflow_runs WHERE job_id='rollback'")).rows[0].count,'0');
    assert.equal((await f.pool.query("SELECT revision FROM equipment.requests WHERE request_id='rollback'")).rows[0].revision,1);
    await f.pool.query('DROP TRIGGER fail_tail ON equipment.admissions');
    const long='r'.repeat(128);await f.seed(long,2147483646);
    const last=await f.host.admit(f.actor,f.command('j'.repeat(128),long,2147483646));
    const root=(await f.pool.query('SELECT root FROM equipment.admissions WHERE run_id=$1',[last.runId])).rows[0].root;assert.equal(root.value.revision,2147483647);assert.equal(root.key.length,69);
    const { createHash }=require('node:crypto');const golden=createHash('sha256').update(JSON.stringify({requestId:long,revision:2147483647,workspaceId:f.actor.workspaceId})).digest('hex'); assert.equal(root.key,'eqp1:'+golden);
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[last.runId])).rows[0].count,'1');
    assert.equal(root.key,'eqp1:3de5ca2844a7cc57c86ca6476d268b78cf7e48e1b58495fcb9c1f545fcf06c30');
    await f.seed('r'.repeat(127)+'s');const other=await f.host.admit(f.actor,f.command('j'.repeat(127)+'s','r'.repeat(127)+'s'));await f.complete(other);
    const distinct=f.provider.observations().find(e=>e.kind==='effect'&&e.payload.requestId==='r'.repeat(127)+'s');assert.notEqual(distinct.payload.businessKey,'dob1:017fb34ca5945d0ed12a50e4725b72054ca3628993f255781d3e11be2b640ca1');assert.equal(distinct.payload.businessKey.length,69);
    await f.seed('a');const shortest=await f.host.admit(f.actor,f.command('a','a'));assert.equal(shortest.revision,2);

    await f.complete(last);
    const longEffect=f.provider.observations().find(e=>e.kind==='effect'&&e.payload.requestId===long);assert.equal(longEffect.payload.requestId.length,128);assert.equal(longEffect.payload.businessKey,'dob1:017fb34ca5945d0ed12a50e4725b72054ca3628993f255781d3e11be2b640ca1');
    const position=(await f.pool.query('SELECT resource_key FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[last.runId])).rows[0];assert.equal(position.resource_key,'dor1:b0edfb2b2c0fe13237910d38c544858f1c7e5329c4f61990c7ac46f950545e70');

  } finally { await f.close(); }
});

test('C19 actual host process crash after completion, restart scanner confirms without replay', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f=await runtimeFixture();
  try {
    await f.seed('crash');const a=await f.host.admit(f.actor,f.command('crash-job','crash'));
    const {spawn}=require('node:child_process');
    const source=`import{openHost}from ${JSON.stringify(pathToFileURL(join(base,'host/index.mjs')).href)};const h=await openHost(JSON.parse(process.argv[1]));await h.start(JSON.parse(process.argv[2]));process.send('started');setInterval(()=>{},1000);`;
    const child=spawn(process.execPath,[...process.execArgv.filter(v=>!v.startsWith('--test')),'--input-type=module','-e',source,JSON.stringify(f.config),JSON.stringify({workspaceId:f.actor.workspaceId,runId:a.runId})],{stdio:['ignore','pipe','pipe','ipc']});
    let errors='';child.stderr.on('data',b=>{errors+=b;});
    const exited=new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal})));
    try {
      await f.until(async()=>{if(child.exitCode!==null)throw Error(errors);return (await f.pool.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[a.runId])).rows[0].status==='completed';});
      assert.equal((await f.pool.query('SELECT count(*) FROM equipment.result_receipts')).rows[0].count,'0');
      child.kill('SIGKILL');const killed=await exited;assert.equal(killed.signal,'SIGKILL');
    } finally { if(child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await exited;} }
    const {openHost}=await load('host/index.mjs'), restarted=await openHost(f.config);
    try { const receipts=await restarted.scanConfirmations(f.actor);assert.equal(receipts.length,1);assert.equal(receipts[0].disposition,'confirmed');assert.deepEqual(await restarted.scanConfirmations(f.actor),[]); }
    finally {await restarted.close();}
    assert.equal(f.provider.observations().filter(e=>e.kind==='request').length,1);assert.equal(f.provider.observations().filter(e=>e.kind==='effect').length,1);
  } finally {await f.close();}
});

test('C18 exact saved old obligation reconciles without resend; stale completion cannot confirm newer revision', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f = await runtimeFixture({ disconnectFirstEffect: true });
  try {
    await f.seed('ordered'); await f.seed('unrelated');
    const old = await f.host.admit(f.actor, f.command('ordered-old','ordered'));
    const oldScope = { workspaceId: f.actor.workspaceId, runId: old.runId }, worker = await f.host.start(oldScope);
    let operation;
    try { operation = await f.until(async () => (await f.pool.query("SELECT o.*,s.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) JOIN nodeflow_durable.steps s USING(step_id) WHERE s.run_id=$1 AND o.state='uncertain'",[old.runId])).rows[0]); }
    finally { await worker.stop(); }
    const newer = await f.host.admit(f.actor,f.command('ordered-new','ordered',2));
    const scope = { workspaceId:f.actor.workspaceId,runId:newer.runId }, blocked = await f.host.start(scope);
    try {
      const step = await f.until(async () => (await f.pool.query("SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1 AND node_id='dispatch'",[newer.runId])).rows[0]); assert.equal(step.epoch,0);
      const unrelated = await f.host.admit(f.actor,f.command('unrelated-job','unrelated')); await f.complete(unrelated);
      assert.equal((await f.pool.query("SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1 AND node_id='dispatch'",[newer.runId])).rows[0].epoch,0);
    } finally { await blocked.stop(); }
    const target = await f.host.store.getReconciliationTarget(oldScope,operation.step_id,operation.operation_id);
    const recovered = await f.host.store.reconcileExternalOperation(oldScope,f.host.current().profile,{stepId:operation.step_id,operationId:operation.operation_id,actorId:f.actor.actorId,commandKey:'recover-old',mode:'lookup',expectedRevision:target.revision},{provider:'equipment-dispatch-v1',policyVersion:'policy-v1',authorize:()=>true,readEvidence:()=>{throw Error('WRONG_EVIDENCE_OWNER');}});
    assert.equal(recovered.status,'succeeded');
    const oldOutput = await f.complete(old), obsolete = await f.host.confirmResult(f.actor,oldScope,oldOutput.packetId); assert.equal(obsolete.disposition,'obsolete');
    assert.equal((await f.pool.query("SELECT confirmed_revision FROM equipment.requests WHERE request_id='ordered'")).rows[0].confirmed_revision,null);
    const newOutput = await f.complete(newer), confirmed = await f.host.confirmResult(f.actor,scope,newOutput.packetId); assert.equal(confirmed.disposition,'confirmed');assert.equal(confirmed.revision,3);
    assert.deepEqual(await f.host.confirmResult(f.actor,oldScope,oldOutput.packetId),obsolete);
    assert.deepEqual(await f.host.admit(f.actor,f.command('ordered-old','ordered')),old);
    const events=f.provider.observations().filter(e=>e.payload.requestId==='ordered'); assert.deepEqual(events.filter(e=>e.kind==='request').map(e=>e.payload.revision),[2,3]); assert.deepEqual(events.filter(e=>e.kind==='effect').map(e=>e.payload.revision),[2,3]);
    assert.equal((await f.pool.query("SELECT confirmed_revision FROM equipment.requests WHERE request_id='ordered'")).rows[0].confirmed_revision,3);
  } finally { await f.close(); }
});

test('T4 CLI and server-only Next admission share strict native host behavior', { skip: !process.env.FBP_NEXT_APP || !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f = await runtimeFixture(), { startServer } = await import(pathToFileURL(resolve('scripts/next/server.mjs')).href);
  let server;
  const options = label => process.env.FBP_NEXT_EVIDENCE ? { coverage: join(process.env.FBP_NEXT_EVIDENCE,'v8-server'), log: join(process.env.FBP_NEXT_EVIDENCE,label+'.log') } : {};
  try {
    server = await startServer(process.env.FBP_NEXT_APP, options('equipment-unconfigured'));
    assert.match(await (await globalThis.fetch(server.url+'/equipment')).text(),/not configured/);
    assert.equal((await globalThis.fetch(server.url+'/api/equipment/admissions',{method:'POST',body:'{}'})).status,503);await server.stop();
    await f.seed('api');
    const config = { ...f.config, principals: { demo: f.actor, forbidden: { ...f.actor, capabilities:[] }, foreign: { ...f.actor,workspaceId:'foreign' } } };
    server = await startServer(process.env.FBP_NEXT_APP, { ...options('equipment-api'), durableFixture:{equipment:config} });
    const sessions = new Map();
    const post = async (body, token='demo') => {
      if (!sessions.has(token)) {
        const login=await globalThis.fetch(server.url+'/api/equipment/session',{method:'POST',headers:{origin:server.url,authorization:'Bearer '+token}});
        if (!login.ok) return login;
        const {csrf}=await login.json(); sessions.set(token,{cookie:login.headers.get('set-cookie').split(';')[0],'x-equipment-csrf':csrf,origin:server.url});
      }
      return globalThis.fetch(server.url+'/api/equipment/admissions',{method:'POST',headers:sessions.get(token),body:typeof body==='string'?body:JSON.stringify(body)});
    };
    assert.equal((await post('{')).status,400);assert.equal((await post('x'.repeat(8193))).status,400);assert.equal((await post('x'.repeat(65537))).status,400);
    const command=f.command('api-job','api');
    assert.equal((await post(command,'unknown')).status,401);assert.equal((await post(command,'foreign')).status,404);
    assert.equal((await post(command,'forbidden')).status,403);
    assert.equal((await post({...command,workspaceId:'spoof'})).status,400);
    assert.equal((await globalThis.fetch(server.url+'/api/equipment/admissions',{method:'POST',body:JSON.stringify(command)})).status,401);
    const accepted=await post(command);assert.equal(accepted.status,200);const a=await accepted.json();
    assert.deepEqual(await (await post(command)).json(),a);assert.equal((await post({...command,units:1})).status,409);
    const file=join(f.root,'trusted-cli.json');await fs.writeFile(file,JSON.stringify({...f.config,principal:f.actor}));
    const before=(await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count;
    for(const [label,principal,expected]of [
      ['viewer',{...f.actor,capabilities:[]},'FORBIDDEN'],
      ['other',{...f.actor,actorId:'other'},'NOT_FOUND'],
      ['foreign',{...f.actor,workspaceId:'foreign'},'NOT_FOUND'],
    ]){
      const denied=join(f.root,'cli-'+label+'.json');await fs.writeFile(denied,JSON.stringify({...f.config,principal}));
      const child=spawnSync(process.execPath,[join(base,'cli/runtime.mjs'),'admit',denied,JSON.stringify({...command,jobId:'cli-'+label,expectedRevision:2})],{encoding:'utf8'});assert.equal(child.status,1,child.stderr);assert.equal(JSON.parse(child.stdout).code,expected);
      assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,before);assert.equal(f.provider.observations().length,0);
    }
    const result=spawnSync(process.execPath,[join(base,'cli/runtime.mjs'),'admit',file,JSON.stringify(command)],{encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);assert.deepEqual(JSON.parse(result.stdout).value,a);
    const output=await f.complete(a);
    const confirmed=spawnSync(process.execPath,[join(base,'cli/runtime.mjs'),'confirm',file,JSON.stringify({scope:{workspaceId:f.actor.workspaceId,runId:a.runId},resultPacketId:output.packetId})],{encoding:'utf8'});assert.equal(confirmed.status,0,confirmed.stdout+confirmed.stderr);
    const bad=spawnSync(process.execPath,[join(base,'cli/runtime.mjs'),'admit',file,'{}'],{encoding:'utf8'});assert.equal(bad.status,1);assert.equal(JSON.parse(bad.stdout).code,'INVALID_COMMAND');
    await server.stop();
    const unavailable=new globalThis.URL(f.config.connectionString);unavailable.pathname='/equipment_t6_missing_'+require('node:crypto').randomBytes(8).toString('hex');
    sessions.clear();
    server=await startServer(process.env.FBP_NEXT_APP,{...options('equipment-api-unavailable'),durableFixture:{equipment:{...config,connectionString:unavailable.href}}});
    assert.equal((await post(f.command('unavailable','api',2))).status,503);
    await server.stop();server=await startServer(process.env.FBP_NEXT_APP,{...options('equipment-binding-unavailable'),durableFixture:{equipment:{...config,bundle:join(f.root,'missing-bundle')}}});
    assert.match(await(await globalThis.fetch(server.url+'/equipment')).text(),/exact local equipment binding is unavailable/);
  }finally{await server?.stop();await f.close();}
});

test('C26 runtime registration equals passive snapshot and refuses stale source before import/staging', async () => {
  const { validateAdoption } = await load('adoption/loader.mjs'), { prepareRuntime } = await load('registry/server.mjs');
  const dir = await bundle(), result = await validateAdoption(dir,{write:false}), service={origin:'http://127.0.0.1:49999',token:'local-owned-token'};
  const {openHost}=await load('host/index.mjs');await assert.rejects(openHost({connectionString:'unused',bundle:'/absent-equipment-bundle',service}),{code:'VERSION_UNAVAILABLE'});
  const runtime=await prepareRuntime(result.snapshot,service);
  assert.equal(runtime.profile.pin.version,2);assert.equal(runtime.profile.pin.effectDigest.length,64);assert.deepEqual(runtime.resume(runtime.profile.pin).pin,runtime.profile.pin);
  const bad=clone(result.snapshot);bad.semanticBundleDigest='f'.repeat(64);await assert.rejects(prepareRuntime(bad,service),{code:'VERSION_UNAVAILABLE'});
  await assert.rejects(prepareRuntime(result.snapshot,{...service,origin:'https://foreign.invalid'}),{code:'VERSION_UNAVAILABLE'});
  const root=await fs.realpath(await fs.mkdtemp(join(tmpdir(),'equipment-stale-'))), source=join(root,'source');
  await fs.cp(base,source,{recursive:true});await fs.symlink(process.env.FBP_NEXT_APP?join(process.env.FBP_NEXT_APP,'node_modules'):resolve('node_modules'),join(root,'node_modules'));
  const marker=join(root,'forbidden-import');
  await fs.appendFile(join(source,'provider/adapter.mjs'), '\nimport fsTripwire from "node:fs"; fsTripwire.writeFileSync(' + JSON.stringify(marker) + ', "IMPORTED");\n');
  const copied=await import(pathToFileURL(join(source,'registry/server.mjs')).href);
  await assert.rejects(copied.prepareRuntime(result.snapshot,service),{code:'VERSION_UNAVAILABLE'});
  await assert.rejects(fs.access(marker), 'changed provider must not even be imported');
});

test('C26 index verifies hashes, references, schemas and all named presets', async () => {
  const { validateIndex }=await load('adoption/index.mjs'),{digest}=await load('adoption/issues.mjs');const original=JSON.parse(await fs.readFile(join(base,'registry/descriptor-index.json')));
  function resign(index){const {descriptorDigest,...body}=index;void descriptorDigest;index.descriptorDigest=digest(body);return index;}
  assert.equal(validateIndex(original).descriptorDigest,original.descriptorDigest);
  const cases=[
    x=>{x.descriptorDigest='0'.repeat(64);},
    x=>{x.contracts.push(clone(x.contracts[0]));resign(x);},
    x=>{x.components[0].sourceUnitId='missing';resign(x);},
    x=>{x.sourceUnits[0].files[0].path='../bad';resign(x);},
    x=>{x.sourceUnits[0].codeDigest='0'.repeat(64);resign(x);},
    x=>{x.sourceDigest='0'.repeat(64);resign(x);},
    x=>{x.providers[0].policyIds=['unknown'];resign(x);},
    x=>{x.fixtures[0].ruleIds=['unknown'];resign(x);},
    x=>{x.ruleSets[0].fixtureIds=[];resign(x);},
    x=>{x.ruleSets[0].rules[0].maxNodes=0;resign(x);},
    x=>{x.contracts[0].schema={$ref:'https://foreign.invalid'};resign(x);},
    x=>{x.contracts.find(c=>c.id==='equipment-request@1').schema.type='string';resign(x);},
  ];
  for(const mutate of cases){const x=clone(original);mutate(x);assert.throws(()=>validateIndex(x));}
});

test('C26 index rejects inconsistent passive relationships without executing registrations', async () => {
  const {validateIndex}=await load('adoption/index.mjs'),{digest}=await load('adoption/issues.mjs');const source=JSON.parse(await fs.readFile(join(base,'registry/descriptor-index.json')));
  const mutations=[
    x=>{x.version=2;}, x=>{x.extra=true;},
    x=>{x.sourceUnits[0].files.push(clone(x.sourceUnits[0].files[0]));},
    x=>{x.sourceUnits.reverse();},x=>{x.sourceUnits[0].files.reverse();},
    x=>{x.catalog.components[0].in.in.contractId='absent@1';},
    x=>{x.catalog.components[0].version=9;},x=>{x.components.pop();},
    x=>{x.components.find(c=>c.execution==='external').adapterId='absent';},
    x=>{x.providers[0].sourceUnitId='absent';},x=>{x.providers[0].requestContractId='absent@1';},
    x=>{x.providers[0].policyIds.push(x.providers[0].policyIds[0]);},
    x=>{x.ruleSets[0].parameterContractId='absent@1';},
    x=>{x.ruleSets[0].rules.push(clone(x.ruleSets[0].rules[0]));},
    x=>{x.ruleSets[0].rules[0].component='absent@1';},
    x=>{x.ruleSets[0].rules[0].minNodes=2;},
    x=>{x.ruleSets[0].policies[1].parameters.automaticUnitsMax=2;},
    x=>{x.ruleSets[0].policies.push(clone(x.ruleSets[0].policies[0]));},
    x=>{x.ruleSets[0].fixtureIds.push(x.ruleSets[0].fixtureIds[0]);},
    x=>{x.fixtures[0].ruleSetId='absent';},x=>{x.fixtures[0].sourceUnitId='absent';},
    x=>{x.fixtures[0].policySchemas.push(clone(x.fixtures[0].policySchemas[0]));},
    x=>{x.fixtures[0].policySchemas[0].policyId='absent';},
    x=>{x.fixtures[0].policySchemas[0].inputContractId='absent@1';},
    x=>{x.fixtures[0].ruleIds.push(x.fixtures[0].ruleIds[0]);},
  ];
  for(const mutate of mutations){const x=clone(source);mutate(x);const {descriptorDigest,...body}=x;void descriptorDigest;x.descriptorDigest=digest(body);assert.throws(()=>validateIndex(x));}
});

test('T4 graph context preserves all facts and refuses inconsistent branch subjects', async () => {
  const {checkRequest,automaticContext,summarize}=await load('graph/nodes.mjs'),{presets}=await load('registry/contracts.mjs');
  const request={workspaceId:'w',requestId:'r',revision:2,sku:'starter-kit',units:2,zone:'north',catalogRevision:'catalog-v1',availableUnits:6,deliveryCapacity:6,policyVersion:'policy-v1'};
  const joined=Object.fromEntries(['policy','stock','capacity'].map(n=>[n,checkRequest(request,n,presets[0].parameters)]));
  assert.deepEqual(automaticContext(joined).request,request);
  for(const mutate of [x=>{x.stock.request.zone='south';},x=>{x.capacity.result.subject.revision=3;},x=>{x.stock.result.check='policy';}]){const x=clone(joined);mutate(x);assert.throws(()=>automaticContext(x),/CONTEXT_MISMATCH/);}
  const reviewed={...request,units:3};assert.throws(()=>automaticContext(Object.fromEntries(['policy','stock','capacity'].map(n=>[n,checkRequest(reviewed,n,presets[0].parameters)]))),/AUTOMATIC_SUBSET_ONLY/);
  for(const [name,change,reason]of [['policy',{sku:'restricted-kit'},'policy-denied'],['stock',{availableUnits:0},'insufficient-stock'],['capacity',{deliveryCapacity:0},'unavailable-capacity']]){const c=checkRequest({...request,...change},name,presets[0].parameters);assert.equal(c.result.passed,false);assert.equal(c.result.reason,reason);const x=clone(joined);x[name]=c;for(const n of ['policy','stock','capacity'])x[n].request={...request,...change};assert.throws(()=>automaticContext(x),/AUTOMATIC_SUBSET_ONLY/);}
  assert.deepEqual(summarize({operationId:'operation',providerResult:{requestId:'r',revision:2,receiptId:'receipt'}}),{requestId:'r',revision:2,kind:'fulfilled',operationId:'operation',receiptId:'receipt'});
});

test('T4 offline CLI error statuses and trusted index build use passive sources only', async () => {
  const {main}=await load('cli/main.mjs'),{runtimeMain}=await load('cli/runtime.mjs');let output='';const sink={write:x=>{output+=x;}};
  for(const args of [[],['other','--directory','/absent'],['validate-adoption','--wrong','/absent'],['validate-adoption','/absent']])assert.equal(await main(args,{write(){}}),1);
  assert.equal(await main([],sink),1);assert.equal(JSON.parse(output).ok,false);output='';
  assert.equal(await main(['validate-adoption','--directory','/absent-equipment'],sink),2);assert.equal(JSON.parse(output).exit,2);
  assert.equal(await runtimeMain([],sink),1);assert.equal(await runtimeMain(['admit','relative','{}'],sink),1);
  output='';assert.equal(await runtimeMain(['admit','/absent-config','{}'],sink),1);assert.equal(JSON.parse(output).ok,false);
  const invalidConfig=join(await bundle(),'invalid-config.json');await fs.writeFile(invalidConfig,'null');output='';assert.equal(await runtimeMain(['admit',invalidConfig,'{}'],sink),1);assert.equal(JSON.parse(output).code,'RUNTIME_UNAVAILABLE');
  const {buildIndex}=await load('registry/build-index.mjs'), original=JSON.parse(await fs.readFile(join(base,'registry/descriptor-index.json')));
  const root=await fs.realpath(await fs.mkdtemp(join(tmpdir(),'equipment-index-build-')));await fs.cp(base,root,{recursive:true});
  assert.deepEqual(await buildIndex(root),original);
  await fs.unlink(join(root,'graph/nodes.mjs'));await fs.symlink(join(base,'graph/nodes.mjs'),join(root,'graph/nodes.mjs'));await assert.rejects(buildIndex(root),/UNSAFE_SOURCE/);
  const child=spawnSync(process.execPath,[join(base,'registry/build-index.mjs')],{encoding:'utf8'});assert.equal(child.status,0,child.stderr);assert.equal(child.stdout.trim(),original.descriptorDigest);
});

test('T4 provider adapter retains exact payloads, receipts and inconclusive absence across restart', async () => {
  const {startProvider}=await load('provider/service.mjs'),{externalAdapter}=await load('provider/adapter.mjs'),{graphRegistry}=await load('graph/runtime.mjs'),{presets}=await load('registry/contracts.mjs'),{checkRequest,automaticContext}=await load('graph/nodes.mjs'),{digest}=await load('adoption/issues.mjs');
  const root=await fs.realpath(await fs.mkdtemp(join(tmpdir(),'equipment-provider-'))),journal=join(root,'provider.jsonl'),token='local-owned-provider-token';
  await assert.rejects(startProvider({journal,token:'short'}),/INVALID_PROVIDER_CONFIGURATION/);
  for(const fault of [{redirectRequestNumber:-1},{redirectRequestNumber:101},{redirectRequestNumber:1.5},{redirectStatus:302}])await assert.rejects(startProvider({journal,token,...fault}),/INVALID_PROVIDER_CONFIGURATION/);
  const parameters=presets[0].parameters,contracts=graphRegistry(parameters).contracts;
  let service=await startProvider({journal,token});
  const options=()=>({origin:service.origin,token,implementationDigest:'a'.repeat(64),contracts,parameters});
  const rootValue={workspaceId:'workspace',requestId:'request',revision:2,sku:'starter-kit',units:2,zone:'north',catalogRevision:'catalog-v1',availableUnits:6,deliveryCapacity:6,policyVersion:'policy-v1'};
  const context=automaticContext(Object.fromEntries(['policy','stock','capacity'].map(n=>[n,checkRequest(rootValue,n,parameters)])));
  const identity={provider:'equipment-dispatch-v1',businessKey:'dob1:test',resourceKey:'dor1:test',revision:2,policyVersion:'policy-v1'};
  try {
    for(const origin of ['https://127.0.0.1/','http://foreign.invalid/','http://127.0.0.1/path','http://127.0.0.1/?query','http://user:pass@127.0.0.1/','http://127.0.0.1/#hash'])assert.throws(()=>externalAdapter({...options(),origin}),/VERSION_UNAVAILABLE/);
    const adapter=externalAdapter(options()),request=adapter.request({value:context},identity);
    assert.equal((await globalThis.fetch(service.origin+'/dispatch',{method:'POST',body:'{}'})).status,403);
    const post=body=>globalThis.fetch(service.origin+'/dispatch',{method:'POST',headers:{authorization:'Bearer '+token},body});
    assert.equal((await post('x'.repeat(8193))).status,413);assert.equal((await post('{')).status,400);assert.equal((await post('{}')).status,400);
    assert.equal((await globalThis.fetch(service.origin+'/other',{headers:{authorization:'Bearer '+token}})).status,404);
    assert.equal((await globalThis.fetch(service.origin+'/evidence/%ZZ',{headers:{authorization:'Bearer '+token}})).status,400);
    const result=await adapter.send(request);assert.deepEqual(adapter.validateResult(result,request),result);
    assert.deepEqual(await adapter.send(request),result);
    assert.equal((await post(JSON.stringify({...request.payload,units:1}))).status,409);
    const binding={operationId:'operation',provider:identity.provider,businessKey:identity.businessKey,resourceKey:identity.resourceKey,resourceRevision:2,fingerprint:digest(request),policyVersion:'policy-v1'};
    assert.equal((await adapter.readEvidence(binding)).kind,'succeeded');assert.equal((await adapter.readEvidence({...binding,businessKey:'absent'})).reason,'ABSENT');
    await assert.rejects(adapter.readEvidence({...binding,fingerprint:'f'.repeat(64)}),/INVALID_PROVIDER_EVIDENCE/);
    await assert.rejects(externalAdapter({...options(),token:'wrong'}).send(request),/PROVIDER_UNAVAILABLE/);
    assert.equal((await externalAdapter({...options(),token:'wrong'}).readEvidence(binding)).reason,'UNAVAILABLE');
    for(const value of [{}, {...result,receiptId:'bad/id'}, {...result,workspaceId:'foreign'}])assert.throws(()=>adapter.validateResult(value,request),/INVALID_PROVIDER_EVIDENCE/);
    for(const change of [x=>{x.route='review-approved';},x=>{x.checks.stock.passed=false;},x=>{x.checks.capacity.subject.revision=3;},x=>{x.request.units=3;},x=>{x.request.availableUnits=0;},x=>{x.request.deliveryCapacity=0;},x=>{x.request.sku='restricted-kit';},x=>{x.request.policyVersion='policy-v2';}]){const x=clone(context);change(x);assert.throws(()=>adapter.request({value:x},identity),/CONTEXT_MISMATCH/);}
    assert.equal(service.observations().filter(e=>e.kind==='effect').length,1);
    await service.stop();await assert.rejects(service.stop());service=await startProvider({journal,token});
    const restarted=externalAdapter(options());assert.equal((await restarted.readEvidence(binding)).value.receiptId,result.receiptId);assert.equal(service.observations().filter(e=>e.kind==='effect').length,1);
  }finally{await service.stop();}
});

test('C26 descriptor reads and atomic report refuse concurrent replacement and unavailable IO', async () => {
  const {directory,readFile,verify,writeReport}=await load('adoption/files.mjs'),{validateAdoption}=await load('adoption/loader.mjs');
  let dir=await bundle(),root=await directory(dir);
  try {
    await assert.rejects(directory(join(dir,'manifest.json')),{code:'UNSAFE_PATH'});
    await fs.mkdir(join(dir,'folder'));await assert.rejects(readFile(root,'folder'),{code:'UNSAFE_PATH'});
    await fs.symlink(join(dir,'manifest.json'),join(dir,'alias'));await assert.rejects(readFile(root,'alias'),{code:'UNSAFE_PATH'});
    await assert.rejects(readFile(root,'absent'),{code:'IO_UNAVAILABLE'});
    await readFile(root,'manifest.json');const text=await fs.readFile(join(dir,'manifest.json'));text[0]=32;await fs.writeFile(join(dir,'manifest.json'),text);await assert.rejects(verify(root),{code:'INPUT_CHANGED'});
  }finally{await root.handle.close();}
  dir=await bundle();root=await directory(dir);
  try {
    await fs.rename(dir,dir+'-retained');await fs.mkdir(dir);await assert.rejects(verify(root),{code:'INPUT_CHANGED'});
  }finally{await root.handle.close();}
  dir=await bundle();root=await directory(dir);
  try {
    await fs.unlink(join(dir,'alignment.md'));await fs.mkdir(join(dir,'alignment.md'));await assert.rejects(writeReport(root,'invalid'),{code:'UNSAFE_PATH'});
  }finally{await root.handle.close();}
  dir=await bundle();root=await directory(dir);
  try {await fs.chmod(dir,0o500);await assert.rejects(writeReport(root,'blocked'),{code:'IO_UNAVAILABLE'});}finally{await fs.chmod(dir,0o700);await root.handle.close();}
  dir=await bundle();root=await directory(dir);
  const open=fs.open;
  try {
    fs.open=async (...args)=>{const handle=await open(...args);if(args[0]===join(dir,'manifest.json')){const read=handle.read.bind(handle);handle.read=async(...a)=>{const result=await read(...a);await fs.appendFile(args[0],' ');return result;};}return handle;};
    await assert.rejects(readFile(root,'manifest.json'),{code:'INPUT_CHANGED'});
  }finally{fs.open=open;await root.handle.close();}
  dir=await bundle();let closed=false;
  try {
    fs.open=async(...args)=>{const handle=await open(...args);if(args[0]===dir){handle.stat=async()=>{throw Object.assign(Error('stat unavailable'),{code:'EIO'});};const close=handle.close.bind(handle);handle.close=async()=>{closed=true;return close();};}return handle;};
    await assert.rejects(directory(dir),{code:'IO_UNAVAILABLE'});assert.equal(closed,true);
  }finally{fs.open=open;}
  dir=await bundle();let changed=false;
  try {
    fs.open=async(...args)=>{if(!changed&&args[0]===join(dir,'provider.json')){changed=true;await fs.appendFile(join(dir,'manifest.json'),' ');}return open(...args);};
    const result=await validateAdoption(dir);assert.equal(result.issues[0].code,'INPUT_CHANGED');assert.doesNotMatch(await fs.readFile(join(dir,'alignment.md'),'utf8'),/semanticBundleDigest:/);
  }finally{fs.open=open;}
  dir=await bundle();for(const file of ['manifest.json','business-rules.json','identities.json','provider.json','graph.json','scenarios.json']){const text=await fs.readFile(join(dir,file));await fs.writeFile(join(dir,file),Buffer.concat([text,Buffer.alloc(200*1024,32)]));}assert.equal((await validateAdoption(dir)).issues[0].code,'INPUT_TOO_LARGE');
  dir=await bundle();await fs.chmod(join(dir,'provider.json'),0o000);try{assert.equal((await validateAdoption(dir)).exit,2);}finally{await fs.chmod(join(dir,'provider.json'),0o600);}
});

test('T4 saved old binding survives preset activation and missing exact restart binding refuses before claim', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f=await runtimeFixture();
  try {
    await f.seed('pin');await f.seed('pin-pending');const pending=await f.host.admit(f.actor,f.command('pending-old','pin-pending'));const command=f.command('pinned-job','pin'),old=await f.host.admit(f.actor,command);
    const dir=await bundle();await edit(dir,'business-rules.json',d=>{d.policyId='policy-v2';d.parameters.automaticUnitsMax=1;});await edit(dir,'provider.json',d=>{d.policyVersion='policy-v2';});await edit(dir,'scenarios.json',d=>{d.cases=[d.cases[0]];d.cases[0].inputs.units=1;});
    const {validateAdoption}=await load('adoption/loader.mjs'),snapshot=(await validateAdoption(dir,{write:false})).snapshot;
    const next=await f.host.activate(snapshot);assert.notDeepEqual(next,old.pin);assert.deepEqual(await f.host.admit(f.actor,command),old);
    const output=await f.complete(old);assert.equal(output.value.revision,2);
    const {openHost}=await load('host/index.mjs'),restarted=await openHost({...f.config,bundle:dir});
    try {
      await assert.rejects(restarted.start({workspaceId:f.actor.workspaceId,runId:pending.runId}),{code:'VERSION_UNAVAILABLE'});
      const restored=await restarted.activate((await validateAdoption(f.config.bundle,{write:false})).snapshot);assert.deepEqual(restored,old.pin);
      const resumed=await f.complete(pending,restarted);assert.equal(resumed.value.revision,2);
      assert.equal(f.provider.observations().filter(e=>e.kind==='request').length,2);
    }finally{await restarted.close();}
    const newer=await f.host.admit(f.actor,{...f.command('new-policy','pin',2),units:1}),newOutput=await f.complete(newer);assert.equal(newOutput.value.revision,3);
    const stored=(await f.pool.query('SELECT root FROM equipment.admissions WHERE run_id=$1',[old.runId])).rows[0].root;assert.equal(stored.value.policyVersion,'policy-v1');assert.equal(stored.value.units,2);
  }finally{await f.close();}
});

test('C26 missing/unreadable index and unexpected I/O leave a sanitized invalid report', async () => {
  // Temporarily make this newly installed fixture index unavailable; always restore its bytes/mode.
  const module=await load('adoption/loader.mjs'),file=join(base,'registry/descriptor-index.json'),mode=(await fs.stat(file)).mode & 0o777;
  const dir=await bundle();
  await fs.rename(file,file+'.retained');try{assert.equal((await module.validateAdoption(dir)).issues[0].code,'REFERENCE_UNAVAILABLE');}finally{await fs.rename(file+'.retained',file);}await fs.chmod(file,0o000);try{assert.equal((await module.validateAdoption(dir)).exit,2);}finally{await fs.chmod(file,mode);}
  const readdir=fs.readdir;
  try{fs.readdir=async path=>{if(path===dir)throw Error('PRIVATE_RAW_IO_DETAIL');return readdir(path);};const result=await module.validateAdoption(dir);assert.equal(result.exit,2);assert.doesNotMatch(JSON.stringify(result),/PRIVATE_RAW_IO_DETAIL/);}finally{fs.readdir=readdir;}
  // A report write failure must not be mistaken for successful validation.
  const rename=fs.rename;try{fs.rename=async(a,b)=>{if(b===join(dir,'alignment.md'))throw Error('PRIVATE_WRITE_FAILURE');return rename(a,b);};assert.equal((await module.validateAdoption(dir)).exit,2);}finally{fs.rename=rename;}
});

test('C26 runtime refuses a validly hashed descriptor that differs from trusted registration', async () => {
  const {validateAdoption}=await load('adoption/loader.mjs'),{prepareRuntime}=await load('registry/server.mjs'),{digest}=await load('adoption/issues.mjs');const snapshot=(await validateAdoption(await bundle(),{write:false})).snapshot,service={origin:'http://127.0.0.1:49999',token:'local-owned-token'};
  const resign=index=>{const{descriptorDigest,...body}=index;void descriptorDigest;index.descriptorDigest=digest(body);};
  for(const change of [x=>{x.catalog.components[0].title='Changed title';},x=>{x.fixtures[0].ruleIds=['policy'];},x=>{const u=x.sourceUnits[0];u.files.pop();u.codeDigest=digest({files:u.files});x.sourceDigest=digest(x.sourceUnits);}]){const bad=clone(snapshot);change(bad.index);resign(bad.index);await assert.rejects(prepareRuntime(bad,service),{code:'VERSION_UNAVAILABLE'});}
  // Trusted build source and passive descriptor disagree: source hashes alone cannot assert semantics.
  const root=await fs.realpath(await fs.mkdtemp(join(tmpdir(),'equipment-catalog-parity-'))),source=join(root,'source');await fs.cp(base,source,{recursive:true});await fs.symlink(process.env.FBP_NEXT_APP?join(process.env.FBP_NEXT_APP,'node_modules'):resolve('node_modules'),join(root,'node_modules'));
  const path=join(source,'graph/runtime.mjs'),original=await fs.readFile(path,'utf8');const changed=original.replaceAll(/title:\s*c\.id\.split\('\.'\)\.at\(-1\)/g, "title: c.id.split('.').at(-1) + '-changed'");assert.notEqual(changed,original,'catalog mismatch fixture must actually edit the executable factory');await fs.writeFile(path,changed);
  const {buildIndex}=await import(pathToFileURL(join(source,'registry/build-index.mjs')).href),index=await buildIndex(source),bad=clone(snapshot);bad.index=index;bad.bundle.manifest.registry.descriptorDigest=index.descriptorDigest;
  const{assemble}=await load('adoption/assemble.mjs');bad.semanticBundleDigest=assemble(bad.bundle,index).semanticBundleDigest;
  const saved=join(root,'snapshot.json');await fs.writeFile(saved,JSON.stringify(bad));
  const cold=spawnSync(process.execPath,[...process.execArgv.filter(v=>!v.startsWith('--test')),'--input-type=module','-e',`import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{prepareRuntime}from${JSON.stringify(pathToFileURL(join(source,'registry/server.mjs')).href)};const snapshot=JSON.parse(await fs.readFile(${JSON.stringify(saved)}));await assert.rejects(prepareRuntime(snapshot,${JSON.stringify(service)}),{code:'VERSION_UNAVAILABLE'});`],{encoding:'utf8'});assert.equal(cold.status,0,cold.stdout+cold.stderr);
});

test('C03 dropped HTTP acknowledgement replays the committed root/run/order without another admission', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f=await runtimeFixture(),http=require('node:http');let server;
  try {
    await f.seed('lost-ack');const command=f.command('lost-ack','lost-ack');
    server=http.createServer(async(request)=>{await f.host.admit(f.actor,command);request.socket.destroy();});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    await assert.rejects(globalThis.fetch('http://127.0.0.1:'+server.address().port,{method:'POST'}));
    const saved=(await f.pool.query('SELECT response FROM equipment.admissions WHERE job_id=$1',[command.jobId])).rows[0].response;
    assert.deepEqual(await f.host.admit(f.actor,command),saved);
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.workflow_runs')).rows[0].count,'1');
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.effect_order_positions')).rows[0].count,'1');
    assert.equal((await f.pool.query("SELECT revision FROM equipment.requests WHERE request_id='lost-ack'")).rows[0].revision,2);
  }finally{if(server)await new Promise(resolve=>server.close(resolve));await f.close();}
});

test('T4/C10 host admission tail and native cancellation serialize on the resource without a domain-lock inversion', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f=await runtimeFixture();let holder,pending,cancelling;
  try {
    await f.seed('locked');await f.seed('free');const old=await f.host.admit(f.actor,f.command('lock-old','locked'));
    const independent=await f.host.admit(f.actor,f.command('free-job','free'));
    await f.pool.query(`CREATE FUNCTION equipment.pause_admission_tail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.job_id='lock-new' THEN PERFORM pg_advisory_xact_lock(982356,44); END IF; RETURN NEW; END $$; CREATE TRIGGER pause_admission_tail BEFORE INSERT ON equipment.admissions FOR EACH ROW EXECUTE FUNCTION equipment.pause_admission_tail()`);
    holder=await f.pool.connect();await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(982356,44)');const holderPid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    pending=f.host.admit(f.actor,f.command('lock-new','locked',2));void pending.catch(()=>{});
    const admissionPid=await f.until(async()=>(await f.pool.query('SELECT pid FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))',[holderPid])).rows[0]?.pid);
    assert.equal((await f.pool.query("SELECT revision FROM equipment.requests WHERE request_id='locked'")).rows[0].revision,2);
    assert.equal((await f.pool.query("SELECT count(*) FROM nodeflow_durable.workflow_runs WHERE job_id='lock-new'")).rows[0].count,'0');
    cancelling=f.host.store.cancelRun({workspaceId:f.actor.workspaceId,runId:old.runId});void cancelling.catch(()=>{});
    await f.until(async()=>(await f.pool.query('SELECT pid FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))',[admissionPid])).rows.length>0);
    await f.complete(independent);
    await holder.query('ROLLBACK');holder.release();holder=null;
    const next=await pending;await cancelling;const result=await f.complete(next);assert.equal(result.value.revision,3);
    assert.equal(f.provider.observations().filter(e=>e.kind==='effect'&&e.payload.requestId==='locked').length,1);
    assert.equal(f.provider.observations().find(e=>e.kind==='effect'&&e.payload.requestId==='locked').payload.revision,3);
  }finally{if(holder){await holder.query('ROLLBACK');holder.release();}await Promise.allSettled([pending,cancelling].filter(Boolean));await f.close();}
});

test('C26 compatible graph and provider metadata changes create new exact pins', async () => {
  const {validateAdoption}=await load('adoption/loader.mjs'),{prepareRuntime}=await load('registry/server.mjs'),service={origin:'http://127.0.0.1:49999',token:'local-owned-token'};
  const original=(await validateAdoption(await bundle(),{write:false})).snapshot,baseline=await prepareRuntime(original,service);
  const graphDir=await bundle();await edit(graphDir,'graph.json',g=>{g.nodes.find(n=>n.id==='fork').id='fork-renamed';g.inputs.in.node='fork-renamed';for(const edge of g.edges)if(edge.from.node==='fork')edge.from.node='fork-renamed';});
  const graph=(await validateAdoption(graphDir,{write:false})).snapshot;assert.notEqual(graph.semanticBundleDigest,original.semanticBundleDigest);assert.notDeepEqual((await prepareRuntime(graph,service)).profile.pin,baseline.profile.pin);
  const providerDir=await bundle();await edit(providerDir,'provider.json',p=>{p.timeoutMs=4000;});await edit(providerDir,'graph.json',g=>{g.nodes.find(n=>n.id==='dispatch').taskTimeoutMs=4000;});
  const provider=(await validateAdoption(providerDir,{write:false})).snapshot;assert.notDeepEqual((await prepareRuntime(provider,service)).profile.pin,baseline.profile.pin);
  assert.deepEqual(baseline.resume(baseline.profile.pin).pin,baseline.profile.pin);
});

test('T4-R01 one send refuses307/308 for absent and existing effects; evidence GET never follows', async () => {
  const {externalAdapter}=await load('provider/adapter.mjs'),{graphRegistry}=await load('graph/runtime.mjs'),{presets}=await load('registry/contracts.mjs');
  const http=require('node:http');
  for(const status of [307,308])for(const existing of [false,true]){
    let posts=0,gets=0,effects=existing?1:0;
    const server=http.createServer(async(req,res)=>{
      for await(const chunk of req)void chunk;
      if(req.method==='POST'){posts++;if(!effects)effects++;}else gets++;
      if(req.url==='/dispatch'||req.url.startsWith('/evidence/')){res.writeHead(status,{location:'/redirected'});res.end();}
      else{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({accepted:true,workspaceId:'w',requestId:'r',revision:2,businessKey:'dob1:test',receiptId:'receipt'}));}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    try{
      const adapter=externalAdapter({origin:'http://127.0.0.1:'+server.address().port,token:'local-owned-review-token',implementationDigest:'a'.repeat(64),contracts:graphRegistry(presets[0].parameters).contracts,parameters:presets[0].parameters});
      await assert.rejects(adapter.send({payload:{workspaceId:'w',requestId:'r',revision:2,sku:'starter-kit',units:2,zone:'north',businessKey:'dob1:test'}},globalThis.AbortSignal.timeout(3000)),/PROVIDER_UNAVAILABLE/);
      assert.equal(posts,1);assert.equal(effects,1);
      const evidence=await adapter.readEvidence({businessKey:'dob1:test'});assert.equal(evidence.reason,'UNAVAILABLE');assert.equal(gets,1);assert.equal(posts,1);
    }finally{await new Promise(resolve=>server.close(resolve));}
  }
});

test('T4-R02 warm node/provider modules reject a rebuilt generation; fresh process loads actual code', async () => {
  for(const previouslyPrepared of [true,false])for(const target of ['graph/nodes.mjs','provider/adapter.mjs']){
    const root=await fs.realpath(await fs.mkdtemp(join(tmpdir(),'equipment-generation-'))),source=join(root,'source');
    await fs.cp(base,source,{recursive:true});
    await fs.symlink(process.env.FBP_NEXT_APP?join(process.env.FBP_NEXT_APP,'node_modules'):resolve('node_modules'),join(root,'node_modules'));
    const driver=join(root,'warm.mjs');
    await fs.writeFile(driver,`
      import fs from 'node:fs/promises';
      import assert from 'node:assert/strict';
      import {spawnSync} from 'node:child_process';
      import {pathToFileURL} from 'node:url';
      const source=${JSON.stringify(source)}, target=${JSON.stringify(target)};
      const m=path=>import(pathToFileURL(source+'/'+path));
      const service={origin:'http://127.0.0.1:49999',token:'generation-test-token'};
      let old,documents;
      if(${previouslyPrepared}){
        const {validateAdoption}=await m('adoption/loader.mjs');
        const a=await validateAdoption(source+'/adoption/starter',{write:false});
        documents=JSON.parse(JSON.stringify(a.snapshot.bundle));
        old=await (await m('registry/server.mjs')).prepareRuntime(a.snapshot,service);
      }else{
        // Warm a private implementation before any loader/server entry is imported.
        await m(target);documents={};
        for(const [key,file]of Object.entries({manifest:'manifest.json',rules:'business-rules.json',identities:'identities.json',provider:'provider.json',graph:'graph.json',scenarios:'scenarios.json'}))documents[key]=JSON.parse(await fs.readFile(source+'/adoption/starter/'+file));
      }
      await fs.appendFile(source+'/'+target,"\\nexport const observedGeneration = 'replacement';\\n");
      const built=spawnSync(process.execPath,[...process.execArgv,source+'/registry/build-index.mjs'],{encoding:'utf8'});
      assert.equal(built.status,0,built.stderr);
      const index=JSON.parse(await fs.readFile(source+'/registry/descriptor-index.json'));
      documents.manifest.registry.descriptorDigest=index.descriptorDigest;
      const {assemble}=await m('adoption/assemble.mjs');
      const next={...assemble(documents,index),index};
      await fs.writeFile(source+'/new-snapshot.json',JSON.stringify(next));
      const {prepareRuntime}=await m('registry/server.mjs');
      await assert.rejects(prepareRuntime(next,service),{code:'VERSION_UNAVAILABLE'});
      if(old)assert.deepEqual(old.resume(old.profile.pin).pin,old.profile.pin);
      console.log('warm generation refused; original pin retained');
    `);
    const args=process.execArgv.filter(v=>!v.startsWith('--test'));
    const warm=spawnSync(process.execPath,[...args,driver],{encoding:'utf8'});
    assert.equal(warm.status,0,warm.stdout+warm.stderr);
    const cold=spawnSync(process.execPath,[...args,'--input-type=module','-e',`
      import fs from 'node:fs/promises';
      import {prepareRuntime} from ${JSON.stringify(pathToFileURL(join(source,'registry/server.mjs')).href)};
      const snapshot=JSON.parse(await fs.readFile(${JSON.stringify(join(source,'new-snapshot.json'))}));
      const runtime=await prepareRuntime(snapshot,{origin:'http://127.0.0.1:49999',token:'generation-test-token'});
      if(runtime.profile.pin.version!==2)throw Error('wrong pin');
      const loaded=await import(${JSON.stringify(pathToFileURL(join(source,target)).href)});
      if(loaded.observedGeneration!=='replacement')throw Error('stale executable');
      console.log('fresh generation accepted');
    `],{encoding:'utf8'});
    assert.equal(cold.status,0,cold.stdout+cold.stderr);
  }
});

test('T4-R04 prescribed --directory source/installed CLI validates the complete starter', async () => {
  const dir=await bundle();
  const child=spawnSync(process.execPath,[...process.execArgv.filter(v=>!v.startsWith('--test')),join(base,'cli/main.mjs'),'validate-adoption','--directory',dir],{encoding:'utf8'});
  assert.equal(child.status,0,child.stdout+child.stderr);assert.equal(JSON.parse(child.stdout).ok,true);
});

test('T4-R01 native permit keeps redirected delivery uncertain, then exact evidence completes without resend', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const {deriveEffectOrder}=await (process.env.FBP_NEXT_APP ? import(pathToFileURL(join(process.env.FBP_NEXT_APP,'node_modules/event-driven-design-durable/dist/index.js')).href) : import('event-driven-design-durable'));
  for(const status of [307,308])for(const existing of [false,true]){
    const f=await runtimeFixture({redirectRequestNumber:existing?2:1,redirectStatus:status});let worker;
    try{
      await f.seed('redirect');const admitted=await f.host.admit(f.actor,f.command('redirect-job','redirect'));
      const scope={workspaceId:f.actor.workspaceId,runId:admitted.runId};
      if(existing){
        const root=(await f.pool.query('SELECT root FROM equipment.admissions WHERE run_id=$1',[admitted.runId])).rows[0].root;
        const order=deriveEffectOrder(f.host.current().profile,f.actor.workspaceId,root),v=root.value;
        const reply=await globalThis.fetch(f.provider.origin+'/dispatch',{method:'POST',headers:{authorization:'Bearer '+f.config.service.token,'content-type':'application/json'},body:JSON.stringify({workspaceId:v.workspaceId,requestId:v.requestId,revision:v.revision,sku:v.sku,units:v.units,zone:v.zone,businessKey:order.businessKey})});assert.equal(reply.status,200);
      }
      const baseline=f.provider.observations().filter(e=>e.kind==='request').length;
      worker=await f.host.start(scope);
      const operation=await f.until(async()=>(await f.pool.query("SELECT o.*,s.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) JOIN nodeflow_durable.steps s USING(step_id) WHERE s.run_id=$1 AND o.state IN ('uncertain','succeeded')",[admitted.runId])).rows[0]);
      await worker.stop();worker=null;
      assert.equal(operation.state,'uncertain','redirect must not turn one permit into a successful repeated POST');
      assert.equal(f.provider.observations().filter(e=>e.kind==='request').length-baseline,1);
      assert.equal(f.provider.observations().filter(e=>e.kind==='effect').length,1);
      assert.deepEqual(await f.host.store.claimSteps(scope,f.host.current().profile,{workerId:'no-resend',leaseMs:30000,limit:1,execution:'external'}),[]);
      const target=await f.host.store.getReconciliationTarget(scope,operation.step_id,operation.operation_id);
      const settled=await f.host.store.reconcileExternalOperation(scope,f.host.current().profile,{stepId:operation.step_id,operationId:operation.operation_id,actorId:f.actor.actorId,commandKey:'redirect-evidence',mode:'lookup',expectedRevision:target.revision},{provider:'equipment-dispatch-v1',policyVersion:'policy-v1',authorize:()=>true,readEvidence:()=>{throw Error('WRONG_EVIDENCE_OWNER');}});assert.equal(settled.status,'succeeded');
      const output=await f.complete(admitted);assert.equal((await f.host.confirmResult(f.actor,scope,output.packetId)).disposition,'confirmed');
      assert.equal(f.provider.observations().filter(e=>e.kind==='request').length-baseline,1);assert.equal(f.provider.observations().filter(e=>e.kind==='effect').length,1);
      assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.external_operations')).rows[0].count,'1');
    }finally{await worker?.stop();await f.close();}
  }
});

test('T4-R03 incompatible bundle ports fail before host writes; the valid result confirms through the scanner', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f=await runtimeFixture(),{openHost}=await load('host/index.mjs');
  try{
    await f.seed('boundary');
    for(const direction of ['inputs','outputs']){
      const dir=await bundle();await edit(dir,'graph.json',g=>{const name=direction==='inputs'?'in':'result';g[direction].renamed=g[direction][name];delete g[direction][name];});
      await assert.rejects(openHost({...f.config,bundle:dir}),{code:'VERSION_UNAVAILABLE'});
      assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'0');assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.workflow_runs')).rows[0].count,'0');assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.effect_order_positions')).rows[0].count,'0');assert.equal(f.provider.observations().length,0);
    }
    const a=await f.host.admit(f.actor,f.command('boundary-job','boundary'));const result=await f.complete(a);const receipts=await f.host.scanConfirmations(f.actor);assert.equal(receipts.length,1);assert.equal(receipts[0].resultPacketId,result.packetId);assert.equal(receipts[0].disposition,'confirmed');
  }finally{await f.close();}
});

test('T4-R02 installed generation bootstrap is bounded, passive and fail closed', { skip: !process.env.FBP_NEXT_APP }, async () => {
  const file=join(base,'registry/descriptor-index.json'),original=await fs.readFile(file),mode=(await fs.stat(file)).mode & 0o777;
  const expected=JSON.parse(original).descriptorDigest,url=pathToFileURL(join(base,'registry/installation.mjs')).href;
  const run=()=>spawnSync(process.execPath,['--input-type=module','-e',`import{assertInstalledGeneration}from${JSON.stringify(url)};try{assertInstalledGeneration(${JSON.stringify(expected)});console.log('accepted');}catch(error){console.log(error.code);process.exitCode=1;}`],{encoding:'utf8'});
  try{
    assert.equal(run().status,0);
    await fs.rename(file,file+'.retained-generation');try{assert.equal(run().status,1);}finally{await fs.rename(file+'.retained-generation',file);}
    for(const bytes of [Buffer.from('invalid'),Buffer.from('null'),Buffer.alloc(4*1024*1024+1,32)]){await fs.writeFile(file,bytes);const result=run();assert.equal(result.status,1);assert.equal(result.stdout.trim(),'VERSION_UNAVAILABLE');}
    await fs.writeFile(file,original);await fs.chmod(file,0o000);assert.equal(run().status,1);
  }finally{await fs.chmod(file,mode);await fs.writeFile(file,original);}
  assert.deepEqual(await fs.readFile(file),original);
});

test('T4-R02 cold installed metadata cannot replace trusted definitions, source manifest or executable catalog', { skip: !process.env.FBP_NEXT_APP }, async () => {
  const file=join(base,'registry/descriptor-index.json'),original=await fs.readFile(file),index=JSON.parse(original),dir=await bundle(),bundleData={};
  for(const [key,name]of Object.entries({manifest:'manifest.json',rules:'business-rules.json',identities:'identities.json',provider:'provider.json',graph:'graph.json',scenarios:'scenarios.json'}))bundleData[key]=JSON.parse(await fs.readFile(join(dir,name)));
  const {digest}=await load('adoption/issues.mjs');
  try{
    for(const variant of ['definition','files','factory']){
      const altered=clone(index);
      if(variant==='files'){altered.sourceUnits[0].files.pop();altered.sourceUnits[0].codeDigest=digest({files:altered.sourceUnits[0].files});altered.sourceDigest=digest(altered.sourceUnits);}
      else altered.catalog.components[0].title='Diagnostic catalog drift';
      const {descriptorDigest,...body}=altered;void descriptorDigest;altered.descriptorDigest=digest(body);await fs.writeFile(file,JSON.stringify(altered));
      const documents=clone(bundleData);documents.manifest.registry.descriptorDigest=altered.descriptorDigest;
      const saved=join(dir,variant+'.snapshot');await fs.writeFile(saved,JSON.stringify({bundle:documents,index:altered}));
      const program=`import fs from 'node:fs/promises';import assert from 'node:assert/strict';const saved=JSON.parse(await fs.readFile(${JSON.stringify(saved)}));${variant==='factory'?`const {catalog}=await import(${JSON.stringify(pathToFileURL(join(base,'registry/definition.mjs')).href)});catalog.components[0].title='Diagnostic catalog drift';`:''}const{assemble}=await import(${JSON.stringify(pathToFileURL(join(base,'adoption/assemble.mjs')).href)});const data=assemble(saved.bundle,saved.index);const{prepareRuntime}=await import(${JSON.stringify(pathToFileURL(join(base,'registry/server.mjs')).href)});await assert.rejects(prepareRuntime({...data,index:saved.index},{origin:'http://127.0.0.1:49999',token:'diagnostic-test-token'}),{code:'VERSION_UNAVAILABLE'});`;
      const child=spawnSync(process.execPath,['--input-type=module','-e',program],{encoding:'utf8'});assert.equal(child.status,0,child.stdout+child.stderr);
    }
  }finally{await fs.writeFile(file,original);}
});

test('T5 rejected business path completes without dispatch and retains all check results', {skip:!process.env.FBP_POSTGRES_TEST_URL}, async()=>{
  const f=await runtimeFixture();let worker;
  try{
    await f.seed('reject');const admitted=await f.host.admit(f.actor,{...f.command('reject-job','reject'),units:7});
    worker=await f.host.start({workspaceId:f.actor.workspaceId,runId:admitted.runId});
    const state=await f.until(async()=>{const r=(await f.pool.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[admitted.runId])).rows[0];return ['completed','failed'].includes(r.status)&&r.status;});
    assert.equal(state,'completed','a well-formed stock rejection must be a completed business result, not a failed automatic-only run');
    const [output]=await f.host.store.readRoutedOutputs({workspaceId:f.actor.workspaceId,runId:admitted.runId});
    assert.equal(output.packet.value.reason,'insufficient-stock');assert.equal(output.packet.value.checks.capacity.passed,false);assert.equal(f.provider.observations().length,0);
  }finally{await worker?.stop();await f.close();}
});

async function validatedCases(directory) {
  const { validateAdoption } = await load('adoption/loader.mjs');
  const validated = await validateAdoption(directory, { write: false });
  assert.equal(validated.ok, true, JSON.stringify(validated));
  return validated.snapshot.bundle.scenarios.cases;
}

test('T5 eight recipes use the real graph, exclusive joins, business receipts and exact provider cardinality', {skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    const cases = await validatedCases(f.config.bundle);
    for (const fixtureId of recipeIds) {
      const scenario = cases.find(c => c.fixtureId === fixtureId);
      assert(scenario, 'registered fixture must have a starter case: ' + fixtureId);
      await executeRecipe(f, scenario);
    }
  }finally{await f.close();}
});

test('T5 older review approval or decline survives restart and fences newer work without app scheduling', {skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
 const declared = (await validatedCases(await bundle())).find(c => c.fixtureId === 'equipment-reviewed-order-v1');
 for(const decision of [declared.inputs.firstDecision, declared.inputs.firstDecision === 'approve' ? 'decline' : 'approve']){
  const scenario = clone(declared);
  if (decision !== declared.inputs.firstDecision) {
    scenario.id += '-opposite-decision-control'; scenario.inputs.firstDecision = decision;
    scenario.expected.providerRequests = scenario.expected.providerEffects = decision === 'approve' ? 2 : 1;
    scenario.expected.effectOrder[0].revisions = decision === 'approve' ? [2,3] : [3];
  }
  const input = scenario.inputs;
  const f=await runtimeFixture();let resumed,worker,originalClosed=false;
  try{
    await f.seed(input.requestId);await f.seed('independent');
    const a=await f.host.admit(f.actor,{...f.command(input.jobIds[0],input.requestId,input.expectedRevision),units:input.firstUnits,zone:input.zone});const wait=await reviewWait(f,a);
    const b=await f.host.admit(f.actor,{...f.command(input.jobIds[1],input.requestId,a.revision),units:input.secondUnits,zone:input.zone});
    worker=await f.host.start({workspaceId:f.actor.workspaceId,runId:b.runId});
    await f.until(async()=>(await f.pool.query("SELECT s.step_id FROM nodeflow_durable.steps s WHERE s.run_id=$1 AND s.node_id='dispatch'",[b.runId])).rows[0]);
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.external_operations')).rows[0].count,'0');
    assert.equal((await f.pool.query("SELECT epoch FROM nodeflow_durable.steps WHERE run_id=$1 AND node_id='dispatch'",[b.runId])).rows[0].epoch,0);
    const independent=await f.host.admit(f.actor,f.command('independent-job','independent'));const independentResult=await f.complete(independent);assert.equal((await f.host.confirmResult(f.actor,{workspaceId:f.actor.workspaceId,runId:independent.runId},independentResult.packetId)).disposition,'confirmed');
    await worker.stop();worker=null;await f.host.close();originalClosed=true;
    const {openHost}=await load('host/index.mjs');resumed=await openHost(f.config);
    const same=(await f.pool.query('SELECT * FROM nodeflow_durable.waits WHERE run_id=$1',[a.runId])).rows[0];assert.equal(same.generation,wait.generation);assert.equal(same.state,'waiting');
    const scope={workspaceId:f.actor.workspaceId,runId:a.runId},reviewer={...f.actor,actorId:'reviewer',capabilities:['review']},command=reviewCommand(wait,decision);
    await assert.rejects(resumed.review({...reviewer,capabilities:[]},scope,command),{code:'FORBIDDEN'});
    await assert.rejects(resumed.review({...reviewer,workspaceId:'foreign'},scope,command),{code:'NOT_FOUND'});
    await assert.rejects(resumed.review(reviewer,scope,{...command,generation:require('node:crypto').randomUUID()}),{code:'SIGNAL_CONFLICT'});
    const receipt=await resumed.review(reviewer,scope,command);assert.deepEqual(await resumed.review(reviewer,scope,command),receipt);
    await assert.rejects(resumed.review(reviewer,scope,{...command,decision:decision==='approve'?'decline':'approve'}),{code:'INPUT_CONFLICT'});
    const old=await f.complete(a,resumed);assert.equal(old.value.kind,decision==='approve'?'fulfilled':'declined');
    assert.equal((await resumed.confirmResult(f.actor,scope,old.packetId)).disposition,'obsolete');
    const newer=await f.complete(b,resumed);assert.equal((await resumed.confirmResult(f.actor,{workspaceId:f.actor.workspaceId,runId:b.runId},newer.packetId)).disposition,scenario.expected.businessOutcome);
    const effects=f.provider.observations().filter(e=>e.kind==='effect'&&e.payload.requestId===input.requestId);assert.deepEqual([{requestId:input.requestId,revisions:effects.map(e=>e.payload.revision)}],scenario.expected.effectOrder);
    assert.equal(effects.length,scenario.expected.providerEffects);assert.equal(f.provider.observations().filter(e=>e.kind==='request'&&e.payload.requestId===input.requestId).length,scenario.expected.providerRequests);
    if(decision==='approve')assert.equal(effects[0].payload.units,input.firstUnits);assert.equal(effects.at(-1).payload.units,input.secondUnits);
    assert.equal((await f.pool.query('SELECT confirmed_revision FROM equipment.requests WHERE request_id=$1',[input.requestId])).rows[0].confirmed_revision,scenario.expected.confirmedRevision);
    assert.equal((await resumed.confirmResult(f.actor,scope,old.packetId)).disposition,'obsolete');
  }finally{await worker?.stop();await resumed?.close();await f.close(originalClosed);}
 }
});

test('T5 full-root context, computed checks, precedence and accepted-route guards refuse contradictory facts',async()=>{
 const n=await load('graph/nodes.mjs'),{presets}=await load('registry/contracts.mjs'),p=presets[0].parameters;
 const request={workspaceId:'w',requestId:'r',revision:2,sku:'starter-kit',units:2,zone:'north',availableUnits:6,deliveryCapacity:6,catalogRevision:'catalog-v1',policyVersion:'policy-v1'};
 const joined=r=>Object.fromEntries(['policy','stock','capacity'].map(name=>[name,n.checkRequest(r,name,p)]));
 const automatic=n.classify(joined(request),p);assert.equal(n.acceptAutomatic(automatic,p).route,'automatic');
 const review=n.classify(joined({...request,units:3}),p),context=n.reviewContext(review,p);
 assert.equal(n.approve({context,decision:{decision:'approve'}},p).route,'review-approved');assert.equal(n.decline({context,decision:{decision:'decline'}},p).kind,'declined');
 const rejected=n.classify(joined({...request,sku:'restricted-kit',units:7}),p);assert.equal(n.reject(rejected,p).reason,'policy-denied');assert.equal(rejected.checks.stock.passed,false);assert.equal(rejected.checks.capacity.passed,false);
 for(const mutate of [j=>j.stock.request.zone='south',j=>j.stock.result.subject.revision++,j=>j.capacity.result.check='stock',j=>j.policy.result.reviewRequired=true,j=>j.stock.result.reason='insufficient-stock']){const j=clone(joined(request));mutate(j);assert.throws(()=>n.classify(j,p),/CONTEXT_MISMATCH/);}
 for(const call of [()=>n.acceptAutomatic(review,p),()=>n.reviewContext(automatic,p),()=>n.reject(automatic,p),()=>n.approve({context,decision:{decision:'decline'}},p),()=>n.decline({context:automatic,decision:{decision:'decline'}},p)])assert.throws(call,/CONTEXT_MISMATCH/);
});

test('T5 policy boundary keeps saved v1 automatic while new v2 units2 waits for exact review',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
 const f=await runtimeFixture();
 try{
  await f.seed('v1');await f.seed('v2');await f.seed('v2-auto');const old=await f.host.admit(f.actor,f.command('v1-job','v1'));
  const dir=await bundle();await edit(dir,'business-rules.json',d=>{d.policyId='policy-v2';d.parameters.automaticUnitsMax=1;});await edit(dir,'provider.json',d=>{d.policyVersion='policy-v2';});await edit(dir,'scenarios.json',d=>{d.cases=[d.cases[0]];d.cases[0].inputs.units=1;});
  const {validateAdoption}=await load('adoption/loader.mjs');await f.host.activate((await validateAdoption(dir,{write:false})).snapshot);
  const fresh=await f.host.admit(f.actor,f.command('v2-job','v2'));assert.notDeepEqual(old.pin,fresh.pin);const wait=await reviewWait(f,fresh);
  const oldOutput=await f.complete(old);assert.equal(oldOutput.value.kind,'fulfilled');
  assert.equal(f.provider.observations().filter(e=>e.kind==='request'&&e.payload.requestId==='v2').length,0);
  const scope={workspaceId:f.actor.workspaceId,runId:fresh.runId},actor={...f.actor,actorId:'reviewer',capabilities:['review']};
  await assert.rejects(f.host.review(actor,scope,{...reviewCommand(wait,'approve'),facts:{units:1}}),{code:'INVALID_COMMAND'});
  await assert.rejects(f.host.review(actor,{...scope,runId:require('node:crypto').randomUUID()},reviewCommand(wait,'approve')),{code:'NOT_FOUND'});
  await f.host.review(actor,scope,reviewCommand(wait,'approve'));assert.equal((await f.complete(fresh)).value.kind,'fulfilled');
  const automatic=await f.host.admit(f.actor,{...f.command('v2-auto-job','v2-auto'),units:1});assert.equal((await f.complete(automatic)).value.kind,'fulfilled');
  assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.waits WHERE run_id=$1',[automatic.runId])).rows[0].count,'0');
  const roots=(await f.pool.query("SELECT root FROM equipment.admissions WHERE request_id IN ('v1','v2') ORDER BY request_id")).rows.map(r=>r.root.value);assert.deepEqual(roots.map(r=>r.policyVersion),['policy-v1','policy-v2']);assert.deepEqual(roots.map(r=>r.units),[2,2]);
 }finally{await f.close();}
});

async function changedRecipeFixture(change) {
  const directory = await bundle();
  await edit(directory, 'scenarios.json', change);
  const cases = await validatedCases(directory);
  return { f: await runtimeFixture({}, directory), cases };
}
const approveCase = cases => cases.find(c => c.fixtureId === 'equipment-review-approve-v1');

test('T5-R01 a declared decline with confirmation expectations fails at the real business outcome', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const { f, cases } = await changedRecipeFixture(d => {
    const c = approveCase(d.cases); c.id = 'renamed-declared-decline'; c.inputs.decision.decision = 'decline';
  });
  try {
    const scenario = approveCase(cases);
    await assert.rejects(() => executeRecipe(f, scenario), error =>
      error instanceof assert.AssertionError && error.actual === 'declined' && error.expected === 'confirmed' && /business outcome/.test(error.message));
    assert.equal(f.provider.observations().length, 0);
    const result = (await f.pool.query('SELECT response FROM equipment.result_receipts')).rows[0].response;
    assert.equal(result.disposition, 'declined');
    assert.equal((await f.pool.query('SELECT confirmed_revision FROM equipment.requests')).rows[0].confirmed_revision, null);
    assert.equal((await f.pool.query('SELECT status FROM nodeflow_durable.workflow_runs')).rows[0].status, 'completed');
  } finally { await f.close(); }
});

test('T5-R01 a coherent declared decline executes with zero provider work regardless of case name', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const { f, cases } = await changedRecipeFixture(d => {
    const c = approveCase(d.cases); c.id = 'another-human-case-name'; c.inputs.decision.decision = 'decline';
    Object.assign(c.expected, { businessOutcome: 'declined', providerRequests: 0, providerEffects: 0, confirmedRevision: null, effectOrder: [] });
  });
  try {
    const result = await executeRecipe(f, approveCase(cases));
    assert.equal(result.businessOutcome, 'declined'); assert.equal(f.provider.observations().length, 0);
  } finally { await f.close(); }
});

test('T5-R01 declared viewer and foreign principals reach their distinct real refusal paths', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  for (const [principal, expected] of [['viewer', 'FORBIDDEN'], ['foreign', 'NOT_FOUND']]) {
    const { f, cases } = await changedRecipeFixture(d => {
      const c = d.cases.find(c => c.fixtureId === 'equipment-forbidden-v1'); c.inputs.principal = principal;
    });
    try {
      const result = await executeRecipe(f, cases.find(c => c.fixtureId === 'equipment-forbidden-v1'));
      assert.equal(result.principal, principal); assert.equal(result.code, expected);
    } finally { await f.close(); }
  }
});

test('T5-R01 additional malformed and authority controls remain separate from declared recipes', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f = await runtimeFixture();
  try {
    await f.seed('additional-controls'); const command = f.command('additional-job', 'additional-controls');
    for (const patch of [{ units: 0 }, { extra: true }, { sku: 'unknown' }, { zone: 'unknown' }]) {
      await assert.rejects(f.host.admit(f.actor, { ...command, ...patch }), { code: 'INVALID_COMMAND' });
    }
    await assert.rejects(f.host.admit({ ...f.actor, capabilities: [] }, command), { code: 'FORBIDDEN' });
    await assert.rejects(f.host.admit({ ...f.actor, workspaceId: 'foreign-control' }, command), { code: 'NOT_FOUND' });
    for (const table of ['equipment.admissions', 'nodeflow_durable.workflow_runs', 'nodeflow_durable.effect_order_positions']) {
      assert.equal((await f.pool.query('SELECT count(*) FROM ' + table)).rows[0].count, '0');
    }
    assert.equal(f.provider.observations().length, 0);
    assert.equal((await f.pool.query('SELECT revision FROM equipment.requests')).rows[0].revision, 1);
  } finally { await f.close(); }
});

test('T6 views use saved identity; commands commit native review and immutable host receipt together', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f = await runtimeFixture();
  try {
    await f.seed('t6-review'); const admitted = await f.host.admit(f.actor, { ...f.command('t6-review-job', 't6-review'), units: 3 });
    const wait = await reviewWait(f, admitted), target = { requestId: 't6-review', runId: admitted.runId };
    const reviewer = { ...f.actor, actorId: 'reviewer', capabilities: ['view', 'review'] };
    const view = await f.host.readView(reviewer, target);
    assert.equal(view.request.outcome, 'review'); assert.equal(view.execution.runId, admitted.runId);
    assert.equal(view.topology.status, 'matched'); assert.equal(view.projection.coverage, 'complete');
    const detail = await f.host.readNode(reviewer, target, 'review');
    assert.equal(detail.runId, admitted.runId); assert.equal(detail.readAt.length, 24);
    assert.equal(detail.steps[0].wait.generation, wait.generation);
    const command = { kind: 'review', commandKey: 't6-key', nodeId: wait.node_id, generation: wait.generation, expectedRevision: wait.revision, decision: 'decline' };
    const [a,b] = await Promise.all([f.host.command(reviewer, target, command), f.host.command(reviewer, target, command)]);
    assert.deepEqual(a,b); assert.equal(a.result.code, 'REVIEW_RECORDED');
    assert.deepEqual(await f.host.commandStatus(reviewer, target, command.commandKey), a);
    await assert.rejects(f.host.command(reviewer, target, { ...command, decision: 'approve' }), { code: 'INPUT_CONFLICT' });
    const output = await f.complete(admitted); assert.equal(output.value.kind, 'declined');
    assert.equal((await f.host.readView(reviewer, target)).request.outcome, 'declined');
    assert.equal(f.provider.observations().length, 0);
  } finally { await f.close(); }
});

test('T6 unauthorized, malformed and foreign targets create no host receipt', { skip: !process.env.FBP_POSTGRES_TEST_URL }, async () => {
  const f = await runtimeFixture();
  try {
    await f.seed('t6-refusal'); const admitted = await f.host.admit(f.actor,f.command('t6-refusal-job','t6-refusal'));
    const target = { requestId: 't6-refusal', runId: admitted.runId };
    const page = await f.host.readView(f.actor,target), command = { kind:'cancel',commandKey:'deny',lifecycleRevision:page.execution.lifecycleRevision };
    await assert.rejects(f.host.command({ ...f.actor, capabilities:['view'] },target,command),{code:'FORBIDDEN'});
    await assert.rejects(f.host.command(f.actor,target,{...command, actor:'spoof'}),{code:'INVALID_COMMAND'});
    await assert.rejects(f.host.readView({...f.actor,workspaceId:'foreign'},target),{code:'NOT_FOUND'});
    await assert.rejects(f.host.readView({...f.actor,actorId:'another-requester'},target),{code:'NOT_FOUND'});
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.command_receipts')).rows[0].count,'0');
    assert.equal(f.provider.observations().length,0);
  } finally { await f.close(); }
});

function commandFaultStore(host, intercept) {
  const original=host.store;
  host.store={...original,withDurableTransaction:(workspace,work)=>original.withDurableTransaction(workspace,tx=>work({...tx,query:async(sql,args)=>{const result=await tx.query(sql,args);await intercept(sql,args,tx);return result;}}))};
  return ()=>{host.store=original;};
}
test('T6 precommit review failure rolls native state back and preserves pending identity', {skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();let restore;
  try{
    await f.seed('t6-rollback');const admitted=await f.host.admit(f.actor,{...f.command('t6-rollback-job','t6-rollback'),units:3});
    const wait=await reviewWait(f,admitted),actor={...f.actor,capabilities:['view','review']},target={requestId:'t6-rollback',runId:admitted.runId};
    const command={kind:'review',commandKey:'rollback-review',nodeId:wait.node_id,generation:wait.generation,expectedRevision:1,decision:'approve'};
    restore=commandFaultStore(f.host,async sql=>{if(sql.startsWith('UPDATE equipment.command_receipts'))throw Error('BEFORE_COMMIT');});
    await assert.rejects(f.host.command(actor,target,command),/BEFORE_COMMIT/);restore();restore=null;
    assert.equal((await f.pool.query('SELECT state FROM nodeflow_durable.waits WHERE generation=$1',[wait.generation])).rows[0].state,'waiting');
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.signal_inbox')).rows[0].count,'0');
    assert.equal((await f.host.commandStatus(actor,target,command.commandKey)).state,'pending');
    const receipt=await f.host.command(actor,target,command);assert.equal(receipt.result.code,'REVIEW_RECORDED');
    assert.deepEqual(await f.host.command(actor,target,command),receipt);
    assert.equal((await f.host.command(actor,target,{...command,commandKey:'different-stale'})).result.code,'STALE_TARGET');
  }finally{restore?.();await f.close();}
});

test('T6 reconcile rollback and two active identical transactions preserve one accepted effect', {skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture({disconnectFirstEffect:true});let worker,restore,release=()=>{};
  try{
    await f.seed('t6-reconcile');const admitted=await f.host.admit(f.actor,f.command('t6-reconcile-job','t6-reconcile'));
    const scope={workspaceId:f.actor.workspaceId,runId:admitted.runId};worker=await f.host.start(scope);
    const operation=await f.until(async()=>(await f.pool.query("SELECT o.*,l.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) WHERE o.state='uncertain'")).rows[0]);await worker.stop();worker=null;
    const actor={...f.actor,capabilities:['view','operate']},target={requestId:'t6-reconcile',runId:admitted.runId};
    const command={kind:'reconcile',commandKey:'same-reconcile',stepId:operation.step_id,operationId:operation.operation_id,expectedRevision:operation.resolution_revision};
    restore=commandFaultStore(f.host,async sql=>{if(sql.startsWith('UPDATE equipment.command_receipts'))throw Error('BEFORE_COMMIT');});
    await assert.rejects(f.host.command(actor,target,command),/BEFORE_COMMIT/);restore();restore=null;
    assert.equal((await f.pool.query('SELECT state FROM nodeflow_durable.external_operations')).rows[0].state,'uncertain');
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.external_finalizations')).rows[0].count,'0');
    assert.equal((await f.pool.query("SELECT count(*) FROM nodeflow_durable.reconciliation_audit WHERE decision='SUCCEEDED'")).rows[0].count,'0');
    assert.equal((await f.host.commandStatus(actor,target,command.commandKey)).state,'pending');
    let lockedResolve;const locked=new Promise(resolve=>{lockedResolve=resolve;}),gate=new Promise(resolve=>{release=resolve;});let first=true;
    restore=commandFaultStore(f.host,async sql=>{if(sql.includes('equipment.command_receipts')&&sql.endsWith('FOR UPDATE')&&first){first=false;lockedResolve();await gate;}});
    const a=f.host.command(actor,target,command);await locked;
    const b=f.host.command(actor,target,command);
    const blocked=await f.until(async()=>(await f.pool.query("SELECT pid,wait_event_type FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND query LIKE '%equipment.command_receipts%FOR UPDATE' AND wait_event_type='Lock'")).rows[0]);
    assert.equal(blocked.wait_event_type,'Lock','second host transaction must actually be inside SQL waiting on the first receipt lock');
    release();const [one,two]=await Promise.all([a,b]);restore();restore=null;
    assert.deepEqual(one,two);assert.equal(one.result.code,'RECONCILED');
    assert.equal((await f.pool.query("SELECT count(*) FROM nodeflow_durable.reconciliation_audit WHERE decision='SUCCEEDED'")).rows[0].count,'1');
    const stale=await f.host.command(actor,target,{...command,commandKey:'stale-different'});assert.equal(stale.result.code,'STALE_TARGET');
    const output=await f.complete(admitted);await f.host.confirmResult(f.actor,scope,output.packetId);
    assert.equal((await f.host.readView(actor,target)).request.outcome,'confirmed');
    const lookup=await f.host.command(actor,target,{...command,kind:'lookup',commandKey:'terminal-lookup'});assert.equal(lookup.result.code,'EVIDENCE_OBSERVED');
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.observations')).rows[0].count,'1');
    await assert.rejects(f.host.commandStatus({...actor,capabilities:['view']},target,command.commandKey),{code:'FORBIDDEN'});
    assert.deepEqual(f.provider.observations().map(e=>e.kind),['request','effect']);
  }finally{release();restore?.();await worker?.stop();await f.close();}
});

test('T6 production browser: graph, keyboard, narrow layout, lost acknowledgment and authorization', {skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-browser');const admitted=await f.host.admit(f.actor,{...f.command('t6-browser-job','t6-browser'),units:3});
    const wait=await reviewWait(f,admitted);await require('./equipment-browser-checks.cjs').exerciseEquipmentBrowser(f,admitted,wait);
  }finally{await f.close();}
});

test('T6 more than one page never claims a complete run; selected-node reads are independent', {skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const directory=await bundle();
  await edit(directory,'graph.json',graph=>{
    const edge=graph.edges.find(e=>e.from.node==='routes'&&e.from.port==='automatic');const destination=edge.to;
    for(let i=0;i<105;i++){
      const id='page-chain-'+i;graph.nodes.push({id,component:'equipment.automatic-only@1',taskTimeoutMs:1000});
      graph.edges.push({from:{node:id,port:'out'},to:i===104?destination:{node:'page-chain-'+(i+1),port:'in'}});
    }
    edge.to={node:'page-chain-0',port:'in'};
    // Legal prototype-shaped node IDs must use the owned-layout fallback, never inherited object fields.
    graph.nodes.find(n=>n.id==='policy').id='toString';
    for(const wire of graph.edges){if(wire.from.node==='policy')wire.from.node='toString';if(wire.to.node==='policy')wire.to.node='toString';}
  });
  const f=await runtimeFixture({},directory,60000);
  try{
    await f.seed('t6-paged');const admitted=await f.host.admit(f.actor,f.command('t6-paged-job','t6-paged'));await f.complete(admitted);
    const target={requestId:'t6-paged',runId:admitted.runId},page=await f.host.readView(f.actor,target);
    assert.equal(page.steps.length,100);assert.equal(page.projection.coverage,'page');assert.equal(page.projection.totalSteps,null);assert(page.projection.nextCursor);
    const next=await f.host.readView(f.actor,target,{after:page.projection.nextCursor});assert.equal(next.projection.coverage,'page');assert.equal(next.projection.totalSteps,null);assert.equal(next.projection.nextCursor,null);
    assert.equal(new Set([...page.steps,...next.steps].map(s=>s.stepId)).size,page.steps.length+next.steps.length);
    const detail=await f.host.readNode(f.actor,target,'page-chain-104');assert.equal(detail.nodeId,'page-chain-104');assert.equal(detail.steps.length,1);assert.notEqual(detail.readVersion,page.execution.readVersion);assert.equal(detail.truncated,false);
    await assert.rejects(f.host.readView(f.actor,{...target,runId:require('node:crypto').randomUUID()},{after:page.projection.nextCursor}),{code:'NOT_FOUND'});
    await assert.rejects(f.host.readNode(f.actor,target,'unlisted-node'),{code:'NOT_FOUND'});
    if(process.env.FBP_NEXT_APP)await require('./equipment-browser-checks.cjs').exerciseEquipmentPagination(f,admitted);
  }finally{await f.close();}
});

for(const kind of ['page','node'])test('T6 actual '+kind+' projection stays on one snapshot across a committed domain/native writer',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();const original=f.pg.Client.prototype.query;let go=()=>{},writer;
  try{
    await f.seed('t6-snapshot');const admitted=await f.host.admit(f.actor,{...f.command('t6-snapshot-old','t6-snapshot'),units:3});
    const wait=await reviewWait(f,admitted),target={requestId:'t6-snapshot',runId:admitted.runId},actor={...f.actor,capabilities:['view','review']};
    const begin=new Promise(resolve=>{go=resolve;});
    // Created outside the read callback's async owner: this is an independent real writer.
    writer=(async()=>{await begin;await f.host.admit(f.actor,f.command('t6-snapshot-new','t6-snapshot',2));await f.host.command(actor,target,{kind:'review',commandKey:'snapshot-decline',nodeId:wait.node_id,generation:wait.generation,expectedRevision:1,decision:'decline'});await f.complete(admitted);})();
    let paused=false,readPid;const progressPids=[];
    f.pg.Client.prototype.query=function(...args){
      const sql=typeof args[0]==='string'?args[0]:args[0]?.text,result=original.apply(this,args);
      if(sql?.startsWith('SELECT run_id,workspace_id,job_id,revision_id,execution_digest'))progressPids.push(this.processID);
      if(sql==='SELECT transaction_timestamp() AS read_at'&&!paused){paused=true;readPid=this.processID;return Promise.resolve(result).then(async value=>{go();await writer;return value;});}
      return result;
    };
    const snapshot=kind==='page'?await f.host.readView(actor,target):await f.host.readNode(actor,target,'review');
    assert(progressPids.includes(readPid),'actual durable progress SQL must use the paused domain client');
    if(kind==='page'){assert.equal(snapshot.request.currentRevision,2);assert.equal(snapshot.execution.status,'queued');assert.equal(snapshot.request.outcome,'review');}
    else{assert.equal(snapshot.steps[0].wait.state,'waiting');assert.equal(snapshot.steps[0].wait.revision,1);}
    f.pg.Client.prototype.query=original;
    const fresh=await f.host.readView(actor,target);assert.equal(fresh.request.currentRevision,3);assert.equal(fresh.execution.status,'completed');assert.equal(fresh.request.outcome,'obsolete');
    const detail=await f.host.readNode(actor,target,'review');assert.equal(detail.steps[0].wait.state,'consumed');assert.equal(detail.steps[0].wait.revision,2);
  }finally{f.pg.Client.prototype.query=original;go();await writer?.catch(()=>{});await f.close();}
});

test('T6 installed declaration and CJS/ESM consumers enforce command targets and branded reads',{skip:!process.env.FBP_NEXT_APP},()=>{require('./equipment-types.cjs')();});

test('T6 actual client scheduler and retained-command memory stay bounded',{skip:!process.env.FBP_NEXT_APP},async()=>{await require('./equipment-client-checks.cjs')();});

test('T6 terminal command receipts retain immutable identity and outcome',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-immutable');const admitted=await f.host.admit(f.actor,f.command('t6-immutable-job','t6-immutable'));
    const target={requestId:'t6-immutable',runId:admitted.runId},actor={...f.actor,capabilities:['view','operate']},view=await f.host.readView(actor,target);
    const command={kind:'cancel',commandKey:'immutable-cancel',lifecycleRevision:view.execution.lifecycleRevision};const receipt=await f.host.command(actor,target,command);
    assert.equal((await f.host.readView(actor,target)).request.outcome,'stopped');
    for(const sql of ["UPDATE equipment.command_receipts SET result_json=jsonb_build_object('code','STALE_TARGET','referenceId',NULL)","UPDATE equipment.command_receipts SET actor_id='another'","DELETE FROM equipment.command_receipts"]){await assert.rejects(f.pool.query(sql),{code:'23514'});}
    assert.deepEqual(await f.host.commandStatus(actor,target,command.commandKey),receipt);
  }finally{await f.close();}
});

test('T6 unavailable old code retains the actual saved node implementation identity',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();let other;
  try{
    await f.seed('t6-old-source');const admitted=await f.host.admit(f.actor,f.command('t6-old-source-job','t6-old-source')),target={requestId:'t6-old-source',runId:admitted.runId};
    const before=await f.host.readNode(f.actor,target,'policy');assert.equal(before.source.status,'exact');
    const dir=await bundle();await edit(dir,'business-rules.json',d=>{d.policyId='policy-v2';d.parameters.automaticUnitsMax=1;});await edit(dir,'provider.json',d=>{d.policyVersion='policy-v2';});await edit(dir,'scenarios.json',d=>{d.cases=[d.cases[0]];d.cases[0].inputs.units=1;});
    const {openHost}=await load('host/index.mjs');other=await openHost({...f.config,bundle:dir});
    const view=await other.readView(f.actor,target);assert.equal(view.topology.status,'unavailable');assert.equal(view.topology.graph,null);assert.deepEqual(view.topology.nodes,[]);
    const missing=await other.readNode(f.actor,target,'policy');assert.equal(missing.source.status,'unavailable');assert.equal(missing.source.implementationDigest,before.source.implementationDigest);assert.equal(missing.source.referenceId,null);
    await f.pool.query('UPDATE equipment.admissions SET pin=$2 WHERE run_id=$1',[admitted.runId,JSON.stringify({...admitted.pin,executionDigest:'f'.repeat(64)})]);
    assert.equal((await other.readView(f.actor,target)).topology.status,'mismatch');
  }finally{await other?.close();await f.close();}
});

test('T6 saved definition rejects damaged metadata and existing recipes project their business result',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-definition');const admitted=await f.host.admit(f.actor,f.command('t6-definition-job','t6-definition'));
    const row=(await f.pool.query('SELECT * FROM equipment.admissions WHERE run_id=$1',[admitted.runId])).rows[0];
    const {savedDefinition}=await load('host/saved-definition.mjs');assert(savedDefinition(row));
    for(const change of [r=>delete r.source_manifest,r=>r.source_manifest.format='unknown',r=>r.source_manifest.version=2,r=>r.source_manifest.manifestDigest='0'.repeat(64),r=>r.bundle.manifest.registry.descriptorDigest='0'.repeat(64),r=>r.bundle.graph.nodes.reverse(),r=>r.semantic_digest='0'.repeat(64)]){
      const invalid=clone(row);change(invalid);assert.equal(savedDefinition(invalid),null);
    }
    await assert.rejects(f.pool.query("UPDATE equipment.admissions SET source_manifest='{}'"),{code:'23514'});
    const packet=await f.complete(admitted);const scope={workspaceId:f.actor.workspaceId,runId:admitted.runId};
    assert.equal((await f.host.readView(f.actor,{requestId:'t6-definition',runId:admitted.runId})).request.outcome,'awaiting-effect');
    await f.host.confirmResult(f.actor,scope,packet.packetId);assert.equal((await f.host.readView(f.actor,{requestId:'t6-definition',runId:admitted.runId})).request.outcome,'confirmed');
  }finally{await f.close();}
});

test('T6 installed CLI uses the same read and atomic-command host contracts',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-cli');const admitted=await f.host.admit(f.actor,f.command('t6-cli-job','t6-cli')),target={requestId:'t6-cli',runId:admitted.runId};
    const file=join(f.root,'cli-view.json');await fs.writeFile(file,JSON.stringify({...f.config,principal:{...f.actor,capabilities:['view','operate']}}));
    const cli=join(process.env.FBP_NEXT_APP,'node_modules/event-driven-design/examples/durable/equipment/cli/runtime.mjs');
    const invoke=(verb,value)=>{const result=spawnSync(process.execPath,[cli,verb,file,JSON.stringify(value)],{encoding:'utf8'});assert.equal(result.status,0,result.stderr+result.stdout);return JSON.parse(result.stdout).value;};
    for(const bad of [null,[],{target,unknown:true}]){const result=spawnSync(process.execPath,[cli,'view',file,JSON.stringify(bad)],{encoding:'utf8'});assert.equal(result.status,1);assert.equal(JSON.parse(result.stdout).code,'INVALID_COMMAND');}
    const missing=spawnSync(process.execPath,[cli,'view',join(f.root,'missing-config.json'),'{}'],{encoding:'utf8'});assert.equal(missing.status,1);assert.equal(JSON.parse(missing.stdout).code,'ENOENT');
    const view=invoke('view',{target});assert.equal(view.execution.runId,admitted.runId);assert.equal(view.request.outcome,'checking');
    assert.equal(invoke('node',{target,nodeId:'policy'}).nodeId,'policy');
    const command={kind:'cancel',commandKey:'cli-cancel',lifecycleRevision:view.execution.lifecycleRevision};const receipt=invoke('command',{target,command});assert.equal(receipt.result.code,'CANCEL_RECORDED');
    assert.deepEqual(invoke('status',{target,commandKey:command.commandKey}),receipt);assert.deepEqual(invoke('command',{target,command}),receipt);
    assert.equal(f.provider.observations().length,0);
  }finally{await f.close();}
});

test('T6 inconclusive evidence keeps the hold; cancellation is stopped with uncertainty visible',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();let worker,provider;let attempts=0,lookups=0;
  try{
    // Owned provider fault: lose the POST before applying it, then explicitly report absent evidence.
    const origin=new globalThis.URL(f.provider.origin);await f.provider.stop();f.provider.stop=async()=>{};
    provider=require('node:http').createServer(async(req,res)=>{
      if(req.headers.authorization!=='Bearer '+f.config.service.token){res.statusCode=403;res.end();return;}
      if(req.method==='POST'){attempts++;await fs.appendFile(join(f.root,'absent-provider.jsonl'),JSON.stringify({kind:'request',effect:false})+'\n');req.socket.destroy();return;}
      lookups++;res.writeHead(404,{'content-type':'application/json'});res.end(JSON.stringify({code:'ABSENT'}));
    });
    await new Promise((resolve,reject)=>{provider.once('error',reject);provider.listen(Number(origin.port),'127.0.0.1',resolve);});
    await f.seed('t6-absent');const admitted=await f.host.admit(f.actor,f.command('t6-absent-job','t6-absent')),scope={workspaceId:f.actor.workspaceId,runId:admitted.runId};
    worker=await f.host.start(scope);const op=await f.until(async()=>(await f.pool.query("SELECT o.*,l.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) WHERE o.state='uncertain'")).rows[0]);await worker.stop();worker=null;
    const actor={...f.actor,capabilities:['view','operate']},target={requestId:'t6-absent',runId:admitted.runId};
    const receipt=await f.host.command(actor,target,{kind:'reconcile',commandKey:'absence-check',stepId:op.step_id,operationId:op.operation_id,expectedRevision:op.resolution_revision});assert.equal(receipt.result.code,'INCONCLUSIVE');assert.equal(receipt.result.referenceId,null);
    const held=await f.host.readView(actor,target);assert.equal(held.request.outcome,'uncertain');assert.equal(held.order.state,'open');assert.equal(held.fulfillment.state,'uncertain');assert.equal(held.fulfillment.resolutionRevision,op.resolution_revision+1);assert.equal(attempts,1);assert.equal(lookups,1);
    await f.host.command(actor,target,{kind:'cancel',commandKey:'cancel-held',lifecycleRevision:held.execution.lifecycleRevision});
    const stopped=await f.host.readView(actor,target);assert.equal(stopped.request.outcome,'stopped');assert.equal(stopped.fulfillment.state,'uncertain');assert.equal(stopped.order.state,'open');assert.equal(stopped.order.reason,'possible-invocation');
    assert.deepEqual(stopped.steps.find(s=>s.nodeId==='dispatch').actions.map(a=>a.kind),['lookup']);assert.equal(attempts,1);
  }finally{await worker?.stop();if(provider)await new Promise(resolve=>provider.close(resolve));await f.close();}
});

test('T6 exact accepted SDK mismatch wins over later prefetched success evidence',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture({disconnectFirstEffect:true});let worker;
  try{
    await f.seed('t6-sdk-replay');const admitted=await f.host.admit(f.actor,f.command('t6-sdk-replay-job','t6-sdk-replay')),scope={workspaceId:f.actor.workspaceId,runId:admitted.runId};
    worker=await f.host.start(scope);const op=await f.until(async()=>(await f.pool.query("SELECT o.*,l.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) WHERE o.state='uncertain'")).rows[0]);await worker.stop();worker=null;
    const saved=await f.host.store.getReconciliationTarget(scope,op.step_id,op.operation_id),actor={...f.actor,capabilities:['view','operate']};
    // Deliberate authorized SDK outcome fixture. This checks receipt precedence, not provider classification.
    const native={actorId:actor.actorId,commandKey:'sdk-mismatch',stepId:op.step_id,operationId:op.operation_id,mode:'manual',expectedRevision:op.resolution_revision};
    const applied=await f.host.store.withDurableTransaction(actor.workspaceId,tx=>tx.reconcileExternalOperation(scope,f.host.current().profile,native,{kind:'mismatch',binding:saved.binding,evidenceRef:'sdk-owned-observation'},()=>true));assert.equal(applied.status,'applied');assert.equal(applied.receipt.status,'mismatch');
    const target={requestId:'t6-sdk-replay',runId:admitted.runId},receipt=await f.host.command(actor,target,{kind:'reconcile',commandKey:native.commandKey,stepId:op.step_id,operationId:op.operation_id,expectedRevision:op.resolution_revision});
    assert.equal(receipt.result.code,'MISMATCH');assert.equal(receipt.result.referenceId,applied.receipt.receipt.outcomeId);
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.reconciliation_audit')).rows[0].count,'1');
    const view=await f.host.readView(actor,target);assert.equal(view.request.outcome,'stopped');assert.equal(view.fulfillment.finalization,'mismatch');assert.equal(view.order.state,'released');
    assert.deepEqual(f.provider.observations().map(e=>e.kind),['request','effect']);
  }finally{await worker?.stop();await f.close();}
});

test('T6 malformed capability carriers cannot grant a native command',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-cap-shape');const admitted=await f.host.admit(f.actor,f.command('t6-cap-shape-job','t6-cap-shape')),target={requestId:'t6-cap-shape',runId:admitted.runId};
    const view=await f.host.readView(f.actor,target),command={kind:'cancel',commandKey:'invalid-capability',lifecycleRevision:view.execution.lifecycleRevision};
    for(const capabilities of ['operate-not-an-array',[{}],null])await assert.rejects(f.host.command({...f.actor,capabilities},target,command),{code:'NOT_FOUND'});
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.command_receipts')).rows[0].count,'0');assert.equal((await f.pool.query('SELECT status FROM nodeflow_durable.workflow_runs')).rows[0].status,'queued');
    await assert.rejects(f.host.readView(f.actor,target,null),{code:'INVALID_COMMAND'});
  }finally{await f.close();}
});

test('T6 two saved runs sharing an origin discard late detail after a run switch',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-switch-a');await f.seed('t6-switch-b');
    const a=await f.host.admit(f.actor,{...f.command('t6-switch-job-a','t6-switch-a'),units:3}),b=await f.host.admit(f.actor,{...f.command('t6-switch-job-b','t6-switch-b'),units:3});
    await reviewWait(f,a);await reviewWait(f,b);await require('./equipment-browser-checks.cjs').exerciseEquipmentRunSwitch(f,a,b);
  }finally{await f.close();}
});

test('T6 server session and input boundaries remain bounded and non-disclosing',{skip:!process.env.FBP_NEXT_APP},()=>{
  const result=spawnSync(process.execPath,['--conditions=react-server',resolve('test/next/equipment-server-checks.mjs')],{encoding:'utf8'});assert.equal(result.status,0,result.stdout+result.stderr);
});

test('T6 production operator looks up and reconciles exact evidence then cancels blocked newer work',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture({disconnectFirstEffect:true});let worker;
  try{
    await f.seed('t6-operator');const old=await f.host.admit(f.actor,f.command('t6-operator-old','t6-operator'));
    worker=await f.host.start({workspaceId:f.actor.workspaceId,runId:old.runId});await f.until(async()=>(await f.pool.query("SELECT 1 FROM nodeflow_durable.external_operations WHERE state='uncertain'")).rows[0]);await worker.stop();worker=null;
    const newer=await f.host.admit(f.actor,f.command('t6-operator-new','t6-operator',2));
    worker=await f.host.start({workspaceId:f.actor.workspaceId,runId:newer.runId});await f.until(async()=>(await f.pool.query("SELECT 1 FROM nodeflow_durable.steps WHERE run_id=$1 AND node_id='dispatch' AND status='ready'",[newer.runId])).rows[0]);await worker.stop();worker=null;
    await require('./equipment-browser-checks.cjs').exerciseEquipmentOperator(f,old,newer);
  }finally{await worker?.stop();await f.close();}
});

test('T6 invalid target/status identities refuse before reservation and evidence failure stays pending',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture({disconnectFirstEffect:true});let worker,original;
  try{
    await f.seed('t6-command-guards');const a=await f.host.admit(f.actor,{...f.command('t6-guard-review','t6-command-guards'),units:3});const wait=await reviewWait(f,a),actor={...f.actor,capabilities:['view','review','operate']},target={requestId:'t6-command-guards',runId:a.runId};
    await assert.rejects(f.host.readView(actor,{...target,extra:true}),{code:'NOT_FOUND'});await assert.rejects(f.host.readNode(actor,target,'../node'),{code:'NOT_FOUND'});
    for(const key of ['../key','missing'])await assert.rejects(f.host.commandStatus(actor,target,key),{code:key==='missing'?'NOT_FOUND':'INVALID_COMMAND'});
    await assert.rejects(f.host.command(actor,target,{kind:'review',commandKey:'wrong-wait',nodeId:'unlisted',generation:wait.generation,expectedRevision:1,decision:'decline'}),{code:'NOT_FOUND'});
    await assert.rejects(f.host.command(actor,target,{kind:'lookup',commandKey:'wrong-operation',stepId:require('node:crypto').randomUUID(),operationId:require('node:crypto').randomUUID(),expectedRevision:1}),{code:'NOT_FOUND'});
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.command_receipts')).rows[0].count,'0');
    const receipt=await f.host.command(actor,target,{kind:'review',commandKey:'guard-decline',nodeId:wait.node_id,generation:wait.generation,expectedRevision:1,decision:'decline'});
    assert.equal(receipt.result.code,'REVIEW_RECORDED');await assert.rejects(f.host.commandStatus({...actor,actorId:'other'},target,'guard-decline'),{code:'NOT_FOUND'});await f.complete(a);
    await f.seed('t6-evidence-down');const uncertain=await f.host.admit(f.actor,f.command('t6-evidence-down-job','t6-evidence-down'));worker=await f.host.start({workspaceId:actor.workspaceId,runId:uncertain.runId});
    const op=await f.until(async()=>(await f.pool.query("SELECT o.*,l.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) WHERE o.state='uncertain'")).rows[0]);await worker.stop();worker=null;
    const t={requestId:'t6-evidence-down',runId:uncertain.runId},command={kind:'lookup',commandKey:'retry-lookup',stepId:op.step_id,operationId:op.operation_id,expectedRevision:op.resolution_revision};
    original=f.host.resolveSaved;f.host.resolveSaved=async scope=>({...await original(scope),readEvidence:async()=>{throw Error('DEPENDENCY_DOWN');}});
    await assert.rejects(f.host.command(actor,t,command),{code:'UNAVAILABLE'});assert.equal((await f.host.commandStatus(actor,t,command.commandKey)).state,'pending');assert.equal((await f.pool.query('SELECT count(*) FROM equipment.observations')).rows[0].count,'0');
    f.host.resolveSaved=original;original=null;assert.equal((await f.host.command(actor,t,command)).result.code,'EVIDENCE_OBSERVED');assert.deepEqual(f.provider.observations().map(e=>e.kind),['request','effect']);
  }finally{if(original)f.host.resolveSaved=original;await worker?.stop();await f.close();}
});

test('T6 browser transport failures retain exact command bytes across reload and replay safely',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();try{await f.seed('t6-client-faults');const a=await f.host.admit(f.actor,{...f.command('t6-client-faults-job','t6-client-faults'),units:3});await reviewWait(f,a);await require('./equipment-browser-checks.cjs').exerciseEquipmentClientFaults(f,a);}finally{await f.close();}
});

test('T6 explicit browser admission stays queued until owned workers run and confirmation is exact',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();try{await f.seed('t6-form');await require('./equipment-browser-checks.cjs').exerciseEquipmentAdmission(f);}finally{await f.close();}
});

test('T6 two actual reconcile POSTs serialize and recover a committed but dropped reply',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture({disconnectFirstEffect:true});let worker;
  try{
    await f.seed('t6-http-reconcile');const a=await f.host.admit(f.actor,f.command('t6-http-reconcile-job','t6-http-reconcile'));worker=await f.host.start({workspaceId:f.actor.workspaceId,runId:a.runId});const op=await f.until(async()=>(await f.pool.query("SELECT o.*,l.step_id FROM nodeflow_durable.external_operations o JOIN nodeflow_durable.external_step_operations l USING(operation_id) WHERE state='uncertain'")).rows[0]);await worker.stop();worker=null;
    await require('./equipment-http-checks.cjs')(f,a,op);const output=await f.complete(a);assert.equal((await f.host.confirmResult(f.actor,{workspaceId:f.actor.workspaceId,runId:a.runId},output.packetId)).disposition,'confirmed');
  }finally{await worker?.stop();await f.close();}
});

test('T6 bounded diagnostics refuse damaged attribution and truncate oversized retained input',{skip:!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    await f.seed('t6-diagnostic-bounds');const a=await f.host.admit(f.actor,{...f.command('t6-diagnostic-bounds-job','t6-diagnostic-bounds'),units:3}),target={requestId:'t6-diagnostic-bounds',runId:a.runId},actor={...f.actor,capabilities:['view','payload']};
    await reviewWait(f,a);if(process.env.FBP_NEXT_EVIDENCE)await fs.writeFile(join(process.env.FBP_NEXT_EVIDENCE,'hook-view.json'),JSON.stringify(await f.host.readView(actor,target)));const row=(await f.pool.query('SELECT p.packet_id,p.envelope FROM nodeflow_durable.steps s JOIN nodeflow_durable.step_packets p ON(p.run_id,p.packet_id)=(s.run_id,s.input_packet_id) WHERE s.run_id=$1',[a.runId])).rows[0],packet=JSON.parse(row.envelope);packet.value={diagnostic:'x'.repeat(17000)};
    // Explicit admin fault fixture, not an input obtainable through supported admission.
    await f.pool.query('UPDATE nodeflow_durable.step_packets SET envelope=$2 WHERE packet_id=$1',[row.packet_id,JSON.stringify(packet)]);
    const detail=await f.host.readNode(actor,target,'fork');if(process.env.FBP_NEXT_EVIDENCE)await fs.writeFile(join(process.env.FBP_NEXT_EVIDENCE,'hook-node.json'),JSON.stringify(detail));assert.deepEqual(detail.evidence,[{kind:'input',status:'oversize',value:null}]);assert.equal(JSON.stringify(detail).includes('x'.repeat(100)),false);
    await f.pool.query("ALTER TABLE equipment.admissions DISABLE TRIGGER USER; UPDATE equipment.admissions SET source_manifest='{}',pin=pin-'effectDigest'; ALTER TABLE equipment.admissions ENABLE TRIGGER USER");
    const damaged=await f.host.readView(actor,target);assert.equal(damaged.topology.status,'mismatch');assert.equal(damaged.topology.graph,null);
    await assert.rejects(f.host.readNode(actor,target,'fork'),{code:'VERSION_UNAVAILABLE'});assert.equal(f.provider.observations().length,0);
  }finally{await f.close();}
});

test('T6 finalization projection preserves mismatch, routing, obsolete and result-only fallback facts',async()=>{
  const {fulfillment,outcome}=await load('host/view-facts.mjs');
  const operation={operation_id:'op',resolution_revision:2,state:'succeeded',output_packet_id:'packet',outcome_id:'outcome',step_status:'routing'};
  const cases=[
    [{operation,receipt:null},{operationId:'op',resolutionRevision:2,state:'succeeded',finalization:'pending-routing',resultPacketId:'packet',confirmation:'pending'}],
    [{operation:{...operation,step_status:'completed'},receipt:{disposition:'obsolete'}},{operationId:'op',resolutionRevision:2,state:'succeeded',finalization:'committed',resultPacketId:'packet',confirmation:'obsolete'}],
    [{operation:{...operation,state:'mismatch',final_disposition:'mismatch',output_packet_id:null},receipt:null},{operationId:'op',resolutionRevision:2,state:'mismatch',finalization:'mismatch',resultPacketId:null,confirmation:'ineligible'}],
  ];for(const [facts,expected]of cases)assert.deepEqual(fulfillment(facts),expected);
  assert.deepEqual(outcome({current_revision:2,revision:2},{status:'queued'},{output:{value:{kind:'fulfilled'}}}),{outcome:'awaiting-effect',reason:null});
});

test('T6 automatic installed React proof fences lifecycle and command races',{skip:!process.env.FBP_NEXT_APP||!process.env.FBP_POSTGRES_TEST_URL},async()=>{
  const f=await runtimeFixture();
  try{
    const runs=[];
    for(const name of ['a','c']){
      const request='t6-automatic-hook-'+name;await f.seed(request);
      const a=await f.host.admit(f.actor,{...f.command('hook-'+name,request),units:3});await reviewWait(f,a);runs.push({requestId:request,runId:a.runId});
    }
    const actor={...f.actor,capabilities:['view','operate','review','payload']};
    const {prepareHook,runHook}=require('./equipment-coverage/prepare.cjs');
    const root=prepareHook(process.env.FBP_NEXT_APP,process.env.FBP_NEXT_EVIDENCE,{view:await f.host.readView(actor,runs[0]),node:await f.host.readNode(actor,runs[0],'fork'),'next-view':await f.host.readView(actor,runs[1])});
    runHook(root);assert.equal(f.provider.observations().length,0);
  }finally{await f.close();}
});
