// node scripts/tests/browser_search_parity.cjs http://127.0.0.1:8000/
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.argv[2];
assert(base && base.endsWith('/'));
const errors = [];
async function check(browser,width,en){
  const mobile=width<700;
  const ctx=await browser.newContext({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile});
  await ctx.addInitScript(lang=>localStorage.setItem('cangjingge-ui-language',lang),en?'en':'zh');
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  const go=url=>p.goto(base+url,{waitUntil:'domcontentloaded'});
  const at=s=>p.locator(s).first();
  await go('research/ask.html?query=808nm有没有测温');
  await at('.evidence-study-card').waitFor();
  const groups=()=>p.locator('#evidence-results [data-group-key]').evaluateAll(a=>a.map(e=>e.dataset.groupKey).sort());
  const query=async q=>{
    const box=at('#evidence-question');
    await box.fill(q);await box.press('Enter');
    await p.waitForTimeout(550);return groups();
  };
  const values=await groups();
  assert(values.length>0);
  assert.deepEqual(await query('808 nm 实测头皮温度'),[]);
  assert.deepEqual(await query('808 nm measured scalp temperature'),[]);
  assert.deepEqual(await query('808 nm 测温'),values);
  const sleep=await query('40Hz和连续光相比哪种更能改善睡眠');
  assert(sleep.length>0);
  assert.deepEqual(await query('Which improves sleep more, 40 Hz or continuous light?'),sleep);
  console.log(width,en,'matched groups',values.length,sleep.length);
  await go('library/?query=tPBM&page=2');
  const item=p.locator('.zk-catalog-card h3 a').nth(4);
  await item.waitFor();await p.waitForTimeout(600);
  await item.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await p.waitForTimeout(350);
  const y=(await item.boundingBox()).y,href=await item.getAttribute('href');
  await item.click();await p.waitForURL(/record.html/);await at('#catalog-record a').waitFor();
  await p.goBack({waitUntil:'domcontentloaded'});await item.waitFor();await p.waitForTimeout(1000);
  assert.equal(await item.getAttribute('href'),href);
  assert(Math.abs((await item.boundingBox()).y-y)<120,'restore list position');
  const openWorkspace=async()=>{
    await at('.basket-toggle').click();await at('.reading-workspace summary').click();
  };
  await openWorkspace();
  assert.equal(await p.locator('.reading-workspace a').count(),0);
  await at('.reading-workspace button').click();
  await go('library/record.html?id=paper-3e52168acff8ea0f');await at('#catalog-record a').waitFor();
  await openWorkspace();await at('.reading-workspace a[href*="paper-3e52168acff8ea0f"]').waitFor();
  await at('.reading-workspace button').click();
  assert.equal(await p.locator('.reading-workspace a').count(),0);
  console.log(width,en,'back and opt-in reading OK');
  await go('research/tpbm-compare.html');
  const cards=p.locator('.tp-cards button[data-study-id]');
  await cards.first().waitFor();assert.equal(await cards.count(),18);
  await at('.tp-more').click();assert.equal(await cards.count(),36);
  await cards.first().click();await at('.tp-outcomes summary').click();
  await at('.tp-outcomes p a').waitFor();await at('.tp-outcomes select').selectOption('4');
  console.log(width,en,'comparison OK');
  await go('research/tpbm-parameters.html#plot-panel');
  await at('.overview-dot').waitFor({state:'attached'});
  await at('#experiment-plan summary').click();
  for(const [k,v] of Object.entries({wave:1064,power:250,size:1,minutes:8}))
    await at('.plan-form [name='+k+']').fill(String(v));
  await at('.plan-checklist').waitFor();
  await at('.plan-near article').waitFor();
  assert(await at('.plan-near article').locator('a').count()>=2);
  console.log(width,en,'plan sources OK');
  await ctx.close();return [values,sleep];
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const a=await check(b,375,false),c=await check(b,1280,true);
  assert.deepEqual(a,c);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
