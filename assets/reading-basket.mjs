import {backupControls,bindSavedList} from './workspace.mjs';
import {bibtex,loadCatalog} from './citations.mjs?v=20261222-copy';
import {extractPubmedIds} from './catalog-search.mjs';
import {downloadFile,normalizeDoi,ris} from './research-exports.mjs';

const root=new URL('../',import.meta.url);
const storageKey='cangjingge-reading-basket-v1';
const limit=60;
const validId=value=>typeof value==='string'&&/^paper-[a-f0-9]{16}$/.test(value);
const stableIds=values=>[...new Set(values.filter(validId))].slice(0,limit);
let temporary=[];
let storageIssue=false;
let context;
const listeners=new Set();

function saved() {
  if(storageIssue)return temporary;
  try {
    const parsed=JSON.parse(localStorage.getItem(storageKey)||'[]');
    return Array.isArray(parsed) ? stableIds(parsed) : [];
  } catch {
    storageIssue=true;
    return temporary;
  }
}
function save(ids) {
  temporary=stableIds(ids);
  try {
    localStorage.setItem(storageKey,JSON.stringify(temporary));
    storageIssue=false;
  } catch { storageIssue=true; }
  for (const listener of listeners) listener(temporary);
}
function refresh() {
  const ids=saved();
  for (const listener of listeners) listener(ids);
}
window.addEventListener('storage',event=>{
  if(event.key===storageKey || event.key===null)refresh();
});

async function getContext() {
  if (!context) context=Promise.all([
    loadCatalog(),
    fetch(new URL('assets/tpbm-studies.json',root)).then(response=>{
      if(!response.ok)throw Error('研究对比目录暂未载入。');
      return response.json();
    }).catch(()=>null),
  ]).then(([catalog,studyIndex])=>{
    const records=new Map(catalog.records.map(record=>[record.id,record]));
    const dois=new Map(), pmids=new Map(), studies=new Map();
    for(const record of records.values()){
      const doi=normalizeDoi(record.doi);
      if(doi&&!dois.has(doi))dois.set(doi,record.id);
      for(const pmid of [...extractPubmedIds(record.pmid),...extractPubmedIds(record.url)]) if(!pmids.has(pmid))pmids.set(pmid,record.id);
    }
    for(const study of studyIndex?.studies||[]){
      const id=dois.get(normalizeDoi(study.doi));
      if(id)studies.set(id,study.id);
    }
    return {records,dois,pmids,studies,studyIndex};
  }).catch(error=>{context=undefined;throw error;});
  return context;
}

const node=(tag,text,cls)=>{
  const element=document.createElement(tag);
  if(text!==undefined)element.textContent=text;
  if(cls)element.className=cls;
  return element;
};
function control(text,action,cls) {
  const button=node('button',text,cls);
  button.type='button';
  button.onclick=action;
  return button;
}
const message=node('p',undefined,'basket-message');
message.setAttribute('aria-live','polite');
message.setAttribute('role','status');
let messageTimer;
function notify(text) {
  clearTimeout(messageTimer);
  messageTimer=setTimeout(()=>{message.textContent='';},6000);
  message.textContent=text+(storageIssue?' 浏览器当前无法保存，记录仅保存在此页。':'');
}

export function basketButton(reference) {
  let id=validId(reference.id)?reference.id:'';
  const button=control('收藏',async()=>{
    button.disabled=true;
    try{
      if(!id){
        const data=await getContext();
        id=data.dois.get(normalizeDoi(reference.doi)) || data.pmids.get(String(reference.pmid||'')) || '';
      }
      if(!id)throw Error('这篇论文暂未匹配到文献库记录。');
      const current=saved(), had=current.includes(id);
      if(!had&&current.length>=limit)throw Error('收藏已满，请先移除一篇文献。');
      save(had?current.filter(item=>item!==id):[...current,id]);
      notify(had?'已取消收藏。':'已收藏。');
      update(saved());
    }catch(error){notify(error.message);}
    finally{button.disabled=false;}
  },'basket-add');
  const update=ids=>{
    const active=Boolean(id&&ids.includes(id));
    button.textContent=active?'已收藏':'收藏';
    button.setAttribute('aria-pressed',String(active));
    button.setAttribute('aria-label',(active?'取消收藏':'收藏')+(reference.title?'：'+reference.title:'这篇文献'));
  };
  update(saved());
  return Object.assign(button,{updateBasketState:update});
}

function syncButtons(ids) {
  document.querySelectorAll('.basket-add').forEach(button=>button.updateBasketState?.(ids));
}

let dialog, content;
let sharedIds=null;
const comparePicks=new Set();

// Only public catalog IDs in session storage, opt-in. Never include them in shared lists.
const recentKey='cangjingge-recent-session';
function sessionIDs(){
  try{
    const values=JSON.parse(sessionStorage.getItem(recentKey));
    return Array.isArray(values)?values.filter(validId).slice(0,10):null;
  }catch{return null;}
}
export function rememberPaper(id){
  const ids=sessionIDs();
  if(ids&&validId(id))try{sessionStorage.setItem(recentKey,JSON.stringify([id,...ids.filter(x=>x!==id)].slice(0,10)));}catch{}
}
function workspace(data){
  const panel=node('details',undefined,'reading-workspace');
  const summary=node('summary','已保存检索与最近阅读');
  summary.dataset.uiEn='Saved searches and recent reading';
  const list=node('div',undefined,'saved-entries'),hint=node('small');
  panel.append(summary,list,hint);
  const routes={library:new URL('library/',root),params:new URL('research/tpbm-parameters.html',root),ask:new URL('research/ask.html',root)};
  // Reuse the homepage resolver for saved automatic searches.
  import('./home-search.mjs').then(({destination})=>{
    bindSavedList(list,hint,routes,destination)();
  });
  const recent=node('div');
  function render(){
    const ids=sessionIDs();
    const toggle=control(ids?'关闭并清除本标签页阅读记录':'在本标签页记录最近阅读（最多 10 篇）',()=>{
      try{
        if(ids)sessionStorage.removeItem(recentKey);
        else sessionStorage.setItem(recentKey,'[]');
        render();
      }catch{notify('当前浏览器无法保存记录。')}
    });
    toggle.dataset.uiEn=ids?'Stop and clear recent reading':'Remember the last 10 papers in this tab';
    recent.replaceChildren(toggle);
    for(const id of ids||[]){
      const entry=data.records.get(id);if(!entry)continue;
      const a=node('a',entry.title);a.href=new URL('library/record.html?id='+id,root);
      recent.append(node('p'));
      recent.lastChild.append(a);
    }
  }
  render();panel.append(recent);return panel;
}
function showList(data, ids) {
  content.replaceChildren();
  if (!sharedIds) content.append(node('p','收藏保存在当前浏览器，可导出引用或选论文做对比。'));
  if(!sharedIds)content.append(workspace(data));
  const records=ids.map(id=>data.records.get(id)).filter(Boolean);
  if (!records.length) {
    content.append(node('p','在论文旁点「收藏」，就能在这里找到它。'));
    return;
  }
  const toolbar=node('div',undefined,'basket-actions');
  toolbar.append(control('下载 BibTeX',()=>downloadFile('藏经阁收藏文献.bib',records.map(bibtex).join('\n\n'))));
  toolbar.append(control('下载 RIS',()=>downloadFile('藏经阁收藏文献.ris',ris(records))));
  toolbar.append(control('复制分享链接',async()=>{
    const url=new URL('library/',root);
    url.searchParams.set('saved',records.map(record=>record.id).join(','));
    try{await navigator.clipboard.writeText(url.href);notify('已复制所列文献的链接。');}
    catch{
      const input=node('input');input.readOnly=true;input.value=url.href;input.setAttribute('aria-label','文献分享链接');
      toolbar.querySelector('input')?.remove();toolbar.append(input);input.select();
    }
  }));
  if(sharedIds)toolbar.append(control('将分享文献存入本机',()=>{
    const existing=saved(),incoming=records.map(record=>record.id);
    const merged=stableIds([...existing,...incoming]);
    const missed=incoming.filter(id=>!merged.includes(id)).length;
    save(merged);
    notify(missed?'已存入可用条目，收藏文献已满，另有 '+missed+' 篇仍在分享列表。':'已将分享文献存入本机。');
  }));
  const compare=control('研究对比（0 / 5）',()=>{
    const url=new URL('research/tpbm-compare.html',root);
    url.searchParams.set('selected',[...comparePicks].map(id=>data.studies.get(id)).join(','));
    location.href=url.href+'#comparison';
  });
  const list=node('ol',undefined,'basket-list');
  const validChoices=new Set(records.filter(record=>data.studies.has(record.id)).map(record=>record.id));
  for(const id of comparePicks)if(!validChoices.has(id))comparePicks.delete(id);
  const updateCompare=()=>{
    compare.disabled=!comparePicks.size;
    compare.textContent='研究对比（'+comparePicks.size+' / 5）';
  };
  if(validChoices.size){
    toolbar.append(compare);
    content.append(node('p','最多选 5 篇有实验参数的论文一起比较。'));
  }else if(!data.studyIndex)content.append(node('p','研究对比目录暂时无法加载。'));
  for(const record of records){
    const li=node('li');
    const link=node('a',record.title);
    link.href=new URL('library/record.html?id='+record.id,root);
    li.append(link);
    if(record.year)li.append(node('small',' · '+record.year));
    const actions=node('div',undefined,'basket-actions');
    if(validChoices.has(record.id)){
      const label=node('label');
      const check=node('input');check.type='checkbox';check.checked=comparePicks.has(record.id);
      check.onchange=()=>{
        if(check.checked&&comparePicks.size>=5){check.checked=false;notify('一次可对比 5 篇。');return;}
        if(check.checked)comparePicks.add(record.id);else comparePicks.delete(record.id);
        updateCompare();
      };
      label.append(check,' 加入对比');actions.append(label);
    }
    if(!sharedIds)actions.append(control('移除',()=>{
      const next=saved().filter(id=>id!==record.id);
      save(next);showList(data,next);notify('已移除这篇文献。');
    }));
    li.append(actions);list.append(li);
  }
  updateCompare();content.append(toolbar,list);
}

async function openBasket(ids=null) {
  sharedIds=ids;
  comparePicks.clear();
  dialog.querySelector('h2').textContent=ids?'分享的文献':'收藏文献';
  content.replaceChildren(node('p','正在载入文献……'));
  dialog.append(message);
  message.textContent='';
  if(!dialog.open)dialog.showModal();
  try{showList(await getContext(),ids||saved());}
  catch(error){content.replaceChildren(node('p',error.message));}
}

export function mountBasket() {
  const navbar=document.querySelector('#quarto-header .navbar-tools, #quarto-header .quarto-navbar-tools') || document.querySelector('#quarto-header .navbar-container');
  if(!navbar)return;
  const brand=document.querySelector('#quarto-header .navbar-title');
  if(brand?.textContent.trim()==='藏经阁 Cangjingge'){
    brand.replaceChildren(node('span','藏经阁','brand-zh'),node('span',' Cangjingge','brand-english'));
  }
  const trayButton=control('收藏文献',()=>openBasket(),'basket-toggle');
  dialog=node('dialog',undefined,'basket-dialog');
  dialog.setAttribute('aria-labelledby','basket-title');
  const header=node('header');
  const title=node('h2','收藏文献');title.id='basket-title';
  header.append(title,control('关闭',()=>dialog.close()));
  content=node('div');
  dialog.append(header,content,backupControls(saved,ids=>{
    localStorage.setItem(storageKey,JSON.stringify(ids));storageIssue=false;refresh();
  },()=>{void openBasket()}),message);
  document.body.append(dialog);navbar.prepend(trayButton);
  dialog.addEventListener('close',()=>document.body.append(message));
  const toggleCount=ids=>{trayButton.dataset.count=ids.length;trayButton.textContent='收藏文献（'+ids.length+'）';};
  listeners.add(toggleCount);listeners.add(syncButtons);refresh();
  document.body.append(message);
  const incoming=new URLSearchParams(location.search).get('saved');
  if(incoming&&incoming.length<=1400){
    const ids=stableIds(incoming.split(','));
    if(ids.length)void openBasket(ids);
  }
}
