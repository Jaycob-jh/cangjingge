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
const routes=['','library/','research/','research/tpbm-parameters.html','research/tpbm-compare.html','research/ask.html','research/tpbm-questions.html','research/personalized-networks.html','research/topic-modality-comparison.html','research/reading-intake.html','notes/','notes/daily.html','notes/field-updates.html','publications/'];
const historyPages=['tpbm-cell','sleep-closed-loop','tpbm-clinical'].map(x=>'research/history-'+x+'.html');
const failures=[],metrics=[],requests=[],selections=[];
let checks=0,responses=0;
const check=(v,...details)=>{checks++;if(!v){failures.push(details);console.error('FAIL',...details)}};
const save=(name,data)=>out&&fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(data,null,2));
async function inspect(p,route,name,en){
 const {bad,selects,overflow}=await p.evaluate(en=>{
   const bad=[],selects=[];
   const invalid=/[\u4e00-\u9fff。、]|VersionsSSRN|·BOLD|Daily reading \./;
   for(const s of document.querySelectorAll('select')){
     const text=[...s.options].map(o=>o.text.trim()),values=[...s.options].map(o=>o.value);
     for(const list of [text,values]){
       const duplicates=list.filter((v,i)=>list.indexOf(v)!==i);
       if(duplicates.length)bad.push([s.id||s.name,'duplicate',duplicates.slice(0,4)]);
     }
     if(en&&text.some(v=>invalid.test(v)))bad.push([s.id||s.name,'untranslated',text.filter(v=>invalid.test(v)).slice(0,4)]);
     if(!s.multiple&&s.size<=1){
       const {appearance,backgroundImage,fontFamily,paddingRight,lineHeight,backgroundPosition,backgroundSize}=getComputedStyle(s);
       const picker=getComputedStyle(s,'::picker-icon').display;
       const gap=parseFloat(paddingRight)-parseFloat(backgroundSize)-parseFloat(getComputedStyle(document.documentElement).fontSize)*.65;
       selects.push({id:s.id||s.name,appearance,backgroundImage,picker,fontFamily,lineHeight,backgroundPosition,paddingRight,gap,count:text.length});
       if(appearance!=='none'||(backgroundImage.match(/url\(/g)||[]).length!==1||!backgroundImage.includes('svg')||gap<8||!isFinite(gap)||(picker&&picker!=='none'))
         bad.push([s.id||s.name,'arrow',appearance,picker,paddingRight,backgroundSize]);
     }
   }
   if(en){
     const items=document.querySelectorAll('h1,h2,nav a,button,label,input,textarea,select,svg text');
     for(const el of items){
       if(el.closest('[data-lang-original=zh]')||el.matches('.lang-switch [lang=zh]'))continue;
       const texts=[el.placeholder,el.getAttribute('aria-label'),el.getAttribute('title')];
       if(el.getClientRects().length&&!el.matches('select'))texts.push(el.innerText??el.textContent);
       for(const t of texts)if(t&&invalid.test(t))bad.push([el.tagName,el.id||el.className?.toString(),t.trim().slice(0,85)]);
     }
     if(/VersionsSSRN|·BOLD|Daily reading \./.test(document.body.innerText))bad.push('punctuation');
   }
   return {bad,selects,overflow:document.documentElement.scrollWidth-innerWidth};
 },en);
 selections.push({name,route,en,selects});
 check(!bad.length,name,route,en,bad.slice(0,7));
 check(overflow<=1,name,route,'overflow',overflow);
}
async function run(browser,root,width,dark,cycle){
 const mobile=width===375,name=width+(dark?'dark':'light')+(cycle?'EN':'');
 const p=await browser.newPage({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile,colorScheme:dark?'dark':'light'});
 p.setDefaultTimeout(9000);
 await p.addInitScript(d=>{
  localStorage.setItem('cangjingge-ui-language','zh');
  localStorage.setItem('quarto-color-scheme',d?'alternate':'default');
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>window.copied=x}});
 },dark);
 p.on('response',r=>{responses++;if(r.status()>=400)check(false,name,r.status(),r.url())});
 p.on('console',m=>{if(m.type()==='error')check(false,name,p.url(),m.text().slice(0,180))});
 p.on('pageerror',e=>check(false,name,p.url(),e.message));
 p.on('request',r=>{if(r.url().includes('ebi.ac.uk/'))requests.push(new URL(r.url()).searchParams.get('query'))});
 const shot=async(el,key)=>out&&el.screenshot({path:path.join(out,name+'-'+key+'.png'),animations:'disabled'});
 const toggle=async lang=>{
   await p.locator('.lang-switch [lang='+lang+']').first().evaluate(b=>b.click());
   await p.waitForFunction(l=>document.documentElement.dataset.ui===l,lang);
   await p.waitForTimeout(240);
 };
 for(const route of [...routes,...historyPages]){
  try{
   await p.goto(root+route);
   await p.waitForSelector('.lang-switch',{state:'attached'});
   await p.waitForTimeout(420);
   if(await p.evaluate(()=>document.body.classList.contains('quarto-dark'))!==dark)await p.locator('.quarto-color-scheme-toggle').first().evaluate(e=>e.click());
   await inspect(p,route,name,false);
   for(const lang of cycle?['en','zh','en']:[]){
     await toggle(lang);
     await inspect(p,route,name,lang==='en');
   }
   if(historyPages.includes(route)){
    const fig=p.locator('.scale-figure svg');
    const stats=await fig.evaluate(svg=>{
      const box=svg.getBoundingClientRect(),rects=[...svg.querySelectorAll('text')].map(t=>t.getBoundingClientRect()).filter(t=>t.width);
      return [rects.length,rects.some(t=>t.right>box.right||t.bottom>box.bottom||t.left<box.left||t.top<box.top),
         rects.some((t,i)=>rects.slice(i+1).some(u=>t.left<u.right&&t.right>u.left&&t.top<u.bottom&&t.bottom>u.top))];
    });
    check(stats[0]>=3&&!stats[1]&&!stats[2],name,route,stats);
    await shot(fig,route.slice(9,-5));
   }
   if(route==='notes/'){
     for(const key of ['listing-date-sort','listing-date-sort-desc']){
       await p.selectOption('#listing-notes-sort',key);
       const dates=await p.locator('#listing-notes [data-listing-date-sort]').evaluateAll(a=>a.map(el=>Number(el.dataset.listingDateSort)));
       check(dates.length>1&&dates.every((val,i)=>!i||(key.endsWith('desc')?dates[i-1]>=val:dates[i-1]<=val)),name,'note dates',key);
     }
   }
   if(route==='library/'){
     const long=p.locator('#catalog-subtopic');
     if(!await long.isVisible())await p.locator('.catalog-filter-toggle').click();
     await long.evaluate(s=>{s.selectedIndex=[...s.options].findIndex(o=>o.text.includes('02.04'))});
     await shot(long,'long');
     await p.locator('.saved-searches').first().click();
     const dlg=p.locator('dialog.saved-search-dialog');
     await dlg.waitFor();await p.mouse.click(2,2);check(!(await dlg.isVisible()),name,'backdrop');
     await p.locator('.saved-searches').first().click();await p.keyboard.press('Escape');await dlg.waitFor({state:'hidden'});
   }
   if(route==='notes/field-updates.html'){
     const link=p.locator('.field-links:visible').first();
     check(await link.evaluate(el=>parseFloat(getComputedStyle(el).columnGap)>=12),name,'link gap');
     await shot(link,'links');
     await link.locator('button').click();check(await p.evaluate(()=>!!window.copied),name,'field copy');
   }
   if(route==='research/tpbm-parameters.html'){
     await p.locator('#experiment-plan').evaluate(e=>{e.open=true;document.querySelector('#plot-panel').open=true});
     const field=k=>p.locator('.plan-form [name='+k+']');
     await field('waveform').selectOption('rect');
     for(const i of [0,1]){
       await field('basis').selectOption('average');
       await p.locator('.plan-help button').nth(i).click();
       check(await field('basis').inputValue()===(i?'pulsed-average':'peak')&&await field(i?'dutyAverage':'duty').evaluate(el=>document.activeElement===el),name,'duty focus',i);
     }
   }
   if(route===''){
     await p.waitForSelector('#latest-picks article');
     check(await p.locator('#latest-picks article').count()===2,name,'two current picks');
     await p.locator('#latest-picks button').first().click();
     check(await p.evaluate(()=>window.copied?.includes('https://')&&window.copied.split('\n').length===5),name,'meeting copy');
     if(mobile){check(!await p.locator('#atlas-map').isVisible(),name,'atlas collapsed');await p.locator('.atlas-toggle').click()}
     for(const v of ['left','right','top'])await p.locator('.cortex-views [data-view='+v+']').click();
     const stage=await p.locator('.brain-stage').boundingBox();
     check(stage.width>250&&stage.height>200&&stage.x>=0&&stage.x+stage.width<=width+1,name,'brain stage',stage);
     check(await p.locator('.cortex-views button').first().evaluate(el=>el.offsetHeight<55),name,'brain view label wrap');
     await shot(p.locator('#atlas-map'),'brain');
   }
   if(cycle&&/tpbm-questions|topic-modality|personalized-networks|reading-intake/.test(route)){
     const residual=await p.locator('main').innerText();
     check(!/[\u4e00-\u9fff。、]/.test(residual),name,route,residual.split('\n').filter(t=>/[\u4e00-\u9fff。、]/.test(t)).slice(0,3));
   }
   metrics.push([name,route]);
  }catch(e){check(false,name,route,e.message.slice(0,300))}
 }
 if(cycle&&!mobile){
  try{
   await p.goto(root+'library/record.html?id=paper-3e52168acff8ea0f');
   await toggle('en');
   for(let pass=0;pass<2;pass++){
     if(pass){await p.reload();await toggle('en')}
     await p.getByRole('button',{name:'Load abstract'}).click();
     await p.waitForSelector('.record-abstract p[translate=no]',{timeout:30000});
     const text=await p.locator('.record-abstract').textContent();
     check(text.length>100&&!/<\/?\w+>/.test(text),'abstract',text.slice(0,50));
   }
   check(requests.length===1&&requests[0]==='SRC:MED AND EXT_ID:42926088','abstract request/cache',requests);
  }catch(e){check(false,'live abstract',requests,e.message.slice(0,220))}
 }
 await p.close();console.log(name,metrics.length,failures.length);
}
server.listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch({channel:'chrome'});
 const root='http://127.0.0.1:'+server.address().port+'/';
 try{
   const modes=[[1280,false,true],[375,true,false],[375,false,false],[1280,true,false],[1280,false,false],[375,true,true]];
   while(modes.length)await Promise.all(modes.splice(0,2).map(m=>run(b,root,...m)));
 }finally{
   const result={checks,responses,requests,metrics,failures};
   console.log(checks,'checks',responses,'responses',failures.length,'failed');
   save('bilingual',result);save('select-metrics',selections);
   await b.close();server.close();
   if(failures.length)process.exitCode=1;
 }
});
