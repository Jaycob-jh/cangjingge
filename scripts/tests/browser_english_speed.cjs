// Exercise the public site without external inputs. Stall only a local preview.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2];
const local=new URL(base).hostname==='127.0.0.1';
async function check(b,width){
 const ctx=await b.newContext({viewport:{width,height:width<700?812:800},hasTouch:width<700,isMobile:width<700});
 await ctx.addInitScript(()=>localStorage.setItem('cangjingge-ui-language','en'));
 const p=await ctx.newPage();
 const errors=[],events=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))});
 p.on('request',r=>events.push(new URL(r.url()).pathname.split('/').pop()+new URL(r.url()).search));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 p.setDefaultTimeout(35000);
 let release;
 try{
  const gate=new Promise(resolve=>{release=resolve});
  if(local)await p.route('**/parameter-english.mjs',async r=>{await gate;await r.continue()});
  await p.goto(base+'research/ask.html?query=808nm',{waitUntil:'commit'});
  await p.locator('.evidence-study-card').first().waitFor();
  const results=await p.evaluate(()=>Math.round(performance.now()));
  await p.waitForFunction(()=>document.documentElement.dataset.ui==='en');
  if(local){
   assert(results<4500,'the search waited for the late translation');
   assert.equal(events.filter(s=>s==='parameter-english.mjs?retry=1').length,1);
   assert(!events.some(s=>s==='study-english.mjs?retry=1'));
   release();
  }
  await p.waitForLoadState('domcontentloaded');
  if(local)await p.unrouteAll({behavior:'wait'});
  console.log(width,'first results',results,'ms · English',await p.evaluate(()=>Math.round(performance.now())));
  const go=async url=>{
   events.length=0;
   await p.goto(base+url);
   await p.waitForFunction(()=>document.documentElement.dataset.ui==='en');
   assert(!events.some(s=>s.startsWith('tex-chtml.js')||s.startsWith('css2?')));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  for(const route of ['notes/','notes/questions.html','research/','research/topic-pulse-duty.html','research/reading-intake.html']){
   await go(route);
   assert(!events.some(s=>/^(parameter|study)-english\.mjs/.test(s)),route);
  }
  if(local){
   const file=width===375?'digest-english.mjs':'topic-english.mjs';
   let unblock;
   const delay=new Promise(resolve=>{unblock=resolve});
   await p.route('**/'+file,async r=>{await delay;await r.continue()});
   try{
    events.length=0;
    await p.goto(base+(width===375?'notes/daily.html':'research/'),{waitUntil:'commit'});
    await p.waitForFunction(()=>document.documentElement.dataset.ui==='en');
    assert.equal(events.filter(s=>s===file+'?retry=1').length,1);
   }finally{unblock();await p.unrouteAll({behavior:'wait'})}
  }
  await go('library/record.html?id=paper-3e52168acff8ea0f');
  await p.locator('#catalog-record[data-paper-title]').waitFor();
  await go('research/tpbm-parameters.html?query=1064nm');
  for(const id of ['36317341','39950176'])await p.locator('#parameter-results [data-parameter-pick^="'+id+':"]').first().click();
  events.length=0;
  await p.locator("#parameter-picked-header button,#parameter-picked .parameter-picked-header button").first().click();
  const link=await p.locator('#parameter-picked a[href*="selected="]').first().getAttribute('href');
  await go(new URL(link,p.url()).href.slice(base.length));
  await p.locator('.tp-table-wrap th[scope=col]').nth(2).waitFor({state:'attached'});
  assert.equal(events.filter(s=>s==='search-data.bin').length,1);
  assert(!events.some(s=>/^tpbm-(course-arms|studies|parameters)\.json/.test(s)));
  assert.deepEqual(errors,[]);
  console.log(width,'guides, article, mixed arm comparison OK');
 }finally{release();await ctx.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const w of [375,1280])await check(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
