import {studyText} from './parameter-labels.mjs';
import {siteLabels,methodLabels} from './research-map.mjs';
import {temperatureLabel,groupLabel,fieldLabel,enumLabel,locationText,names,formattedValue} from './parameter-labels.mjs';
import {fields,rowMatches,restoreParameterRows} from './tpbm-evidence.mjs?v=20261212';
import {heatLabels,thermal,heatKeys} from './search-intent.mjs';
import {courseValue,composeCourseIndex,sourceURL} from './tpbm-course.mjs?v=20261202-field-links';
import {scopeOptions} from './parameter-scope.mjs?v=20261202-wavelength';
import {copyTable,comparisonCsv,comparisonMarkdown,downloadFile} from './research-exports.mjs';
const en=()=>globalThis.document?.documentElement.dataset.ui==='en';
const t=(zh,eng)=>en()?eng:zh;
const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el};
const clean=e=>!e.pending&&!e.source_review_required;
const arm=r=>groupLabel(r);
const tempFields=/^(Temperature_|Max_Delta_T|Mean_Delta_T|Thermal_Matched)/;
function heatText(row){
 const flags=thermal(row.entries.filter(clean),row.group);
 return Object.keys(heatKeys).filter(k=>flags[heatKeys[k]]).map(k=>heatLabels[k][Number(en())]).join(' · ')||t('无已核测温信息','No verified temperature information');
}
export function explain(row,filters){
 const {paper,group}=row;
 return Object.entries(filters).map(([key,value])=>{
  const quantity=scopeOptions[key]?.quantity||key,field=fields[quantity];
  const subset={[key]:value};
  for(const [k,s] of Object.entries(scopeOptions))if(s.quantity===quantity&&filters[k])subset[k]=filters[k];
  if(filters[quantity])subset[quantity]=filters[quantity];
  const match=(es,g)=>rowMatches(paper,es.filter(clean),subset,g);
  const items=(es,g)=>es.filter(e=>clean(e)&&(key==='temperature'?tempFields.test(e.field):e.field===field&&match([e],g)));
  if(key==='year'||key==='paper')return {key,value,items:[],status:'metadata'};
  if(key==='site'||key==='method')return {key,value,status:'rule',items:row.entries.filter(e=>clean(e)&&(key==='site'?e.field==='Target':value==='measured'?tempFields.test(e.field):value==='sham'?e.field==='Control_Type':/^(Wavelength_nm|Duration_min|Irradiance_mW_cm2)$/.test(e.field)))};
  if(match(row.entries,group)){
    const used=items(row.entries,group);
    return {key,value,field,items:used,status:used.find(e=>e.kind!=='Direct')?.kind||used[0]?.kind||'rule'};
  }
  const other=Object.entries(paper.groups||{}).find(([g,es])=>g&&g!==group&&match(es,g));
  const nr=row.entries.some(e=>e.field===field&&/^(NR|not reported|未报告|原文未报告)$/i.test(String(e.value).trim()));
  return {key,value,field,status:other?'other':nr?'nr':'missing',items:other?items(other[1],other[0]):[]};
 });
}
export function reason(row,filters){
 const box=document.createElement('details');box.className='record-details match-basis';
 box.append(node('summary',t('匹配依据','Match details')+' · '+heatText(row)));
 const states={Direct:['符合（原文直接报告）','Direct report'],Converted:['符合（单位换算）','Unit conversion'],Calculated:['计算值','Calculated'],other:['来自同论文其他实验组','Another group only'],nr:['原文未报告','Not reported'],missing:['本组未核实或未报告','Unverified or not reported for this group'],metadata:['文献信息','Citation'],rule:['按记录筛选','Record filter']};
 for(const c of explain(row,filters)){
  const label=scopeOptions[c.key]?.label||fieldLabel(c.key==='excludeAnimal'?c.key:c.field||c.key);
  const choices={site:siteLabels,method:methodLabels,sham:{no:t('明确无假刺激','No sham control')},
   excludeAnimal:{yes:t('非动物（已明确对象）','Non-animal population specified')}};
  const value=scopeOptions[c.key]?.choices[c.value]||choices[c.key]?.[c.value]||
    (c.key==='temperature'&&heatLabels[c.value]?t(...heatLabels[c.value]):enumLabel(c.field,c.value));
  const line=node('p','');
  line.append(node('span',label),' · ',node('span',value),' · ',node('span',t(...(states[c.status]||states.rule))));
  for(const item of c.items){
   const display=item.field==='Temperature_Measured'&&item.value.startsWith('Measured')?temperatureLabel(item.value,row.group):formattedValue(item,courseValue(item));
   const a=node('a',(item.field!==c.field?fieldLabel(item.field)+' · ':'')+display+' · '+locationText(item.where||t('原文','Source')));
   a.href=sourceURL(item,row.paper);a.target='_blank';a.rel='noopener';line.append(' ',a);
  }
  box.append(line);
 }
 return box;
}
const groups={population:['Subject_Type','Health_Status'],design:['Intervention_Arm'],wavelength:['Wavelength_nm'],mode:['Light_Mode','Pulse_Frequency_Hz','Duty_Cycle_pct'],target:['Target'],irradiance:['Irradiance_mW_cm2','Power_mW'],spot:['Spot_Area_cm2'],duration:['Duration_min','Sessions_Per_Week','Sessions_Per_Day','Course_Weeks','Total_Sessions','Session_Count_Basis','Completed_Sessions_Mean','Completers_N'],dose:['Fluence_J_cm2'],control:['Control_Type','Sham_Method'],readout:['Measurement_Type','Temperature_Measured','Mean_Delta_T_C','Max_Delta_T_C','Temperature_Location'],timing:['Treatment_Interval','Temperature_Timepoint'],results:['Behavioral_Outcome']};
function facts(r,keys){
 return r.entries.filter(e=>clean(e)&&keys.includes(e.field)).map(e=>{
  const value=formattedValue(e,courseValue(e));
  const unit=e.field==='Duration_min'?'':names[e.field]?.[2];
  const text=[fieldLabel(e.field),value,unit,'['+locationText(e.where||t('原文','Source'))+']'].filter(x=>x!=null&&x!=='').join(' ');
  return {text,url:sourceURL(e,r.paper)};
 });
}
export function matrix(rows,studies=[]){
 const header=t('研究|实验组与阶段|波长|辐照度与功率|能量密度|疗程与时长|测温证据|对照|主要结果|原文定位','Study|Group and phase|Wavelength|Irradiance and power|Fluence|Course and duration|Temperature|Control|Findings|Sources').split('|');
 return [header,...rows.filter(r=>!r.pending).map(r=>{
   const links=new Set(),read=(k,keys=groups[k])=>facts(r,keys).map(f=>{links.add(f.text+' '+f.url);return f.text}).join(' / ');
   const study=studies.find(s=>s.id===r.paper.card);
   const finding=read('results')||study?.results.map(result=>{
    const src=study.sources[result.source];links.add(src.label+' '+src.url);return t('论文层面','Paper level')+' · '+studyText(study.id,result.text);
   }).join(' / ')||t('未提取','Not extracted');
   return [r.paper.title,arm(r),read('wavelength'),read('irradiance'),read('dose'),read('duration'),[heatText(r),read('readout',groups.readout.filter(k=>k!=='Measurement_Type'))].join(' '),read('control'),finding,[...links].join('\n')||sourceURL({},r.paper)];
 })];
}
export function matrixButtons(rows,studies){
 const box=node('div','');box.append(node('strong',t('导出当前证据矩阵','Export evidence matrix')));box.className='matrix-actions';
 const data=()=>matrix(rows,studies);
 for(const [label,fn] of [['Word / Excel',async b=>{await copyTable(data());b.textContent=t('表格已准备好','Table ready')}],['CSV',()=>downloadFile('evidence.csv',comparisonCsv(data()),'text/csv')],['Markdown',()=>downloadFile('evidence.md',comparisonMarkdown(data()),'text/markdown')]]){
  const b=node('button',label);b.type='button';b.onclick=()=>fn(b);box.append(b);
 }
 return box;
}
export function parameterStudies(rows){
 const byPaper=new Map();
 for(const r of rows){
  const p=r.paper,id='param-'+p.id;
  const s=byPaper.get(id)||{id,title:p.title,short:[p.author,p.year].join(' · '),kind:t('仅参数记录（全文卡待补）','Parameters only · full card pending'),doi:p.doi,fields:{},results:[],sources:{},interpretation:t('只比较所选实验组，缺项未补推。','Selected groups only. Missing values are not inferred.'),parameterRows:[]};
  byPaper.set(id,s);s.parameterRows.push(r);
  for(const [k,keys] of Object.entries(groups)){
   const parts=facts(r,keys).map(f=>{
    const source='s'+Object.keys(s.sources).length;s.sources[source]={url:f.url,label:f.text};
    return {source,text:arm(r)+' · '+f.text};
   });
   if(k==='results')s.results.push(...parts);
   else{
    const field=s.fields[k]??={parts:[]};field.parts.push(...parts);field.value=field.parts.map(x=>x.text).join('\n')||'—';field.source=field.parts[0]?.source;
   }
  }
 }
 return [...byPaper.values()];
}
export async function fallbackStudies(keys){
 if(!keys.length)return [];
 const [base,course]=await Promise.all(['tpbm-parameters','tpbm-course-arms'].map(async k=>(await fetch(new URL(k+'.json',import.meta.url))).json()));
 return parameterStudies(restoreParameterRows(composeCourseIndex(base,course),keys));
}
