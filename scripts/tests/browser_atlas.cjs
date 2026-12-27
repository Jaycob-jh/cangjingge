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
 const atlasFiles=()=>p.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(path=>/\/atlas\/.*json$|\/tpbm-(parameters|studies|course-arms)\.json$|\/cortex.*(bin|webp)$/.test(path)));
 const idle=await atlasFiles();
 assert(!idle.some(path=>path.endsWith('.json')),'do not preload study data');
 if(phone){
   assert.deepEqual(idle,[],'collapsed map must not fetch the mesh or poster');
   await p.locator('.atlas-toggle').click();
 }
 const model=p.locator('.brain-stage.ready');
 await model.waitFor();await model.scrollIntoViewIfNeeded();
 await p.waitForTimeout(300);
 assert.equal(await p.locator('.atlas-sites,[data-layer],.target-pin').count(),0);
 assert.equal(await p.locator('html').getAttribute('data-ui'),lang);
 // Compare the actual vertex-shader rotation. Browser focus rings and
 // antialiasing should not invalidate an otherwise identical reset projection.
 const projection=()=>p.locator('#atlas-cortex').evaluate(c=>{
   const gl=c.getContext('webgl'),program=gl.getParameter(gl.CURRENT_PROGRAM);
   return Array.from(gl.getUniform(program,gl.getUniformLocation(program,'spin'))).join(',');
 });
 const regionSelect=p.locator('#brain-region');
 const results=p.locator('#brain-results');
 const settled=()=>p.waitForFunction(()=>document.querySelector('#brain-results article')&&!document.querySelector('#brain-results .brain-loading'));
 await regionSelect.selectOption('task:nback');
 await results.locator('.brain-readout').first().waitFor();
 await settled();
 const files=await atlasFiles();
 assert.equal(files.filter(f=>f.includes('/atlas/')).length,6,'manifest and first five papers only');
 assert(!files.some(f=>f.includes('/tpbm-')),'no full library download');
 assert.equal(await results.locator('article').count(),5,'all n-back');
 await results.locator('.brain-related button').filter({hasText:/左侧前额叶|Left prefrontal/}).click();
 await results.locator('.brain-learn summary').waitFor();
 await settled();
 assert.equal(await results.locator('article').count(),3,'left n-back');
 assert((await results.locator('h2').innerText()).includes('n-back'));
 await results.locator('.brain-learn summary').click();
 const guide=results.locator('.brain-learn-links a');
 assert.equal(await guide.first().getAttribute('href'),'https://inneranatomy.com/explore/brain/#/prefrontal-cortex/lh');
 assert.equal(await guide.nth(1).getAttribute('href'),'https://www.brainfacts.org/3d-brain');
 assert.equal(await guide.nth(2).getAttribute('href'),'https://brainquiz.study/quiz/label-the-brain');
 assert(await guide.evaluateAll(as=>as.every(a=>a.target==='_blank'&&a.rel.includes('noreferrer'))));
 await snap('task-nback');
 await results.locator('.brain-locate').click();
 await p.waitForTimeout(350);
 assert((await projection()).split(',')[0]>0,'with left hemisphere in view');
 await regionSelect.selectOption('11');
 await results.locator('.brain-related select').selectOption('pvt');
 await results.locator('.brain-readout').first().waitFor();
 await settled();
 assert.equal(await results.locator('article').count(),4,'right PFC vigilance studies');
 assert((await results.locator('.brain-tabs').innerText()).match(/头皮|scalp/i));
 assert((await results.locator('.brain-learn-links a').first().getAttribute('href')).endsWith('/rh'));
 await results.locator('[data-brain-key]').first().click();
 await snap('task-pvt');
 await regionSelect.selectOption('task:tapping');
 const sites=results.locator('.brain-related button');
 await sites.first().waitFor();
 assert.equal(await sites.count(),2);
 await sites.nth(1).click();
 await results.locator('.brain-learn summary').click();
 assert.equal(await guide.count(),4);
 assert((await guide.first().getAttribute('href')).endsWith('precentral-gyrus/rh'));
 assert((await guide.nth(1).getAttribute('href')).endsWith('postcentral-gyrus/rh'));
 await results.locator('[data-brain-key]').first().click();
 assert.equal(new URL(await results.locator('.brain-tray a').getAttribute('href')).searchParams.getAll('picked').length,2);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'task layout');
 await regionSelect.selectOption('17');
 await results.locator('details.brain-learn[open]').waitFor();
 assert((await guide.first().getAttribute('href')).endsWith('insula/rh'));
 assert.equal(await results.locator('.brain-locate').count(),0);
 console.log(tag,'task-first / region-first / cross-task comparison and hemisphere links OK');
 await go('');
 if(phone)await p.locator('.atlas-toggle').click();
 await model.waitFor();await model.scrollIntoViewIfNeeded();await p.waitForTimeout(250);
 const box=await model.boundingBox();
 const x=box.x+box.width/2,y=box.y+box.height/2;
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
 await p.waitForTimeout(250);
 const panel=p.locator('#brain-results');
 assert(await panel.isHidden(),'drag selected a region');
 const tap=async (fx,fy)=>{
   const rect=await model.boundingBox();
   const x=rect.x+fx*rect.width,y=rect.y+fy*rect.height;
   if(phone)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
 };
 // Rotate from the default right view and hit the other hemisphere.
 for(let i=0;i<16;i++)await model.press('ArrowRight');
 await p.waitForTimeout(150);
 await tap(.2,.45);
 await panel.locator('article').first().waitFor();
 assert.equal(await p.locator('#brain-region').inputValue(),'1','left after rotation');
 await panel.locator('.brain-cite button').first().click();
 await p.locator('.atlas-reset').click();
 await model.scrollIntoViewIfNeeded();await p.waitForTimeout(200);
 if(!phone){const r=await model.boundingBox();await p.mouse.move(r.x+r.width*.8,r.y+r.height*.45);await p.waitForTimeout(160);await snap('hover')}
 await tap(.8,.45);
 await panel.locator('article').first().waitFor();
 assert.equal(await p.locator('#brain-region').inputValue(),'11');
 assert.equal(await panel.locator('h2').innerText(),lang==='zh'?'右侧前额叶':'Right prefrontal cortex');
 assert.equal(await panel.locator('.brain-tabs button').first().getAttribute('aria-pressed'),'true','tap switched result tab');
 await settled();
 const first=panel.locator('[data-brain-key]').first();
 const key=await first.getAttribute('data-brain-key');
 assert(await panel.locator('[data-brain-key^="33525934:course:"]').count()>0,'expected phase records');
 await snap('direct');
 await first.click();
 await panel.locator('.brain-tabs button').nth(1).click();
 await settled();
 const other=panel.locator('[data-brain-key]').first();
 const key2=await other.getAttribute('data-brain-key');
 await other.click();
 await snap('results');
 assert(await panel.locator('article p a').count()>0);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow');
 const compare=await panel.locator('.brain-tray a').getAttribute('href');
 assert.equal(await panel.locator('.brain-actions a').first().getAttribute('href'),compare);
 assert.deepEqual(new URL(compare).searchParams.getAll('picked'),[key,key2]);
 await p.locator('#brain-region').selectOption('1');
 await p.waitForFunction(()=>document.querySelector('#brain-results h2')?.textContent.match(/左侧|Left/));
 await settled();
 assert.equal(await panel.locator('[data-brain-key="'+key+'"]').count(),0);
 await p.goto(compare);
 await p.locator('#parameter-picked .selection-comparison[open] .group-compare-table').waitFor();
 await snap('groups');
 assert.deepEqual(new URL(p.url()).searchParams.getAll('picked'),[key,key2]);
 console.log(tag,'rotation, reset, region selection, lateralization, sources and compare OK');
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
 for(const args of [[1280,'zh',false],[375,'en',true],[375,'zh',false],[1280,'en',true]]) {
  try{await run(browser,...args)} catch(e){failures.push([args,e.message,e.stack.slice(0,550)])}
 }
 console.log('Failures',JSON.stringify(failures));if(failures.length)process.exitCode=1;
 }finally{await browser.close()}
})();
