import {dailyButton} from './meeting.mjs';
const topicKey = name => ({'fMRI 脑网络':'fMRI 与脑网络','fMRI and brain networks':'fMRI 与脑网络','经颅聚焦超声':'经颅超声','Transcranial ultrasound':'经颅超声'})[name] || name;
// Source titles remain intact when switching back to Chinese.
const form = document.querySelector('.recommendation-controls');
const query = document.querySelector('#recommendation-query');
const topic = document.querySelector('#recommendation-topic');
const date = document.querySelector('#recommendation-date');
const source = document.querySelector('#recommendation-source');
const lanes = [...document.querySelectorAll('.recommendation-source')];
const clear = document.querySelector('#recommendation-reset');
const count = document.querySelector('#recommendation-count');
const empty = document.querySelector('#recommendation-empty');
const more = document.querySelector('#recommendation-more');
const pageSize = 12;
const groups = [...document.querySelectorAll('.recommendation-day')];
const grouped = document.querySelector('#recommendation-results').dataset.grouped === 'true';
import {normalize,readingQuery} from './reading-query.mjs';
// A missing supplement must never disable the original archive.
const translation=grouped?import('./digest-english.mjs').catch(()=>null):null;
const cards = [...document.querySelectorAll('.recommendation-card')].map(element => {
  const body = element.querySelector('.recommendation-text');
  const title=element.querySelector('summary span');
  const originalElement=body?.querySelector('.recommendation-original-title');
  const original=originalElement?.textContent?.trim();
  if(title && original && !/题名待核|原题待核/.test(original)){
    const english=document.createElement('span');
    english.lang=originalElement.lang||'en';english.translate=false;english.textContent=original;
    english.className='daily-en-title';
    if(title.textContent.trim()===original)english.classList.add('same-as-display');
    title.className='daily-zh-title';
    title.after(english);
  }
  element.querySelector('.recommendation-text nav')?.append(dailyButton(element));
  const articleIds = [...(body?.querySelectorAll('a[href^="https://"]') || [])]
    .map(link => link.getAttribute('href')).join(' ');
  return {
    element,
    date: element.dataset.date,
    topics: JSON.parse(element.dataset.topics).map(topicKey),
    source: element.dataset.source,
    search: normalize([element.dataset.search, body?.textContent || '', articleIds].join(' ')),
  };
});

for (const name of new Set(cards.flatMap(card => card.topics))) {
  topic.add(new Option(name, name));
}
const params = new URLSearchParams(location.search);
const oldCategory = new URLSearchParams(location.hash.slice(1)).get('category');
query.value = params.get('keyword') || '';
topic.value = topicKey(params.get('topic') || oldCategory || '');
date.value = params.get('date') || '';
source.value = params.get('source') || '';

let limit = pageSize;
function render() {
  const matchesQuery=readingQuery(query.value);
  const shown=[];
  const visibility=(node,hidden)=>{
    if(node.hidden===hidden)return;
    node.hidden=hidden;
    if(!hidden&&grouped)shown.push(node);
  };
  let matches = 0;
  const matchedDays = new Set();
  for (const card of cards) {
    const match = (!topic.value || card.topics.includes(topic.value)) &&
      (!date.value || card.date === date.value) &&
      (!source.value || card.source === source.value) &&
      matchesQuery(card.search);
    if (match) {
      matches += 1;
      matchedDays.add(card.date);
    }
    visibility(card.element,!match || (grouped ? matchedDays.size : matches) > limit);
  }
  const pages = grouped ? matchedDays.size : matches;
  for (const lane of lanes) visibility(lane,!lane.querySelector('.recommendation-card:not([hidden])'));
  for (const group of groups) {
    visibility(group,!group.querySelector('.recommendation-card:not([hidden])'));
  }
  if(shown.length){
    const roots=new Set(shown);
    for(const element of shown){
      if(!roots.has(element.parentElement)&&!roots.has(element.parentElement.parentElement))
        document.dispatchEvent(new CustomEvent('cangjingge:recommendation-shown',{detail:element}));
    }
  }
  count.textContent = grouped ? `${matchedDays.size} 天 · ${matches} 条推荐` : `共 ${matches} 期荐读`;
  empty.hidden = matches > 0;
  more.hidden = pages <= limit;
}

function filter(event) {
  if (event?.isComposing) return;
  const url = new URL(location.href);
  for (const [name, value] of [['keyword', query.value.trim()], ['topic', topic.value], ['date', date.value], ['source', source.value]]) {
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
  }
  url.hash = '';
  history.replaceState(null, '', url);
  limit = pageSize;
  render();
}

query.addEventListener('input', filter);
query.addEventListener('compositionend', filter);
topic.addEventListener('change', filter);
date.addEventListener('change', filter);
source.addEventListener('change', filter);
clear.addEventListener('click', () => {
  query.value = topic.value = date.value = source.value = '';
  filter();
  query.focus();
});
more.addEventListener('click', () => {
  const start = limit;
  limit += pageSize;
  render();
  const shown = grouped ? groups.filter(group => !group.hidden) :
    cards.filter(card => !card.element.hidden).map(card => card.element);
  shown[start]?.querySelector('h2 a, summary, a')?.focus();
});
form.hidden = count.hidden = false;
render();
function reveal(){
 const linked=document.getElementById(location.hash.slice(1));
 if(!linked?.matches('.recommendation-entry > details'))return;
 const card=linked.closest('article');
 if(card.hidden){
   query.value=topic.value=source.value='';
   date.value=card.dataset.date;
   filter();
   history.replaceState(null,'',location.search+'#'+linked.id);
 }
 linked.open=true;
 requestAnimationFrame(()=>linked.scrollIntoView({block:'start'}));
}
window.addEventListener('hashchange',reveal);


// Reuse the linked public note on demand. Keep the original dispatch untouched for copying.
for(const {element} of cards){
 const details=element.querySelector('details'),body=element.querySelector('.recommendation-text');
 if(!details||!body)continue;
 const caption=(tag,zh,en)=>{
   const n=document.createElement(tag);n.textContent=zh;n.dataset.uiEn=en;return n;
 };
 const dispatch=body.querySelector(':scope > div[translate=no]');
 const nav=body.querySelector('nav');
 if(!dispatch||!nav)continue;
 const key=[...dispatch.querySelectorAll('strong')].find(b=>/^(关键结果|主要发现|核心结果|主要结果)$/.test(b.textContent.trim()));
 let preview='';
 if(key){
   let text='';
   // Inline emphasis often holds the effect size or p value, not a section heading.
   for(let n=key.nextSibling;n&&n.nodeName!=='BR';n=n.nextSibling){
     if(n.nodeName==='STRONG' && /^(为什么值得关注|对 TLS|对 tPBM|证据边界|研究局限|原文)/.test(n.textContent.trim()))break;
     text+=n.textContent;
   }
   preview=text.trim();
 }
 if(!preview){
   const copy=dispatch.cloneNode(true);
   copy.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
   const lines=[...copy.querySelectorAll('p')].flatMap(p=>p.textContent.split('\n')).map(s=>s.trim());
   const result=lines.find(s=>/^(?:关键结果|主要发现|核心结果|主要结果)[ ：:　]/.test(s));
   preview=result?.replace(/^(?:关键结果|主要发现|核心结果|主要结果)[ ：:　]+/,'')||
      lines.find(s=>s.length>40&&/[\u4e00-\u9fff]/.test(s)&&!s.includes('http')&&!/^(?:来源|英文|原文|DOI|PMID|题名|阅读范围)/.test(s))||'';
 }
 if(preview){
   const peek=document.createElement('span');peek.className='digest-peek';peek.translate=false;
   peek.textContent=preview;details.querySelector('summary').append(peek);
 }
 const note=nav.querySelector('a[href*="posts/"]');
 const heading=document.createElement('strong');
 heading.append(caption('span','推荐原文','Original in Chinese'));
 heading.className='digest-heading';dispatch.before(heading);
 const meta=body.querySelector('.recommendation-meta');
 if(meta){
   const info=document.createElement('details');info.className='digest-meta';
   info.append(caption('summary','核对来源与阅读范围','Sources and reading scope'));
   const title=body.querySelector('.recommendation-original-title');
   if(title)info.append(title);
   info.append(meta);nav.before(info);
   const scope=meta.querySelector('dd')?.textContent;
   const check=body.querySelector('.recheck strong');
   if(check){
     // Keep the original scope in the source panel, separate from the later check.
     const status=document.createElement('span');
     status.translate=false;
     status.append(...Array.from(check.children,part=>part.cloneNode(true)));
     heading.append(' · ',status);
   }else if(scope){
     const label=document.createElement('span');label.textContent=scope;heading.append(' · ',label);
   }
 }
 if(!note||note.origin!==location.origin||!note.pathname.includes('/notes/posts/'))continue;
 async function expand(){
   if(!details.open||details.dataset.loaded)return;
   details.dataset.loaded='1';
   try{
    const res=await fetch(note.href);
    if(!res.ok)throw Error(res.status);
    const doc=new DOMParser().parseFromString(await res.text(),'text/html');
    const block=document.createElement('section');block.className='digest-note';
    block.append(caption('strong','延伸解读 · 论文笔记','Further reading · Paper notes'));
    for(const section of doc.querySelectorAll('main section.level2')){
      const title=section.querySelector('h2')?.textContent.trim();
      if(!title||/接着读|参考文献|相关链接/.test(title))continue;
      const content=[...section.querySelectorAll(':scope > p,:scope > ul > li')].filter(p=>!p.querySelector('a')||p.textContent.length>80);
      const compact=t=>t.replace(/[\s，。；：、.]/g,'');
      const sent=compact(dispatch.textContent);
      if(!content.length||content.every(p=>sent.includes(compact(p.textContent))))continue;
      const group=document.createElement('div');group.translate=false;group.lang='zh';
      const h=document.createElement('b');h.textContent=title;group.append(h);
      for(const p of content){const item=document.createElement('p');item.textContent=p.textContent;group.append(item)}
      block.append(group);
    }
    if(block.children.length>1){
      if(block.textContent.length+dispatch.textContent.length>1200){
        const long=document.createElement('details');long.append(caption('summary','展开精读笔记','Read the full note'),block);nav.before(long);
      }else nav.before(block);
    }
   }catch{delete details.dataset.loaded}
 }
 details.addEventListener('toggle',expand);expand();
}


if(translation)translation.then(bundle=>{
 for(const card of cards){
   const details=card.element.querySelector('details');
   const body=details?.querySelector('.recommendation-text');
   const original=body?.querySelector(':scope > div[translate=no]');
   const entry=bundle?.digests.get(details?.id);
   if(!entry||!original||bundle.digestHash(original.textContent)!==entry[0])continue;
   const text=entry[1];
   card.search+=' '+normalize(text);
   const peek=document.createElement('span');
   peek.className='digest-peek digest-preview-en';
   peek.lang='en';peek.translate=false;peek.textContent=text;
   details.querySelector('summary').append(peek);
   const heading=body.querySelector('.digest-heading span');
   const label=document.createElement('span');
   label.textContent='推荐原文';label.dataset.uiEn='English summary';
   heading.replaceWith(label);
   const section=document.createElement('section');section.className='digest-en';
   section.lang='en';section.translate=false;
   const p=document.createElement('p');p.textContent=text;section.append(p);
   const urls=new Set([...body.querySelectorAll('nav a')].map(a=>a.href));
   let num=0;
   for(const link of original.querySelectorAll('a[href^="https://"]')){
     if(urls.has(link.href))continue;
     urls.add(link.href);
     const a=document.createElement('a');a.href=link.href;a.rel='noopener noreferrer';a.target='_blank';
     a.textContent='Source '+(++num);section.append(a,' ');
   }
   const toggle=document.createElement('button');
   toggle.type='button';toggle.className='btn btn-sm btn-outline-primary';
   const set=shown=>{
     toggle.setAttribute('aria-expanded',String(shown));
     toggle.textContent=shown?'Hide Chinese original':'Read original in Chinese';
     body.toggleAttribute('data-show-original',shown);
   };
   toggle.onclick=()=>set(!body.hasAttribute('data-show-original'));
   set(false);section.append(toggle);
   original.lang='zh';original.before(section);
 }
 render();reveal();
});
else reveal();
