import {preview} from './query-controls.mjs';
import {saveSearch,bindSavedList} from './workspace.mjs';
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
  if(parsed.filters.temperature || /脑温|脑内温|brain temperature/i.test(q))return 'ask';
  // Short topic combinations are bibliography searches. Explicit questions
  // and arm-level filters still use the evidence and parameter tools.
  if(!conditions && !/[?？]|哪些|什么|如何|有没有|是否|相比|改善|\b(?:does|can|which|how|what)\b/i.test(q))return 'library';
  if(parsed.variants.length>1 || parsed.ambiguous || parsed.unsupportedExclusion || parsed.unsupportedSchedule ||
    (light && parsed.required.length) || (conditions && /哪些|什么|相比|如何|有没有|[？?]/.test(q))) return 'ask';
  if(!conditions || (parsed.unknown.length && !light)) return 'library';
  return parsed.unknown.length ? 'ask' : 'params';
}

if(typeof document!=='undefined'&&document.getElementById('home-search')){
  const form=document.getElementById('home-search');
  const chartLink=document.querySelector('.atlas-tools a[href*="tpbm-parameters"]');
  if(chartLink){
    chartLink.hash='plot-panel';
    const heading=chartLink.querySelector('strong');
    heading.translate=false;
    const label=()=>heading.textContent=document.documentElement.dataset.ui==='en'?'Parameter map':'参数分布图';
    label();document.addEventListener('cangjingge:language',label);
  }
  const input=form.elements.query;
  if(matchMedia('(max-width:540px)').matches)input.placeholder='题名、DOI 或实验条件';
  const tabs=form.querySelectorAll('[data-route]');
  const bySite=document.createElement('a');
  bySite.href=routes.params+'#target-panel';
  bySite.textContent='按头皮点位查';
  form.querySelector('.home-samples')?.append(bySite);
  const mapToggle=document.querySelector('.atlas-toggle');
  if(mapToggle){
    mapToggle.hidden=false;
    mapToggle.addEventListener('click',()=>{
      const show=mapToggle.getAttribute('aria-expanded')!=='true';
      mapToggle.setAttribute('aria-expanded',String(show));
      if(show)window.dispatchEvent(new Event('resize'));
    });
  }
  let scope='auto';
  const chips=document.createElement('div');form.after(chips);
  const samples=form.querySelector('.home-samples');
  const alternatives=document.createElement('nav');
  alternatives.className='home-alternatives';
  alternatives.translate=false;
  alternatives.hidden=true;
  samples.after(alternatives);
  const scopeFor=query=>scope==='auto'?destination(query):scope;
  const inspect=()=>{
    const query=input.value.trim();
    const english=document.documentElement.dataset.ui==='en';
    const route=scopeFor(query);
    samples.hidden=Boolean(query);
    alternatives.hidden=!query;
    alternatives.replaceChildren();
    chips.replaceChildren();
    if(!query)return;
    if(route!=='library')preview(chips,input,inspect);
    const info=document.createElement('span');
    const names=english?{library:'Library',params:'Parameters',ask:'Evidence'}:
      {library:'文献库',params:'实验参数',ask:'光刺激证据'};
    info.textContent=(english?'Search in: ':'检索范围 · ')+names[route];
    alternatives.setAttribute('aria-label',english?'Search other sections':'在其他栏目检索');
    alternatives.append(info);
    for(const [path,zh,en] of [
      ['notes/daily.html','每日推荐','Daily'],
      ['research/index.html','研究专题','Topics'],
      ['library/wechat.html','公众号文献','WeChat']
    ]){
      const link=document.createElement('a');
      link.className='no-external';
      link.href=path+'?'+new URLSearchParams({keyword:query});
      link.textContent=english?en:zh;
      alternatives.append(link);
    }
  };
  input.addEventListener('input',event=>{if(!event.isComposing)inspect()});
  input.addEventListener('compositionend',inspect);
  window.addEventListener('pageshow',inspect);
  inspect();
  document.addEventListener('cangjingge:language',inspect);
  for(const tab of tabs)tab.onclick=()=>{
    scope=tab.dataset.route;
    for(const other of tabs)other.setAttribute('aria-pressed',String(other===tab));
    input.placeholder={auto:'试试「健康成人右额 1064 nm」',library:'题名、作者、DOI 或 PMID',params:'波长、剂量、实验对象或疗程',ask:'例如，808 nm 有没有测温？'}[scope];
    inspect();
    input.focus();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const query=input.value.trim();
    if(query)location.assign(routes[scopeFor(query)]+'?'+new URLSearchParams({query}));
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
  const update=bindSavedList(list,hint,routes,destination);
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
    try{saveSearch({q,scope:scopeFor(q),name});update()}catch{hint.textContent='保存失败，请检查容量'}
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
    const picks=document.getElementById('latest-picks');
    if(picks){
      const highlights={
        'https://doi.org/10.1002/cne.22207':['Light-treated mice had 35–45% more TH-positive cells in the substantia nigra pars compacta. The difference in the zona incerta–hypothalamus was not significant.','小鼠照光后，两个脑区的细胞计数变化一致吗？'],
        'https://www.nature.com/articles/s41467-026-80528-2':['The study used a normative connectome and data from 1,247 people across 12 cohorts. It did not test whether stimulating the target improves memory.']
      };
      function showPicks(){
        picks.replaceChildren();
        const en=document.documentElement.dataset.ui==='en',tr=(a,b)=>en?b:a;
        for(const pick of data.picks||[]){
          const article=document.createElement('article'),field=!!pick.original;
          const add=(tag,text,url)=>{
            const el=document.createElement(tag);el.textContent=text;
            if(url)el.href=url;
            article.append(el);return el;
          };
          const [translation,short]=highlights[pick.source]||[];
          const title=tr(short||pick.title,pick.original||pick.title);
          const finding=tr(pick.finding,translation||'CN · '+pick.finding);
          const topic=tr(pick.topic,({'神经调控':'Neuromodulation','经颅光刺激':'tPBM','经颅磁刺激':'TMS','经颅电刺激':'tES','fMRI 脑网络':'fMRI'})[pick.topic]||'Research');
          add('small',(field?tr('最新领域动态','Latest field update'):tr('最新推荐','Latest reading'))+' · '+pick.date+' · ');
          add('span',topic);
          const a=add('a','',pick.href),heading=document.createElement('strong');
          heading.textContent=title;a.append(heading);
          add('p',finding);
          add('a',tr('原文','Source'),pick.source);
          const button=add('button',tr('复制组会笔记','Copy meeting note'));
          button.onclick=async()=>{
            const text=[pick.date+' · '+topic,title,finding,pick.source,new URL(pick.href,location.href).href].join('\n');
            try{await navigator.clipboard.writeText(text);button.textContent=tr('已复制','Copied')}
            catch{window.prompt(tr('复制笔记','Copy note'),text)}
          };
          picks.append(article);
        }
      }
      showPicks();document.addEventListener('cangjingge:language',showPicks);
    }
    for(const issue of data.issues){
      const item=add('home-recent','notes/issues/'+issue.slug+'.html',issue.title);
      const stamp=document.createElement('time');stamp.textContent=issue.date;item.prepend(stamp);
    }
    add('home-counts',routes.library,data.papers.toLocaleString('zh-CN')+' 篇已归档');
    add('home-counts',routes.params,data.parameters+' 篇有参数');
    add('home-counts','research/tpbm-compare.html',data.studies+' 篇可对比');
  }catch{document.getElementById('home-recent').textContent='从一个研究问题出发，对照四篇论文。'}
}
