import {preview} from './query-controls.mjs';
import {saveSearch,scopeName} from './workspace.mjs';
import {structured,publicationYear} from './search-intent.mjs';
import {parseEvidenceQuestion} from './tpbm-evidence.mjs?v=20261212';
const routes={library:'library/index.html',params:'research/tpbm-parameters.html',ask:'research/ask.html'};

export function destination(raw) {
  const q=raw.trim();
  if (/10\.\d{4,9}\/|PMID|pubmed\.ncbi|^\d{7,9}$|磁刺激|电刺激|\b(?:r?TMS|tES|tDCS|tACS|TBS)\b/i.test(q)) return 'library';
  if(publicationYear(q))return 'library';
  const parsed=parseEvidenceQuestion(q);
  const conditions=Object.keys(parsed.filters).length;
  const light=/光刺激|光生物调节|t-?PBM|照射|激光|连续光|脉冲光|纳米|\d\s*nm|占空比|辐照度|[能光]量密度/i.test(q);
  const parameters=structured(q)||light||parsed.filters.frequency||parsed.filters.wave||parsed.filters.year||parsed.filters.completers||parsed.filters.meanSessions||/每周|每[日天]|测温|假刺激/.test(q)||parsed.filters.target;
  if(!parameters) return 'library';
  if(parsed.variants.length>1 || parsed.ambiguous || parsed.unsupportedExclusion || parsed.unsupportedSchedule ||
    (light && parsed.required.length) || (conditions && /哪些|什么|相比|如何|有没有|[？?]/.test(q))) return 'ask';
  if(!conditions || (parsed.unknown.length && !light)) return 'library';
  return parsed.unknown.length ? 'ask' : 'params';
}

if(typeof document!=='undefined'){
  const form=document.getElementById('home-search');
  const input=form.elements.query;
  if(matchMedia('(max-width:540px)').matches)input.placeholder='题名、DOI 或实验条件';
  const tabs=form.querySelectorAll('[data-route]');
  const bySite=document.createElement('a');
  bySite.href=routes.params+'#target-panel';
  bySite.textContent='按头皮点位查';
  form.querySelector('.home-samples')?.append(bySite);
  let scope='auto';
  const chips=document.createElement('div');form.after(chips);
  const inspect=()=>preview(chips,input,inspect);
  input.addEventListener('input',inspect);
  document.addEventListener('cangjingge:language',inspect);
  for(const tab of tabs)tab.onclick=()=>{
    scope=tab.dataset.route;
    for(const other of tabs)other.setAttribute('aria-pressed',String(other===tab));
    input.placeholder={auto:'试试「健康成人右额 1064 nm」',library:'题名、作者、DOI 或 PMID',params:'波长、剂量、实验对象或疗程',ask:'例如，808 nm 有没有测温？'}[scope];
    input.focus();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const query=input.value.trim();
    if(query)location.assign(routes[scope==='auto'?destination(query):scope]+'?'+new URLSearchParams({query}));
  };
  // Only an explicit save writes a query. Store no destination URL, HTML or account data.
  const saved=document.createElement('details');
  const heading=document.createElement('summary');heading.textContent='保存检索';
  const save=document.createElement('button');save.type='button';save.textContent='保存当前检索';
  const hint=document.createElement('small');hint.textContent='仅保存在此浏览器，共用电脑请勿保存私人内容。';
  const list=document.createElement('div');
  const popover=document.createElement('div');popover.className='saved-popover';
  popover.append(save,hint,list);
  saved.className='home-saved';saved.append(heading,popover);form.querySelector('.home-modes').after(saved);
  const key='cangjingge-searches-v1';
  function update(change){
    try{
      const previous=JSON.parse(localStorage.getItem(key)||'[]');
      const valid=Array.isArray(previous)?previous.filter(v=>typeof v?.q==='string'&&v.q.length<=400&&['auto',...Object.keys(routes)].includes(v.scope)):[];
      const entries=change?change(valid).slice(0,20):valid;
      if(change)localStorage.setItem(key,JSON.stringify(entries));
      list.replaceChildren();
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
    }catch{hint.textContent='此浏览器暂时无法保存检索。';}
  }
  document.addEventListener('pointerdown',event=>{
    if(saved.open&&!saved.contains(event.target))saved.open=false;
  });
  saved.onkeydown=event=>{
    if(event.key==='Escape'){saved.open=false;heading.focus();}
  };
  saved.ontoggle=()=>{if(saved.open)update();};
  save.onclick=()=>{
    const q=input.value.trim();
    if(!q){saved.open=false;input.focus();return;}
    const name=prompt(document.documentElement.dataset.ui==='en'?'Search name':'检索名称',q.slice(0,80));
    if(name===null)return;
    try{saveSearch({q,scope:scope==='auto'?destination(q):scope,name});update()}catch{hint.textContent='保存失败，请检查容量'}
  };
  function add(id,href,label){
    const link=document.createElement('a');
    link.href=href;link.textContent=label;
    if(id==='home-counts'){
      const digits=label.split(' ')[0];
      const count=document.createElement('b');count.textContent=digits;
      link.replaceChildren(count,label.slice(digits.length));
    }
    document.getElementById(id).append(link);
    return link;
  }
  try{
    const data=await (await fetch(new URL('home-feed.json',import.meta.url))).json();
    for(const issue of data.issues){
      const item=add('home-recent','notes/issues/'+issue.slug+'.html',issue.title);
      const stamp=document.createElement('time');stamp.textContent=issue.date;item.prepend(stamp);
    }
    add('home-counts',routes.library,data.papers.toLocaleString('zh-CN')+' 篇文献');
    add('home-counts',routes.params,data.parameters+' 篇有参数');
    add('home-counts','research/tpbm-compare.html',data.studies+' 篇可对比');
  }catch{document.getElementById('home-recent').textContent='从一个研究问题出发，对照四篇论文。'}
}
