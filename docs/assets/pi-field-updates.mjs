const $ = s => document.querySelector(s);
const filters = $('.field-filters'), query = $('#field-query'), date = $('#field-date'),
  kind = $('#field-kind'), status = $('#field-status'), reset = $('#field-reset');
const groups = [...document.querySelectorAll('[data-field-day]')];
const buttons = [...filters.querySelectorAll('[data-topic]')];
const names = {'':'All topics',tpbm:'Transcranial PBM',individualized:'Individual networks',
  development:'Brain development',gradients:'Gradients & connectomics','white-matter':'White matter',
  methods:'Methods & reproducibility',translation:'Neuromodulation'};
const terms = {'方向相关':'Related work','往期':'Archive','新引用':'New citation','综述':'Review',
  '合作论文':'Collaboration','原始研究':'Original research','团队相关':'Group update','登记':'Registration',
  '荟萃分析':'Meta-analysis','注册资料引用':'Registry citation','试验方案':'Protocol','合作述评':'Commentary',
  '法文':'French','PI 新作':'New PI paper','同研究版本合并':'Versions combined','预印本':'Preprint',
  '学术海报':'Poster','方法研究':'Methods','方案预印本':'Protocol preprint'};
const piNames={'周非凡':'Feifan Zhou','吴胜男':'Shengnan Wu','魏勋斌':'Xunbin Wei'};
const piLabel=s=>s.replace(/^关联 PI：/,'PI: ').replace(/周非凡|吴胜男|魏勋斌/g,name=>piNames[name]).replaceAll('、',', ');
const translate = s => s.split(' · ').map(t => terms[t] || t).join(' · ');
const norm = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
let topic = '', en = false;
const tr = (zh,english) => en ? english : zh;
const cards = [...document.querySelectorAll('.field-card')].map(el => {
  const tags = el.dataset.topics.split(' ');
  const source = el.querySelector('a').href;
  const text = norm([el.innerText,piLabel(el.querySelector('.field-person')?.textContent||''),el.dataset.identity,source,translate(el.dataset.kind),
    ...tags.flatMap(t=>[t,names[t]]),tags.includes('tpbm')?'tLS 光生物调节':''].join(' '));
  const copy = document.createElement('button');
  copy.type='button';
  copy.textContent='复制链接';
  copy.onclick=async()=>{
    const url = location.origin + location.pathname + '#' + el.id;
    try {
      await navigator.clipboard.writeText(url);
      copy.classList.add('copied');copy.textContent=tr('已复制','Copied');setTimeout(()=>copy.classList.remove('copied'),1800);
      setTimeout(()=>copy.textContent=tr('复制链接','Copy link'),1800);
    } catch { window.prompt(tr('复制这条动态的链接','Copy this link'),url); }
  };
  el.querySelector('.field-links').append(copy);
  return {el,tags,text,copy,day:el.closest('section').dataset.fieldDay};
});
const original = new WeakMap();
function label(node,english){
  if(!node)return;
  if(!original.has(node))original.set(node,node.textContent);
  node.textContent=tr(original.get(node),english);
}
function options(select,first,values,format){
  const prev=select.value;
  select.replaceChildren(new Option(first,''),...Array.from(new Set(values),v=>new Option(format(v),v)));
  select.value=prev;
}
function render(){
  const words=norm(query.value).replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*|pmid:\s*)/,'').split(' ').filter(Boolean);
  const counts=new Map(buttons.map(b=>[b.dataset.topic,0]));
  let visible=0;
  for(const {el,tags,text,day} of cards){
    const match=(!date.value||date.value===day)&&(!kind.value||kind.value===el.dataset.kind)&&words.every(w=>text.includes(w));
    if(match)for(const t of ['',...tags])counts.set(t,counts.get(t)+1);
    el.hidden=!(match&&(!topic||tags.includes(topic)));
    if(!el.hidden)visible++;
  }
  for(const g of groups)g.hidden=!g.querySelector('.field-card:not([hidden])');
  for(const b of buttons){
    const t=b.dataset.topic;
    b.setAttribute('aria-pressed',String(t===topic));
    b.textContent=tr(b.dataset.zh,names[t]||b.dataset.zh)+' · '+counts.get(t);
  }
  status.textContent=visible?tr('显示 '+visible+' / '+cards.length+' 条动态','Showing '+visible+' of '+cards.length):
    tr('没有匹配的动态，请清空筛选或更换关键词。','No matches. Clear filters or try another keyword.');
}
function language(){
  en=document.documentElement.dataset.ui==='en';
  $('.field-chips').setAttribute('aria-label',tr('研究方向','Research areas'));
  label($('h1.title'),'Field updates');
  label($('.subtitle'),'Research group updates in photobiomodulation and neuromodulation');
  const intro=$('main > p:first-of-type');
  if(intro?.querySelector('a[href*="daily"]')){
    label(intro.firstChild,'Dates use Beijing time. See the source for publication dates. ');
    label(intro.lastChild,'');
  }
  label($('main > p:first-of-type a'),'Daily reading.');
  label($('main a[href*="pi-reading-archive"]'),'Transcranial PBM archive · Nov–Dec 2026');
  label(reset,'Clear filters');
  for(const [input,title] of [[query,'Search'],[date,'Update date'],[kind,'Update type']])label(input.parentElement.firstChild,title);
  query.placeholder=tr('题名、研究者、DOI 或 PMID','Title, researcher, DOI or PMID');
  options(date,tr('全部日期','All dates'),cards.map(c=>c.day),v=>v);
  options(kind,tr('全部类型','All types'),cards.map(c=>c.el.dataset.kind),v=>tr(v,translate(v)));
  for(const {el,tags,copy} of cards){
    label(el.querySelector('.field-meta'),[translate(el.dataset.kind),...tags.map(t=>names[t]||t)].join(' · '));
    const pi=el.querySelector('.field-person');
    if(pi)label(pi,piLabel(original.get(pi)??pi.textContent));
    label(copy,'Copy link');
    el.querySelectorAll('[data-en]').forEach(a=>label(a,a.dataset.en));
    const title=el.querySelector('h3'),orig=el.querySelector('.field-original');
    label(title,orig.textContent);
    orig.hidden=en;
    let detail=el.querySelector('details');
    if(!detail){
      detail=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent='Read summary in Chinese';
      detail.append(summary);
      const body=el.querySelector('.field-summary');
      body.before(detail);
      detail.append(body);
    }
    const body=el.querySelector('.field-summary');
    body.dataset.langOriginal='zh';body.lang='zh';
    if(en)detail.append(body);else detail.before(body);
    detail.hidden=!en;
    detail.open=false;
  }
  render();
}
function update(){
  const url=new URL(location.href);
  for(const [key,val] of Object.entries({topic,date:date.value,kind:kind.value,q:query.value.trim()})){
    if(val)url.searchParams.set(key,val);else url.searchParams.delete(key);
  }
  url.hash='';
  history.replaceState(history.state,'',url);
  render();
}
for(const b of buttons){
  b.dataset.zh=b.textContent;
  b.onclick=()=>{topic=b.dataset.topic;update()};
}
query.oninput=update;
date.onchange=kind.onchange=update;
reset.onclick=()=>{topic=query.value=date.value=kind.value='';update()};
filters.hidden=false;
document.addEventListener('cangjingge:language',language);
language();
const params=new URLSearchParams(location.search);
if(buttons.some(b=>b.dataset.topic===params.get('topic')))topic=params.get('topic');
date.value=params.get('date')||'';
kind.value=params.get('kind')||'';
query.value=params.get('q')||'';
render();
function reveal(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('.field-card')){
    if(target.hidden){topic=query.value=date.value=kind.value='';render()}
    requestAnimationFrame(()=>target.scrollIntoView());
  }
}
window.addEventListener('hashchange',reveal);
reveal();
