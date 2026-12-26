import {parseEvidenceQuestion} from './tpbm-evidence.mjs?v=20261212';
import {structured,publicationYear} from './search-intent.mjs';
import {loadCatalog} from './citations.mjs?v=20261222-copy';
import {buildSearchIndex,parseQuery,matchesQuery,fold,stripHtml} from './catalog-search.mjs';

import {normalize,readingQuery} from './reading-query.mjs';

const root=new URL('../',import.meta.url);
const en=()=>document.documentElement.dataset.ui==='en';
const tr=(zh,eng)=>en()?eng:zh;
const url=path=>new URL(path,root).href;
const el=(tag,text,cls)=>{
  const e=document.createElement(tag);
  if(text)e.textContent=text;
  if(cls)e.className=cls;
  return e;
};
const tools='research/tpbm-parameters.html';
const topicTitles={
  ask:'Evidence search','eeg-cognition':'EEG and cognition','history-brain-networks-precision':'Precision functional mapping',
  'history-brain-networks-rest':'Resting-state fMRI','history-brain-networks':'History of functional networks',
  'history-sleep-closed-loop':'Closed-loop sleep stimulation','history-sleep-eeg':'History of sleep EEG','history-sleep-staging':'Sleep staging',
  'history-tes-ac':'Alternating current stimulation','history-tes-dc':'Direct current stimulation','history-tes':'History of tES',
  'history-tms-pulses':'Single pulses, repetitive TMS and TBS','history-tms-targets':'TMS targets and clinical networks','history-tms':'History of TMS',
  'history-tpbm-cell':'Cellular mechanisms of tPBM','history-tpbm-clinical':'Clinical translation of tPBM','history-tpbm-dose':'Light transport and dose',
  'history-tpbm-networks':'tPBM and brain activity','history-tpbm':'History of tPBM',history:'Research history',index:'Research topics',
  'topic-modality-comparison':'Comparing tPBM, TMS and tES','personalized-networks':'Personalized targets and network navigation','reading-intake':'Paper intake','topic-dose-course':'Dose and treatment courses',
  'topic-heat-sham':'Heat and sham controls','topic-pulse-duty':'Pulse frequency and duty cycle','topic-sleep-light':'Sleep and tPBM',
  'topic-wavelength-penetration':'Wavelength and penetration','tpbm-compare':'Compare studies','tpbm-parameters':'Experimental parameters',
  'tpbm-questions':'tPBM study questions',tpbm:'Transcranial photobiomodulation'
};
const topicName=path=>topicTitles[path.split('/').pop().split('.')[0]];
const targets=[
 ['Fp2','Fp2','右额极','Right frontopolar',.155,.52],
 ['F4','F4','右额区','Right frontal',.355,.31],
 ['F3','F3','左额区','Left frontal',.345,.596],
 ['motor','M1','运动皮层','Motor cortex',.563,.256],
 ['back','O1/O2','枕部','Occipital',.805,.59],
];
const siteLink=id=>tools+'?filters=1&f_site='+id+'#target-panel';

function brain(stage){
  const sites=stage.parentElement.querySelector('.atlas-sites')||stage;
  const hint=el('div',null,'target-tip');
  hint.id='target-tip';hint.role='status';
  stage.parentElement.append(hint);
  let counts={},selected;
  const describe=()=>{
    const t=selected;
    hint.textContent=t?tr(t[2],t[3])+' · tPBM'+(counts[t[0]]!=null?' · '+counts[t[0]]+tr(' 篇',' papers'):''):
      (stage.classList.contains('ready')?tr('拖动旋转 · 光点仅作示意','Drag to rotate · Illustrative only'):tr('按靶区查文献','Browse by target'));
  };
  for(const t of targets){
    const a=el('a',t[1],'target-pin');
    a.href=url(siteLink(t[0]));a.classList.add('no-external');
    a.dataset.site=t[0];
    a.style.left=t[4]*100+'%';a.style.top=t[5]*100+'%';
    a.setAttribute('aria-describedby',hint.id);
    a.onmouseenter=a.onfocus=()=>{selected=t;describe()};
    a.onmouseleave=a.onblur=()=>{selected=null;describe()};
    sites.append(a);
  }
  describe();
  stage.addEventListener('atlas:ready',describe);
  document.addEventListener('cangjingge:language',describe);
  fetch(url('assets/target-counts.json')).then(r=>r.json()).then(data=>{counts=data;describe()}).catch(()=>{});
}
const stage=document.querySelector('.brain-stage');
if(stage)brain(stage);

const shortcut=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘K':'Ctrl+K';
const openButton=el('button',shortcut,'command-toggle');
openButton.type='button';openButton.setAttribute('aria-keyshortcuts','Meta+k Control+k');
openButton.title='快速检索 / Quick search (Ctrl+K)';
document.querySelector('#quarto-header .quarto-navbar-tools')?.append(openButton);
const dialog=el('dialog',null,'command-menu');
dialog.setAttribute('aria-label','快速检索 / Quick search');
dialog.translate=false;
const bar=el('div'),input=el('input'),close=el('button','Esc'),list=el('div'),info=el('small');
input.type='search';input.maxLength=300;
input.setAttribute('role','combobox');input.setAttribute('aria-controls','command-items');
input.setAttribute('aria-expanded','true');input.setAttribute('aria-autocomplete','list');
list.id='command-items';list.role='listbox';info.role='status';
close.onclick=()=>dialog.close();bar.append(input,close);dialog.append(bar,info,list);document.body.append(dialog);
let library,index,archive,loading,active,options;
async function load(){
  if(loading||archive&&index)return loading;
  loading=Promise.allSettled([
    loadCatalog().then(d=>{library=d.records;index=buildSearchIndex(library)}),
    fetch(url('assets/discovery.json')).then(r=>r.json()).then(d=>archive=d)
  ]).then(()=>{loading=null;if(dialog.open)render()});
}
function highlight(n){
  if(!options.length)return;
  active=(n+options.length)%options.length;
  for(const [i,b] of [...list.children].entries())b.setAttribute('aria-selected',String(i===active));
  input.setAttribute('aria-activedescendant','cmd-'+active);
  list.children[active].scrollIntoView({block:'nearest'});
}
function execute(i){
  if(!options[i])return;
  const action=options[i][2];dialog.close();
  if(typeof action==='function')action();
  else if(action===tools+'#experiment-plan'&&document.querySelector('#experiment-plan')){
    location.hash='experiment-plan';
    document.querySelector('#experiment-plan').dispatchEvent(new Event('activate'));
  }else location.href=url(action);
}
function render(){
  const q=fold(input.value.trim()),words=q.split(/\s+/),match=s=>words.every(w=>fold(s).includes(w));
  options=[];list.replaceChildren();input.removeAttribute('aria-activedescendant');
  const add=(kind,title,action)=>options.push([kind,stripHtml(title),action]);
  const wave=q.match(/^(\d{3,4})(?:\s*(?:nm|纳米))?$/);
  const parsedIntent=parseEvidenceQuestion(q);
  if(publicationYear(q))add(tr('发表年份','Year'),q,'library/?query='+q);
  else if(structured(q)&&!parsedIntent.filters.paper)add(tr('实验参数','Parameters'),input.value.trim(),tools+'?'+new URLSearchParams({query:q}));
  else if(wave)add(tr('参数','Parameters'),wave[1]+' nm',tools+'?filters=1&f_wave='+wave[1]);
  if(q)for(const [key,short,zh,eng] of targets)if(match([key,short,zh,eng].join(' ')))add(tr('靶区','Target'),short+' · '+tr(zh,eng),siteLink(key));
  for(const [zh,eng,action] of [
    ['打开收藏文献','Saved papers',()=>document.querySelector('.basket-toggle')?.click()],
    ['打开实验参数计算器','Dose calculator',tools+'#experiment-plan'],
    ['打开论文录入助手','Paper intake','research/reading-intake.html'],
    ['切换深色/浅色模式','Toggle dark / light mode',()=>document.querySelector('.quarto-color-scheme-toggle')?.click()],
    ['切换中英文','Switch language',()=>document.querySelector('.lang-switch [lang='+(en()?'zh':'en')+']')?.click()],
    ['公众号文献','WeChat articles','library/wechat.html'],
    ['每日推荐','Daily recommendations','notes/daily.html'],
    ['研究专题','Research topics','research/']
  ])if(match(zh+' '+eng))add(tr('操作','Action'),tr(zh,eng),action);
  if(q&&archive){
    const matchesText=readingQuery(q);
    const topics=archive.topics.filter(([title,path])=>matchesText(normalize(title+' '+(topicName(path)||''))));
    for(const [name,path] of topics.slice(0,4))add(tr('专题','Topic'),tr(name,topicName(path)||name),path);
    for(const [title,eng,path] of archive.entries.filter(([title,eng,,keys])=>matchesText(normalize([title,eng,keys].join(' ')))).slice(0,4))add(tr('推荐','Daily')+' '+path.split('=')[1].slice(5,10),tr(title,eng),path);
  }
  if(q&&library){
    const parsed=parseQuery(q);
    const matches=library.filter(r=>matchesQuery(index.get(r.id),parsed));
    for(const paper of matches.slice(0,8))add(tr('论文','Paper')+' '+(paper.year||''),paper.title,'library/record.html?id='+paper.id);
    if(matches.length>8)add(tr('文献库','Library'),tr('全部匹配','All matches')+' · '+matches.length,'library/?query='+encodeURIComponent(q));
  }
  info.textContent=(!index||!archive)?(loading?tr('载入文献中…','Loading papers…'):tr('部分索引不可用，重新打开可重试','Partial results. Reopen to retry.')):
    options.length?tr('↑ ↓ 选择 · 回车打开','↑ ↓ Select · Enter to open'):tr('没有匹配结果，试试 DOI 或关键词','No matches. Try a DOI or keyword.');
  options.forEach(([kind,name],i)=>{
    const b=el('button');b.id='cmd-'+i;b.role='option';b.tabIndex=-1;
    b.append(el('small',kind),el('span',name));b.onclick=()=>execute(i);list.append(b);
  });
  highlight(0);
}
function open(){
  if(document.querySelector('dialog[open]'))return;
  input.placeholder=tr('题名、作者、DOI、靶区、波长或操作','Paper, DOI, target, wavelength or action');
  input.setAttribute('aria-label',input.placeholder);
  input.value='';dialog.showModal();input.focus();load();render();
}
openButton.onclick=open;
const touchButton=openButton.cloneNode();
touchButton.textContent='快速检索 · '+shortcut;
touchButton.className='command-mobile';
touchButton.onclick=open;
document.querySelector('#navbarCollapse')?.prepend(touchButton);
input.oninput=event=>{if(!event.isComposing)render()};
input.oncompositionend=render;
dialog.onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='Escape'){e.preventDefault();dialog.close();return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();highlight(active+(e.key==='ArrowDown'?1:-1))}
 if(e.key==='Enter'&&e.target===input){e.preventDefault();execute(active)}
};
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.isComposing&&e.key.toLowerCase()==='k'){
    e.preventDefault();e.stopImmediatePropagation();if(dialog.open)dialog.close();else open();
  }
},true);
