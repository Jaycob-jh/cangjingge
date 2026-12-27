// node scripts/tests/browser_catalog_latency.cjs http://127.0.0.1:PORT/ [baseline]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const [base, mode]=process.argv.slice(2);
assert(base && new URL(base).hostname==='127.0.0.1','Local preview required');
const baseline=mode==='baseline';
const lag=14300;
const record='library/record.html?id=paper-a0638dd939dd0976';
async function trial(b,width,scenario) {
  const mobile=width===375;
  const p=await b.newPage({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile});
  const errors=[],requests=[];
  const delay=scenario==='stall';
  const timers=new Set();
  try{
    p.setDefaultTimeout(22000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.route('**/*',async route=>{
      const u=new URL(route.request().url()), name=u.pathname.split('/').pop();
      requests.push(name);
      if(u.hostname.endsWith('chatgpt.site')){
        if(['detail','intake','palette'].includes(scenario))return; // keep the optional feed pending until teardown
        return route.fulfill({json:[]});
      }
      if(delay&&['catalog.js','catalog.json','reading-links.json'].includes(name)){
        const t=setTimeout(()=>route.continue().catch(()=>{}),lag);
        timers.add(t);return;
      }
      if(scenario==='invalid'&&name==='catalog.json')return route.fulfill({json:{}});
      if(scenario==='detail'&&name==='meeting.mjs')return;
      return route.continue();
    });
    const start=Date.now();
    if(scenario==='intake'){
      await p.goto(base+'research/reading-intake.html?id=paper-a0638dd939dd0976',{waitUntil:'commit'});
      await p.waitForFunction(()=>document.querySelector('#intake-title')?.value.length>10,null,{timeout:3200});
      assert(await p.locator('#intake-create').isDisabled());
      console.log(width,scenario,Date.now()-start);
      assert.deepEqual(errors,[]);return;
    }
    if(scenario==='palette'){
      await p.goto(base+'library/',{waitUntil:'commit'});
      await p.waitForSelector('.command-toggle',{state:'attached'});
      await p.keyboard.press('Control+k');
      await p.fill('[aria-controls="command-items"]','photobiomodulation');
      await p.waitForSelector('#command-items button small:text("论文")',{timeout:3200});
      console.log(width,scenario,Date.now()-start);
      assert.deepEqual(errors,[]);return;
    }
    await p.goto(base+(scenario==='detail'?record:'library/'),{waitUntil:'commit'});
    if(scenario==='detail'){
      await p.waitForSelector('#catalog-record a[href^="https://doi.org/"]',{timeout:3700});
      console.log(width,scenario,Date.now()-start);assert.deepEqual(errors,[]);return;
    }
    await p.waitForSelector('.zk-catalog-card[data-record]');
    const ready=Date.now()-start;
    const ids=await p.locator('.zk-catalog-card').evaluateAll(cards=>cards.map(c=>c.dataset.record));
    assert.equal(ids.length,20);
    console.log(width,scenario,ready,'ms',requests.filter(n=>n.endsWith('.bin')));
    assert.equal(requests.filter(n=>n==='catalog.json').length,1);
    assert.equal(requests.filter(n=>n==='reading-links.json').length,1);
    if(baseline)return;
    assert(ready<lag/2);
    assert.equal(requests.filter(n=>n==='catalog.bin').length,Number(delay||scenario==='invalid'));
    assert.equal(requests.filter(n=>n==='reading-links.bin').length,Number(delay));
    assert(!requests.includes('catalog.js'));
    if(mobile)await p.locator('.catalog-filter-toggle').click();
    await p.selectOption('#catalog-topic','02');
    await p.selectOption('#catalog-subtopic','02.04');
    await p.waitForFunction(()=>document.querySelector('#catalog-count').textContent.includes('匹配'));
    const n=await p.locator('#catalog-count').textContent();
    await p.locator('.lang-switch [lang=en]').click();
    await p.waitForFunction(()=>document.documentElement.dataset.ui==='en');
    assert.equal(await p.locator('#catalog-subtopic').inputValue(),'02.04');
    assert.deepEqual((await p.locator('#catalog-count').textContent()).match(/\d+/g),n.match(/\d+/g));
    await p.locator('#catalog-clear').click();
    const q=p.locator('#catalog-query');
    await q.fill('808 nm');await q.fill('TMS');await q.fill('1064 nm');await q.fill('photobiomodulation');
    await p.waitForFunction(()=>new URLSearchParams(location.search).get('query')==='photobiomodulation');
    assert(await p.locator('.zk-catalog-card').count());
    assert.deepEqual(errors,[]);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    return [ids,n];
  } finally {timers.forEach(clearTimeout);await p.close()}
}
async function delayedFeed(browser) {
  const p=await browser.newPage();
  const fake={id:'paper-00000000000aa000',doi:'10.0000/catalog-latency-test',
    title:'Catalog feed latency fixture',topics:['02','02.04']};
  let release, calls=0;
  const gate=new Promise(resolve=>{release=resolve});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  try{
    await p.route('**/papers',async r=>{
      calls++;
      await gate;
      await r.fulfill({json:[fake,fake]});
    });
    await p.goto(base+'library/',{waitUntil:'commit'});
    await p.waitForSelector('.zk-catalog-card[data-record]');
    const topicCounts=()=>p.evaluate(()=>Object.fromEntries(
      [...document.querySelectorAll('#catalog-topic option,#catalog-subtopic option,#catalog-collection option')]
        .filter(opt=>opt.value).map(opt=>[opt.value, Number(opt.textContent.match(/\((\d+)\)$/)?.[1])])));
    const before=await topicCounts();
    const data=await (await p.request.get(base+'assets/catalog.json')).json();
    for(const [id,n] of Object.entries(before)){
      assert.equal(n,data.records.filter(r=>r.topics.some(t=>t===id||t.startsWith(id+'.'))).length,id);
    }
    await p.selectOption('#catalog-topic','02');
    await p.selectOption('#catalog-subtopic','02.04');
    await p.fill('#catalog-query',fake.title);
    await p.waitForFunction(()=>location.search.includes('latency'));
    release();
    await p.waitForSelector('[data-record="'+fake.id+'"]');
    assert.equal(await p.locator('.zk-catalog-card').count(),1);
    assert.equal((await topicCounts())['02.04'],before['02.04']+1);
    assert.equal(await p.inputValue('#catalog-subtopic'),'02.04');
    assert.equal(calls,1);
    await p.goto(base+'library/record.html?id='+fake.id);
    await p.waitForFunction(t=>document.querySelector('h1')?.textContent===t,fake.title);
    assert.deepEqual(errors,[]);
    console.log(Object.keys(before).length,'counts, deduplication, active filter and online-only link OK');
  }finally{release();await p.close()}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
   if(!baseline)await delayedFeed(browser);
   for(const w of [375,1280]){
     if(baseline){await trial(browser,w,'stall');continue}
     const a=await trial(browser,w,'healthy');
     assert.deepEqual(await trial(browser,w,'stall'),a);
     assert.deepEqual(await trial(browser,w,'invalid'),a);
     await trial(browser,w,'detail');
     await trial(browser,w,'intake');
     await trial(browser,w,'palette');
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
