const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');

/** Client response faults only: never change the saved host run or send a command. */
module.exports=async function exerciseSelectionLifecycle(page,endpoint,saved){
  let view=globalThis.structuredClone(saved),status=200,serial=0,holdParent=false,parent,started;
  const nodeURL=endpoint+'/nodes/review';let nodeStatus=200;
  const requests=[],observe=request=>{if(request.url().startsWith(endpoint))requests.push(request.method());};
  const review=page.getByRole('region',{name:'Saved node and port list'}).getByRole('button',{name:/^review:/});
  const reveal=page.getByRole('button',{name:'Show selected node',exact:true});
  function observation(){
    const next=globalThis.structuredClone(view);
    next.execution.readVersion=createHash('sha256').update('ux-select-read-'+ ++serial).digest('hex');
    return next;
  }
  const rootHandler=route=>{
    if(holdParent){parent=route;started();return;}
    return route.fulfill({status,json:observation()});
  };
  const nodeHandler=route=>{
    if(nodeStatus===200)return route.fallback();
    holdParent=true;return route.fulfill({status:nodeStatus});
  };
  async function refresh(){
    const response=page.waitForResponse(r=>r.url()===endpoint&&r.request().method()==='GET');
    await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();
    const result=await response;
    if(result.status()===200){
      const next=await result.json();await page.getByText(next.execution.readVersion,{exact:true}).waitFor();
    }else await page.getByText('No authorized saved view loaded.',{exact:false}).waitFor();
  }
  async function select(){
    const response=page.waitForResponse(r=>r.url()===nodeURL&&r.request().method()==='GET');
    await review.click();await (await response).finished();
    await page.getByText('Independent node observation:',{exact:false}).waitFor();
    assert.equal(await review.getAttribute('aria-pressed'),'true');
  }
  async function cleared(){
    assert.equal(await page.getByRole('heading',{name:'Node details',exact:true}).count(),1,'saved view change must clear the selected heading');
    assert.equal(await page.locator('.equipment-panes button[aria-pressed="true"]').count(),0);
    assert.equal(await page.locator('.nodeflow-card[data-selected="true"]').count(),0);
    assert.equal(await page.getByText('Independent node observation:',{exact:false}).count(),0);
    assert.equal(await reveal.isDisabled(),true);
  }
  await page.route(endpoint,rootHandler);await page.route(nodeURL,nodeHandler);page.on('request',observe);
  try{
    const cases=[
      v=>{v.request.requestId+='-other';},
      v=>{v.request.admittedRevision++;},
      v=>{v.execution.jobId+='-other';},
      v=>{v.execution.runId+='-other';},
      v=>{v.execution.origin.revisionId+='-other';v.topology.origin=globalThis.structuredClone(v.execution.origin);},
      v=>{v.topology.status='mismatch';v.topology.graph=null;},
      v=>{v.topology.status='unavailable';v.topology.graph=null;},
      v=>{
        const graph=v.topology.graph;graph.nodes=graph.nodes.filter(n=>n.id!=='review');
        graph.edges=graph.edges.filter(e=>e.from.node!=='review'&&e.to.node!=='review');
        for(const ports of [graph.inputs,graph.outputs])for(const name of Object.keys(ports))if(ports[name].node==='review')delete ports[name];
        v.topology.nodes=v.topology.nodes.filter(n=>n.nodeId!=='review');
      },
    ];
    for(const change of cases){
      view=globalThis.structuredClone(saved);await refresh();await select();
      change(view);await refresh();await cleared();
    }
    for(const denied of [401,403,404]){
      view=globalThis.structuredClone(saved);await refresh();await select();
      status=denied;await refresh();assert.equal(await page.getByLabel('Saved equipment graph',{exact:true}).count(),0);
      status=200;await refresh();await cleared();
    }
    // Hold the following parent response so it cannot hide node withdrawal or mask stale selection.
    for(const denied of [401,403,404]){
      await select();nodeStatus=denied;
      const pending=new Promise(resolve=>{started=resolve;});
      await review.click();await pending;
      await page.getByText('No authorized saved view loaded.',{exact:false}).waitFor();
      assert.equal(await page.getByLabel('Saved equipment graph',{exact:true}).count(),0);
      holdParent=false;const restored=observation();
      await parent.fulfill({json:restored});parent=undefined;
      await page.getByText(restored.execution.readVersion,{exact:true}).waitFor();await cleared();nodeStatus=200;
    }
    assert(requests.length>0&&requests.every(method=>method==='GET'),'client selection faults must not send commands');
    assert.deepEqual(view,saved,'faults must not mutate the caller snapshot');
  }finally{
    holdParent=false;if(parent)await parent.abort().catch(()=>{});
    await page.unroute(endpoint,rootHandler);await page.unroute(nodeURL,nodeHandler);page.off('request',observe);
  }
  // Return to the actual authorized host observation for the owning scenario's remaining checks.
  await refresh();await select();
  await page.waitForFunction(()=>globalThis.document.activeElement?.textContent==='Node details · review');
};
