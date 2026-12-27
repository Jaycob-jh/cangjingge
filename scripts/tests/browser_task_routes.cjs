// Usage: node scripts/tests/browser_task_routes.cjs <site-root-with-trailing-slash> <existing-output-directory>
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2],out=process.argv[3];
const fail=[];
async function run(browser,width,en){
 const phone=width<700,ctx=await browser.newContext({viewport:{width,height:phone?812:width===1280?800:1440},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
 await ctx.addInitScript(en=>{localStorage.setItem('cangjingge-ui-language',en?'en':'zh');localStorage.setItem('quarto-color-scheme',en?'alternate':'default')},en);
 const p=await ctx.newPage(),tag=width+(en?'en':'zh');
 p.on('pageerror',e=>fail.push([tag,e.message]));p.on('console',m=>{if(m.type()==='error')fail.push([tag,m.text()])});
 p.on('response',r=>{if(r.status()>=400)fail.push([tag,r.status(),r.url()])});
 p.setDefaultTimeout(16000);
 const sel=p.locator('#brain-region'),panel=p.locator('#brain-results');
 const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow');
 const settled=()=>p.waitForFunction(()=>document.querySelector('#brain-results article')&&!document.querySelector('#brain-results .brain-loading'));
 const go=async id=>{if(!await sel.isVisible())await p.locator('.atlas-toggle').tap();await sel.selectOption('task:'+id);await settled();await check()};
 try{
 await p.goto(base+'#task=nback',{waitUntil:'domcontentloaded',timeout:50000});
 await panel.locator('.brain-readout').first().waitFor();await settled();
 assert.equal(await panel.locator('article').count(),5);await check();
 await p.screenshot({path:out+'/'+tag+'.png'});
 if(width>2000){
 const rect=await panel.boundingBox();assert(Math.abs(rect.x+rect.width/2-width/2)<4);console.log(tag,'centered');return}
 const act=phone?'tap':'click';
 await panel.locator('.brain-more').last().locator('summary')[act]();
 await panel.locator('a[href*="record.html?id="]').first().waitFor();
 await panel.locator('[data-brain-key]').first()[act]();
 await go('flanker');
 assert.equal(await panel.locator('article').count(),1);
 assert(await panel.locator('article a[href*="record.html?id="]').count());
 assert(await panel.locator('article .brain-finding').innerText().then(t=>t.includes('0.038')));
 await go('pvt');
 assert.equal(await panel.locator('article').count(),4);
 await panel.locator('[data-brain-key]').first()[act]();
 const cmp=await panel.locator('.brain-tray a').getAttribute('href');
 assert.equal(new Set(new URL(cmp).searchParams.getAll('picked')).size,2);
 await go('stroop');
 assert.equal(await panel.locator('[data-brain-key*="naeser2011-p1"]').count(),0);
 assert.equal(await panel.locator('[data-brain-key*="naeser2011-p2"]').count(),4);
 await go('www');
 const memory=panel.locator('article[data-study="salehpour-2017-aging-laser"]');
 assert.equal(await memory.locator('[data-brain-key*="-4"]').count(),0);
 assert.equal(await memory.locator('[data-brain-key*="-8"]').count(),2);
 assert.match(await memory.locator('.brain-finding').first().innerText(),/5C/);
 await go('water');await panel.locator(':scope > button').last()[act]();
 await settled();assert.equal(await panel.locator('article').count(),10);
 const extra=panel.locator('article[data-study="cao-2026-target-dose"] .brain-more').last();
 await extra.locator(':scope > summary')[act]();await extra.locator('[data-brain-key]').last()[act]();
 assert.equal(new URL(await panel.locator('.brain-tray a').getAttribute('href')).searchParams.getAll('picked').length,3);
 await go('gonogo');assert.equal(await panel.locator('.brain-finding').first().innerText().then(x=>x.includes('MMSE')),false);
 await panel.locator('.brain-related button').first()[act]();await panel.locator('.brain-learn summary')[act]();
 assert((await panel.locator('.brain-learn-links a').first().getAttribute('href')).endsWith('/rh'));
 const errors=await p.evaluate(async()=>{
  const sel=document.querySelector('#brain-region'),root=document.querySelector('#brain-results'),errors=[];
  const opts=Array.from(sel.options).filter(o=>o.value.startsWith('task:'));
  for(const opt of opts){
   sel.value=opt.value;sel.dispatchEvent(new Event('change'));await Promise.resolve();
   const until=performance.now()+5000;
   while((root.querySelector('.brain-loading')||!root.querySelector('article'))&&performance.now()<until)
     await new Promise(requestAnimationFrame);
   const target=opt.textContent.split(' · ').at(-1);
   if(root.querySelector('.brain-loading')||!root.querySelector('article')||document.documentElement.scrollWidth>innerWidth+1||!root.innerText.includes(target+' '))errors.push([opt.value,target,root.innerText.slice(0,135)]);
  }
  return [opts.length,errors];
 });
 assert.equal(errors[0],98);assert.deepEqual(errors[1],[]);
 await p.goto(cmp,{waitUntil:'domcontentloaded',timeout:45000});
 await p.locator('#parameter-picked .selection-comparison[open] .group-compare-table').waitFor();
 assert.equal(await p.locator('#parameter-picked .group-compare-table thead th').count(),3);
 console.log(tag,'98 routes, title lookup, n-back/PVT, cases, water maze, right PFC, comparison OK');
 }finally{await ctx.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const [w,en] of [[1280,false],[375,true],[375,false],[1280,true],[2560,false],[3840,true]])await run(b,w,en);console.log(fail);assert.equal(fail.length,0)}finally{await b.close()}})().catch(e=>{console.log(String(e).slice(0,800),e.stack?.slice(-350),fail.slice(0,3));process.exitCode=1})
