import {downloadFile} from './research-exports.mjs';
const key='cangjingge-searches-v1';
const scopes={params:'实验参数',library:'文献库',ask:'证据检索',auto:'自动查找'};
export const scopeName=s=>scopes[s];
const signature=r=>JSON.stringify([r.scope,r.q,Object.entries(r.filters||{}).sort()]);
const valid=r=>r&&Object.hasOwn(scopes,r.scope)&&typeof r.scope==='string'&&typeof r.q==='string'&&r.q.length<=400&&
 (r.name==null||typeof r.name==='string'&&r.name.length<=80)&&
 (!r.filters||typeof r.filters==='object'&&!Array.isArray(r.filters)&&Object.entries(r.filters).every(([k,v])=>/^(?:filters|sort|view|topic|subtopic|stage|usage|pubyear|collection|f_[a-zA-Z]+)$/.test(k)&&typeof v==='string'&&v.length<=400));
export function restoreBackup(data,papers=[],searches=[]){
 if(data?.version!==1||!Array.isArray(data.papers)||!Array.isArray(data.searches)||
 data.papers.some(id=>typeof id!=='string'||!/^paper-[a-f0-9]{16}$/.test(id))||!data.searches.every(valid))throw Error('Invalid backup');
 const all=[...new Set([...papers,...data.papers])],rows=new Map();
 for(const r of searches.concat(data.searches))if(valid(r)&&!rows.has(signature(r)))rows.set(signature(r),r);
 if(all.length>60||rows.size>20)throw Error('Limit');
 return {version:1,papers:all,searches:[...rows.values()]};
}
const get=()=>JSON.parse(localStorage.getItem(key)||'[]');
export function saveSearch(row){
 const rows=get();if(!valid(row))throw Error('Invalid search');
 const next=[row,...rows.filter(r=>signature(r)!==signature(row))];
 if(next.length>20)throw Error('Limit');
 localStorage.setItem(key,JSON.stringify(next));
}
export function bindSavedList(list,hint,routes,destination,onCount=()=>{}){
  function update(change){
    try{
      const previous=get();
      const saved=Array.isArray(previous)?previous.filter(valid):[];
      const entries=change?change(saved).slice(0,20):saved;
      if(change)localStorage.setItem(key,JSON.stringify(entries));
      list.replaceChildren();
      if(!entries.length)list.textContent='暂无已保存的检索';
      for(const entry of entries){
        const row=document.createElement('div'),run=document.createElement('a'),remove=document.createElement('button');
        run.href=routes[entry.scope==='auto'?destination(entry.q):entry.scope]+'?'+new URLSearchParams({query:entry.q});
        const url=new URL(run.href);
        for(const [k,v] of Object.entries(entry.filters||{}))url.searchParams.set(k,v);
        run.href=url.href;run.textContent=entry.name||entry.q;run.title=entry.q;
        const badge=document.createElement('small');badge.className='scope-label';
        badge.textContent=scopeName(entry.scope==='auto'?destination(entry.q):entry.scope);
        remove.type='button';remove.textContent='移除';remove.setAttribute('aria-label','移除检索 '+entry.q);
        remove.onclick=()=>update(items=>items.filter(v=>JSON.stringify(v)!==JSON.stringify(entry)));
        row.append(badge,run,remove);list.append(row);
      }
      onCount(entries.length);
    }catch{hint.textContent='此浏览器暂时无法保存检索。';}
  }
  return update;
}
export function savedSearchList(){
 const button=document.createElement('button');
 button.type='button';
 button.className='saved-searches';
 const dialog=document.createElement('dialog');
 dialog.className='saved-search-dialog';
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const b=dialog.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
 });
 dialog.setAttribute('aria-label','已保存检索');
 const title=document.createElement('h2');
 title.textContent='已保存检索';
 const list=document.createElement('div');
 const hint=document.createElement('small');
 const close=document.createElement('button');
 close.type='button';
 close.textContent='关闭';
 close.onclick=()=>dialog.close();
 dialog.append(title,list,hint,close);
 const routes={library:'index.html',params:'../research/tpbm-parameters.html',ask:'../research/ask.html'};
 const update=bindSavedList(list,hint,routes,()=>'library',count=>{
  button.textContent='已保存检索（'+count+'）';
  button.dataset.uiEn='Saved searches ('+count+')';
 });
 button.onclick=()=>{update();dialog.showModal();};
 document.addEventListener('saved-search-change',()=>update());
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null)update();});
 window.addEventListener('pageshow',()=>update());
 update();
 return [button,dialog];
}
export function saveControl(scope,getQuery){
 const b=document.createElement('button');b.type='button';b.className='save-filter';b.textContent='保存当前检索';
 b.onclick=()=>{
  const url=new URL(location.href),q=getQuery();
  const filters=Object.fromEntries([...url.searchParams].filter(([k])=>/^f_|^(filters|sort|view|topic|stage|subtopic|usage|pubyear|collection)$/.test(k)));
  const name=prompt(document.documentElement.dataset.ui==='en'?'Search name':'检索名称',q.slice(0,80)||Object.values(filters).join(' · ').slice(0,80));
  if(name===null)return;
  try{
   saveSearch({q,scope,name,filters});
   document.dispatchEvent(new Event('saved-search-change'));
   b.textContent=scope==='library'?'保存当前检索':'已保存';
   b.title='已保存';
   b.dataset.uiEnTitle='Saved';
  }catch{b.textContent='保存失败，请检查容量'}
 };return b;
}
export function backupControls(read,save,refresh){
 const div=document.createElement('div'),file=document.createElement('input'),msg=document.createElement('span');
 div.className='backup-controls';file.type='file';file.accept='.json';file.hidden=true;msg.role='status';
 const button=(label,f)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=f;div.append(b)};
 button('导出工作台备份 (.json)',()=>{
  try{downloadFile('cangjingge.json',JSON.stringify(restoreBackup({version:1,papers:read(),searches:get()}),null,2),'application/json')}
  catch{msg.textContent='无法读取本地数据'}
 });
 button('导入备份',()=>file.click());
 file.onchange=async()=>{
  try{
   if(!file.files[0]||file.files[0].size>1000000)throw Error();
   const merged=restoreBackup(JSON.parse(await file.files[0].text()),read(),get());
   const prev=localStorage.getItem(key);
   localStorage.setItem(key,JSON.stringify(merged.searches));
   try{save(merged.papers)}catch(e){if(prev===null)localStorage.removeItem(key);else localStorage.setItem(key,prev);throw e}
   refresh();msg.textContent='已合并，原有收藏和检索已保留';
  }catch{msg.textContent='导入失败，请检查格式或容量（60 篇、20 条检索）'}
  finally{file.value=''}
 };div.append(file,msg);return div;
}
