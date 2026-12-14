const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {join}=require('node:path');
module.exports=async function reconcileHTTP(f,a,op){
  const {startServer}=await import('../../scripts/next/server.mjs');const actor={...f.actor,capabilities:['view','operate']};
  const server=await startServer(process.env.FBP_NEXT_APP,{durableFixture:{equipment:{...f.config,principals:{operator:actor}}},coverage:join(process.env.FBP_NEXT_EVIDENCE,'v8-server'),log:join(process.env.FBP_NEXT_EVIDENCE,'http-reconcile-'+a.runId+'.log')});
  const endpoint=server.url+'/api/equipment/requests/t6-http-reconcile/runs/'+a.runId+'/commands';
  const command={kind:'reconcile',commandKey:'http-lost-reconcile',stepId:op.step_id,operationId:op.operation_id,expectedRevision:op.resolution_revision};
  let gate,proxy,firstReceipt;
  try{
    const login=await globalThis.fetch(server.url+'/api/equipment/session',{method:'POST',headers:{origin:server.url,authorization:'Bearer operator'}});assert.equal(login.status,200);const csrf=(await login.json()).csrf,headers={origin:server.url,cookie:login.headers.get('set-cookie').split(';')[0],'x-equipment-csrf':csrf,'content-type':'application/json'};
    // Test-only SQL barrier: A has completed its native body but cannot commit its terminal host receipt.
    await f.pool.query("CREATE FUNCTION equipment.t6_terminal_gate() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN PERFORM pg_advisory_xact_lock(6172026); RETURN NEW; END$$; CREATE TRIGGER t6_terminal_gate BEFORE UPDATE ON equipment.command_receipts FOR EACH ROW EXECUTE FUNCTION equipment.t6_terminal_gate()");
    gate=await f.pool.connect();await gate.query('SELECT pg_advisory_lock(6172026)');
    let forwarded;const didForward=new Promise(resolve=>{forwarded=resolve;});
    proxy=createServer(async(request,response)=>{try{
      request.resume();const result=await globalThis.fetch(endpoint,{method:'POST',headers,body:JSON.stringify(command)});assert.equal(result.status,200);firstReceipt=await result.json();forwarded();response.destroy();
    }catch(error){forwarded(error);response.destroy();}});
    await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve));const proxyURL='http://127.0.0.1:'+proxy.address().port;
    const lost=globalThis.fetch(proxyURL,{method:'POST',body:JSON.stringify(command)}).then(()=>{assert.fail('committed acknowledgment must be dropped');},error=>error);
    const first=await f.until(async()=>(await f.pool.query("SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND query LIKE 'UPDATE equipment.command_receipts%' AND wait_event='advisory'")).rows[0]);assert(first);
    const second=globalThis.fetch(endpoint,{method:'POST',headers,body:JSON.stringify(command)});
    const waiting=await f.until(async()=>(await f.pool.query("SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND pid<>$1 AND query LIKE '%equipment.command_receipts%FOR UPDATE' AND wait_event_type='Lock'",[first.pid])).rows[0]);assert.notEqual(waiting.pid,first.pid);
    await gate.query('SELECT pg_advisory_unlock(6172026)');const error=await didForward;if(error)throw error;await lost;
    const reply=await second;assert.equal(reply.status,200);assert.deepEqual(await reply.json(),firstReceipt);assert.equal(firstReceipt.result.code,'RECONCILED');
    const status=await globalThis.fetch(endpoint+'/'+command.commandKey,{headers});assert.equal(status.status,200);assert.deepEqual(await status.json(),firstReceipt);
    const replay=await globalThis.fetch(endpoint,{method:'POST',headers,body:JSON.stringify(command)});assert.equal(replay.status,200);assert.deepEqual(await replay.json(),firstReceipt);
    assert.equal((await f.pool.query("SELECT count(*) FROM nodeflow_durable.reconciliation_audit WHERE decision='SUCCEEDED'")).rows[0].count,'1');assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.external_finalizations')).rows[0].count,'1');assert.deepEqual(f.provider.observations().map(e=>e.kind),['request','effect']);
  }finally{if(gate){await gate.query('SELECT pg_advisory_unlock(6172026)');gate.release();}if(proxy)await new Promise(resolve=>proxy.close(resolve));await server.stop();}
};
