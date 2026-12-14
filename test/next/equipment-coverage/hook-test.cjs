const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { reserveCapture } = require('./capture.cjs');
const root = path.dirname(__dirname);
const config = JSON.parse(fs.readFileSync(path.join(root, 'hook-fixture.json')));
const { chromium } = require(config.app + '/node_modules/playwright');
const deferred = () => { let resolve; const promise = new Promise(done=>{resolve=done;}); return {promise,resolve}; };

(async () => {
  const capture = reserveCapture(process.env.FBP_T6_HOOK_FAIL ? config.failureEvidence : config.evidence, process.env.FBP_T6_HOOK_CAPTURE);
  let browser, page, server, failed;
  try {
    const view = JSON.parse(fs.readFileSync(root + '/view.json'));
    const node = JSON.parse(fs.readFileSync(root + '/node.json'));
    const nextView = JSON.parse(fs.readFileSync(root + '/next-view.json'));
    server = createServer((request,response)=>response.end(request.url==='/bundle.js' ? fs.readFileSync(config.bundle) : '<div id="root"></div><script src="/bundle.js"></script>'));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    browser = await chromium.launch({headless:true}); page = await browser.newPage();
    await page.coverage.startJSCoverage({resetOnNavigation:false});
    await page.addInitScript(()=>globalThis.sessionStorage.setItem('nodeflow-equipment-pending-v1','{'));
    await page.route('**/runs/*',route=>route.fulfill({json:view}));
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.waitForFunction(()=>globalThis.window.api?.connection==='live');
    assert.match(await page.evaluate(()=>globalThis.window.api.message),/Retained command storage is unavailable/);
    const switched=page.waitForResponse(response=>new globalThis.URL(response.url()).pathname==='/runs/b');
    await page.evaluate(()=>{globalThis.sessionStorage.clear();globalThis.window.changeEndpoint('/runs/b');});await switched;
    await page.waitForFunction(()=>globalThis.window.api.connection==='live' && globalThis.window.api.view);
    let posts=0, statuses=0; const firstPost=deferred();
    await page.route('**/commands/*',route=>{statuses++;return route.fulfill({json:{state:'pending'}});});
    await page.route('**/commands',route=>{
      posts++; if(posts===1) { firstPost.resolve(route); return; }
      return route.fulfill({json:{commandKey:'unexpected-duplicate'}});
    });
    await page.evaluate(()=>globalThis.window.api.status()); assert.equal(statuses,0);
    const command={kind:'cancel',commandKey:'harness-command',lifecycleRevision:view.execution.lifecycleRevision};
    await page.evaluate(command=>{globalThis.window.first=globalThis.window.api.send(command);globalThis.window.duplicate=globalThis.window.api.send(command);},command);
    const heldPost=await firstPost.promise;
    await page.waitForFunction(()=>globalThis.window.api.busy && globalThis.window.api.pending);
    await page.evaluate(()=>Promise.all([globalThis.window.duplicate,globalThis.window.api.status()]));
    assert.equal(posts,1,'rapid duplicate sends must produce exactly one POST');
    assert.equal(statuses,0,'busy status must not make a status GET after pending has rendered');
    await heldPost.fulfill({json:{commandKey:command.commandKey,requestId:view.request.requestId,runId:view.execution.runId,state:'completed',result:{code:'CANCEL_RECORDED',referenceId:null}}});
    await page.evaluate(()=>globalThis.window.first); await page.waitForFunction(()=>!globalThis.window.api.busy);
    await page.route('**/nodes/fork',route=>route.fulfill({json:node}));
    await page.evaluate(()=>globalThis.window.api.select('fork')); await page.waitForFunction(()=>globalThis.window.api.detail?.nodeId==='fork');
    const changed=globalThis.structuredClone(view);changed.execution.origin.executionDigest='f'.repeat(64);changed.topology={...changed.topology,status:'mismatch',origin:null,graph:null,nodes:[]};
    await page.unroute('**/runs/*'); await page.route('**/runs/*',route=>route.fulfill({json:changed}));
    await page.evaluate(()=>globalThis.window.api.refresh()); await page.waitForFunction(()=>globalThis.window.api.view.execution.origin.executionDigest==='f'.repeat(64));
    assert.equal(await page.evaluate(()=>globalThis.window.api.detail),undefined,'origin replacement must clear independent detail');

    // Keep the old read alive after cleanup so disposal, rather than a lucky abort, is the fence.
    await page.evaluate(()=>{globalThis.window.OriginalAbort=globalThis.AbortController;globalThis.AbortController=class extends globalThis.AbortController{abort(){}};});
    await page.unroute('**/runs/*'); const oldRead=deferred(), currentRead=deferred();
    let oldHeld=false,currentHeld=false;
    await page.route('**/runs/b',route=>{if(!oldHeld){oldHeld=true;oldRead.resolve(route);}else return route.fulfill({json:changed});});
    await page.route('**/runs/c',route=>{if(!currentHeld){currentHeld=true;currentRead.resolve(route);}else return route.fulfill({json:nextView});});
    await page.evaluate(()=>globalThis.window.api.refresh()); const oldRoute=await oldRead.promise;
    await page.evaluate(()=>globalThis.window.changeEndpoint('/runs/c'));
    await page.waitForFunction(()=>globalThis.window.api.connection==='connecting' && globalThis.window.api.view===undefined);
    await oldRoute.abort(); const currentRoute=await currentRead.promise;
    assert.equal(await page.evaluate(()=>globalThis.window.api.connection),'connecting','disposed read error cannot disconnect the current endpoint');
    assert.equal(await page.evaluate(()=>globalThis.window.api.view),undefined,'old endpoint cannot restore its view');
    await currentRoute.fulfill({json:nextView});
    await page.waitForFunction(id=>globalThis.window.api.connection==='live' && globalThis.window.api.view?.execution.runId===id,nextView.execution.runId);
    await page.evaluate(()=>{globalThis.AbortController=globalThis.window.OriginalAbort;});
    await page.unroute('**/runs/c'); await page.route('**/runs/c',route=>route.fulfill({status:503}));
    await page.evaluate(()=>globalThis.window.api.refresh()); await page.waitForFunction(()=>globalThis.window.api.connection==='disconnected');
    await page.evaluate(command=>globalThis.window.api.send(command),command);
    assert.equal(posts,1,'disconnected send must not POST even with a retained current view');
    assert.equal(await page.evaluate(()=>globalThis.window.api.view.execution.runId),nextView.execution.runId);
    if(process.env.FBP_T6_HOOK_FAIL==='after-assertions')throw Error('Planned failure-capture assertion');
    console.log('Deterministic lifecycle, busy status, duplicate POST and disconnected-send assertions passed');
  } catch (error) { failed=error; }
  finally {
    let result=[];
    try {
      if(page)result=(await page.coverage.stopJSCoverage()).filter(script=>script.url.endsWith('/bundle.js')).map(script=>({...script,url:'file://' + config.bundle}));
    } catch(error) { failed??=error; }
    try { capture.finish(result,failed?'failed':'passed',failed); } catch(error) { failed??=error; }
    await browser?.close().catch(error=>{failed??=error;});
    if(server)await new Promise(resolve=>server.close(resolve));
  }
  if(failed)throw failed;
})().catch(error=>{console.error(error);process.exitCode=1;});
