const assert=require('node:assert/strict');
const {join}=require('node:path');
const browserFixture=require('./browser-fixture.cjs');
async function exerciseEquipmentBrowser(f,admitted,wait){
  const reviewer={...f.actor,actorId:'reviewer',capabilities:['view','review','operate','payload']};
  const label='equipment-t6-'+Date.now();
  const b=await browserFixture(label,{durableFixture:{equipment:{...f.config,principals:{'reviewer-demo':reviewer,'viewer-demo':{...reviewer,actorId:'viewer',capabilities:['view']}}}}});
  const session=await b.open(),page=session.page;const clientErrors=[];page.on('pageerror',error=>{clientErrors.push(String(error.message));});
  const endpoint=b.server.url+'/api/equipment/requests/t6-browser/runs/'+admitted.runId;
  try{
    await page.goto(b.server.url+'/equipment');await page.getByRole('heading',{name:'Equipment obligations',exact:true}).waitFor();
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'1');assert.equal(f.provider.observations().length,0);
    await page.getByLabel('Host-issued local credential').fill('reviewer-demo');const loggingIn=page.waitForResponse(response=>response.url().endsWith('/api/equipment/session')&&response.request().method()==='POST');await page.getByRole('button',{name:'Start local session',exact:true}).click();assert.equal((await loggingIn).status(),200);
    await page.getByText('Host-issued session active.',{exact:false}).waitFor();
    await page.getByLabel('Request ID',{exact:true}).fill('t6-browser');await page.getByLabel('Saved run ID').fill(admitted.runId);assert.equal((await page.request.get(b.server.url+'/api/equipment/session')).status(),200,'cookie must reach the session status route');const reading=page.waitForResponse(response=>response.url()===endpoint&&response.request().method()==='GET');await page.getByRole('button',{name:'Open saved run',exact:true}).click();const initialRead=await reading.catch(error=>{assert.fail('Client errors: '+JSON.stringify(clientErrors)+'; '+String(error));});assert.equal(initialRead.status(),200,initialRead.status()===200?'':await initialRead.text());
    await page.getByRole('heading',{name:'t6-browser · review',exact:true}).waitFor();
    const node=page.getByRole('button',{name:'review: Durable wait',exact:true});await node.focus();await node.press('Enter');
    await page.getByText('Independent node observation:',{exact:false}).waitFor();
    assert.equal(await page.getByRole('heading',{name:'Node details · review',exact:true}).evaluate(e=>e===globalThis.document.activeElement),true);
    for(const [width,height]of [[1720,1100],[1280,720],[390,844]]){
      await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.innerWidth),true,'No horizontal overflow at '+width);
      await page.screenshot({path:join(process.env.FBP_NEXT_EVIDENCE,label+'-'+width+'.png'),fullPage:true});
    }
    await page.getByLabel('Details pane share').focus();await page.getByLabel('Details pane share').press('ArrowRight');
    await page.getByRole('button',{name:'Arrange inspection layout',exact:true}).click();
    await page.getByRole('heading',{name:'Node details · review',exact:true}).press('Escape');
    assert.equal(await node.evaluate(e=>e===globalThis.document.activeElement),true);

    // Simulate an abort that loses the race: the client still needs identity/epoch fences.
    const policyURL=endpoint+'/nodes/policy',stockURL=endpoint+'/nodes/stock';
    const policyData=await (await page.request.get(policyURL)).json(),stockData=await (await page.request.get(stockURL)).json();
    await page.evaluate(()=>{globalThis.savedEquipmentAbortController=globalThis.AbortController;globalThis.AbortController=class extends globalThis.AbortController{abort(){}};});
    let policyRoute,stockRoute,policyReady,stockReady;
    const policyStarted=new Promise(resolve=>{policyReady=resolve;}),stockStarted=new Promise(resolve=>{stockReady=resolve;});
    await page.route(policyURL,route=>{policyRoute=route;policyReady();});await page.route(stockURL,route=>{stockRoute=route;stockReady();});
    await page.getByRole('button',{name:'policy: policy',exact:true}).click();await policyStarted;
    await page.getByRole('button',{name:'stock: stock',exact:true}).click();
    await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();
    assert.equal(stockRoute,undefined,'a second detail request cannot start before the first settles');
    await policyRoute.fulfill({status:200,contentType:'application/json',body:JSON.stringify(policyData)});await stockStarted;
    assert.equal(await page.getByText('Independent node observation:',{exact:false}).count(),0,'late previous-node response must not populate the current selection');
    await stockRoute.fulfill({status:200,contentType:'application/json',body:JSON.stringify(stockData)});
    await page.getByText(stockData.readVersion,{exact:true}).waitFor();await page.unroute(policyURL);await page.unroute(stockURL);
    await page.evaluate(()=>{globalThis.AbortController=globalThis.savedEquipmentAbortController;delete globalThis.savedEquipmentAbortController;});
    await page.getByRole('button',{name:'Close node details',exact:true}).click();
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'1');assert.equal(f.provider.observations().length,0);
    // Real HTTP authority boundary: valid shape/target, but no CSRF, then viewer capability.
    const command={kind:'review',commandKey:'browser-forbidden',nodeId:wait.node_id,generation:wait.generation,expectedRevision:wait.revision,decision:'decline'};
    assert.equal((await page.request.post(endpoint+'/commands',{data:command,headers:{origin:b.server.url}})).status(),403);
    const login=await globalThis.fetch(b.server.url+'/api/equipment/session',{method:'POST',headers:{origin:b.server.url,authorization:'Bearer viewer-demo'}});assert.equal(login.status,200);
    const csrf=(await login.json()).csrf,cookie=login.headers.get('set-cookie').split(';')[0];
    assert.equal((await globalThis.fetch(endpoint+'/commands',{method:'POST',headers:{origin:b.server.url,cookie,'x-equipment-csrf':csrf},body:JSON.stringify(command)})).status,403);
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.command_receipts')).rows[0].count,'0');
    let committed;const lost=new Promise(resolve=>{committed=resolve;});let firstKey;
    await page.route('**/commands',async route=>{
      if(route.request().method()!=='POST')return route.continue();
      firstKey=JSON.parse(route.request().postData()).commandKey;
      const response=await route.fetch();assert.equal(response.status(),200);committed();await route.abort();
    });
    await page.getByRole('button',{name:'Decline review',exact:true}).first().click();await lost;
    await page.getByText('Outcome not yet known.',{exact:false}).waitFor();await page.unroute('**/commands');
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.signal_inbox')).rows[0].count,'1');
    assert.equal((await f.pool.query('SELECT command_key FROM equipment.command_receipts')).rows[0].command_key,firstKey);
    await page.getByRole('button',{name:'Check command receipt',exact:true}).click();await page.getByText('REVIEW_RECORDED',{exact:true}).waitFor();
    const output=await f.complete(admitted);assert.equal(output.value.kind,'declined');await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByRole('heading',{name:'t6-browser · declined',exact:true}).waitFor();
    // A failed read retains and labels the saved view; a 404 removes authorized data.
    const pattern='**/api/equipment/requests/t6-browser/runs/'+admitted.runId;
    await page.route(pattern,route=>route.fulfill({status:503}));await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByText('Connection: disconnected',{exact:false}).waitFor();assert.equal(await page.getByRole('heading',{name:'t6-browser · declined',exact:true}).count(),1);await page.unroute(pattern);
    await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByText('Connection: live',{exact:false}).waitFor();
    for(const status of [401,403,404]){
      await page.route(pattern,route=>route.fulfill({status}));await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByText('No authorized saved view loaded.',{exact:false}).waitFor();await page.unroute(pattern);
      if(status!==404){await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByRole('heading',{name:'t6-browser · declined',exact:true}).waitFor();}
    }
    assert.equal(f.provider.observations().length,0);assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'1');
  }finally{await page.screenshot({path:join(process.env.FBP_NEXT_EVIDENCE,label+'-last.png'),fullPage:true}).catch(()=>{});await session.close();await b.close();}
}
module.exports={exerciseEquipmentBrowser};

module.exports.exerciseEquipmentPagination=async function(f,admitted){
  const b=await browserFixture('equipment-page-'+Date.now(),{durableFixture:{equipment:{...f.config,principals:{paged:f.actor}}}}),s=await b.open(),page=s.page;
  const endpoint=b.server.url+'/api/equipment/requests/t6-paged/runs/'+admitted.runId;let heldRoot,reconnect;
  try{
    await page.goto(b.server.url+'/equipment');await page.getByLabel('Host-issued local credential').fill('paged');await page.getByRole('button',{name:'Start local session',exact:true}).click();await page.getByText('Host-issued session active.',{exact:false}).waitFor();
    await page.getByLabel('Request ID',{exact:true}).fill('t6-paged');await page.getByLabel('Saved run ID').fill(admitted.runId);await page.getByRole('button',{name:'Open saved run',exact:true}).click();
    const heading=page.getByRole('heading',{name:'t6-paged · awaiting-effect',exact:true});await heading.waitFor();
    await page.evaluate(scope=>{
      globalThis.equipmentOriginalFetch=globalThis.fetch;globalThis.equipmentOriginalAbort=globalThis.AbortController;globalThis.equipmentReadCount=0;globalThis.equipmentReadMax=0;
      globalThis.AbortController=class extends globalThis.AbortController{abort(){}};
      globalThis.fetch=(input,options)=>{const tracked=new globalThis.URL(String(input),globalThis.location.href).href.startsWith(scope);if(tracked){globalThis.equipmentReadCount++;globalThis.equipmentReadMax=Math.max(globalThis.equipmentReadMax,globalThis.equipmentReadCount);}return globalThis.equipmentOriginalFetch(input,options).finally(()=>{if(tracked)globalThis.equipmentReadCount--;});};
    },endpoint);
    let rootReady;const rootStarted=new Promise(resolve=>{rootReady=resolve;});let failed=false;
    await page.route(endpoint,route=>{if(!heldRoot){heldRoot=route;rootReady();return;}if(failed){reconnect=route;return;}return route.continue();});
    await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await rootStarted;
    await page.route(endpoint+'?after=*',route=>{failed=true;return route.fulfill({status:503});});
    const failedRead=page.waitForResponse(response=>response.url().startsWith(endpoint+'?after=')&&response.status()===503);
    await page.getByRole('button',{name:'Next page',exact:true}).click();await page.evaluate(()=>new Promise(resolve=>globalThis.requestAnimationFrame(()=>resolve(undefined))));
    await heldRoot.continue();await failedRead;await page.getByText('Stale: showing the last successful observation',{exact:false}).waitFor();
    assert.equal(await heading.count(),1,'failed next-page read must retain the prior successful page');
    assert.equal(await page.evaluate(()=>globalThis.equipmentReadMax),1,'one reader must span cursor changes even when abort loses the race');
    if(reconnect)await reconnect.continue();await page.unroute(endpoint+'?after=*');await page.unroute(endpoint);
    await page.getByText('Connection: live',{exact:false}).waitFor();assert.equal(await heading.count(),1);
  }finally{
    await heldRoot?.continue().catch(()=>{});await reconnect?.continue().catch(()=>{});
    await page.evaluate(()=>{if(globalThis.equipmentOriginalFetch)globalThis.fetch=globalThis.equipmentOriginalFetch;if(globalThis.equipmentOriginalAbort)globalThis.AbortController=globalThis.equipmentOriginalAbort;}).catch(()=>{});
    await s.close();await b.close();
  }
};

module.exports.exerciseEquipmentRunSwitch=async function(f,a,b){
  const fixture=await browserFixture('equipment-run-switch-'+Date.now(),{durableFixture:{equipment:{...f.config,principals:{switcher:f.actor}}}}),s=await fixture.open(),page=s.page;
  let late;
  try{
    const root=fixture.server.url+'/api/equipment/requests/';
    const first=root+'t6-switch-a/runs/'+a.runId,second=root+'t6-switch-b/runs/'+b.runId;
    const va=await f.host.readView(f.actor,{requestId:'t6-switch-a',runId:a.runId}),vb=await f.host.readView(f.actor,{requestId:'t6-switch-b',runId:b.runId});assert.deepEqual(va.execution.origin,vb.execution.origin);assert.notEqual(a.runId,b.runId);
    await page.goto(fixture.server.url+'/equipment');await page.getByLabel('Host-issued local credential').fill('switcher');await page.getByRole('button',{name:'Start local session',exact:true}).click();await page.getByText('Host-issued session active.',{exact:false}).waitFor();
    async function open(request,run){await page.getByLabel('Request ID',{exact:true}).fill(request);await page.getByLabel('Saved run ID').fill(run);await page.getByRole('button',{name:'Open saved run',exact:true}).click();await page.getByRole('heading',{name:request+' · review',exact:true}).waitFor();}
    await open('t6-switch-a',a.runId);
    const detail=await(await page.request.get(first+'/nodes/review')).json();
    await page.evaluate(()=>{globalThis.savedEquipmentAbortController=globalThis.AbortController;globalThis.AbortController=class extends globalThis.AbortController{abort(){}};});
    let ready;const started=new Promise(resolve=>{ready=resolve;});await page.route(first+'/nodes/review',route=>{late=route;ready();});
    await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await started;
    await open('t6-switch-b',b.runId);await late.fulfill({status:200,contentType:'application/json',body:JSON.stringify(detail)});late=undefined;
    assert.equal(await page.getByText('Independent node observation:',{exact:false}).count(),0);assert.equal(await page.getByText(detail.readVersion,{exact:true}).count(),0,'late same-origin other-run detail must be discarded');
    await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await page.getByText('Independent node observation:',{exact:false}).waitFor();
    assert.equal(await page.getByText(detail.readVersion,{exact:true}).count(),0);
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'2');assert.equal(f.provider.observations().length,0);
    assert.equal((await page.request.get(second)).status(),200);
  }finally{if(late)await late.abort();await s.close();await fixture.close();}
};

module.exports.exerciseEquipmentOperator=async function(f,old,newer){
  const actor={...f.actor,actorId:'operator',capabilities:['view','operate','payload']};
  const b=await browserFixture('equipment-operator-'+Date.now(),{durableFixture:{equipment:{...f.config,principals:{operator:actor}}}}),s=await b.open(),page=s.page;
  try{
    await page.goto(b.server.url+'/equipment');await page.getByLabel('Host-issued local credential').fill('operator');await page.getByRole('button',{name:'Start local session',exact:true}).click();await page.getByText('Host-issued session active.',{exact:false}).waitFor();
    async function open(run){await page.getByLabel('Request ID',{exact:true}).fill('t6-operator');await page.getByLabel('Saved run ID').fill(run.runId);await page.getByRole('button',{name:'Open saved run',exact:true}).click();await page.getByText('Connection: live',{exact:false}).waitFor();}
    await open(newer);await page.getByText('Resource order: open · blocked by earlier work',{exact:true}).waitFor();
    await open(old);await page.getByRole('heading',{name:'t6-operator · obsolete',exact:true}).waitFor();
    await page.getByRole('button',{name:/^dispatch: /}).click();await page.getByText('Independent node observation:',{exact:false}).waitFor();
    await page.getByRole('button',{name:'Look up provider evidence',exact:true}).first().click();await page.getByText('EVIDENCE_OBSERVED',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Reconcile saved evidence',exact:true}).first().click();await page.getByText('RECONCILED',{exact:true}).waitFor();
    const output=await f.complete(old);assert.equal((await f.host.confirmResult(f.actor,{workspaceId:f.actor.workspaceId,runId:old.runId},output.packetId)).disposition,'obsolete');
    await open(newer);await page.getByRole('button',{name:'Cancel run',exact:true}).click();await page.getByText('CANCEL_RECORDED',{exact:true}).waitFor();await page.getByRole('heading',{name:'t6-operator · stopped',exact:true}).waitFor();
    assert.deepEqual(f.provider.observations().map(e=>e.kind),['request','effect']);
  }finally{await s.close();await b.close();}
};

module.exports.exerciseEquipmentClientFaults=async function(f,a){
  const actor={...f.actor,capabilities:['view','review']},b=await browserFixture('equipment-client-faults-'+Date.now(),{durableFixture:{equipment:{...f.config,principals:{review:actor}}}}),s=await b.open(),page=s.page;
  const endpoint=b.server.url+'/api/equipment/requests/t6-client-faults/runs/'+a.runId;
  try{
    await page.goto(b.server.url+'/equipment');await page.getByLabel('Host-issued local credential').fill('wrong');await page.getByRole('button',{name:'Start local session',exact:true}).click();await page.getByText('Local session unavailable.',{exact:false}).waitFor();
    await page.getByLabel('Host-issued local credential').fill('review');await page.getByRole('button',{name:'Start local session',exact:true}).click();await page.getByText('Host-issued session active.',{exact:false}).waitFor();
    async function open(){await page.getByLabel('Request ID',{exact:true}).fill('t6-client-faults');await page.getByLabel('Saved run ID').fill(a.runId);await page.getByRole('button',{name:'Open saved run',exact:true}).click();await page.getByRole('heading',{name:'t6-client-faults · review',exact:true}).waitFor();}
    await open();const nodeURL=endpoint+'/nodes/review';
    let timed;let timeoutStarted;const timeoutRead=new Promise(resolve=>{timeoutStarted=resolve;});await page.route(endpoint,route=>{timed=route;timeoutStarted();});await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await timeoutRead;await page.getByText('Connection: disconnected',{exact:false}).waitFor();await timed.fulfill({status:503}).catch(()=>{});await page.unroute(endpoint);await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByText('Connection: live',{exact:false}).waitFor();
    await page.route(nodeURL,route=>route.fulfill({status:503}));await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await page.getByText('Node details unavailable; saved run state is unchanged.',{exact:true}).waitFor();await page.unroute(nodeURL);
    await page.route(nodeURL,route=>route.fulfill({status:403}));await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await page.getByText('No authorized saved view loaded.',{exact:false}).waitFor();await page.unroute(nodeURL);await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByRole('heading',{name:'t6-client-faults · review',exact:true}).waitFor();
    const saved=await(await page.request.get(endpoint)).json();const unavailable=globalThis.structuredClone(saved);unavailable.topology.status='unavailable';unavailable.topology.graph=null;
    await page.route(endpoint,route=>route.fulfill({json:unavailable}));await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByText('Saved topology unavailable.',{exact:false}).waitFor();assert.equal(await page.getByLabel('Saved equipment graph',{exact:true}).count(),0);await page.unroute(endpoint);
    await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByLabel('Saved equipment graph',{exact:true}).waitFor();await page.locator('.react-flow__node[data-id="review"]').click();await page.getByText('Independent node observation:',{exact:false}).waitFor();
    const detail=await(await page.request.get(nodeURL)).json();await page.route(nodeURL,route=>route.fulfill({json:{...detail,truncated:true,source:{...detail.source,status:'unavailable',referenceId:null}}}));await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await page.getByText('Partial node details: bounds omitted data.',{exact:true}).waitFor();await page.getByText('Source: unavailable · reference unavailable',{exact:false}).waitFor();await page.unroute(nodeURL);
    await page.evaluate(()=>{globalThis.equipmentSetItem=globalThis.Storage.prototype.setItem;globalThis.Storage.prototype.setItem=function(){throw Error('Retained storage unavailable');};});
    await page.getByRole('button',{name:'Decline review',exact:true}).first().click();await page.getByText('Retained storage unavailable',{exact:true}).waitFor();assert.equal((await f.pool.query('SELECT count(*) FROM equipment.command_receipts')).rows[0].count,'0');
    await page.evaluate(()=>{globalThis.Storage.prototype.setItem=globalThis.equipmentSetItem;});
    let sent,posts=0;await page.route(endpoint+'/commands',route=>{const input=JSON.parse(route.request().postData());if(sent)assert.deepEqual(input,sent);sent=input;return route.fulfill({json:++posts===1?{commandKey:'wrong'}:{commandKey:sent.commandKey,requestId:'t6-client-faults',runId:a.runId,state:'pending',result:null}});});
    await page.getByRole('button',{name:'Decline review',exact:true}).first().click();await page.getByText('Outcome not yet known. Check the saved receipt or replay this exact command.',{exact:true}).waitFor();await page.getByRole('button',{name:'Replay same command',exact:true}).click();await page.getByText('Outcome not yet known',{exact:true}).waitFor();await page.unroute(endpoint+'/commands');
    await s.checkpoint();await page.reload();await page.getByText('Host-issued session active.',{exact:false}).waitFor();await open();await page.getByText(sent.commandKey,{exact:true}).waitFor();
    const statusURL=endpoint+'/commands/'+sent.commandKey;
    for(const reply of [{status:503},{json:{commandKey:'wrong'}},{json:{commandKey:sent.commandKey,requestId:'t6-client-faults',runId:a.runId,state:'pending',result:null}}]){
      await page.route(statusURL,route=>route.fulfill(reply));await page.getByRole('button',{name:'Check command receipt',exact:true}).click();await page.getByText(reply.json?.state==='pending'?'Outcome not yet known':'Outcome not yet known. Keep this command key.',{exact:true}).waitFor();await page.unroute(statusURL);assert.equal(await page.getByText(sent.commandKey,{exact:true}).count(),1);
    }
    let replay;await page.route(endpoint+'/commands',async route=>{replay=JSON.parse(route.request().postData());return route.continue();});await page.getByRole('button',{name:'Replay same command',exact:true}).click();await page.getByText('REVIEW_RECORDED',{exact:true}).waitFor();await page.unroute(endpoint+'/commands');assert.deepEqual(replay,sent);assert.equal(await page.getByText(sent.commandKey,{exact:true}).count(),0);
    assert.equal((await f.pool.query('SELECT count(*) FROM nodeflow_durable.signal_inbox')).rows[0].count,'1');assert.equal(f.provider.observations().length,0);await f.complete(a);
    assert.equal((await page.request.get(endpoint+'?unknown=1')).status(),400);assert.equal((await page.request.get(endpoint+'?limit=1')).status(),200);
  }finally{await s.close();await b.close();}
};

module.exports.exerciseEquipmentAdmission=async function(f){
  const b=await browserFixture('equipment-admission-'+Date.now(),{durableFixture:{equipment:{...f.config,principals:{requester:f.actor}}}}),s=await b.open(),page=s.page;
  try{
    await page.goto(b.server.url+'/equipment');await page.getByLabel('Host-issued local credential').fill('requester');await page.getByRole('button',{name:'Start local session',exact:true}).click();await page.getByText('Host-issued session active.',{exact:false}).waitFor();
    await page.getByRole('combobox',{name:/Recipe/}).selectOption('automatic-boundary');await page.getByLabel('Request ID',{exact:true}).fill('t6-form');await page.getByLabel('Expected business revision').fill('1');
    assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'0');
    await page.getByRole('button',{name:'Admit new obligation',exact:true}).click();await page.getByText('New obligation admitted.',{exact:false}).waitFor();await page.getByRole('heading',{name:'t6-form · checking',exact:true}).waitFor();
    const admitted=(await f.pool.query('SELECT run_id FROM equipment.admissions')).rows[0];assert(admitted);assert.equal((await f.pool.query('SELECT status FROM nodeflow_durable.workflow_runs')).rows[0].status,'queued');assert.equal(f.provider.observations().length,0,'the admission screen must not start workers');
    await page.getByRole('button',{name:'Admit new obligation',exact:true}).click();await page.getByText('Admission refused: REVISION_CONFLICT',{exact:true}).waitFor();assert.equal((await f.pool.query('SELECT count(*) FROM equipment.admissions')).rows[0].count,'1');
    const a={runId:admitted.run_id};const output=await f.complete(a);await f.host.confirmResult(f.actor,{workspaceId:f.actor.workspaceId,runId:a.runId},output.packetId);await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await page.getByRole('heading',{name:'t6-form · confirmed',exact:true}).waitFor();assert.deepEqual(f.provider.observations().map(e=>e.kind),['request','effect']);
  }finally{await s.close();await b.close();}
};
