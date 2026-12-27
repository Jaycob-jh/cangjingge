const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [375,1280]){
 const ctx=await browser.newContext({viewport:{width,height:width===375?812:800},isMobile:width===375,hasTouch:width===375,permissions:['clipboard-read','clipboard-write']});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const base=process.argv[2];
 await p.goto(base+'notes/field-updates.html');
 await p.waitForSelector('#field-kind option',{state:'attached'});
 const visible=p.locator('.field-card:visible'), all=await visible.count();
 const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await check();
 console.log(width,all,await p.locator('#field-status').innerText(),await p.locator('header').first().evaluate(e=>e.offsetHeight));
 await p.locator('[data-topic="tpbm"]').first().click();
 const n=await visible.count();assert(n>0&&n<all);
 await p.reload();await p.waitForSelector('#field-reset');assert.equal(await visible.count(),n);
 await p.click('#field-reset');
 await p.selectOption('#field-date',{index:1});
 const v=await visible.first().getAttribute('data-kind');
 await p.selectOption('#field-kind',v);assert(await visible.count()>0);
 await p.fill('#field-query','zznothingzz');assert.equal(await visible.count(),0);
 await p.click('#field-reset');
 // The daily reading archive and the field feed have different inclusion rules.
 const doi=await p.locator('.field-card[data-identity^="10."]').first().getAttribute('data-identity');
 await p.fill('#field-query','https://doi.org/'+doi);assert.equal(await visible.count(),1);
 assert.equal(await visible.first().getAttribute('data-identity'),doi);
 await visible.locator('.field-links button').click();
 const url=await p.evaluate(()=>navigator.clipboard.readText());assert(url.includes('#field-'));
 await p.goto(url);await p.waitForSelector('.field-card:target');
 await p.locator('.lang-switch [lang=en]').first().evaluate(b=>b.click());
 await check();console.log(await p.locator('main').innerText().then(t=>t.slice(0,380)));
 assert.equal(await p.locator('.field-summary:visible').count(),0);
 await visible.first().locator('summary').click();assert.equal(await p.locator('.field-summary:visible').count(),1);
 await p.locator('.lang-switch [lang=zh]').first().evaluate(b=>b.click());
 assert.equal(await p.locator('.field-summary:visible').count(),all);
 const daily=p.locator('a[data-en^="Daily"]').first(),href=await daily.getAttribute('href');
 const popup=(await daily.getAttribute('target'))==='_blank'?p.waitForEvent('popup'):null;
 await daily.click();const dest=popup?await popup:p;await dest.waitForSelector('details[id="'+href.split('#')[1]+'"][open]');
 assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
