// node scripts/tests/browser_search_latency.cjs http://127.0.0.1:19047/live/
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2];
assert(base&&new URL(base).hostname==='127.0.0.1','Inject faults on the local preview only');
async function check(browser,width,en,pageName,stall){
 const phone=width<700;
 const ctx=await browser.newContext({viewport:{width,height:phone?812:800},isMobile:phone,hasTouch:phone});
 await ctx.addInitScript(lang=>localStorage.setItem('cangjingge-ui-language',lang),en?'en':'zh');
 const p=await ctx.newPage(),errors=[],calls=[];
 const ask=pageName==='ask';
 const target=ask?'.evidence-study-card':'#parameter-results article';
 const url=ask?'ask.html?query=808nm有没有测温':'tpbm-parameters.html?query=1064nm';
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>calls.push(r.url()));
 let release,blocked=false;
 const gate=new Promise(resolve=>{release=resolve});
 await p.route('**/bootstrap.min.js',async route=>{
  blocked=true;await gate;await route.continue();
 });
 if(stall)await p.route('**/search-data.bin',async route=>{
  await gate;await route.continue();
 });
 try{
  await p.goto(base+'research/'+url,{waitUntil:'commit'});
  await p.locator(target).first().waitFor({timeout:9500});
  assert(blocked,'result must be visible while Bootstrap is still pending');
  const ready=await p.evaluate(()=>Math.round(performance.now()));
  release();
  await p.waitForLoadState('load');
  await p.waitForFunction(en=>(document.documentElement.dataset.ui==='en')===en,en);
  assert.equal(calls.filter(u=>u.endsWith('/search-data.bin')).length,1);
  assert.equal(calls.filter(u=>u.endsWith('/search-data.bin?retry=1')).length,Number(stall));
  assert(!calls.some(u=>/fonts\.googleapis|tpbm-(course-arms|studies|parameters)\.json/.test(u)));
  const scope=ask?'#evidence-results [data-group-key]':'#parameter-results article';
  const detail=p.locator(scope+' details.record-details:not(.match-basis):not([data-review-id])').first();
  for(let i=0;i<2;i++){
   await detail.evaluate(el=>el.open=true);
   await detail.locator('.record-fields li').first().waitFor({state:'attached'});
   assert.equal(await detail.locator('.record-fields').count(),1);
   assert(await detail.locator('.record-fields a[href^="https://"]').count());
   await detail.evaluate(el=>el.open=false);
  }
  assert.deepEqual(errors,[]);
  console.log(width,en,pageName,{stall,ready});
 }finally{release();await ctx.close()}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  for(const [w,en] of [[375,false],[1280,true]]){
   for(const name of ['ask','params'])for(const stall of [false,true])await check(b,w,en,name,stall);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
