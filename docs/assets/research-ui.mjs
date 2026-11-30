import {courseValue} from './tpbm-course.mjs?v=20261201-course';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const values=(row,key)=>row.entries.filter(e=>e.field===key).map(e=>courseValue(e));
const join=(row,key,suffix='')=>values(row,key).map(v=>v+suffix).join(' / ');
const origin=p=>p.doi?'https://doi.org/'+encodeURI(p.doi):'https://pubmed.ncbi.nlm.nih.gov/'+p.id+'/';
export function sourceURL(item,paper){return /^https:\/\//i.test(item.source_url||'')?item.source_url:/^PMC\d+$/.test(item.source_pmc||'')?'https://pmc.ncbi.nlm.nih.gov/articles/'+item.source_pmc+'/':/^\d+$/.test(item.source_pmid||'')?'https://pubmed.ncbi.nlm.nih.gov/'+item.source_pmid+'/':origin(paper);}
export function recordBadges(row){
 const n=el('div',undefined,'record-topline');
 for(const text of [join(row,'Subject_Type'),join(row,'Session_Count_Basis')])if(text)n.append(el('span',text,'record-badge'));
 n.append(el('span',row.group?'实验组 / 阶段':'文献记录','record-badge muted'));
 if(row.pending)n.append(el('span','待核','record-badge pending'));
 if(row.paper.year)n.append(el('span',row.paper.year,'record-year'));return n;
}
export function recordHighlights(row){
 const n=el('dl',undefined,'record-highlights');
 const dose=join(row,'Fluence_J_cm2',' J/cm²'),ir=join(row,'Irradiance_mW_cm2',' mW/cm²');
 const plan=[join(row,'Sessions_Per_Week','次/周'),join(row,'Sessions_Per_Day','次/日'),join(row,'Course_Weeks','周'),join(row,'Total_Sessions','次')].filter(Boolean).join(' · ');
 const fields=[['波长',join(row,'Wavelength_nm',' nm')],['单次时长',join(row,'Duration_min','分钟')],[dose?'能量密度':'辐照度',dose||ir],['疗程 / 次数',plan||join(row,'Treatment_Interval')]];
 for(const[label,value]of fields){const cell=el('div');cell.append(el('dt',label),el('dd',value||'未记录'));n.append(cell);}return n;
}
export function recordFields(row,labels){
 const list=el('ul',undefined,'record-fields');
 for(const item of row.entries){
  const li=el('li');li.append(el('span',labels[item.field]||item.field,'record-field-name'),el('span',courseValue(item),'record-field-value'));
  const a=el('a',item.where||'原文定位','record-source');a.href=sourceURL(item,row.paper);li.append(a);
  const kind={Converted:'换算值',Calculated:'计算值'}[item.kind];const note=[item.source_note,kind,item.source_review_required?'待原文核对':''].filter(Boolean).join(' · ');
  if(note)li.append(el('span',note,'record-source-note'));list.append(li);
 }return list;
}
export function recordComparison(rows,labels){
 const wrap=el('div',undefined,'group-compare-wrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','所选记录的参数对比，可横向滚动');
 const table=el('table',undefined,'group-compare-table'),head=el('thead'),hr=el('tr');const corner=el('th','参数');corner.scope='col';hr.append(corner);
 for(const row of rows){const th=el('th',(row.paper.author||'')+' · '+(row.paper.group_labels?.[row.group]||row.group||'文献记录'));th.scope='col';hr.append(th);}head.append(hr);table.append(head);
 const order=['Subject_Type','Health_Status','Target','Wavelength_nm','Light_Mode','Duration_min','Fluence_J_cm2','Irradiance_mW_cm2','Sessions_Per_Week','Sessions_Per_Day','Course_Weeks','Total_Sessions','Session_Count_Basis'];
 const present=new Set(rows.flatMap(row=>row.entries.map(e=>e.field)));const keys=[...order.filter(k=>present.has(k)),...[...present].filter(k=>!order.includes(k))];const body=el('tbody');
 for(const key of keys){const tr=el('tr'),th=el('th',labels[key]||key);th.scope='row';tr.append(th);
  for(const row of rows){const td=el('td'),items=row.entries.filter(e=>e.field===key);if(!items.length)td.textContent='未记录';
   for(const item of items){const d=el('div',courseValue(item));const a=el('a',item.where||'原文定位','record-source');a.href=sourceURL(item,row.paper);d.append(a);const note=[item.source_note,{Converted:'换算值',Calculated:'计算值'}[item.kind]].filter(Boolean).join(' · ');if(note)d.append(el('span',note,'record-source-note'));td.append(d);}tr.append(td);
  }body.append(tr);
 }table.append(body);wrap.append(table);return wrap;
}
for(const b of document.querySelectorAll('[data-parameter-example]'))b.addEventListener('click',()=>{const field=document.getElementById('parameter-prompt');field.value=b.dataset.parameterExample;document.getElementById('parameter-query').requestSubmit();});
const panel=document.getElementById('parameter-filter-panel');if(panel){const mq=matchMedia('(min-width: 900px)');panel.open=mq.matches;mq.addEventListener('change',e=>panel.open=e.matches);}

const help=document.querySelector('a[href="#parameter-help"]');if(help)help.addEventListener('click',()=>{document.getElementById('parameter-help').open=true;});
