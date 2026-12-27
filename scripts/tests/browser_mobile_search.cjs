// node scripts/tests/browser_mobile_search.cjs [public site URL with trailing slash]
// QA_OUT is an optional screenshot folder. Uses the locally installed Playwright.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const dir=path.resolve(process.env.SITE_DIR||'docs');
const server=http.createServer((req,res)=>{
 const route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const name=path.resolve(dir,'.'+route+(route.endsWith('/')?'index.html':''));
 if(!name.startsWith(dir+path.sep)||!/^\/(?:(?:research|assets|site_libs|people)\/|index\.html$|$|[\w.-]+\.css$)/.test(route)||!fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return}
 const type={mjs:'text/javascript',js:'text/javascript',css:'text/css',svg:'image/svg+xml',html:'text/html',json:'application/json',woff2:'font/woff2',webp:'image/webp',jpg:'image/jpeg'}[name.split('.').pop()];
 res.setHeader('Content-Type',type||'application/octet-stream');fs.createReadStream(name).pipe(res);
});
async function check(browser,base,width,en){
 const phone=width<=760,tag=width+(en?'en':'zh'),errors=[],calls=[];
 const ctx=await browser.newContext({viewport:{width,height:phone?812:800},hasTouch:phone,isMobile:phone,reducedMotion:'reduce'});
 await ctx.addInitScript(en=>{
  localStorage.setItem('cangjingge-ui-language',en?'en':'zh');
  localStorage.setItem('quarto-color-scheme',en?'alternate':'default');
 },en);
 const p=await ctx.newPage();
 p.setDefaultTimeout(28000);
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);calls.push(new URL(r.url()).pathname)});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
 const act=phone?'tap':'click';
 const snap=async name=>{if(process.env.QA_OUT)await p.screenshot({path:path.join(process.env.QA_OUT,tag+'-'+name+'.png')})};
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
 const go=route=>p.goto(base+route,{waitUntil:'domcontentloaded',timeout:50000});
 try{
  await go('research/tpbm-parameters.html');
  await p.waitForSelector('.overview-dot',{state:'attached'});
  const plot=p.locator('.overview-plot');
  await p.locator('#plot-panel').evaluate(e=>e.open=true);
  await plot.evaluate(e=>e.scrollIntoView({block:'center'}));
  await p.waitForTimeout(400);
  const dots=await p.locator('.overview-dot').evaluateAll(es=>es.map(e=>{
    const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,key:e.dataset.coord,multi:e.dataset.multiple==='true'};
  }));
  assert(dots.length>40);
  const detail=p.locator('.overview-evidence'),options=p.locator('.nearby-options button');
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const dense=dots.find(d=>d.multi&&dots.some(x=>x!==d&&distance(d,x)<18));
  assert(dense);
  if(phone){
   const c=await ctx.newCDPSession(p);
   const touch=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:dense.x,y}]});
   await touch('touchStart',dense.y);
   for(let i=1;i<7;i++)await touch('touchMove',dense.y-11*i);
   await touch('touchEnd',0);
   await p.waitForTimeout(350);
   assert.equal(await detail.locator('h3').count(),0,'scroll must not select');
   await plot.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(360);
   const rect=await plot.boundingBox();
   const near=dots.flatMap(d=>[-17,17].map(dx=>({x:d.x+dx,y:d.y}))).find(v=>v.x>rect.x&&v.x<rect.x+rect.width&&Math.min(...dots.map(d=>distance(v,d)))>13);
   assert(near,'need a near miss');
   await p.touchscreen.tap(near.x,near.y);
   await detail.locator('h3').waitFor();
   assert(await p.locator('.overview-dot.is-selected').count()===1);
   await plot.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(300);
   await p.touchscreen.tap(dense.x,dense.y);
   await options.nth(1).waitFor();
   assert(await options.evaluateAll(bs=>bs.every(b=>b.offsetHeight>=44)));
   const next=options.nth(1);
   const key=await next.getAttribute('value');
   await next.tap();
   assert.equal(await p.locator('.overview-choice').inputValue(),key);
   assert.equal(await detail.locator('[data-parameter-pick]').getAttribute('data-parameter-pick'),key);
   await snap('nearby');await fit();
   await options.first().tap();
  }else{
   await p.mouse.click(dense.x,dense.y);
   await detail.locator('h3').waitFor();
  }
  const same=detail.locator('select');
  await same.waitFor();
  await same.selectOption({index:1});
  const key=await same.inputValue();
  assert.equal(await p.locator('.overview-choice').inputValue(),key);
  const pick=detail.locator('[data-parameter-pick]');
  assert.equal(await pick.getAttribute('data-parameter-pick'),key);
  assert(await detail.locator('.overview-sources a').evaluateAll(as=>(as.length>=2||/波长与|Wavelength and/.test(as[0]?.textContent))&&as.every(a=>a.href.startsWith('https://'))));
  if(en)assert(!/[\u4e00-\u9fff]/.test(await detail.innerText()),'selected group has mixed language');
  await pick[act]();
  assert.equal(await pick.isDisabled(),true);
  await fit();await snap('detail');
  assert.equal(calls.filter(s=>s.endsWith('search-data.bin')).length,1,'single snapshot per page');
  await go('research/ask.html?query=808nm有没有测温');
  await p.waitForSelector('.evidence-study-card');await fit();
  assert(!calls.some(s=>/tpbm-(course-arms|parameters|studies)\.json$/.test(s)),'unexpected full payload');
  await go('people/');
  await p.waitForSelector('.zk-member-card img');
  const photos=p.locator('.zk-member-card img');
  for(const img of await photos.all()){
   await img.scrollIntoViewIfNeeded();
   await p.waitForFunction(src=>Array.from(document.images).some(e=>e.src===src&&e.naturalWidth>0),await img.evaluate(e=>e.src));
  }
  assert.equal(await photos.evaluateAll(es=>es.filter(e=>e.src.includes('-480.jpg')&&e.naturalWidth===480).length),2);
  await fit();
  await go('');
  if(phone)await p.locator('.atlas-toggle').tap();
  await p.waitForSelector('.brain-stage.ready');
  await p.locator('#brain-region').selectOption('11');
  await p.waitForSelector('#brain-results article');
  await p.waitForTimeout(350);
  const top=(await p.locator('#brain-results article').first().boundingBox()).y;
  if(phone)assert(top<560,'first result starts at '+top);
  await fit();await snap('region');
  const tab=p.locator('.brain-tabs button').last();
  await tab[act]();await p.waitForSelector('#brain-results article');assert.equal(await tab.getAttribute('aria-pressed'),'true');
  await fit();
  assert.deepEqual(errors,[]);
  console.log(tag,dots.length,'coordinates, exact arm, comparison, evidence, thumbnails, brain first card y='+Math.round(top),'OK');
 }catch(e){console.error(tag,errors);await snap('failure');throw e}finally{await ctx.close()}
}
server.listen(0,'127.0.0.1',async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const base=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/';
  for(const args of [[375,false],[375,true],[1280,false],[1280,true]])await check(browser,base,...args);
 }catch(err){console.error(err);process.exitCode=1}finally{await browser.close();server.close()}
});