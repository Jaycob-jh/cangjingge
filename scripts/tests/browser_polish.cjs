// Run after build_site.py. Supply the URL of the built docs root (including the trailing slash).
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2],out=process.env.QA_OUT;
if(!base?.endsWith('/'))throw Error('Supply the docs URL ending in /');
const routes=['','library/','research/ask.html?query=808nm','research/tpbm-parameters.html','research/tpbm-compare.html','people/','notes/field-updates.html','notes/questions.html','notes/issues/2026-12-27-parkinson-motor-markers.html','research/questions/seizure-endpoints.html','research/questions/pain-response-timing.html','research/history-tpbm-cell.html','research/history-tms.html','research/topic-modality-comparison.html','research/history-sleep-closed-loop.html','research/history-tpbm-clinical.html','research/history-tes.html','research/tpbm-questions.html','library/record.html?id=paper-a0638dd939dd0976','notes/daily.html','library/record.html?id=paper-3e52168acff8ea0f','research/ask.html'];
const failures=[];let checks=0,responses=0;
async function run(browser,width){
 const mobile=width===375,p=await browser.newPage({viewport:{width,height:mobile?812:800},isMobile:mobile,hasTouch:mobile});
 p.setDefaultTimeout(8000);
 p.setDefaultNavigationTimeout(40000);
 let here;
 const check=(v,...why)=>{checks++;if(!v){failures.push([width,here,...why]);console.error('FAIL',width,here,...why)}};
 p.on('response',r=>{responses++;if(r.status()>=400)check(false,r.status(),r.url())});
 p.on('console',m=>{if(m.type()==='error')check(false,m.text())});
 p.on('pageerror',e=>check(false,e.message));
 const toggle=async lang=>{
  await p.locator('.lang-switch [lang='+lang+']').first().click();
  await p.waitForFunction(l=>document.documentElement.dataset.ui===l,lang);
  await p.waitForTimeout(180);
 };
 const shot=async tag=>{if(out)await p.screenshot({path:path.join(out,'polish-'+width+'-'+tag+'.png'),animations:'disabled'})};
 for(here of routes)try{
  await p.goto(base+here);
  await p.waitForSelector('.lang-switch');
  await p.waitForTimeout(400);
  const loc=s=>p.locator(s).first();
  if(['library/','notes/field-updates.html'].includes(here)){
   for(const lang of ['zh','en']){
    await toggle(lang);
    const [brand,h,gap]=await p.evaluate(()=>{
     const b=document.querySelector('#quarto-header').getBoundingClientRect();
     return [document.querySelector('.navbar-title').innerText,b.height,document.querySelector('main h1').getBoundingClientRect().top-b.bottom];
    });
    if(mobile)check(brand===(lang==='zh'?'藏经阁':'Cangjingge')&&h<=68&&gap>=8,'header',lang,brand,h,gap);
    console.log(width,here,lang,h,gap);
    const button=loc('.quarto-color-scheme-toggle');
    for(let i=0;i<2;i++){
     await button.evaluate(b=>b.click());
     await p.waitForTimeout(120);
     const dark=await p.evaluate(()=>document.body.classList.contains('quarto-dark'));
     const wanted=lang==='en'?(dark?'Toggle light mode':'Toggle dark mode'):(dark?'切换浅色模式':'切换深色模式');
     check(await button.getAttribute('aria-label')===wanted&&await button.getAttribute('title')===wanted,'theme',wanted);
     if(here==='library/')await shot(lang+'-'+(dark?'dark':'light'));
    }
   }
  }
  await toggle('en');
  if(here===''){
   await p.waitForSelector('#latest-picks article');
   check(!/[\u4e00-\u9fff]/.test(await loc('#latest-picks').innerText()),'featured English');
   if(mobile)await loc('.atlas-toggle').click();
   await loc('[data-view=top]').click();
   check(await loc('.atlas-sides').isVisible()&&await loc('.atlas-sides').textContent()==='LR','top labels');
   await shot('top');
   await loc('[data-view=right]').click();check(!await loc('.atlas-sides').isVisible(),'side view');
  }
  if(here.includes('record.html')){
   const title=loc('a[data-ui-en="Search by original title"]');
   for(const lang of ['zh','en']){
    await toggle(lang);
    check(await title.textContent()===(lang==='en'?'Search by original title':'按原题搜索'),'original title',lang);
   }
   await p.getByRole('button',{name:'Load abstract'}).click();
   const preview=loc('.record-abstract > p[translate=no]');
   await preview.waitFor({timeout:36000});
   const n=(await preview.innerText()).length;
   console.log(width,here,'preview',n);
   check(n>100,'abstract',n);
   const fold=loc('.record-abstract details');
   if(await fold.count()){
    await fold.locator('summary').click();
    check(await fold.locator('p').first().isVisible(),'expanded');
   }
  }
  if(here==='library/'){
   await toggle('zh');
   if(mobile)await loc('.catalog-filter-toggle[aria-expanded=false]').click();
   await loc('#catalog-topic').selectOption('02');
   await loc('#catalog-subtopic').selectOption('02.04');
   await loc('#catalog-subtopic').scrollIntoViewIfNeeded();await shot('subtopic');
   await loc('#catalog-topic').selectOption('05');
   await toggle('en');
   const topics=await loc('#catalog-subtopic').textContent();
   check(topics.includes("Alzheimer's, Parkinson's")&&!/’\s*s/.test(topics),'apostrophe');
  }
  if(here.includes('tpbm-parameters')){
   await loc('#experiment-plan').evaluate(el=>{el.open=true;document.querySelector('#plot-panel').open=true});
   const field=k=>loc('.plan-form [name='+k+']');
   const state=async(expected)=>{
    const got=await p.locator('.plan-help small,.plan-help button').evaluateAll(els=>els.map(e=>+e.checkVisibility()).join(''));
    check(got===expected,'pulse hints',got,expected);
   };
   await field('waveform').selectOption('cw');await state('000');
   await field('waveform').selectOption('rect');await state('111');
   await field('basis').selectOption('peak');await state('101');
   await field('basis').scrollIntoViewIfNeeded();await shot('peak');
   await field('duty').fill('50');await field('hz').fill('10');await state('100');
   await field('waveform').selectOption('other');await state('001');
   check(await field('basis').getAttribute('aria-invalid')==='true','conflict');
   await loc('.plan-help button:visible').click();await state('000');
   await field('waveform').selectOption('cw');await state('000');
  }
  if(here==='library/'||here.includes('tpbm-parameters')){
   const style=await loc(here==='library/'?'#catalog-subtopic':'#experiment-plan select[name=basis]').evaluate(e=>{
    const s=getComputedStyle(e);return [s.overflow,s.textOverflow,parseFloat(s.paddingInlineEnd)/parseFloat(getComputedStyle(document.documentElement).fontSize),s.appearance]
   });
   // Chromium reports clip for native selects, even with author overflow:hidden.
   check(['hidden','clip'].includes(style[0])&&style[1]==='ellipsis'&&style[2]>=2.74&&style[3]==='none','spacing',style);
  }
  if(here.includes('compare.html')){
   await p.waitForFunction(()=>document.querySelector('#compare-filter-question')?.options.length>1);
   for(const l of ['zh','en','zh','en']){
    await toggle(l);
    const opts=await p.locator('.tp-filters select').evaluateAll(s=>s.map(el=>Array.from(el.options,o=>o.text)));
    check(opts.length>4&&opts.every(a=>a.length===new Set(a).size),'duplicates');
   }
   const questions=loc('#compare-filter-question');
   const texts=await questions.locator('option').allTextContents();
   check(texts.length===24&&texts.some(t=>t.endsWith('search strategy?'))&&texts.some(t=>t.endsWith('stimulation stops?'))&&!texts.some(t=>/different sear$|after stimulati$/.test(t)),'question length');
   if(mobile)await loc('.tp-filter-toggle').click();
   await questions.selectOption('seizure-endpoints');
   check((await loc('.compare-full-question').textContent()).endsWith('stimulation stops?'),'full question');
   await questions.selectOption('');
   const meta=(await p.locator('.tp-meta').allTextContents()).join(' ');
   check(['Liu','Yang','Mazaheri','Chun','Chermann'].every(n=>meta.includes(n+' et al.')),'author labels');
  }
  if(/history-(tpbm-cell|tpbm-clinical|sleep-closed-loop)/.test(here)){
   const sub=(await loc('.description').innerText()).trim();
   check(sub.length>12&&(await loc('body').innerText()).split(sub).length===2,'description',sub);
   check(await loc('.scale-figure svg').isVisible(),'svg');
   if(here.includes('tpbm-cell'))check((await loc('main').textContent()).includes('He–Ne'),'He–Ne');
   if(!mobile){
    if(!await p.evaluate(()=>document.body.classList.contains('quarto-dark')))await loc('.quarto-color-scheme-toggle').evaluate(b=>b.click());
    await p.waitForTimeout(450);
    const ratio=await loc('#TOC .nav-link:not(.active)').evaluate(e=>{
     const lum=c=>c.match(/\d+/g).slice(0,3).reduce((l,v,i)=>{const s=v/255;return l+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)},0);
     let parent=e;while(parent&&getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement;
     return (lum(getComputedStyle(e).color)+.05)/(lum(getComputedStyle(parent||document.body).backgroundColor)+.05);
    });
    console.log(here,'contrast',ratio.toFixed(2));check(ratio>=4.5,'TOC contrast',ratio);
    await loc('.quarto-color-scheme-toggle').evaluate(b=>b.click());
   }
   check(await p.locator('main h2 a.anchorjs-link[href^="#"]').count()>0,'anchor');
  }
  if(/\/issues\/|\/questions\//.test(here)){
   check(await loc('.ui-reading-intro').isVisible(),'Chinese commentary notice');
   const toc=p.locator('#TOC .nav-link');
   check(await toc.count()>0&&!/[\u4e00-\u9fff]/.test((await toc.allTextContents()).join('')),'English contents');
  }
  if(here==='people/')check((await loc('.zk-pi-summary').innerText()).includes('Chenguang Zhao'),'PI');
  if(here.includes('field-updates'))check((await p.locator('.field-person').allTextContents()).join().includes('Xunbin Wei'),'PI romanization');
  if(here.includes('ask.html?'))check((await loc('main').textContent()).includes('Full text: Methods, Results & Figures'),'reading scope');
  await p.waitForTimeout(180);
  const residual=await p.evaluate(()=>{
   const bad=/[\u4e00-\u9fff\u3000。、]|’\s+s\b/;
   const hits=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
   let t;
   while(t=walker.nextNode()){
    const el=t.parentElement;
    if(!bad.test(t.data)||el.closest('script,style,.lang-switch,[data-lang-original=zh],details:not([open]) > :not(summary)'))continue;
    if(el.checkVisibility({visibilityProperty:true}))hits.push(t.data.slice(0,72));
   }
   for(const el of document.querySelectorAll('[aria-label],[title]'))if(!el.closest('[data-lang-original=zh]'))
    for(const key of ['aria-label','title'])if(bad.test(el.getAttribute(key)))hits.push(el.getAttribute(key).slice(0,72));
   return hits.slice(0,5);
  });
  check(!residual.length,'EN residual',residual);
 }catch(error){check(false,error.message.slice(0,250))}
 await p.close();
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});
 try{await Promise.all([1280,375].map(w=>run(browser,w)))}finally{await browser.close()}
 console.log({checks,responses,failures:failures.length});if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
