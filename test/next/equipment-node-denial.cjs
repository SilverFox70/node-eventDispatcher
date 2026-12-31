const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

/** Gate actual browser responses; never rely on an empty state surviving an authorized reread. */
module.exports=async function nodeDenial(page,endpoint,nodeURL){
  const events=[];let release,started,phase='held';
  const held=new Promise(resolve=>{release=resolve;}),requested=new Promise(resolve=>{started=resolve;});
  const saved=await(await page.request.get(endpoint)).json();
  const heading=page.getByRole('heading',{name:'t6-client-faults · review',exact:true});
  const empty=page.getByText('No authorized saved view loaded.',{exact:false});
  await page.evaluate(()=>{const {performance,document,MutationObserver}=globalThis;globalThis.__ndRace=[];const capture=()=>globalThis.__ndRace.push({time:performance.now(),empty:document.body.textContent.includes('No authorized saved view loaded.'),view:!![...document.querySelectorAll('h2')].find(e=>e.textContent==='t6-client-faults · review')});globalThis.__ndRaceObserver=new MutationObserver(capture);globalThis.__ndRaceObserver.observe(document.body,{childList:true,subtree:true,characterData:true});capture();});
  const response=r=>{if([endpoint,nodeURL].includes(r.url()))events.push({event:'response',path:r.url()===endpoint?'parent':'node',status:r.status(),time:Date.now()});};
  const request=r=>{if([endpoint,nodeURL].includes(r.url()))events.push({event:'request',path:r.url()===endpoint?'parent':'node',time:Date.now()});};
  page.on('request',request);page.on('response',response);
  const parent=async route=>{events.push({event:'parent-gate',phase,time:Date.now()});started();if(phase==='held')await held;return phase==='denied'?route.fulfill({status:403}):route.fulfill({json:saved});};
  const node=route=>route.fulfill({status:403});
  try{
    await page.route(endpoint,parent);await page.route(nodeURL,node);
    await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await requested;
    await empty.waitFor();assert.equal(await heading.count(),0);assert.equal(await page.getByText('Independent node observation:',{exact:false}).count(),0);
    events.push({event:'withdrawal-asserted',time:Date.now()});
    phase='authorized';release();await heading.waitFor();events.push({event:'authorized-restoration-asserted',time:Date.now()});
    phase='denied';await page.getByRole('button',{name:'review: Durable wait',exact:true}).click();await empty.waitFor();
    const denied=page.waitForResponse(r=>r.url()===endpoint&&r.status()===403);
    await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await denied;await empty.waitFor();assert.equal(await heading.count(),0);assert.equal(await page.getByRole('button',{name:'Decline review',exact:true}).count(),0);
    events.push({event:'persistent-parent-denial-asserted',time:Date.now()});
    phase='authorized';await page.getByRole('button',{name:'Refresh saved view',exact:true}).click();await heading.waitFor();
  }finally{
    release();await page.unroute(endpoint,parent);await page.unroute(nodeURL,node);page.off('request',request);page.off('response',response);
    const dom=await page.evaluate(()=>{globalThis.__ndRaceObserver.disconnect();return globalThis.__ndRace;});
    fs.writeFileSync(path.join(process.env.FBP_NEXT_EVIDENCE,'node-denial-'+Date.now()+'.json'),JSON.stringify({events,dom},null,2),{flag:'wx'});
  }
};
