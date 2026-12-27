// Run against a preview or the public site. No writes to the shared catalog.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2];
assert(base?.endsWith('/'));
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
   const noJS=await browser.newContext({javaScriptEnabled:false,viewport:{width:375,height:812}});
   const bare=await noJS.newPage();
   await bare.goto(base,{waitUntil:'domcontentloaded'});
   const links=await bare.locator('#latest-picks article a').evaluateAll(a=>a.map(x=>x.href));
   assert.equal(links.length,4);
   assert(links[0].includes('notes/daily.html?date=')&&links[2].includes('notes/field-updates.html#'));
   assert(links[1].startsWith('https:')&&links[3].startsWith('https:'));
   assert.equal(await bare.locator('#home-counts b').count(),3);
   assert.equal(await bare.locator('#home-recent a').count(),2);
   assert(await bare.locator('#latest-picks strong').first().isVisible());
   // With scripts disabled DOMContentLoaded can precede the external CSS.
   await bare.waitForLoadState('load');
   assert(!await bare.locator('.atlas-scene').isVisible());
   await noJS.close();
   console.log('static highlights and sources OK');
   for(const width of [375,1280]){
     const phone=width===375,ctx=await browser.newContext({viewport:{width,height:phone?812:800},isMobile:phone,hasTouch:phone});
     const errors=[],requests=[];
     const p=await ctx.newPage();
     p.on('request',r=>requests.push(r.url()));
     p.on('pageerror',err=>errors.push(String(err)));
     p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])});
     p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
     await p.goto(base);
     await p.locator('#latest-picks button').first().waitFor();
     assert.deepEqual(await p.locator('#latest-picks article a').evaluateAll(a=>a.map(x=>x.href)),links);
     assert(!requests.some(u=>/home-feed\.json|bootstrap-icons\.woff/.test(u)));
     if(phone)assert(!requests.some(u=>/brain-(search|tasks)\.mjs|cortex(-regions)?\.bin/.test(u)));
     for(const lang of ['en','zh']){
       await p.locator('.lang-switch [lang='+lang+']').first().click();
       await p.waitForFunction(l=>document.documentElement.dataset.ui===l,lang);
       assert.equal(await p.locator('#latest-picks article').count(),2);
       assert.equal(await p.locator('#latest-picks article a').nth(1).innerText(),lang==='en'?'Source':'原文');
     }
     await p.locator('#quarto-search button').first().click();
     await p.waitForSelector('input.aa-Input:visible');
     await p.keyboard.press('Escape');
     await p.goto(base+'notes/daily.html');
     await p.waitForSelector('#recommendation-results details');
     assert(!requests.some(u=>u.includes('tex-chtml.js')||u.includes('polyfill.min.js')));
     assert.deepEqual(errors,[]);
     console.log(width,'links, language switch, global search, optional assets OK');
     await ctx.close();
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
