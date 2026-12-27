import {temperatureLabel,groupLabel,fieldWithUnit,formattedValue,locationText,description,isEnglish} from './parameter-labels.mjs';
import {courseValue,sourceURL} from './tpbm-course.mjs?v=20261202-field-links';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const values=(row,key)=>row.entries.filter(e=>e.field===key).map(e=>courseValue(e));
const join=(row,key,suffix='')=>values(row,key).map(v=>v+suffix).join(' / ');
export {sourceURL};
export function recordBadges(row){
 const n=el('div',undefined,'record-topline');
 for(const text of [join(row,'Subject_Type'),join(row,'Session_Count_Basis')])if(text)n.append(el('span',text,'record-badge'));
 n.append(el('span',row.group?'实验组 / 阶段':'文献记录','record-badge muted'));
 if(row.pending)n.append(el('span','待核','record-badge pending'));
 if(row.paper.year)n.append(el('span',row.paper.year,'record-year'));return n;
}
function evidenceType(item) {
  if (item.pending || item.source_review_required) return '待核';
  return {Direct:'直接报告', Converted:'单位换算', Calculated:'计算值'}[item.kind] || '';
}
function citation(item, paper) {
  const href = sourceURL(item, paper);
  const pinpoint = Boolean(new URL(href).hash);
  const label = pinpoint ? item.where || '原文位置' : item.where ? '打开论文 · ' + item.where : '打开论文';
  const a = el('a', label, 'record-source');
  a.dataset.uiEn=(pinpoint?'':'Open paper · ')+locationText(item.where||'Source',true);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}
export function recordHighlights(row) {
  const grid = el('dl', undefined, 'record-highlights');
  const hasDose = row.entries.some(item => item.field === 'Fluence_J_cm2');
  const schedule = {Sessions_Per_Week:'次/周', Sessions_Per_Day:'次/日', Course_Weeks:'周', Total_Sessions:'次'};
  const hasSchedule = row.entries.some(item => Object.hasOwn(schedule, item.field));
  const cells = [
    ['波长', {Wavelength_nm:' nm'}],
    ['照射时长', {Duration_min:''}],
    hasDose ? ['能量密度', {Fluence_J_cm2:' J/cm²'}] : ['辐照度', {Irradiance_mW_cm2:' mW/cm²'}],
    ['疗程 / 次数', hasSchedule ? schedule : {Treatment_Interval:''}],
  ];
  for (const [label, units] of cells) {
    const cell = el('div'), value = el('dd');
    const matches = row.entries.filter(item => Object.hasOwn(units, item.field));
    for (const item of matches) {
      const a = citation(item, row.paper);
      const text = courseValue(item) + (item.field==='Course_Weeks'&&courseValue(item).endsWith('天')?'':units[item.field]);
      const typeLabel = evidenceType(item);
      a.title = [label, typeLabel, a.textContent].filter(Boolean).join(' · ');
      a.setAttribute('aria-label', text + ' · ' + a.title);
      const locator=a.dataset.uiEn;
      a.textContent = text;
      const english=formattedValue(item,courseValue(item),true);
      const suffix={Sessions_Per_Week:'/week',Sessions_Per_Day:'/day',Course_Weeks:/ days?$/.test(english)?'':+english===1?' week':' weeks',Total_Sessions:+english===1?' session':' sessions'}[item.field]??units[item.field];
      a.dataset.uiEn=english+suffix;
      const evidence={'待核':'Needs review','直接报告':'Reported','单位换算':'Converted','计算值':'Calculated'}[typeLabel];
      a.dataset.uiEnTitle=[fieldWithUnit(item.field,true),evidence,locator].filter(Boolean).join(' · ');
      a.dataset.uiEnLabel=a.dataset.uiEn+' · '+a.dataset.uiEnTitle;
      a.className = 'record-value-link';
      if (value.childNodes.length) value.append(' · ');
      value.append(a);
      if (item.kind !== 'Direct' && typeLabel) value.append(el('small', typeLabel, 'record-evidence-type'));
    }
    if (!matches.length) value.textContent = '未记录';
    cell.append(el('dt', label), value);
    grid.append(cell);
  }
  for (const item of row.entries.filter(entry => entry.field === 'Behavioral_Outcome')) {
    const cell = el('div', undefined, 'record-outcome'), value = el('dd', courseValue(item));
    value.append(citation(item, row.paper));
    cell.append(el('dt', '这组的行为结果'), value);
    grid.append(cell);
  }
  return grid;
}
export function recordFields(row, labels) {
  const list = el('ul', undefined, 'record-fields');
  for (const item of row.entries) {
    const li = el('li');
    const label = item.field === 'Duration_min' ? '照射时长' : labels[item.field] || item.field;
    const name=el('span',label,'record-field-name'),value=el('span',courseValue(item),'record-field-value');
    name.dataset.uiEn=fieldWithUnit(item.field,true);
    value.dataset.uiEn=formattedValue(item,value.textContent,true);
    if(item.field==='Temperature_Measured'&&item.value.startsWith('Measured')){
      value.textContent=temperatureLabel(item.value,row.group,false);
      value.dataset.uiEn=temperatureLabel(item.value,row.group,true);
    }
    li.append(name,value);
    const type = evidenceType(item);
    if (type) li.append(el('span', type, 'record-evidence-type'));
    li.append(citation(item, row.paper));
    if (item.source_note) {
      const note=el('span', item.source_note, 'record-source-note');
      note.dataset.uiEn=description(item.source_note,true);
      li.append(note);
    }
    list.append(li);
  }
  const original=el('details',undefined,'parameter-original');
  original.translate=false;
  original.append(el('summary','View original Chinese'));
  for(const item of row.entries)original.append(el('p',[labels[item.field]||item.field,courseValue(item),item.source_note].filter(Boolean).join(' · ')));
  const tail=el('li');tail.className='original-row';tail.append(original);list.append(tail);
  return list;
}
export function recordComparison(rows,labels){
 const wrap=el('div',undefined,'group-compare-wrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','所选记录的参数对比，可横向滚动');
 const table=el('table',undefined,'group-compare-table'),head=el('thead'),hr=el('tr');const corner=el('th','参数');corner.scope='col';hr.append(corner);
 for(const row of rows){const th=el('th',(row.paper.author||'')+' · '+groupLabel(row));th.scope='col';hr.append(th);}head.append(hr);table.append(head);
 const order=['Subject_Type','Health_Status','Target','Wavelength_nm','Light_Mode','Duration_min','Fluence_J_cm2','Irradiance_mW_cm2','Sessions_Per_Week','Sessions_Per_Day','Course_Weeks','Total_Sessions','Session_Count_Basis'];
 const present=new Set(rows.flatMap(row=>row.entries.map(e=>e.field)));const keys=[...order.filter(k=>present.has(k)),...[...present].filter(k=>!order.includes(k))];const body=el('tbody');
 for(const key of keys){const tr=el('tr'),th=el('th',key==='Duration_min'?'照射时长':labels[key]||key);th.dataset.uiEn=fieldWithUnit(key,true);th.scope='row';tr.append(th);
  for(const row of rows){const td=el('td'),items=row.entries.filter(e=>e.field===key);if(!items.length)td.textContent='未记录';
   for(const item of items){const d=el('div',formattedValue(item,courseValue(item)));const a=el('a',locationText(item.where||'原文定位'),'record-source');a.href=sourceURL(item,row.paper);d.append(a);const note=[description(item.source_note),(isEnglish()?{Converted:'Converted',Calculated:'Calculated'}:{Converted:'换算值',Calculated:'计算值'})[item.kind]].filter(Boolean).join(' · ');if(note)d.append(el('span',note,'record-source-note'));td.append(d);}tr.append(td);
  }body.append(tr);
 }table.append(body);wrap.append(table);return wrap;
}
for(const b of document.querySelectorAll('[data-parameter-example]'))b.addEventListener('click',()=>{const field=document.getElementById('parameter-prompt');field.value=b.dataset.parameterExample;document.getElementById('parameter-query').requestSubmit();});
const panel=document.getElementById('parameter-filter-panel');if(panel){const mq=matchMedia('(min-width: 900px)');panel.open=mq.matches;mq.addEventListener('change',e=>panel.open=e.matches);}

const help=document.querySelector('a[href="#parameter-help"]');if(help)help.addEventListener('click',()=>{document.getElementById('parameter-help').open=true;});
