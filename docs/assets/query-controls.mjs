import {parseEvidenceQuestion,retrieveEvidence} from './tpbm-evidence.mjs?v=20261212';
import {heatLabels} from './search-intent.mjs';
const units={wave:'nm|纳米',frequency:'Hz|赫兹',dose:'J\\s*/\\s*cm[2²]|焦耳',irradiance:'mW\\s*/\\s*cm[2²]',power:'mW(?!\\s*/)',spot:'cm[²2]',duration:'min|分钟|秒',duty:'%'};
const patterns={
 subject:/healthy\s+adults?|健康成年人|健康成人|人体|人脑|人类|成人|动物|大鼠|小鼠|humans?|animals?|mice|mouse|rat\b|细胞|仿真|离体/i,
 health:/健康|healthy|疾病|患者/i,excludeAnimal:/(?:排除|不要|不包括|不含|没有|非|无|不|no|without|non|exclude)[- ]*(?:动物|animals?)/i,
 sham:/(?:排除|不要|不含|没有|非|无|不|no|without|non|exclude)[- ]*(?:假刺激(?:对照)?|sham(?: control)?)/i,
 control:/假刺激(?:对照)?|无对照|热对照|sham|无处理/i,
 temperature:/(?:实测|测量|监测|记录)?(?:头皮|皮肤|皮层|颅骨)(?:实测温度|温度(?:测量|实测|监测)?|测温)|(?:measured )?(?:scalp|skin|cortex|cortical|skull) temperature|(?:提及|是否|有没有|有无|做过|有)?测温(?:定位)?|报告温升数值|具体温升|实测温度|温度匹配热对照|匹配温度的热对照|temperature mentioned|temperature change reported|anchored temperature|temperature[- ]matched (?:sham|control)|temperature measured|measured temperature|thermometry|temperature monitoring|temperature\b/i,
 sessions:/(?:方案规定|计划|实际完成|已完成|完成|共|总计|planned|completed)?\s*\d+\s*(?:次|sessions?)/i,
 countBasis:/方案规定|计划|实际完成|已完成|完成|planned|completed/i,
 mode:/continuous light|连续光|连续波|脉冲光|脉冲|continuous[- ]wave|pulsed(?: light)?|\b(?:pw|cw)\b/i,
 courseWeeks:/(?:持续|为期)?\s*\d+\s*周/,perWeek:/每周\s*\d+\s*次/,perDay:/每[天日]\s*\d+\s*次/,
 meanSessions:/(?:平均(?:完成)?|mean)\s*[\d.]+\s*(?:次|sessions?)/i,completers:/完成者(?:人数)?\s*\d+人|\d+\s*completers?/i
};
const bio={Human:['人体','Human'],Healthy:['健康','Healthy'],Animal:['动物','Animal'],Sham:['假刺激','Sham'],Planned:['计划','Planned'],Completed:['实际完成','Completed']};
export function preview(box,input,onChange,question=input.value,parsed=parseEvidenceQuestion(question)){
 box.replaceChildren();box.classList.add('intent-bar');if(!question.trim())return;
 const en=document.documentElement.dataset.ui==='en';
 const label=(zh,eng)=>en?eng:zh;
 const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const all=Object.entries(parsed.filters);
 for(const [k,v]of all){
  if(k==='health'&&parsed.filters.subject==='Human'&&/健康成年?人|healthy\s+adult/i.test(question))continue;
  const re=units[k]?new RegExp('(?:[<>≥≤]=?\\s*)?\\d+(?:\\.\\d+)?(?:\\s*[-–至]\\s*[\\d.]+)?\\s*(?:'+units[k]+')','i'):patterns[k];
  const part=re?question.match(re)?.[0]:question.includes(v)?v:null;
  const labelText=k==='subject'&&parsed.filters.health==='Healthy'&&/健康成年?人|healthy\s+adult/i.test(part)?label('健康成人','Healthy adults'):k==='excludeAnimal'?label('排除动物','Exclude animals'):k==='sham'?label('明确无假刺激','Confirmed no sham'):k==='temperature'?heatLabels[v]?.[+en]:k==='mode'?({CW:label('连续光','Continuous'),PW:label('脉冲光','Pulsed')}[v]||part):part||bio[v]?.[+en]||k+' '+v;
  const badge=make('span',''),edit=make('button',labelText),remove=make('button','×');
  edit.type=remove.type='button';edit.title=label('修改条件','Edit filter');
  remove.setAttribute('aria-label',label('移除','Remove ')+labelText);
  const change=replacement=>{
    const next=(part?question.replace(part,()=>replacement):replacement).trim();
    input.value=next;input.focus();onChange();
  };
  edit.onclick=()=>{const value=prompt(label('修改检索条件','Edit search condition'),part||question);if(value!==null)change(value)};
  remove.onclick=()=>change('');badge.append(edit);if(part)badge.append(remove);box.append(badge);
 }
 const unknown=parsed.unknown||[],words=parsed.literals||[];
 if(unknown.length||words.length){
  box.append(make('small',(unknown.length?label('未筛选：','Not applied: ')+unknown.map(t=>en&&t.startsWith('脑温（')?'brain temperature (specify cortical or another measurement site)':t).join(en?', ':'、'):'')+(unknown.length&&words.length?' · ':'')+(words.length?label('正文关键词 · ','Text keywords · ')+words.join(' · '):'')));
 }
}


// Fetch the arm index only for an explicit parameter search. Keep the
// catalog's own topic, year, progress and collection filters in effect.
let indexPromise;
export function parameterMatches(q){
 if(!q||/10\.\d{4,9}\/|PMID|电刺激|磁刺激|\b(?:tms|rtms|tes|tdcs|tacs)\b/i.test(q))return null;
 const p=parseEvidenceQuestion(q);
 if(p.unknown.length||p.ambiguous||p.unsupportedExclusion||p.unsupportedSchedule||!Object.keys(p.filters).some(k=>k!=='year'))return null;
 indexPromise??=import('./search-data.mjs').then(m=>m.loadSearchData())
  .catch(e=>{indexPromise=null;throw e});
 return indexPromise.then(({index,studies})=>new Set(retrieveEvidence(index,studies,q).groups.map(r=>String(r.paper.id))));
}
