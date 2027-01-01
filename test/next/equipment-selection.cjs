const assert=require('node:assert/strict');

/** Shared browser assertions for the actual saved viewer, also used with isolated synthetic reads. */
module.exports=async function exerciseEquipmentSelection(page){
  const graph=page.getByLabel('Saved equipment graph',{exact:true});
  const reveal=page.getByRole('button',{name:'Show selected node',exact:true});
  const list=page.getByRole('region',{name:'Saved node and port list'});
  const review=list.getByRole('button',{name:/^review:/});
  const policy=list.getByRole('button',{name:/^policy:/});
  const card=id=>page.locator('.react-flow__node[data-id="'+id+'"]');
  const transform=()=>page.locator('.react-flow__viewport').getAttribute('style');
  async function selected(id,button){
    await page.getByRole('heading',{name:'Node details · '+id,exact:true}).waitFor();
    await page.waitForFunction(id=>globalThis.document.querySelector('.react-flow__node[data-id="'+id+'"] .nodeflow-card')?.getAttribute('data-selected')==='true',id);
    assert.equal(await button.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.equipment-panes button[aria-pressed="true"]').filter({hasText:':' }).count(),1);
    assert.equal(await card(id).getByText('· Selected',{exact:true}).count(),1,'selection has a text cue, not colour alone');
  }
  await review.focus();await review.press('Enter');await selected('review',review);
  await page.getByText('Independent node observation:',{exact:false}).waitFor();
  await page.waitForFunction(()=>globalThis.document.activeElement?.textContent==='Node details · review');
  await policy.click();await selected('policy',policy);await reveal.click();
  await page.getByText('Shown selected node policy in the graph.',{exact:false}).waitFor();
  const panned=await transform();
  await review.click();await selected('review',review);
  assert.equal(await transform(),panned,'selection must not recenter');
  const requests=[];const observe=request=>requests.push({method:request.method(),url:request.url()});page.on('request',observe);
  await reveal.click();await page.getByText('Shown selected node review in the graph.',{exact:false}).waitFor();
  assert.equal(await reveal.evaluate(e=>e===globalThis.document.activeElement),true,'reveal does not steal focus');
  const box=await card('review').boundingBox(),canvas=await graph.boundingBox();
  assert(box&&canvas&&box.x>=canvas.x&&box.y>=canvas.y&&box.x+box.width<=canvas.x+canvas.width&&box.y+box.height<=canvas.y+canvas.height,'explicit reveal puts the selected node in the viewport');
  const revealed=await transform();
  const refreshed=page.waitForResponse(r=>r.request().method()==='GET'&&!r.url().includes('/nodes/')&&r.url().includes('/'+(new globalThis.URL(r.url()).pathname.includes('/saved/')?'saved/':'api/equipment/requests/')));
  await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await (await refreshed).finished();
  await page.evaluate(()=>new Promise(resolve=>globalThis.requestAnimationFrame(()=>globalThis.requestAnimationFrame(resolve))));
  await page.getByText('Connection: live',{exact:false}).waitFor();
  assert.equal(await transform(),revealed,'saved refresh preserves the viewport');
  assert.equal(await review.getAttribute('aria-pressed'),'true','saved refresh preserves selection');
  assert.equal(await page.getByRole('button',{name:'Refresh saved view',exact:true}).evaluate(e=>e===globalThis.document.activeElement),true);
  page.off('request',observe);
  assert(requests.every(r=>r.method==='GET'&&!r.url.includes('/nodes/')),'reveal/refresh must not send a command or another detail read');
  await page.getByRole('heading',{name:'Node details · review',exact:true}).press('Escape');
  assert.equal(await review.evaluate(e=>e===globalThis.document.activeElement),true,'Escape returns focus to the selection source');
  assert.equal(await reveal.isDisabled(),true);assert.equal(await page.locator('.nodeflow-card[data-selected="true"]').count(),0);
  // Graph pointer activation also updates that single selection owner.
  await page.getByRole('button',{name:/^fit view$/i}).click();await card('policy').locator('strong').click();await selected('policy',policy);
  // Graph keyboard activation must update the same list/details identity.
  await card('policy').focus();await card('policy').press('Enter');await selected('policy',policy);
  await card('policy').focus();await card('policy').press(' ');await selected('policy',policy);
  // Restore selection for the owning scenario's subsequent keyboard assertions.
  await review.click();await selected('review',review);
};
