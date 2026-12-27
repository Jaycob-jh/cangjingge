import {loadCatalog} from './citations.mjs?v=20261222-copy';
import {groupLabel,fieldLabel,fieldWithUnit,formattedValue,locationText,description,studyText,loadEnglish} from './parameter-labels.mjs';
import {courseValue,sourceURL} from './tpbm-course.mjs?v=20261202-field-links';
import * as labelsModule from './parameter-labels.mjs';
import {dailyMetadata} from './daily-metadata.mjs';
const base='https://jaycob-jh.github.io/cangjingge/';
const en=()=>document.documentElement.dataset.ui==='en';
const t=(zh,eng)=>en()?eng:zh;
const clean=s=>String(s||'').trim().replace(/\s+/g,' ').replace(/[\\*_\[\]<>]/g,'\\$&');
const doi=d=>String(d||'').toLowerCase().trim().replace(/^(?:doi:\s*|https?:\/\/doi.org\/)/,'');
const root=new URL('../',import.meta.url);
let studies;
async function lookup(record){
  const current=labelsModule.cardData?.study;
  if(current&&record.card===current.id)return current;
  const all=await (studies??=fetch(new URL('assets/tpbm-studies.json',root)).then(r=>r.json()).then(d=>d.studies));
  return all.find(s=>record.card===s.id||doi(record.doi)&&doi(record.doi)===doi(s.doi));
}
function citation(record,back){
  const lines=['## '+clean(record.title),'',clean(record.author||record.authors?.length||record.year?[(record.authors?.join(', ')||record.author||'作者待核'),record.year||'年份待核'].join(' · '):'作者及年份待核')];
  if(record.doi)lines.push('- DOI: '+record.doi);
  if(record.pmid)lines.push('- PMID: '+record.pmid);
  const original=record.doi?'https://doi.org/'+doi(record.doi):record.pmid?'https://pubmed.ncbi.nlm.nih.gov/'+record.pmid+'/':record.url;
  if(original)lines.push(t('- [原文](<','- [Source](<')+original+'>)');
  lines.push(t('- [藏经阁](<','- [Cangjingge](<')+base+back+'>)','');
  return lines;
}
export function copyControl(make){
 const b=document.createElement('button');
 b.type='button';b.className='meeting-copy';
 const label='复制组会笔记';
 b.textContent=label;
 b.title='复制组会笔记 (MD)';b.dataset.uiEnLabel='Copy meeting notes (Markdown)';b.setAttribute('aria-label',b.title);
 b.onclick=async()=>{
   b.disabled=true;
   try{
     const value=await make();
     try{await navigator.clipboard.writeText(value);b.textContent='已复制'}
     catch{
       const text=document.createElement('textarea');text.readOnly=true;text.value=value;
       text.setAttribute('aria-label',en()?'Select and copy':'选中后复制');
       b.after(text);text.select();text.onblur=()=>text.remove();
     }
   }catch{b.textContent='加载失败，点击重试'}
   finally{setTimeout(()=>{b.disabled=false;b.textContent=label},1600)}
 };
 return b;
}
export function armButton(row,labels){
 return copyControl(()=>{
   const p=row.paper;
   const lines=citation({...p,pmid:/^\d+$/.test(p.id)?p.id:''},'research/tpbm-parameters.html?filters=1&f_paper='+encodeURIComponent(p.id)+'&picked='+encodeURIComponent(row.key));
   lines.push('### '+clean(groupLabel(row)));
   for(const e of row.entries.filter(e=>!e.pending&&!e.source_review_required)){
     lines.push('- '+clean(en()?fieldWithUnit(e.field):e.field==='Duration_min'?'照射时长':labels[e.field]||fieldLabel(e.field))+' · '+clean(formattedValue(e,courseValue(e)))+' ['+clean(locationText(e.where||t('出处','Source')))+'](<'+sourceURL(e,p)+'>) '+clean(description(e.source_note)));
   }
   lines.push('',t('- 可借鉴点：对照本组的照射部位、时长和测量条件。','- Compare the exposure site, duration and measurement conditions for this group.'),t('- 局限：只列本条已核字段，未列出的结果和实际出勤需回原文核实。','- Only verified fields are listed. Check the paper for omitted outcomes and actual attendance.'));
   return lines.join('\n');
 });
}
export function paperButton(record){
 return copyControl(async()=>{
  if(en())await loadEnglish();
  const s=await lookup(record);
  const lines=citation(record,record.card?'library/tpbm/'+record.card+'.html':'library/record.html?id='+record.id);
  if(s){
    for(const k of ['population','design','target','wavelength','mode','irradiance','duration','dose','control']){
      const field=s.fields[k];if(field)lines.push('- '+clean(studyText(s.id,field.value))+t(' [出处](<',' [Source](<')+s.sources[field.source].url+'>)');
    }
    for(const r of s.results)lines.push(t('- 发现：','- Finding: ')+clean(studyText(s.id,r.text))+' ['+clean(description(s.sources[r.source].label))+'](<'+s.sources[r.source].url+'>)');
    lines.push(t('- 可借鉴点：','- Design note: ')+clean(studyText(s.id,s.interpretation)),t('- 证据范围：','- Reading scope: ')+clean(studyText(s.id,s.reading)));
  }else{
    const summary=[...document.querySelectorAll('.record-abstract p')].map(p=>p.textContent).join(' ')||record.summary;
    lines.push(t('- 摘要：','- Abstract: ')+clean(summary||t('尚无已核对的摘要','No verified abstract yet')),t('- 可借鉴点：[待核对方法与对照]','- Design note: Check methods and controls'),t('- 局限：未关联参数卡，请核对全文。','- No linked parameter card. Check the full text.'));
  }
  return lines.join('\n');
 });
}
export function dailyButton(card){
 return copyControl(async()=>{
   const field=k=>[...card.querySelectorAll('dt')].find(n=>n.textContent===k)?.nextElementSibling?.textContent;
   const item={url:card.querySelector('.recommendation-text nav a[href^="https://"]')?.href,doi:field('DOI'),pmid:field('PMID'),title:card.querySelector('.recommendation-original-title, .daily-en-title')?.textContent||card.querySelector('summary span').textContent};
   const records=(await loadCatalog()).records;
   const record=(item.doi&&records.find(r=>doi(r.doi)===doi(item.doi)))||
    (item.pmid&&records.find(r=>String(r.pmid)===item.pmid&&(!item.doi||!r.doi||doi(r.doi)===doi(item.doi))))||{};
   const body=[...card.querySelectorAll('.recommendation-text>div[translate=no] p')].map(p=>p.textContent).join('\n');
   const meta=dailyMetadata(record,{doi:item.doi,url:item.url,author:card.dataset.author||field('作者')||field('Authors'),year:card.dataset.year||field('发表年份')||field('Year')},body);
   const lines=citation({...record,...item,...meta,doi:item.doi||record?.doi,pmid:item.pmid||record?.pmid},'notes/daily.html?date='+card.dataset.date+'#'+card.querySelector('details').id);
   const summary=en()&&card.querySelector('.digest-en');
   for(const p of (summary||card).querySelectorAll(summary?'p':'.recommendation-text>div[translate=no] p')){
      const copy=p.cloneNode(true);copy.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
      for(const a of copy.querySelectorAll('a'))a.replaceWith('['+clean(a.textContent)+'](<'+a.href+'>)');
      lines.push(copy.textContent.trim(),'');
   }
   lines.push(t('- 阅读范围：','- Reading scope: ')+clean(card.querySelector('dd')?.textContent),t('- 讨论：哪些对照可以借鉴？适用人群与时间窗有哪些限制？','- Discussion: Which controls apply? Consider the population and time window.'));
   return lines.join('\n');
 });
}
if(location.pathname.includes('/library/tpbm/')){
 const id=location.pathname.split('/').pop().replace(/\.html$/,'');
 const target=document.querySelector('.tp-study-actions');
 const data=labelsModule.cardData;
 if(target&&data?.study.id===id){
   const s=data.study;
   target.append(paperButton({author:s.short,title:s.title,doi:s.doi,url:s.fulltext,...data.record,card:id}));
 }else if(target)Promise.all([lookup({card:id}),loadCatalog()]).then(([s,c])=>{
   if(!s)return;
   const paper=c.records.find(r=>s.doi&&doi(r.doi)===doi(s.doi));
   target.append(paperButton({author:s.short,title:s.title,doi:s.doi,url:s.fulltext,...paper,card:id}));
 }).catch(()=>{});
}
