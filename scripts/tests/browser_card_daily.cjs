// node scripts/tests/browser_card_daily.cjs <site root ending with />
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2];
assert(base?.endsWith('/'));
async function check(browser,width){
 const mobile=width<700;
 const ctx=await browser.newContext({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 const p=await ctx.newPage();
 const errors=[],files=[];
 p.on('request',r=>files.push(new URL(r.url()).pathname.split('/').pop()));
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
 await ctx.addInitScript(()=>{
   localStorage.setItem('cangjingge-ui-language','en');
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.testClipboard=s}});
 });
 const go=async url=>{
   files.length=0;
   await p.goto(base+url,{waitUntil:'commit'});
   await p.waitForFunction(()=>document.documentElement?.dataset.ui==='en');
 };
 const toggle=async lang=>{
   await p.locator('.lang-switch [lang='+lang+']').click();
   await p.waitForFunction(l=>document.documentElement?.dataset.ui===l,lang);
 };
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 try{
   await go('library/tpbm/ma-2026.html');
   const table=p.locator('.tp-study-fields');
   const en=await table.innerText();
   const copy=p.locator('.tp-study-actions .meeting-copy');
   await copy.click();
   await p.waitForFunction(()=>window.testClipboard?.includes('https://doi.org/')&&window.testClipboard.includes('Source'));
   const scope=await p.evaluate(()=>window.testClipboard.split('\n').find(l=>l.includes('Reading scope:')));
   assert(scope&&!/[\u4e00-\u9fff]/.test(scope),scope);
   await toggle('zh');assert.notEqual(await table.innerText(),en);
   await toggle('en');assert.equal(await table.innerText(),en);
   assert(!files.some(f=>['parameter-english.mjs','study-english.mjs','tpbm-studies.json','catalog.json'].includes(f)));
   await fit();
   await go('notes/daily.html');
   await p.locator('.digest-preview-en').first().waitFor({state:'attached'});
   const date=p.locator('#recommendation-date');
   const early=await p.locator('.recommendation-day').last().getAttribute('data-day');
   await date.fill(early);await date.dispatchEvent('change');
   const visible=p.locator('.recommendation-entry:visible > details').first();
   await visible.locator('summary').first().click();
   const source=visible.locator('.digest-meta summary');
   await p.waitForFunction(()=>[...document.querySelectorAll('.digest-meta summary')].some(s=>s.getClientRects().length&&s.textContent==='Sources and reading scope'));
   const id=await visible.getAttribute('id');
   await source.click();
   // Test reopening after a language change before the next paint.
   assert(await visible.evaluate(async d=>{
     d.open=false;
     document.querySelector('.lang-switch [lang=zh]').click();
     d.open=true;
     await new Promise(requestAnimationFrame);
     return d.querySelector('.digest-meta summary').textContent==='核对来源与阅读范围';
   }));
   assert.equal(await source.textContent(),'核对来源与阅读范围');
   assert.equal(await date.inputValue(),early);
   await visible.locator('summary').first().click();
   await toggle('en');
   await visible.locator('summary').first().click();
   await p.waitForFunction(key=>document.getElementById(key).querySelector('.digest-meta summary').textContent==='Sources and reading scope',id);
   await p.locator('#recommendation-reset').click();
   await p.locator('#recommendation-more').click();
   await fit();
   await go('notes/daily.html#'+id);
   await p.waitForFunction(key=>document.getElementById(key)?.open&&document.getElementById(key).querySelector('.digest-meta summary')?.textContent==='Sources and reading scope',id);
   await go('library/record.html?id=paper-3f94c35071a2bc84');
   const box=p.locator('.catalog-evidence');
   await box.waitFor();
   assert(!files.includes('parameter-english.mjs')&&!files.includes('study-english.mjs'));
   await toggle('zh');
   await box.locator('summary').first().click();
   const select=box.locator('select');
   await select.waitFor();
   const key=await select.inputValue(),zh=await box.locator('dt').first().textContent();
   await toggle('en');await p.waitForFunction(text=>document.querySelector('.catalog-evidence dt')?.textContent!==text,zh);
   assert.equal(await select.inputValue(),key);
   await toggle('zh');assert.equal(await box.locator('dt').first().textContent(),zh);
   await fit();assert.deepEqual(errors,[]);
   console.log(width,'study copy and switch, hidden archive, deep link, filter, expansion and group selection OK');
 }finally{await ctx.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(const w of [375,1280])await check(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
