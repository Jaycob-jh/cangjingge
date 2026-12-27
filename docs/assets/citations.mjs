// Keep one in-flight request even if a cached page imports a prior module URL.
const cache = Symbol.for('cangjingge.catalog.'+new URL('catalog.json',import.meta.url));
// The static directory remains authoritative and works without the live feed.
const additionsURL='https://cangjingge-wechat-index.jaycob6677.chatgpt.site/papers';
const titleKey=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function mergePapers(base, extra) {
  if(!Array.isArray(extra)||!extra.length)return base;
  const ids=new Set(base.records.flatMap(r=>[r.id,...(r.aliases||[])]));
  const dois=new Set(base.records.map(r=>(r.doi||'').toLowerCase()));
  const titles=new Set(base.records.map(r=>titleKey(r.title)));
  const known=new Set(base.topics.map(t=>t.id)), added=[];
  for(const r of extra){
    if(!r||typeof r.title!=='string'||!r.title.trim()||r.title.length>1200||/[<>]/.test(r.title)||
       typeof r.doi!=='string'||!/^10\.\d{4,9}\/[-._;()/:a-z0-9]{1,200}$/.test(r.doi)||
       typeof r.id!=='string'||!/^paper-[a-f0-9]{16}$/.test(r.id)||
       !Array.isArray(r.topics)||!r.topics.includes('02')||
       !r.topics.every(t=>known.has(t)&&(!t.includes('.')||r.topics.includes(t.slice(0,2)))))continue;
    const name=titleKey(r.title);
    if(!name||ids.has(r.id)||dois.has(r.doi)||titles.has(name))continue;
    ids.add(r.id);dois.add(r.doi);titles.add(name);
    added.push({id:r.id,title:r.title,doi:r.doi,topics:r.topics,authors:[],type:'',year:null,
      journal:'',reading_status:'已编目',url:'https://doi.org/'+r.doi,onlineOnly:true});
  }
  return added.length?{...base,records:[...added,...base.records]}:base;
}
async function additions(){
  if(typeof window==='undefined')return [];
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000);
  try{
    const res=await fetch(additionsURL,{credentials:'omit',referrerPolicy:'no-referrer',
      cache:'no-store',redirect:'error',signal:controller.signal});
    return res.ok?await res.json():[];
  }catch{return []}
  finally{clearTimeout(timer)}
}
const archive=Symbol.for('cangjingge.archive.'+new URL('catalog.json',import.meta.url));
export function loadCatalog({archiveFirst=false}={}) {
  if (!globalThis[cache]) {
    const extra=additions();
    globalThis[archive] = globalThis[Symbol.for('cangjingge.indexes')]?.get(new URL('catalog.json', import.meta.url).href) ??
  fetch(new URL('catalog.json', import.meta.url)).then(response => {
      if (!response.ok) throw Error('文献库暂时无法加载');
      return response.json();
    });
    globalThis[cache] = Promise.all([globalThis[archive],extra])
      .then(([base,items])=>mergePapers(base,items))
      .catch(error=>{globalThis[cache]=undefined;throw error});
  }
  if(archiveFirst){
    // The optional feed may still be in transit. Details resolve against the full list.
    return Promise.race([globalThis[cache],globalThis[archive]]);
  }
  return globalThis[cache];
}

export function recordStage(record, links = []) {
  const stored = record.reading_status === '方法参考' ? '已编目' : record.reading_status;
  if (!['已编目', '摘要已读'].includes(stored)) return stored;
  if (links.some(link => link.kind === 'study')) return '全文已读';
  return stored;
}

export function recordStageLabel(stage) {
  return stage === '已编目' ? '仅收录' : stage;
}

const types = {book:'book', 'edited-book':'book', bookSection:'incollection','book-chapter':'incollection',thesis:'phdthesis',dissertation:'phdthesis',report:'techreport',manual:'manual',preprint:'misc','posted-content':'misc'};
const articles = ['article','journalArticle','journal-article','correction'];
export function bibtex(r) {
  const type = types[r.type] || (articles.includes(r.type) ? 'article' : 'misc');
  const fields = {title:r.title,author:r.authors?.join(' and '),year:r.year,
    [type === 'incollection' ? 'booktitle' : 'journal']:r.journal,volume:r.volume,
    number:r.issue,pages:r.pages,doi:r.doi,url:r.doi ? 'https://doi.org/' + r.doi : r.url};
  const entries = Object.entries(fields).filter(([, value]) => value).map(([key, value]) => {
    const safe = String(value).replace(/[{}%&#_$]/g, ch => '\\' + ch);
    return '  ' + key + ' = {' + (key === 'title' ? '{'+safe+'}' : safe) + '}';
  });
  return '@' + type + '{' + r.id + ',\n' + entries.join(',\n') + '\n}';
}
export function textCitation(r) {
  const location = [r.journal, r.year, (r.volume || '') + (r.issue ? '('+r.issue+')' : '')].filter(Boolean).join(', ');
  const authors = r.authors || [];
  const byline = authors.slice(0,3).join(', ') + (authors.length > 3 ? ', et al' : '');
  const marker = articles.includes(r.type) ? 'J' :
    ({book:'M','edited-book':'M',bookSection:'M','book-chapter':'M',thesis:'D',dissertation:'D',report:'R',preprint:'EB/OL','posted-content':'EB/OL'})[r.type];
  const title = marker ? r.title.replace(/[.。]+$/,'')+'['+marker+']' : r.title;
  return [byline, title, location + (r.pages ? ': '+r.pages : '')].filter(Boolean)
    .map(value => String(value).replace(/[.。]+$/,'')).join('. ') + '.'
    + (r.doi ? ' https://doi.org/' + r.doi : r.url ? ' ' + r.url : '');
}
export function citationTools(record) {
  const nav = document.createElement('div');
  nav.className = 'record-citations';
  const status = document.createElement('span');
  status.setAttribute('role','status');
  for (const [label,format] of [['复制文本引用',textCitation],['复制 BibTeX',bibtex]]) {
    const button = document.createElement('button');
    button.type='button'; button.textContent=label;
    button.addEventListener('click', async () => {
      const text = format(record);
      try { await navigator.clipboard.writeText(text); status.textContent='已复制'; }
      catch {
        const box = document.createElement('textarea');
        box.value=text; box.readOnly=true; box.setAttribute('aria-label',label);
        status.replaceChildren('请选择并复制引用',box); box.select();
      }
    });
    nav.append(button);
  }
  nav.append(status);
  return nav;
}
