import { setTimeout } from 'node:timers';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after,before,test } from 'node:test';
import pg from 'pg';
import { openPostgresStore } from '../dist/postgres/index.js';
import { waitingCase } from './fixtures/routed-case.mjs';
import { sha } from './fixtures/external-profile.mjs';
import { barrier,waitForBlock } from './fixtures/contention.mjs';

const adminUrl=process.env.FBP_POSTGRES_TEST_URL;assert(adminUrl);
const admin=new pg.Pool({connectionString:adminUrl}),database='fbp_t3_commands_'+randomUUID().replaceAll('-','');
const url=new globalThis.URL(adminUrl);url.pathname='/'+database;
let store,observer;
before(async()=>{await admin.query('CREATE DATABASE '+database);observer=new pg.Pool({connectionString:url.href});store=openPostgresStore(url.href);await store.migrate();await observer.query('CREATE TABLE native_host_receipts(id text PRIMARY KEY,state text NOT NULL)');});
after(async()=>{await store?.close();await observer?.end();try{if(observer)await admin.query('DROP DATABASE '+database);}finally{await admin.end();}});
const identity=c=>({kind:'signal',actorId:c.command.actorId,commandKey:c.command.commandKey,targetId:c.command.generation,fingerprint:sha(c.command)});

test('T3 caller-owned signal and host receipt commit or roll back together and replay exact outcome',async()=>{
  const c=await waitingCase(store,'T3-command-atomic');
  await assert.rejects(store.withDurableTransaction('workspace',async tx=>{
    const result=await tx.submitSignal(c.scope,c.profile,c.command,()=>true);assert.equal(result.status,'applied');
    await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',['atomic','accepted']);throw Error('host tail failed');
  }),/host tail failed/);
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.signal_inbox WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM native_host_receipts')).rows[0].n,0);
  const first=await store.withDurableTransaction('workspace',async tx=>{
    const result=await tx.submitSignal(c.scope,c.profile,c.command,()=>true);
    await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',['atomic','accepted']);return result;
  });
  assert.equal(first.status,'applied');assert.equal(first.receipt.state,'consumed');
  const saved=await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true));
  assert.deepEqual(saved,{state:'recorded',result:first.receipt});
  const repeated=await store.withDurableTransaction('workspace',tx=>tx.submitSignal(c.scope,c.profile,c.command,()=>true));assert.deepEqual(repeated,first);
  const conflicting=await store.withDurableTransaction('workspace',tx=>tx.submitSignal(c.scope,c.profile,{...c.command,payload:{...c.command.payload,revision:3}},()=>true));
  assert.deepEqual(conflicting,{status:'refused',code:'INPUT_CONFLICT'});
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>false)),{code:'RUN_NOT_FOUND'});
});

test('T3 immediate and sequential second native commands poison the callback even after catch',async()=>{
  for(const mode of ['immediate','sequential','after-stage']){
    const c=await waitingCase(store,'T3-mode-'+mode);
    await assert.rejects(store.withDurableTransaction('workspace',async tx=>{
      if(mode==='after-stage'){
        await tx.stageRouted(c.input,c.profile);
        await assert.rejects(async()=>tx.submitSignal(c.scope,c.profile,c.command,()=>true),{code:'TRANSACTION_COMMAND_CONFLICT'});
      }else if(mode==='immediate'){
        const results=await Promise.allSettled([tx.submitSignal(c.scope,c.profile,c.command,()=>true),tx.submitSignal(c.scope,c.profile,c.command,()=>true)]);
        assert.equal(results[1].status,'rejected');assert.equal(results[1].reason.code,'TRANSACTION_COMMAND_CONFLICT');
      }else{
        await tx.submitSignal(c.scope,c.profile,c.command,()=>true);
        await assert.rejects(async()=>tx.submitSignal(c.scope,c.profile,c.command,()=>true),{code:'TRANSACTION_COMMAND_CONFLICT'});
      }
      await assert.rejects(async()=>tx.query('SELECT 1'),{code:'TRANSACTION_ABORTED'});
    }),{code:'TRANSACTION_ABORTED'});
    assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
  }
});

test('T3 a paused private command excludes query outcome-read and stage before second SQL', {timeout:20000},async()=>{
  await observer.query(`CREATE FUNCTION command_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.command_key LIKE 'T3-overlap-%' THEN PERFORM pg_advisory_xact_lock(761235,100); END IF; RETURN NEW; END $$;
    CREATE TRIGGER command_pause BEFORE INSERT ON nodeflow_durable.signal_inbox FOR EACH ROW EXECUTE FUNCTION command_pause()`);
  for(const mode of ['query','read','stage']){
    const c=await waitingCase(store,'T3-overlap-'+mode),holder=await observer.connect(),attempt=barrier(),attempted=barrier();let pending;
    await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,100)');const holderPid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    try{
      pending=store.withDurableTransaction('workspace',async tx=>{
        await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',[mode,'tentative']);
        const first=tx.submitSignal(c.scope,c.profile,c.command,()=>true);void first.catch(()=>{});
        await attempt.promise;
        const second=()=>mode==='query'?tx.query('SELECT 1'):mode==='read'?tx.readCommandOutcome(c.scope,identity(c),()=>true):tx.stageRouted(c.input,c.profile);
        await assert.rejects(async()=>second(),{code:'TRANSACTION_COMMAND_CONFLICT'});attempted.release();await first;
      });
      void pending.catch(()=>{});
      const pid=await waitForBlock(observer,holderPid);
      assert.match((await observer.query('SELECT query FROM pg_stat_activity WHERE pid=$1',[pid])).rows[0].query,/INSERT INTO nodeflow_durable.signal_inbox/);
      attempt.release();await attempted.promise;
    }finally{attempt.release();await holder.query('ROLLBACK');holder.release();}
    await assert.rejects(pending,{code:'TRANSACTION_ABORTED'});
    assert.equal((await observer.query('SELECT count(*)::int AS n FROM native_host_receipts WHERE id=$1',[mode])).rows[0].n,0);
    assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
  }
});

test('T3 cancellation commands retain exact outcomes and conflicting keys cannot borrow them',async()=>{
  const c=await waitingCase(store,'T3-cancel-command');
  const progress=await store.queryRun(c.scope,{actorId:'operator'},()=>true);
  const command={actorId:'operator',commandKey:'cancel-key',expectedRevision:progress.lifecycleRevision};
  const first=await store.withDurableTransaction('workspace',tx=>tx.cancelRunCommand(c.scope,command,()=>true));assert.deepEqual(first,{status:'applied',receipt:{status:'cancelled'}});
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.cancelRunCommand(c.scope,command,()=>true)),first);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.cancelRunCommand(c.scope,{...command,expectedRevision:'0'.repeat(64)},()=>true)),{status:'refused',code:'INPUT_CONFLICT'});
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,{kind:'cancel',targetId:c.scope.runId,actorId:command.actorId,commandKey:command.commandKey,fingerprint:sha(command)},()=>true)),{state:'recorded',result:{status:'cancelled'}});
  await assert.rejects(observer.query('DELETE FROM nodeflow_durable.cancellation_receipts WHERE run_id=$1',[c.scope.runId]),{code:'23514'});
});

test('T3 a returned late signal refusal rolls native writes back while the host refusal commits', {timeout:15000},async()=>{
  const c=await waitingCase(store,'T3-late-signal',{timeoutMs:1000}),holder=await observer.connect();
  await observer.query(`CREATE FUNCTION late_command_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.command_key='T3-late-signal' THEN PERFORM pg_advisory_xact_lock(761235,101); END IF; RETURN NEW; END $$;
    CREATE TRIGGER late_command_pause AFTER INSERT ON nodeflow_durable.signal_inbox FOR EACH ROW EXECUTE FUNCTION late_command_pause()`);
  await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,101)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending=store.withDurableTransaction('workspace',async tx=>{
    const result=await tx.submitSignal(c.scope,c.profile,c.command,()=>true);assert.deepEqual(result,{status:'refused',code:'SIGNAL_CONFLICT'});
    await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',['late-signal','refused']);return result;
  });void pending.catch(()=>{});
  try{
    await waitForBlock(observer,pid);
    for(let n=0;n<400;n++){
      if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;
      await new Promise(resolve=>setTimeout(resolve,5));
    }
    assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
  }finally{await holder.query('ROLLBACK');holder.release();}
  await pending;
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
  assert.equal((await observer.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].status,'queued');
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.signal_inbox WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.steps WHERE run_id=$1 AND execution_class=\'external\'',[c.scope.runId])).rows[0].n,0);
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[c.scope.runId])).rows[0].state,'open');
  assert.equal((await observer.query('SELECT state FROM native_host_receipts WHERE id=$1',['late-signal'])).rows[0].state,'refused');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'absent'});
});

test('T3 authorization cannot mutate the retained signal decision after its fingerprint was computed',async()=>{
  const c=await waitingCase(store,'T3-authorization-mutation');
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.submitSignal(c.scope,c.profile,c.command,(_scope,command)=>{
    command.payload.revision=99;return true;
  })),TypeError);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.signal_inbox WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
});

test('T3 SQL failures abort the native and host transaction even if caught, while logical refusals can commit',async()=>{
  const c=await waitingCase(store,'T3-sql-error');
  await observer.query(`CREATE FUNCTION command_sql_error() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.command_key='T3-sql-error' THEN RAISE EXCEPTION 'injected database error' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
    CREATE TRIGGER command_sql_error AFTER INSERT ON nodeflow_durable.signal_inbox FOR EACH ROW EXECUTE FUNCTION command_sql_error()`);
  await assert.rejects(store.withDurableTransaction('workspace',async tx=>{
    await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',['sql-error','pending']);
    await assert.rejects(tx.submitSignal(c.scope,c.profile,c.command,()=>true),{code:'23514'});
    await assert.rejects(tx.query('UPDATE native_host_receipts SET state=$1 WHERE id=$2',['accepted','sql-error']),{code:'TRANSACTION_ABORTED'});
  }),{code:'TRANSACTION_ABORTED'});
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM native_host_receipts WHERE id=$1',['sql-error'])).rows[0].n,0);
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.signal_inbox WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  const ordinary=await waitingCase(store,'T3-logical-refusal');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.submitSignal(ordinary.scope,ordinary.profile,ordinary.command,()=>false)),{status:'refused',code:'SIGNAL_FORBIDDEN'});
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.submitSignal(ordinary.scope,{...ordinary.profile},ordinary.command,()=>true)),{status:'refused',code:'VERSION_UNAVAILABLE'});
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.submitSignal(ordinary.scope,ordinary.profile,{...ordinary.command,unexpected:true},()=>true)),{code:'SIGNAL_CONFLICT'});
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(ordinary.scope,identity(ordinary),()=>true)),{state:'absent'});
  const cancelled=await store.queryRun(ordinary.scope,{actorId:'operator'},()=>true);
  const bad={actorId:'operator',commandKey:'not-current',expectedRevision:'0'.repeat(64)};
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.cancelRunCommand(ordinary.scope,bad,()=>true)),{status:'refused',code:'PROGRESS_CONFLICT'});
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.cancelRunCommand(ordinary.scope,{...bad,expectedRevision:'invalid'},()=>true)),{code:'INVALID_ARGUMENT'});
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.cancelRunCommand(ordinary.scope,{...bad,expectedRevision:cancelled.lifecycleRevision},()=>false)),{code:'RUN_NOT_FOUND'});
});

test('T3 native mode prevents foreign reads and overlapping awaited host SQL after the command',async()=>{
  for(const mode of ['foreign','overlap']){
    const c=await waitingCase(store,'T3-read-mode-'+mode);
    await assert.rejects(store.withDurableTransaction('workspace',async tx=>{
      await tx.submitSignal(c.scope,c.profile,c.command,()=>true);
      if(mode==='foreign')await assert.rejects(tx.readCommandOutcome({...c.scope,runId:randomUUID()},identity(c),()=>true),{code:'TRANSACTION_COMMAND_CONFLICT'});
      else{
        const result=await Promise.allSettled([tx.query('SELECT 1'),tx.query('SELECT 2')]);assert.equal(result[1].reason.code,'TRANSACTION_COMMAND_CONFLICT');
      }
      await assert.rejects(tx.readCommandOutcome(c.scope,identity(c),()=>true),{code:'TRANSACTION_ABORTED'});
    }),{code:'TRANSACTION_ABORTED'});
  }
  const c=await waitingCase(store,'T3-outcome-negative');
  await store.withDurableTransaction('workspace',tx=>tx.submitSignal(c.scope,c.profile,c.command,()=>true));
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,{...identity(c),fingerprint:'0'.repeat(64)},()=>true)),{code:'INPUT_CONFLICT'});
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,{...identity(c),fingerprint:'bad'},()=>true)),{code:'INVALID_ARGUMENT'});
  for (const change of [{ targetId: [c.command.generation] }, { fingerprint: [identity(c).fingerprint] }]) {
    await assert.rejects(store.withDurableTransaction('workspace', tx => tx.readCommandOutcome(c.scope, { ...identity(c), ...change }, () => assert.fail('Malformed identity must not authorize'))), { code: 'INVALID_ARGUMENT' });
  }
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome({...c.scope,workspaceId:'foreign'},identity(c),()=>true)),{code:'INVALID_WORKSPACE'});
  await assert.rejects(store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome({...c.scope,runId:'bad'},identity(c),()=>true)),{code:'INVALID_STEP_SCOPE'});
});

test('T3 a late cancellation refusal rolls back lifecycle order and native receipt writes',{timeout:15000},async()=>{
  for(const mode of ['core','receipt']){
    const c=await waitingCase(store,'T3-late-cancel-'+mode,{timeoutMs:1000}),progress=await store.queryRun(c.scope,{actorId:'operator'},()=>true);
    if(mode==='core')await observer.query(`CREATE FUNCTION cancel_core_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.status='cancelled' AND NEW.job_id='T3-late-cancel-core' THEN PERFORM pg_advisory_xact_lock(761235,106); END IF; RETURN NEW; END $$;
      CREATE TRIGGER cancel_core_pause AFTER UPDATE ON nodeflow_durable.workflow_runs FOR EACH ROW EXECUTE FUNCTION cancel_core_pause()`);
    else await observer.query(`CREATE FUNCTION cancel_receipt_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF NEW.command_key='late-cancel' THEN PERFORM pg_advisory_xact_lock(761235,106); END IF; RETURN NEW; END $$;
      CREATE TRIGGER cancel_receipt_pause AFTER INSERT ON nodeflow_durable.cancellation_receipts FOR EACH ROW EXECUTE FUNCTION cancel_receipt_pause()`);
    const holder=await observer.connect();await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,106)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
    const pending=store.withDurableTransaction('workspace',async tx=>{
      const result=await tx.cancelRunCommand(c.scope,{actorId:'operator',commandKey:'late-cancel',expectedRevision:progress.lifecycleRevision},()=>true);
      assert.deepEqual(result,{status:'refused',code:'PROGRESS_CONFLICT'});await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',['late-cancel-'+mode,'refused']);
    });void pending.catch(()=>{});
    try{
      await waitForBlock(observer,pid);
      for(let n=0;n<400;n++){if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;await new Promise(resolve=>setTimeout(resolve,5));}
      assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
    }finally{await holder.query('ROLLBACK');holder.release();}
    await pending;
    assert.equal((await observer.query('SELECT status FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].status,'queued');
    assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
    assert.equal((await observer.query('SELECT state FROM nodeflow_durable.effect_order_positions WHERE run_id=$1',[c.scope.runId])).rows[0].state,'open');
    assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.cancellation_receipts WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  }
});

test('T3 late refusal after retaining a signal outcome removes that outcome and all tentative native work',{timeout:15000},async()=>{
  const c=await waitingCase(store,'T3-late-signal-outcome',{timeoutMs:1000}),holder=await observer.connect();
  await observer.query(`CREATE FUNCTION signal_outcome_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF NEW.command_key='T3-late-signal-outcome' AND NEW.command_result_json IS NOT NULL AND OLD.command_result_json IS NULL
    THEN PERFORM pg_advisory_xact_lock(761235,107); END IF; RETURN NEW; END $$;
    CREATE TRIGGER signal_outcome_pause AFTER UPDATE ON nodeflow_durable.signal_inbox FOR EACH ROW EXECUTE FUNCTION signal_outcome_pause()`);
  await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,107)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending=store.withDurableTransaction('workspace',async tx=>{
    assert.deepEqual(await tx.submitSignal(c.scope,c.profile,c.command,()=>true),{status:'refused',code:'SIGNAL_CONFLICT'});
    await tx.query('INSERT INTO native_host_receipts VALUES($1,$2)',['late-signal-outcome','refused']);
  });void pending.catch(()=>{});
  try{
    await waitForBlock(observer,pid);
    for(let n=0;n<400;n++){if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;await new Promise(resolve=>setTimeout(resolve,5));}
    assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
  }finally{await holder.query('ROLLBACK');holder.release();}
  await pending;assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
  assert.equal((await observer.query('SELECT count(*)::int AS n FROM nodeflow_durable.signal_inbox WHERE run_id=$1',[c.scope.runId])).rows[0].n,0);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'absent'});
});

test('T3 pool-owned v2 signal shares the exact native outcome while old v1 records retain legacy semantics',async()=>{
  const c=await waitingCase(store,'T3-pool-signal'),receipt=await store.submitSignal(c.scope,c.profile,c.command,()=>true);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'recorded',result:receipt});
  await assert.rejects(store.submitSignal(c.scope,c.profile,{...c.command,payload:{...c.command.payload,revision:99}},()=>true),{code:'INPUT_CONFLICT'});
  const {waitProfile}=await import('./fixtures/wait-profile.mjs'),{packet}=await import('event-driven-design');
  const profile=waitProfile(),jobId='T3-old-signal',{runId}=await store.withDurableTransaction('workspace',tx=>tx.stage({jobId,revisionId:'legacy',profilePin:profile.pin,inputs:{request:[packet(7,{jobId})]}}));
  const scope={workspaceId:'workspace',runId};await store.initializeSteps(scope,profile);const [claim]=await store.claimSteps(scope,profile,{workerId:'legacy',leaseMs:60000,limit:1});await store.registerWait(scope,profile,claim);
  const command={generation:claim.stepId,nodeId:'review',signalName:'approved',expectedRevision:1,actorId:'operator',commandKey:'old-command',payload:{approved:true}};
  await store.submitSignal(scope,profile,command,()=>true);
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(scope,{kind:'signal',actorId:'operator',commandKey:command.commandKey,targetId:claim.stepId,fingerprint:sha(command)},()=>true)),{state:'absent'});
});


test('T3 signal deadline after completion checking rolls tentative routing back',{timeout:15000},async()=>{
  const c=await waitingCase(store,'T3-signal-final-budget',{timeoutMs:1000}),holder=await observer.connect();
  await observer.query(`CREATE FUNCTION final_signal_pause() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF EXISTS(SELECT 1 FROM nodeflow_durable.signal_inbox WHERE command_key='T3-signal-final-budget')
    THEN PERFORM pg_advisory_xact_lock(761235,105); END IF; RETURN NULL; END $$;
    CREATE TRIGGER final_signal_pause AFTER UPDATE ON nodeflow_durable.workflow_runs FOR EACH STATEMENT EXECUTE FUNCTION final_signal_pause()`);
  await holder.query('BEGIN');await holder.query('SELECT pg_advisory_xact_lock(761235,105)');const pid=(await holder.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
  const pending=store.withDurableTransaction('workspace',tx=>tx.submitSignal(c.scope,c.profile,c.command,()=>true));void pending.catch(()=>{});
  try{
    const waiting=await waitForBlock(observer,pid);assert.match((await observer.query('SELECT query FROM pg_stat_activity WHERE pid=$1',[waiting])).rows[0].query,/SET terminal_at/);
    for(let n=0;n<400;n++){if((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due)break;await new Promise(resolve=>setTimeout(resolve,5));}
    assert.equal((await observer.query('SELECT deadline_at<=clock_timestamp() AS due FROM nodeflow_durable.workflow_runs WHERE run_id=$1',[c.scope.runId])).rows[0].due,true);
  }finally{await holder.query('ROLLBACK');holder.release();}
  assert.deepEqual(await pending,{status:'refused',code:'SIGNAL_CONFLICT'});
  assert.equal((await observer.query('SELECT state FROM nodeflow_durable.waits WHERE run_id=$1',[c.scope.runId])).rows[0].state,'waiting');
  assert.deepEqual(await store.withDurableTransaction('workspace',tx=>tx.readCommandOutcome(c.scope,identity(c),()=>true)),{state:'absent'});
});

// T3-R02: caller objects remain mutable; authorization and lookup must own one snapshot.
test('T3-R02 accepted outcome reads retain identity across deferred authorization', async () => {
  const c = await waitingCase(store, 'T3-R02-outcome-identity');
  const progress = await store.queryRun(c.scope, { actorId: 'owner' }, () => true);
  const command = { actorId: 'owner', commandKey: 'owned-outcome', expectedRevision: progress.lifecycleRevision };
  const accepted = await store.withDurableTransaction('workspace', tx => tx.cancelRunCommand(c.scope, command, () => true));
  const original = { kind: 'cancel', actorId: 'owner', commandKey: command.commandKey, targetId: c.scope.runId, fingerprint: sha(command) };
  const cases = [
    { name: 'replacement actor receipt', input: { ...original, actorId: 'reader', commandKey: 'missing', fingerprint: '0'.repeat(64) }, change: original, expected: { state: 'absent' } },
    ...Object.entries({ actorId: 'other', commandKey: 'other-key', targetId: randomUUID(), fingerprint: '0'.repeat(64), kind: 'signal' })
      .map(([field, value]) => ({ name: field, input: { ...original }, change: { [field]: value }, expected: { state: 'recorded', result: accepted.receipt } })),
  ];
  const observations = [];
  for (const item of cases) {
    const entered = barrier(), released = barrier(), mutable = item.input;
    const expectedActor = mutable.actorId;
    let actor;
    const pending = store.withDurableTransaction('workspace', tx => tx.readCommandOutcome(c.scope, mutable, async (_scope, candidate) => {
      actor = candidate;
      entered.release();
      await released.promise;
      return candidate === expectedActor;
    })).then(value => value, error => ({ error: error.code }));
    await entered.promise;
    Object.assign(mutable, item.change);
    released.release();
    observations.push({ name: item.name, authorized: actor, expectedActor, answer: await pending, expected: item.expected });
  }
  for (const item of observations) {
    assert.equal(item.authorized, item.expectedActor, item.name);
    assert.deepEqual(item.answer, item.expected, item.name);
  }
});
