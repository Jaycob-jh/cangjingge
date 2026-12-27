// After scripts/build_site.py: node scripts/tests/browser_sprint.cjs (Playwright and Chrome).
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const base=path.resolve(process.env.SITE_DIR||'docs'),out=process.env.QA_OUT;
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const name=path.resolve(base,'.'+p+(p.endsWith('/')?'index.html':''));
 if(!name.startsWith(base+path.sep)||!fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return}
 const type={mjs:'text/javascript',js:'text/javascript',css:'text/css',svg:'image/svg+xml',html:'text/html',json:'application/json',woff2:'font/woff2',webp:'image/webp'}[name.split('.').pop()];
 res.setHeader('Content-Type',(type||'application/octet-stream')+';charset=utf-8');fs.createReadStream(name).pipe(res);
});
const network={responses:0,httpErrors:0,consoleErrors:0,pageErrors:0};
const errors=[],check=(ok,msg)=>{if(!ok){errors.push(msg);console.error('FAIL',msg)}};
const save=(name,obj)=>out&&fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(obj,null,2));
const snap=async(page,name)=>{if(out)await page.screenshot({path:path.join(out,name+'.png')})};
const record='library/record.html?id=paper-3284eaa3fac63ef7';
const routes=['','library/',record,'notes/','notes/daily.html','publications/','research/reading-intake.html','research/tpbm-parameters.html?query=808+nm+测温','research/ask.html?query=808nm有没有测温','research/tpbm-compare.html?selected=shahdadian-2022','research/topic-modality-comparison.html'];
const wait=p=>p.waitForTimeout(280);
async function suite(browser,root,width,lang,dark){
 const name=width+lang+(dark?'Dark':'Light'),mobile=width===375;
 const context=await browser.newContext({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile,colorScheme:dark?'dark':'light'});
 await context.addInitScript(([lang,dark])=>{
  localStorage.setItem('cangjingge-ui-language',lang);localStorage.setItem('quarto-color-scheme',dark?'alternate':'default');
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.tempCopy=s,write:async ([item])=>{window.richCopy=await (await item.getType('text/html')).text()}}});
 },[lang,dark]);
 const page=await context.newPage();page.setDefaultTimeout(24000);
 page.on("response",r=>{
  network.responses++;
  if(r.status()>=400){
   network.httpErrors++;
   check(false,name+" HTTP "+r.status()+" "+r.url());
  }
 });
 let route,requests;
 page.on('console',m=>{
  if(m.type()==='error'){
   network.consoleErrors++;
   check(false,name+' '+route+' '+m.text().slice(0,185));
  }
 });
 page.on('pageerror',e=>{
  network.pageErrors++;
  check(false,name+' '+route+' '+e.message);
 });
 page.on('request',r=>requests?.push(new URL(r.url()).pathname));
 async function go(url){
  route=url;requests=[];
  const response=await page.goto(root+url);check(response.status()===200,name+' '+url);
  await page.waitForSelector('.lang-switch',{state:'attached'});
  const isDark=()=>page.locator('body').evaluate(el=>el.classList.contains('quarto-dark'));
  if((await isDark())!==dark)await page.locator('.quarto-color-scheme-toggle').first().evaluate(e=>e.click());
  await wait(page);check((await isDark())===dark,name+' theme '+route);
  if(url.startsWith('research/tpbm-parameters'))await page.waitForFunction(()=>/\d/.test(document.querySelector('#parameter-status')?.textContent));
  if(url.startsWith('research/ask'))await page.waitForSelector('.match-basis',{state:'attached'});
  if(url.startsWith('research/tpbm-compare'))await page.waitForSelector('.tp-table',{state:'attached'});
 }
 const stats=[];
 for(const [i,url]of routes.entries()){
  if(width>1500&&i>1)break;
  if(process.env.FLOWS_ONLY)break;
  try{
   await go(url);
   const label=name+' '+url;
   if(url===record){
    const p=page.locator('.record-abstract p').first();await p.waitFor();
    await page.waitForFunction(lang=>document.querySelector('.record-abstract p')?.textContent.includes(lang==='en'?'22 healthy':'22 名健康'),lang);
   }
   if(i===1||i===2)for(const suffix of ['catalog.json','catalog-search.mjs'])check(requests.filter(x=>x.endsWith('/'+suffix)).length===1,label+' '+suffix);
   const metrics=await page.evaluate(()=>{
    const $$=s=>[...document.querySelectorAll(s)],css=s=>document.querySelector(s)&&getComputedStyle(document.querySelector(s));
    const boxes=$$('select').map(e=>{
      const s=getComputedStyle(e),r=e.getBoundingClientRect();
      return [e.id||e.name,r.height,s.appearance,s.backgroundImage!=='none',e.scrollHeight-e.clientHeight,Math.round(r.right-innerWidth),s.backgroundImage,s.webkitAppearance,
       parseFloat(s.paddingInlineEnd)/parseFloat(css('html').fontSize),s.backgroundPosition,s.backgroundRepeat,
       e.offsetWidth, e.selectedOptions[0]?.text, getComputedStyle(e,'::after').content];
    });
    const fieldHeights=$$('#catalog-query,#publication-query,#intake-doi,#intake-title,#recommendation-query,#listing-notes .quarto-listing-filter input,.tp-filters input,.parameter-condition input').filter(e=>e.offsetWidth).map(e=>[e.id,e.getBoundingClientRect().height]);
    const main=document.querySelector('main').getBoundingClientRect();
    return {boxes,fieldHeights,space:[main.x,innerWidth-main.right],overflow:document.documentElement.scrollWidth-innerWidth,
     daily:css('.recommendation-controls')?.backgroundColor,menu:css('.navbar-toggler-icon')?.backgroundImage,menuVisible:document.querySelector('.navbar-toggler-icon')?.offsetWidth,
     sticky:css('.tp-sticky-header thead th')?.backgroundColor,language:document.documentElement.dataset.ui,
     topics:$$('#recommendation-topic option').map(e=>e.textContent),status:document.querySelector('#evidence-status,#parameter-status')?.innerText,
     english:$$('main button,main select option,main .record-topline,main .match-basis summary,main .evidence-groups h2,main .record-highlights dt').filter(e=>e.offsetWidth||e.closest('select')?.offsetWidth).map(e=>e.textContent.trim()).filter(t=>/[\u4e00-\u9fa5]/.test(t))};
   });
   stats.push({url,...metrics});check(metrics.language===lang,label+' language');
   check(metrics.overflow<=1,label+' overflow '+metrics.overflow);
   for(const box of metrics.boxes){
    check(box[2]==='none'&&box[7]==='none'&&box[6].includes('image/svg+xml')&&box[6].split('url(').length===2&&box[8]>=2.39&&box[9].endsWith('50%')&&box[10]==='no-repeat'&&box[13]==='none',label+' select style '+box);
    if(box[11])check(box[1]===44&&box[4]<=1&&box[5]<=1,label+' select bounds '+box[0]);
   }
   if([1,3,4,5,6,7,9].includes(i))check(metrics.boxes.length>0,label+' missing select');
   if(i===3)check(metrics.boxes.some(b=>b[0]==='listing-notes-sort'),label+' sort select');
   if(i===0){
     const issues=JSON.parse(fs.readFileSync(path.join(base,'assets/home-feed.json'),'utf8')).issues;
     const links=page.locator('#home-recent a');
     check(issues.length>0 && await links.count()===issues.length,label+' latest question count');
     for(const [j,issue] of issues.entries()){
       const link=links.nth(j),text=(await link.innerText()).replace(issue.date,'').trim();
       check((await link.getAttribute('href')).endsWith('/'+issue.slug+'.html') && await link.locator('time').innerText()===issue.date,label+' question and date');
       check(lang==='en'?/[a-z]/i.test(text)&&!/[一-鿿]/.test(text):text===issue.title,label+' question title '+text);
     }
   }
   if(i===8){
    const body=await page.locator('#evidence-results').textContent();
    check(!/Measured · (Thermo|ExVivo|Cell)/.test(body),label+' raw temperature');
    if(lang==='en')check(body.includes('Li et al.')&&!/[A-Za-z] *等\s*·/.test(body),label+' author');
    if(lang==='zh')check(body.includes('实测温度'),label+' measurement');
   }
   for(const f of metrics.fieldHeights)check(f[1]===44,label+' input '+f);
   if(dark&&i===4)check(metrics.daily&&!/255, 255, 255|rgba\(0, 0, 0, 0\)/.test(metrics.daily),label+' controls');
   if(mobile&&dark)check(metrics.menuVisible&&metrics.menu?.includes('e3efff'),label+' menu');
   if(i===9&&!mobile)check(/^rgb\(/.test(metrics.sticky),label+' sticky');
   if(lang==='en')check(!metrics.english.some(t=>t!=='中文'),label+' untranslated controls '+metrics.english.join(', '));
   if(i===10&&lang==='en')check((await page.locator('main').innerText()).includes('Nine design choices') && (await page.locator('#TOC').textContent()).includes('Nine design choices'),label+' translated article and contents');
   if(i===4&&lang==='en')check(new Set(metrics.topics).size===metrics.topics.length&&!metrics.topics.some(t=>t.includes('超声')),label+' topics');
   if(i===8&&lang==='en')check(metrics.status.includes('reviewed full text')&&!/[\u4e00-\u9fa5]/.test(metrics.status),label+' evidence summary');
   if(i===3)check(await page.locator('.card .basket-add').count()>0,label+' note action');
   if(width>1500)check(Math.abs(metrics.space[0]-metrics.space[1])<4,label+' centering '+metrics.space);
   if([0,1,3,4,5,6,7,8,9].includes(i))await snap(page,name+'-'+i);
   if(mobile&&i===0){
     const openMap=page.locator('.atlas-toggle');
     check(!await page.locator('#atlas-map').isVisible(),label+' collapsed map');
     await openMap.click();
     await page.locator('#atlas-map #brain-region').first().waitFor({timeout:3500});
     check(await openMap.getAttribute('aria-expanded')==='true',label+' expanded map');
     await openMap.click();
   }
   if(mobile&&i===9){
     const more=page.locator('.tp-filter-toggle'),wave=page.locator('.tp-filters select[name=wave]');
     check(!await wave.isVisible(),label+' filters hidden');
     await more.click();
     await wave.selectOption({index:1});
     await more.click();
     check((await more.innerText()).includes('(1)'),label+' active filter count');
   }
   if(i===4 && lang==='zh'){
     const preview=page.locator('[id="2026-12-26-d3ed2a78be1f86bb"] .digest-peek');
     if(await preview.count())check((await preview.textContent()).includes('14.8%')&&(await preview.textContent()).includes('7.7%'),label+' emphasized results');
   }
   if(i===1&&width<=1280){
    if(mobile){
      const toggle=page.locator('.catalog-filter-toggle');
      check(await toggle.getAttribute('aria-expanded')==='false',label+' filters initially collapsed');
      await toggle.click();
      check(await page.locator('#catalog-topic').isVisible(),label+' filters opened');
    }
    await page.locator('#catalog-topic').selectOption('02');
    const sub=page.locator('#catalog-subtopic');
    await sub.selectOption('02.04');
    await wait(page);
    if(out)await sub.screenshot({path:path.join(out,name+'-long.png')});
    check(await sub.evaluate(e=>e.selectedOptions[0].text.includes('02.04')),label+' long choice');
   }
  }catch(e){check(false,name+' '+url+' '+e.message.slice(0,160))}
 }
 save(name,stats);console.log('checked',name,stats.length);

 if(width<=1280&&!process.env.FLOWS_ONLY){
  try{
   await go('research/ask.html?query=测温');
   const results=page.locator('#evidence-results');
   const text=await results.innerText();
   const expected=lang==='zh'?['实测温度','离体实测','细胞实测']:['Measured temperature','Ex vivo measurement','Cell measurement','Li et al.'];
   check(expected.every(t=>text.includes(t))&&!/Measured · (Thermo|Cell|ExVivo)/.test(text),name+' temperature labels');
   const paragraph=page.locator('.evidence-study-card').first().locator('p').first();
   await paragraph.evaluate(e=>e.textContent='这是一段仅用于检查英文模式语言标记的中文摘要。');
   if(lang==='en'){
     await page.waitForFunction(()=>getComputedStyle(document.querySelector('.evidence-study-card p'),'::before').content.includes('CN original'));
     check((await paragraph.innerText())==='这是一段仅用于检查英文模式语言标记的中文摘要。','language badge is separate from text');
     await page.locator('.lang-switch [lang=zh]').first().click();
     await wait(page);
     // The search renders fresh cards on language change, replacing the test paragraph.
     check(await paragraph.evaluate(e=>document.documentElement.dataset.ui==='zh'&&!getComputedStyle(e,'::before').content.includes('CN original')&&!e.innerText.includes('Chinese original')&&/[一-龥]/.test(e.closest('.evidence-study-card').innerText)),'restore Chinese');
     check(await results.evaluate(el=>['实测温度','离体实测','细胞实测'].every(s=>el.innerText.includes(s))),'restore temperature labels');
   }
  }catch(e){check(false,name+' temperature and language '+e.message.slice(0,140))}
 }
 if(width===1280&&lang==='zh'&&!dark&&!process.env.SKIP_FLOWS){
  const action=async(label,fn)=>{try{await fn();console.log('done',label)}catch(e){check(false,label+' '+e.message.slice(0,220))}};
  await action('metadata',async()=>{
   await go('notes/daily.html');await page.waitForSelector('.recommendation-card .meeting-copy',{state:'attached'});
   const daily=await page.evaluate(async()=>{
    const out=[];
    for(const el of document.querySelectorAll('.recommendation-card')){
     const btn=el.querySelector('.meeting-copy');window.tempCopy='';await btn.onclick();
     const s=window.tempCopy;
     out.push([el.querySelector('details').id,s.split('\n')[2],s.includes('[藏经阁]'),s.includes('作者及年份待核')]);
    }return out;
   });
   const n=daily.filter(a=>a[3]).length;console.log('daily',daily.length,n,daily.find(a=>a[0]==='2026-12-22-e72dafa7a6714972'));
   save('metadata',daily);check(daily.length>=399&&n<122&&daily.every(a=>a[2])&&daily.slice(-399).every(a=>!a[1].includes('待核'))&&daily.find(a=>a[0]==='2026-12-22-e72dafa7a6714972')[1].includes('Howard'),'citation regression');
  });
  await action('online abstract text and bilingual summary',async()=>{
   await go('library/record.html?id=paper-002538e95a8d7099');
   await page.waitForSelector('.record-abstract p[translate=no]');
   const abstracts=page.locator('.record-abstract p'),before=await abstracts.allTextContents();
   await page.locator('.lang-switch [lang=en]').first().click();await wait(page);
   check(before[0].includes('Photobiomodulation')&&JSON.stringify(before)===JSON.stringify(await abstracts.allTextContents()),'original English abstract changed');
   await page.route('**/catalog-abstracts/info-*.json',r=>r.fulfill({json:{}}));
   await go(record);await page.waitForSelector('.record-abstract p');
   await page.locator('.lang-switch [lang=en]').first().click();
   await page.waitForFunction(()=>document.querySelector('.record-abstract p')?.innerText.includes('22 healthy'));
   await page.locator('.lang-switch [lang=zh]').first().click();await wait(page);
   check((await page.locator('.record-abstract p').innerText()).includes('22 名健康'),'summary translation');
   await page.unroute('**/catalog-abstracts/info-*.json');
  });
  await action('catalog parameter routing',async()=>{
   await go('library/');
   for(const [q,n] of [['808 nm 测温',2],['40赫兹',19],['F4',11],['完成12次',0],['计划12次',3]]){
    await page.locator('#catalog-query').fill(q);
    await page.waitForFunction(q=>new URL(location.href).searchParams.get('query')===q,q);
    const text=await page.locator('#catalog-count').innerText();
    console.log(q,text);
    check(text.includes('匹配 '+n+' 条'),q+' catalog '+text);
   }
  });
  await action('home chips',async()=>{
   await go('');const input=page.locator('#home-search [name=query]');
   await input.fill('808 nm 测温');
   await page.locator('.intent-bar button[aria-label*="测温"]').first().click();
   check(await input.inputValue()==='808 nm','home chip removal');
   await input.fill('808 nm 霜花xyz');await page.locator('.intent-bar small').waitFor();
  });
  await action('palette',async()=>{
   await go('');await page.keyboard.press('Control+k');
   for(const q of ['F3','F4']){
    await page.locator('.command-menu input').fill(q);
    await page.locator('#command-items').getByText(/Are we really targeting/).waitFor();
    check(!/<span|<\/span>/i.test(await page.locator('#command-items').innerText()),q+' clean title');
   }
   await page.locator('.command-menu input').fill('2026');await page.waitForSelector('#cmd-0');
   check(!(await page.locator('#cmd-0').innerText()).includes('nm'),'2026 nm');await page.keyboard.press('Enter');await page.waitForURL('**/library/?query=2026');
  });
  await action('parameter transfer',async()=>{
   await go('research/tpbm-parameters.html?query=1064+nm+未知自定义词');
   check((await page.locator('main').innerText()).includes('未筛选：未知自定义词'),'unknown phrase');
   await go('research/tpbm-parameters.html?query=1064nm');
   for(const id of ['36317341','39950176'])await page.locator('#parameter-results [data-parameter-pick^="'+id+':"]').first().click();
   await page.locator('#parameter-picked-header button,#parameter-picked .parameter-picked-header button').first().click();
   await page.locator('#parameter-picked a[href*="selected="]').click();await page.waitForSelector('.tp-table',{state:'attached'});
   const th=await page.locator('.tp-table-wrap th[scope=col]').allTextContents();
   console.log('comparison',th);check(th.length===3&&th.join('').includes('Barrett')&&th.join('').includes('仅参数记录'),'fallback');
   await snap(page,'mixed');
  });
  await action('matrix',async()=>{
   await go('research/tpbm-parameters.html?query=808+nm+测温&view=table');
   const box=page.locator('.matrix-actions');await box.waitFor();
   await box.getByText('Word / Excel').click();
   await page.waitForFunction(()=>window.richCopy?.includes('<table')&&window.richCopy.includes('808'));
   for(const format of ['CSV','Markdown']){
    const pending=page.waitForEvent('download');await box.getByText(format,{exact:true}).click();
    const text=fs.readFileSync(await (await pending).path(),'utf8');
    check(text.includes('808')&&text.includes('https://')&&text.includes('测温'),format);
   }
   await page.locator('#parameter-filter-chips .intent-pair button').filter({hasText:'×'}).first().click();check(!page.url().includes('f_temperature='),'remove temperature');
  });
  await action('methods',async()=>{
   await go('research/tpbm-parameters.html?query=1064nm#experiment-plan');
   await page.locator('#experiment-plan').evaluate(e=>{e.open=true;document.querySelector('#plot-panel').open=true});
   const field=k=>page.locator('.plan-form [name="'+k+'"]');
   await field('basis').selectOption('pulsed-average');
   for(const [k,v] of Object.entries({wave:1064,size:2,power:250,dutyAverage:50,hz:40,minutes:8,scalp:'F4',apparatus:'Device A'}))await field(k).fill(String(v));
   await page.locator('[data-methods=en]').click();const out=page.locator('.methods-editor output');
   await field('power').fill('500');
   const example=await out.innerText();
   check(example.includes('will be 250 mW/cm²')&&example.includes('will be 120 J/cm²'),'planned 250 / 120');
   await field('power').fill('250');
   const plan=await out.innerText();
   check(plan.includes('will be 125 mW/cm²')&&plan.includes('will be 60 J/cm²')&&!plan.includes(' was '),'future tense');
   check(plan.includes('will be delivered')&&!plan.includes('rectangular'),'stage and unspecified');
   await field('stage').selectOption('performed');await field('waveform').selectOption('rect');await field('basis').selectOption('peak');await field('duty').fill('50');
   const past=await out.innerText();check(past.includes('was delivered')&&past.includes('30 J/'),'peak and stage');
   await field('waveform').selectOption('other');check((await page.locator('.method-check').innerText()).includes('conflict'),'conflict check');
  });
  await action('library saved searches',async()=>{
   await go('library/?query=1064+nm&topic=02&subtopic=02.04');
   const list=page.locator('.saved-searches'),dialog=page.locator('.saved-search-dialog');
   await list.click();check(await dialog.isVisible()&&await dialog.innerText().then(v=>v.includes('暂无已保存')),'empty list');
   await page.keyboard.press('Escape');
   page.once('dialog',d=>d.accept('test library'));
   await page.locator('.save-filter').click();
   await wait(page);
   check((await list.innerText()).includes('1')&&(await page.locator('.save-filter').innerText())==='保存当前检索','save count');
   await list.click();await snap(page,'saved-list');
   const contrast=await dialog.locator('.scope-label').evaluate(el=>{
    const style=getComputedStyle(el);
    const luminance=color=>color.match(/\d+/g).map(v=>v/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const values=[style.color,style.backgroundColor].map(luminance);
    return (Math.max(...values)+.05)/(Math.min(...values)+.05);
   });
   check(contrast>=4.5,'saved search badge contrast '+contrast);
   check((await dialog.locator('.scope-label').innerText())==='文献库','scope');
   const href=new URL(await dialog.locator('a').evaluate(a=>a.href));
   check(href.searchParams.get('query')==='1064 nm'&&href.searchParams.get('subtopic')==='02.04','saved query');
   await dialog.locator('a').click();await page.waitForSelector('#catalog-results .zk-catalog-card');
   await list.click();await dialog.getByText('移除',{exact:true}).click();
   check((await list.innerText()).includes('0'),'removed');
   await page.keyboard.press('Escape');
   await page.locator('.lang-switch [lang=en]').first().click();
   await wait(page);
   check((await list.innerText())==='Saved searches (0)','English list count');
   await page.locator('.lang-switch [lang=zh]').first().click();
   await wait(page);
  });
  await action('save',async()=>{
   await go('research/tpbm-parameters.html?query=808+nm+测温');
   page.once('dialog',d=>d.accept('test search'));await page.locator('.save-filter').first().evaluate(e=>e.click());await wait(page);
   await go('');await page.locator('.home-saved summary').click();await page.locator('.home-saved a').first().waitFor();
   check((await page.locator('.home-saved a').first().getAttribute('href')).includes('f_temperature=Yes'),'saved filters');
   await page.locator('.basket-toggle').first().click();await page.locator('.backup-controls').waitFor();
   const pending=page.waitForEvent('download');await page.locator('.backup-controls button').first().click();const file=await (await pending).path();
   await page.evaluate(()=>localStorage.removeItem('cangjingge-searches-v1'));await page.locator('.backup-controls input').setInputFiles(file);await wait(page);
   check(await page.evaluate(()=>localStorage.getItem('cangjingge-searches-v1')?.includes('test search')),'backup import');
  });
 }
 await context.close();
}
server.listen(0,'127.0.0.1',async()=>{
 const root='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
 try{
  const cases=[[1280,'zh',false],[1280,'zh',true],[1280,'en',false],[375,'zh',true],[375,'en',false],[375,'zh',false],[2560,'zh',false],[3840,'en',true]];
  if(process.env.FLOWS_ONLY)cases.length=1;
  for(let i=0;i<cases.length;i+=3)await Promise.all(cases.slice(i,i+3).map(c=>suite(browser,root,...c)));
  console.log('network',network);save('network',network);
  console.log('failures',errors.length);save('errors',errors);if(errors.length)process.exitCode=1;
 }finally{await browser.close();server.close()}
});
