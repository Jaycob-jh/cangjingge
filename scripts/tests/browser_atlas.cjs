// Run with NODE_PATH pointing to Playwright and QA_OUT set to a local report folder.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const out=process.env.QA_OUT,base=process.argv[2]||'http://127.0.0.1:18742/';
const failures=[];
const run=async(browser,width,lang,night)=>{
 const phone=width<700;
 const ctx=await browser.newContext({viewport:{width,height:phone?812:800},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
 await ctx.addInitScript(([lang,night])=>{
   localStorage.setItem('cangjingge-ui-language',lang);
   localStorage.setItem('quarto-color-scheme',night?'alternate':'default');
 },[lang,night]);
 const p=await ctx.newPage();p.setDefaultTimeout(13000);
 const tag=width+lang+(night?'dark':'light');
 p.on('pageerror',e=>failures.push([tag,e.message]));
 p.on('console',m=>{if(m.type()==='error')failures.push([tag,m.text()])});
 p.on('response',r=>{if(r.status()>=400)failures.push([tag,r.url(),r.status()])});
 const go=async route=>{await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:45000});await p.waitForSelector('.lang-switch');await p.waitForTimeout(480)};
 const snap=async key=>{if(out)await p.screenshot({path:path.join(out,tag+key+'.png')})};
 try{
 await go('');
 if(phone)await p.locator('.atlas-toggle').click();
 const model=p.locator('.brain-stage.ready');
 await model.waitFor();await model.scrollIntoViewIfNeeded();
 await p.waitForTimeout(300);
 assert.equal(await p.locator('.atlas-sites a').count(),5);
 assert.equal(await p.locator('html').getAttribute('data-ui'),lang);
 const box=await model.boundingBox();
 const x=box.x+box.width/2,y=box.y+box.height/2;
 // Compare the actual vertex-shader rotation. Browser focus rings and
 // antialiasing should not invalidate an otherwise identical reset projection.
 const projection=()=>p.locator('#atlas-cortex').evaluate(c=>{
   const gl=c.getContext('webgl'),program=gl.getParameter(gl.CURRENT_PROGRAM);
   return Array.from(gl.getUniform(program,gl.getUniformLocation(program,'spin'))).join(',');
 });
 const initial=await projection();
 const baseline=await model.screenshot();
 await snap('home');
 if(phone){
  const touch=await ctx.newCDPSession(p);
  const move=(type,dx,dy)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y:y+dy}]});
  await move('touchStart',0,0);for(let i=1;i<=7;i++)await move('touchMove',12*i,5*i);
  await move('touchEnd',0,0);
 }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+105,y+76,{steps:12});await p.mouse.up();
 }
 await p.waitForTimeout(200);
 const spun=await projection();
 assert(initial!==spun&&!baseline.equals(await model.screenshot()),'rotation did not change image');
 await snap('drag');
 await p.locator('.atlas-reset').click();await p.waitForTimeout(250);
 await snap('reset');assert(initial===await projection(),'reset mismatch');
 await model.press('ArrowRight');await p.waitForTimeout(180);
 assert(initial!==await projection(),'keyboard');
 await model.press('Home');
 await p.locator('[data-layer=network]').click();await p.waitForTimeout(250);
 assert(!baseline.equals(await model.screenshot())&&await model.evaluate(e=>e.classList.contains('particles')),'layer');
 await snap('particles');
 await p.locator('[data-layer=surface]').click();
 await p.locator('#atlas-motion').click();await p.waitForTimeout(500);
 await p.locator('#atlas-motion').click();
 const f4=await p.locator('.target-pin[data-site=F4]').getAttribute('href');
 assert(f4.includes('f_site=F4'));
 console.log(tag,'rotation, reset, layers, keyboard, motion, targets OK');
 await go('library/?query=1064+nm');
 if(phone)await p.locator('.catalog-filter-toggle').click();
 const years=p.locator('.year-bars button:enabled');
 await years.first().waitFor();
 await p.waitForTimeout(700);
 const target=years.last(),year=await target.getAttribute('data-year'),count=Number(await target.getAttribute('data-count'));
 assert(count>0);
 await target.click();
 await p.waitForFunction(year=>new URL(location.href).searchParams.get('pubyear')===year,year);
 const items=p.locator('#catalog-results .zk-catalog-card');
 assert.equal(await items.count(),Math.min(count,20));
 assert((await p.locator('#catalog-results p.zk-catalog-meta').allTextContents()).every(t=>t.includes(year)));
 assert.equal(await p.locator('#catalog-query').inputValue(),'1064 nm');
 await snap('year');
 await p.reload({waitUntil:'domcontentloaded'});
 await p.locator('[data-filter=pubyear]').waitFor();
 await p.locator('[data-filter=pubyear]').click();
 await p.waitForFunction(()=>!location.search.includes('pubyear'));
 assert.equal(await p.locator('#catalog-query').inputValue(),'1064 nm');
 console.log(tag,'year filter, restore, remove OK',year,count);
 await go('research/tpbm-compare.html?selected=shahdadian-2022');
 if(!phone){
   const cell=p.locator('.tp-table-wrap tbody td').first();await cell.hover();await p.waitForTimeout(200);
   assert.notEqual(await p.locator('.tp-sticky-header th:nth-child(2)').evaluate(e=>getComputedStyle(e).boxShadow),'none');
   await snap('compare');
 }
 await go('research/tpbm-parameters.html');
 await p.locator('#plot-panel').evaluate(el=>el.open=true);
 const dot=p.locator('.overview-dot').first();await dot.waitFor();
 await dot.evaluate(el=>el.focus());assert(await p.locator('.overview-plot').first().evaluate(el=>!!el.style.getPropertyValue('--x-guide')));
 console.log(tag,'compare and plot OK');
 }finally{await ctx.close()}
};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const args of [[1280,'zh',false],[375,'en',true]]) {
  try{await run(browser,...args)} catch(e){failures.push([args,e.message,e.stack.slice(0,550)])}
 }
 console.log('Failures',JSON.stringify(failures));if(failures.length)process.exitCode=1;
 }finally{await browser.close()}
})();
