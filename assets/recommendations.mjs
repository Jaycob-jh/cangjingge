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
const normalize = value => value.normalize('NFKC').toLowerCase().trim();
const cards = [...document.querySelectorAll('.recommendation-card')].map(element => {
  const body = element.querySelector('.recommendation-text');
  const title=element.querySelector('summary span');
  const original=body?.querySelector('.recommendation-original-title')?.textContent;
  if(title && original){
    const english=document.createElement('span');
    english.lang='en';english.translate=false;english.textContent=original;
    english.className='daily-en-title';title.className='daily-zh-title';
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
  const words = normalize(query.value).split(/\s+/).filter(Boolean);
  let matches = 0;
  const matchedDays = new Set();
  for (const card of cards) {
    const match = (!topic.value || card.topics.includes(topic.value)) &&
      (!date.value || card.date === date.value) &&
      (!source.value || card.source === source.value) &&
      words.every(word => card.search.includes(word));
    if (match) {
      matches += 1;
      matchedDays.add(card.date);
    }
    card.element.hidden = !match || (grouped ? matchedDays.size : matches) > limit;
  }
  const pages = grouped ? matchedDays.size : matches;
  for (const lane of lanes) lane.hidden = !lane.querySelector('.recommendation-card:not([hidden])');
  for (const group of groups) {
    group.hidden = !group.querySelector('.recommendation-card:not([hidden])');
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
  if (oldCategory) url.hash = '';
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
  shown[start]?.querySelector('h2 a').focus();
});
form.hidden = count.hidden = false;
render();
const linked = document.getElementById(location.hash.slice(1));
if (linked instanceof HTMLDetailsElement && linked.closest('.recommendation-day')) linked.open = true;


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
   for(let n=key.nextSibling;n&&n.nodeName!=='BR'&&n.nodeName!=='STRONG';n=n.nextSibling)text+=n.textContent;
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
 const heading=caption('strong','推荐原文','Original digest');
 heading.className='digest-heading';dispatch.before(heading);
 const meta=body.querySelector('.recommendation-meta');
 if(meta){
   const info=document.createElement('details');info.className='digest-meta';
   info.append(caption('summary','核对来源与阅读范围','Sources and reading scope'));
   const title=body.querySelector('.recommendation-original-title');
   if(title)info.append(title);
   info.append(meta);nav.before(info);
   const scope=meta.querySelector('dd')?.textContent;
   if(scope){const label=document.createElement('span');label.textContent=scope;heading.append(' · ',label)}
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
