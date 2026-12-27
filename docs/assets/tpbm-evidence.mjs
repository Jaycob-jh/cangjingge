import {temperatureLabel} from './parameter-labels.mjs';
import {intent,thermal,heatKeys} from './search-intent.mjs';
import {scopeOptions,entryScopeMatches,parseScopeQuery,maskScopeLanguage,scopedCardHints} from './parameter-scope.mjs?v=20261202-wavelength';
import {common,range,splitTimingConditions,normalizeQueryText,numericMatches,targetMatches,categoryMatches,queryWarnings,excludesThermometry} from './tpbm-query.mjs?v=20261212';
import {parameterExclusion,parseCourseQuery,sourceURL,courseNumeric,courseSelectors,courseKeys} from './tpbm-course.mjs?v=20261202-field-links';
export const fields={meanSessions:'Completed_Sessions_Mean',completers:'Completers_N',excludeAnimal:'Subject_Type',sham:'Control_Type',subject:'Subject_Type',health:'Health_Status',mode:'Light_Mode',control:'Control_Type',temperature:'Temperature_Measured',target:'Target',wave:'Wavelength_nm',power:'Power_mW',irradiance:'Irradiance_mW_cm2',dose:'Fluence_J_cm2',duration:'Duration_min',frequency:'Pulse_Frequency_Hz',duty:'Duty_Cycle_pct',spot:'Spot_Area_cm2',sessions:'Total_Sessions'};
Object.assign(fields,Object.fromEntries([...Object.entries(courseNumeric),...Object.entries(courseSelectors)].map(([k,v])=>[k,v[1]])));
const numeric=new Set(['year','meanSessions','completers','wave','power','irradiance','dose','duration','frequency','duty','spot','sessions',...Object.keys(courseNumeric)]);
const concepts=[
 [/步态|步速|步行|gait|walking/i,/步态|步速|步行|gait|walking/i],
 [/站立平衡|平衡|姿势稳定|postur|balance/i,/平衡|稳定极限|姿势稳定|postur|balance/i],
 [/运动|动作|敲击|motor|tapping/i,/运动|动作|敲击|motor|tapping/i],
 [/功能连接|脑网络|连接|网络/i,/连接|网络|相干|同步|connectiv|coherence|synchron|graph|wPLI|PLV/i,'measure'],
 [/睡眠|失眠|sleep|insomnia/i,/睡眠|失眠|sleep|insomnia/i],
 [/工作记忆|working\s+memory/i,/工作记忆|working\s+memory|n[- ]back/i],
 [/记忆|memory/i,/记忆|memory|n[- ]back/i],
 [/热效应|温升|加热|热对照/,/热|温升|heat|thermal|temperature/i],
 [/光穿透|光传输|穿透深度|穿过|衰减/,/穿透|传输|穿过|衰减|(?:optical|light)\s+attenuation|attenuation\s+(?:of\s+)?(?:optical|light)|penetrat|transmission/i],
 [/脑电|EEG/i,/脑电|EEG|electroencephalo/i,'measure'], [/微状态|microstate/i,/微状态|microstate/i],
 [/抑郁|depression/i,/抑郁|depress/i], [/帕金森|parkinson/i,/帕金森|parkinson/i],
 [/fMRI|功能磁共振/i,/fMRI|BOLD|功能磁共振/i,'measure'], [/fNIRS|近红外光谱/i,/fNIRS|近红外光谱/i,'measure'],
 [/MEG|脑磁/i,/MEG|脑磁|magnetoencephalo/i,'measure'],
 [/细胞机制|作用机制|生物机制|机制/,/腺苷|ATP|线粒体|炎症|细胞|mitochondri|mechanis|c-Fos/i],
 [/线粒体|mitochondri/i,/线粒体|mitochondri/i], [/认知|cognition/i,/认知|cognit/i],
];
const normalizeText=value=>String(value).normalize('NFKC').toLowerCase();
const doi=value=>String(value||'').trim().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi.org\/)/i,'').toLowerCase();
function remainder(question,filters){
 question=parseCourseQuery(question).masked.replace(/(?:总|共)(?=\s*(?:\d|次数|疗程))/g,' ').replace(/假刺激对照|设置了|设有|总次数|总计|共计|一共|总共|方案规定|方案|计划|实际完成|已经完成|已完成|主动组|主动光组|真光组|假刺激组|假光组|持续|为期/g,' ');
 question=maskScopeLanguage(question);
 let rest=question.normalize('NFKC').replace(/(?:https?:\/\/(?:dx\.)?doi.org\/|doi\s*:\s*)?10\.\d{4,9}\/[^\s，。；;]+/gi,'').replace(/PMID\s*:?\s*\d+/gi,'').replace(/\bdoi\s*:?/gi,'');
 // Remove conversational scaffolding before segmentation. Keep unknown constraints visible.
 rest=rest.replace(/睡眠质量|失眠严重度|入睡潜伏期|sleep quality/gi,' ').replace(/哪些|请问|想知道|帮忙|检索|调控|更(?=能|好|有效)|更(?=\s*改善)|\b(?:versus|vs)\b/gi,' ');
 if(filters.target)rest=rest.replace(filters.target,'');
 // Drop question framing only for structured searches. Keep unrecognized scientific terms.
 if(Object.keys(filters).length||concepts.some(([q])=>q.test(question)))rest=rest.replace(/\b(?:which|what|were|was|are|is|any|do|did|who|show|find|list|me|there|have|has|had|use[ds]?|using|received?|compared|tested|assessed|examined|measured|evaluated|reported|changes?|effects?|applied|delivered|given|included|with|on|over|in|among|to|at|the|of|per|an?|for|and|trials?|studies|study|papers?|protocols?|participants?|human[s]?|light|controlled|controls?|treatment|stimulation|irradiance|fluence|wavelength|dose|frequency|sessions?|duty cycle)\b/gi,' ');
 for(const[q]of concepts)rest=rest.replace(new RegExp(q.source,'gi'),'');
 rest=rest.replace(/(?:至少|不低于|大于等于|不小于|超过|大于|不超过|至多|最多|不高于|小于等于|低于|小于|>=|<=|≥|≤|>|<)?\s*\d+(?:\.\d+)?(?:\s*[-–—~～至到]\s*\d+(?:\.\d+)?)?\s*(?:mW|毫瓦|W|纳米|nm|cm[²2]|平方厘米|J|焦耳|分钟|minutes?|min|秒|s|Hz|赫兹|%|次)(?:\s*\/\s*(?:cm[²2]|平方厘米))?/gi,'');
 rest=rest.replace(/健康人|被试|受试者|志愿者|照射|经颅光生物调节|经颅光刺激|光生物调节|光刺激|tPBM|PBM|人体|人脑|人类|健康|成人|患者|疾病|动物|小鼠|大鼠|离体(?:组织)?|ex[ ]+vivo|细胞|仿真|模拟|\b(?:human|animal|mouse|rat|healthy)\b|脉冲频率|占空比|辐照度|能量密度|照射时间|光斑|波长|剂量|功率|时间|累计|点亮|运行|表面|头皮|脑内|估算|估计|实测温度|实测|到脑|每次|疗程|连续光|连续波|脉冲光|脉冲|假刺激|热对照|无处理|无对照|实测温度|测温|温升|CW|PW|sham|分别|各自|都要|都需|有没有做过|做过|做了|是否有|有无|客观|必须记录|必须|不要求有|不要求|为什么|怎么样|能不能|有没有|能否|有哪些|哪一种|哪种|哪个|多长时间|是否|可以|怎样|怎么|多少|什么|查找|看看|帮我|研究|文献|论文|参数|证据|结果|方面|比较|对比|差别|区别|相比|改善|影响|作用|改变|变化|有效|更好|请|的吗|吗|能|会|有|没有|查|看|做|照|的|与|和|或|后|在|对|中|了/gi,' ');
 return rest.replace(/[\p{P}\p{S}]+/gu,' ').trim();
}
function scientificText(study){return [study.title,study.title_zh,study.kind,study.reading,...Object.values(study.fields).map(f=>f.value),...study.results.map(r=>r.text),study.interpretation].join(' ');}
function words(text){
 if(globalThis.Intl?.Segmenter)return [...new Intl.Segmenter('zh-CN',{granularity:'word'}).segment(text)].filter(s=>s.isWordLike).map(s=>s.segment);
 return text.split(/\s+/).filter(Boolean);
}
// Only combine quantities where their grouping is explicit in the sentence.
// Example: "1064 nm 8分钟 和 810 nm 20分钟".
const opticalUnits='mW\\s*/\\s*cm2|J\\s*/\\s*cm2|nm|纳米|分钟|min|Hz|赫兹|mW|%|cm2';
const opticalQuantity='\\d+(?:\\.\\d+)?(?:\\s*[-–—~～至到]\\s*\\d+(?:\\.\\d+)?)?\\s*(?:'+opticalUnits+')(?![A-Za-z./])';
const compactConditions=opticalQuantity+'(?:[\\s,，、+]*'+opticalQuantity+')+';
const pairedParameters=new RegExp('(?<![\\d.])('+compactConditions+')\\s*(?:和|与|或|对比|比较|versus\\b|vs\\b|；|;)\\s*('+compactConditions+')','i');
const opticalKeys=['wave','duration','frequency','duty','power','irradiance','dose','spot'];

function explicitParameterPair(question){
 const match=question.match(pairedParameters);
 if(!match)return null;
 const readings=match.slice(1).map(clause=>common(clause));
 const keys=Object.keys(readings[0]);
 const repeated=match.slice(1).some((clause,i)=>[...clause.matchAll(new RegExp(opticalQuantity,'gi'))].length!==Object.keys(readings[i]).length);
 const prefix=question.slice(0,match.index);
 const suffix=question.slice(match.index+match[0].length);
 const shared=prefix+' '+suffix;
 const qualified=/(?:至少|不低于|大于等于|不小于|超过|大于|不超过|至多|最多|不高于|小于等于|低于|小于|>=|<=|≥|≤|>|<|[-–—~～至到])\s*$/.test(prefix);
 if(repeated||qualified||keys.length<2||keys.some(k=>!opticalKeys.includes(k)||!readings[1][k])||keys.length!==Object.keys(readings[1]).length)return null;
 return {readings,shared,keys};
}

export function parseEvidenceQuestion(question,corpus=''){
 const species=[
  [/\brats?\b|大鼠/i,/\brats?\b|大鼠/i,'population'],
  [/\b(?:mouse|mice)\b|小鼠/i,/\b(?:mouse|mice)\b|小鼠/i,'population'],
  [/\b(?:rodents?|murine)\b/i,/\b(?:rodents?|murine|mouse|mice|rats?|hamsters?|gerbils?)\b|啮齿|小鼠|大鼠|仓鼠|沙鼠/i,'population']
 ].filter(([q])=>q.test(question)&&!/10\.\d{4,9}\//.test(question));
 const semantics=intent(question);question=semantics.text;
 const brainSite=question.includes('brainTemperatureSite');
 if(brainSite)question=question.replaceAll('brainTemperatureSite',' ');
 const {searchable,conditions} = splitTimingConditions(question);
 question=normalizeQueryText(searchable);
 const unsupportedExclusion=Boolean(semantics.extra.temperature&&/(?:未|无|没有|不含|without|no)\s*$/i.test(question.trim()))||/不要(?!求)|排除|不含|除了|非连续|非脉冲/.test(question)||excludesThermometry(question);
 const course=parseCourseQuery(question),unsupportedSchedule=course.errors.length>0;
 const explicitPair=explicitParameterPair(course.masked);
 const filters=Object.assign(common(question.replace(/细胞机制/g,'机制')),semantics.extra),warnings=queryWarnings(question),required=concepts.filter(([q])=>q.test(question)).concat(species);
 const scoped=parseScopeQuery(question);
 let variants=[{...filters}], ambiguous=scoped.errors.length>0, masked=course.masked;
 if(scoped.errors.length)warnings.push(...scoped.errors);
 warnings.push(...course.errors);
 let alternativeFields=0;
 if(explicitPair){
  const shared=common(explicitPair.shared.replace(/细胞机制/g,'机制'));
  // Preserve other constraints, including the schedule masked for detection.
  for(const key of explicitPair.keys)delete filters[key];
  if(opticalKeys.some(key=>shared[key])||Object.keys(scoped.filters).length)ambiguous=true;
  variants=explicitPair.readings.map(reading=>({...filters,...reading}));
  masked=explicitPair.shared;
 }
 for(const[key,unit]of [['frequency','Hz|赫兹'],['wave','nm|纳米'],['duration','分钟|min'],['duty','%'],['power','mW(?!\\s*/)'],['irradiance','mW\\s*/\\s*cm[²2]'],['dose','J\\s*/\\s*cm[²2]'],['sessions','次']]){
  const pair=new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:'+unit+')?\\s*(?:和|与|或|对比|比较|vs|versus|、|，|,)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:'+unit+')','i');
  const matched=(explicitPair?.shared||course.masked).match(pair);
  const mentions=[...(explicitPair?.shared||course.masked).matchAll(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:'+unit+')','gi'))].map(m=>m[1]);
  if(matched){
   if(/(?:至少|不低于|不超过|至多|最多|大于|小于|>=|<=|>|<|≥|≤)\s*$/.test(question.slice(0,matched.index)))ambiguous=true;
   const values=[...new Set([matched[1],matched[2]])];
   if(values.length>1&&++alternativeFields>1)ambiguous=true;
   else variants=variants.flatMap(v=>values.map(value=>({...v,[key]:value})));
   // Strip both quantities, including the shared-unit first value, from the language remainder.
   masked=masked.replace(matched[0],' ');
   if(mentions.some(v=>!values.includes(v)))ambiguous=true;
  }else if(new Set(mentions).size>1)ambiguous=true;
 }
 const impliedPulse=filters.frequency && /(?:Hz|赫兹)\s*(?:与|和|或|对比|比较|versus|vs)\s*(?:连续(?:光|波)?|CW)|(?:连续(?:光|波)?|CW)\s*(?:与|和|或|对比|比较|versus|vs)\s*\d+(?:\.\d+)?\s*(?:Hz|赫兹)/i.test(question);
 const modeCompare=impliedPulse||/(?:脉冲(?:光)?|PW).{0,10}(?:与|和|或|对比|比较|vs).{0,10}(?:连续(?:光)?|CW)|(?:连续(?:光)?|CW).{0,10}(?:与|和|或|对比|比较|vs).{0,10}(?:脉冲(?:光)?|PW)/i.test(question);
 if(filters.frequency && filters.mode==='CW' && !modeCompare) {
  ambiguous=true;
  warnings.push('连续光没有脉冲频率。若要比较，请写成“40 Hz 脉冲光和连续光”。');
 }
 if(modeCompare){
  if(explicitPair||alternativeFields)ambiguous=true;
  else variants=variants.flatMap(v=>{
   const cw={...v,mode:'CW'};
   delete cw.frequency;
   delete cw.duty;
   return [{...v,mode:'PW'},cw];
  });
  warnings.push('连续光与脉冲光分别检索，脉冲频率和占空比只用于脉冲光。');
 }
 variants=[...new Map(variants.map(v=>[JSON.stringify(v),v])).values()];
 if(variants.length>9)ambiguous=true;
 if(filters.excludeAnimal&&filters.subject==='Animal'||filters.sham==='no'&&filters.control==='Sham')ambiguous=true;
 const rest=remainder(masked,filters);const literals=[],unknown=[...conditions];
 if(brainSite)unknown.push('脑温（请指定皮层实测或其他测温位置）');
 const normalized=normalizeText(corpus);
 // Keep dictionary matches searchable. Join adjacent unknown Han tokens within a single phrase.
 for(const part of rest.matchAll(/\p{Script=Han}+|[^\p{Script=Han}\s]+/gu)){
  let pending='';
  for(const token of words(part[0])){
   if(!/^\d+$/.test(token)&&token!=='年'&&normalized.includes(normalizeText(token))){
    if(pending)unknown.push(pending);
    pending='';
    literals.push(token);
   }else if(/^\p{Script=Han}+$/u.test(token))pending+=token;
   else unknown.push(token);
  }
  if(pending)unknown.push(pending);
 }
 if(unsupportedExclusion)unknown.push('排除条件请改为需要的正向条件，或手动筛选');
 if(unsupportedSchedule)unknown.push(...course.errors);
 if(ambiguous)unknown.push('请逐套写清参数组合，如「1064 nm 8 分钟和 810 nm 20 分钟」');
 if(/哪个更有效|哪种更有效/.test(question))warnings.push('列出研究证据，不根据不同实验直接评选最优方案。');
 if(unknown.length)warnings.push('未筛选：'+unknown.join('、')+'。请改写或使用参数筛选；本次不返回可能忽略限定的答案。');
 return {frequency_hz:filters.frequency?Number(filters.frequency):undefined,year:filters.year?Number(filters.year):undefined,excludeAnimal:filters.excludeAnimal==='yes',sham:filters.sham==='no'?false:filters.control==='Sham'?true:undefined,filters,variants,warnings,required,timingConditions:conditions,ambiguous,unsupportedExclusion,unsupportedSchedule,literals:[...new Set(literals)],unknown};
}
export function restoreParameterRows(index,keys){
 const wanted=new Set(keys.slice(0,50)),rows=[];
 for(const key of wanted){
  if(rows.length>=5)break;
  for(const paper of index.papers)for(const[group,entries]of Object.entries(paper.groups)){
   if(key!==paper.id+':'+group)continue;
   const checked=entries.filter(e=>!e.pending&&!e.source_review_required);
   if(checked.length)rows.push({key,paper,group,entries:checked});
  }
 }
 return rows;
}

// These are document clues, never evidence that all conditions belong to one arm.
function documentEntryClue(paper,key,value){
 if(!paper||!fields[key])return null;
 for(const[group,entries]of Object.entries(paper.groups))for(const item of entries){
  if(item.pending||item.source_review_required||!item.where||!rowMatches(paper,[item],{[key]:value}))continue;
  const url=sourceURL(item,paper);
  const unit={wave:'nm',power:'mW',irradiance:'mW/cm²',dose:'J/cm²',duration:'分钟',frequency:'Hz',duty:'%',spot:'cm²',sessions:'次'}[key]||'';
  const name=paper.group_labels?.[group]||group||'文献层记录';
  const display=key==='temperature'&&item.value==='Measured'?temperatureLabel(item.value,group,false):item.value;
  const detail=key==='temperature'&&['Thermo','Cell','ExVivo','ThermalSample'].includes(name)?display:[display+' '+unit,name].map(v=>v.trim()).join(' · ');
  return {field:key,text:detail+(item.source_note?' · '+item.source_note:''),source:{label:item.where,url}};
 }
 return null;
}
function documentParameterClues(study,indexPaper,variant){
 if(Object.keys(variant).some(k=>courseKeys.has(k)||['excludeAnimal','sham','meanSessions','completers','year'].includes(k)))return null;
 const clues=[];
 const fieldNames={wave:'wavelength',frequency:'mode',mode:'mode',duty:'mode',power:'irradiance',irradiance:'irradiance',dose:'dose',duration:'duration',spot:'spot',sessions:'duration',target:'target',control:'control',subject:'population',health:'population'};
 const units={wave:['nm|纳米',1],frequency:['Hz|赫兹',1],duty:['%',1],power:['mW(?!\\s*/)',1],irradiance:['mW\\s*/\\s*cm[²2]',1],dose:['J\\s*/\\s*cm[²2]',1],duration:['分钟|min',1],spot:['cm[²2]',1],sessions:['次',1]};
 for(const[key,value]of Object.entries(variant)){
  if(key==='paper'){if(![study.title,study.doi,indexPaper?.id||''].join(' ').toLowerCase().includes(value.toLowerCase()))return null;continue;}
  if(Object.hasOwn(scopeOptions,key))return null;
  const fieldKey=fieldNames[key],field=study.fields[fieldKey];if(!field||/待核|尚待|口径不明/.test(field.value)){const clue=documentEntryClue(indexPaper,key,value);if(!clue)return null;clues.push(clue);continue;}
  const text=normalizeQueryText(splitTimingConditions(field.value).searchable);let matches=false;
  if(key==='subject')matches=({Human:['健康人','临床','人体研究'],Animal:['动物研究'],Simulation:['计算模型'],Ex_Vivo:['离体组织']}[value]||[]).includes(study.kind);
  else if(key==='health')matches=value==='Healthy'?/健康|healthy/i.test(text):value==='Disease'&&study.kind==='临床';
  else if(key==='target')matches=targetMatches(text,value)||(/左或右|右或左|left\s+or\s+right|right\s+or\s+left/i.test(text)&&targetMatches(text,value.replace(/^(?:左侧?|右侧?|left\b|right\b)\s*/i,'')));
  else if(key==='mode')matches=value==='CW'?/连续光|连续波|\bCW\b/i.test(text):/脉冲|\bPW\b/i.test(text)||(/脉冲/.test(study.mode_filter)&&/方波/.test(text));
  else if(key==='control')matches=common(text).control===value&&!/(?:未设|没有|不含|无)(?:置|有)?假刺激/.test(text);
  else if(units[key]){
   const[unit]=units[key],re=new RegExp('(\\d+(?:\\.\\d+)?(?:\\s*[-–—~～至到]\\s*\\d+(?:\\.\\d+)?)?)\\s*(?:'+unit+')','gi');
   matches=[...text.matchAll(re)].some(m=>!(key==='spot'&&/\/\s*$/.test(text.slice(0,m.index)))&&numericMatches(m[1],value));
  }
  if(!matches){const clue=documentEntryClue(indexPaper,key,value);if(!clue)return null;clues.push(clue);continue;}
  if(!clues.some(c=>c.field===fieldKey))clues.push({field:fieldKey,text:field.value,source:study.sources[field.source]});
 }
 return clues.length?clues:null;
}
export function rowMatches(paper,entries,filters,group=''){
 const requested=new Set(Object.keys(filters).filter(k=>!Object.hasOwn(scopeOptions,k)));
 for(const[key,spec]of Object.entries(scopeOptions))if(filters[key])requested.add(spec.quantity);
 return [...requested].every(key=>{
  const filter=filters[key];
  if(key==='year')return String(paper.year)===String(filter);
  if(key==='temperature')return !!thermal(entries,group)[heatKeys[filter]];
  if(key==='excludeAnimal')return entries.some(e=>e.field==='Subject_Type'&&/^(Human|Cell|Cadaver|Simulation|Ex_Vivo)$/.test(e.value))&&!entries.some(e=>e.field==='Subject_Type'&&e.value==='Animal');
  if(key==='sham')return entries.some(e=>e.field==='Control_Type'&&/^(None|No_Treatment|No_Sham)$/.test(e.value))&&!Object.values(paper.groups||{row:entries}).flat().some(e=>e.field==='Sham_Method'||e.value==='Sham');
  if(key==='paper'){
   if(/^\d{7,9}$/.test(filter))return String(paper.id)===filter;
   if(/^10\.\d{4,9}\//.test(filter))return doi(paper.doi)===doi(filter);
   return [paper.title,paper.id,paper.doi,paper.author].join(' ').toLowerCase().includes(filter.toLowerCase());
  }
  return entries.some(item=>{
   if(item.field!==fields[key] || !entryScopeMatches(item,key,filters))return false;
   if(item.summary_only){
    const asked=filter && range(filter),reported=range(item.value);
    return Boolean(asked && reported && asked[0]===reported[0] && asked[1]===reported[1]);
   }
   if(!filter)return true;
   if(numeric.has(key))return numericMatches(item.value,filter);
   return key==='target'?targetMatches(item.value,filter):categoryMatches(fields[key],item.value,filter);
  });
 });
}
function cardContainsSimpleParameter(study,variant){
 const keys=Object.keys(variant);if(keys.length!==1)return false;const key=keys[0],query=variant[key];
 if(key==='wave'||key==='frequency'){
  const text=study.fields[key==='wave'?'wavelength':'mode']?.value||'';
  const unit=key==='wave'?'nm|纳米':'Hz|赫兹';
  const re=new RegExp('(\\d+(?:\\.\\d+)?(?:\\s*[-–—~～至到]\\s*\\d+(?:\\.\\d+)?)?)\\s*(?:'+unit+')','gi');
  return [...text.matchAll(re)].some(m=>numericMatches(m[1],query));
 }
 if(key==='mode')return query==='CW'?/连续(?:激)?光|连续波|\bCW\b/i.test(study.fields.mode?.value||''):/脉冲光|脉冲|\bPW\b/i.test(study.fields.mode?.value||'');
 return false;
}
// Keep broad sleep searches broad. For an outcome question a mention in
// limitations, an adverse event or a sleep-deprivation model is insufficient.
export function asksSleepOutcome(q){
 return /(?:改善|提高|延长|缩短|缓解|影响|改变|促进|有助于).{0,6}(?:睡眠|失眠|入睡)(?!剥夺)|睡眠质量|失眠严重度|入睡潜伏期|sleep quality|\b(?:improve[sd]?|improving|improvement in)\s+(?:sleep|insomnia)\b/i.test(q);
}
function reportsSleepOutcome(study){
 if(!study)return false;
 const measures=[...study.measures,study.fields.readout?.value||''].join(' ');
 const result=study.results.map(r=>r.text).join(' ');
 const endpoint=/\b(?:PSQI|ISI|SOL|TST|WASO)\b|匹兹堡睡眠质量|失眠严重[度程]|入睡(?:潜伏|时长|时间)|总睡眠时间|睡眠效率|睡眠质量|睡眠量表|睡眠日记|sleep quality|sleep latency|sleep efficiency/i;
 const reported=text=>text.split(/[。；;\n]/).some(s=>endpoint.test(s)&&!/(?:未记录|未测量|没有测|未报告|未评估|没有记录|不涉及)/.test(s));
 return reported(measures)||reported(result);
}
// Supplement species only when verified in Methods and absent from the title.
// https://onlinelibrary.wiley.com/doi/10.1111/acel.70261 (animals: C57BL/6 and Cx3cr1-GFP mice).
const verifiedSpecies=new Map([['10.1111/acel.70261','mice']]);
export function retrieveEvidence(index,studyIndex,question){
 const studies=studyIndex.studies||[];const texts=new Map(studies.map(s=>[s.id,scientificText(s)]));
 const parsed=parseEvidenceQuestion(question,[...texts.values(),...index.papers.map(p=>p.title)].join(' '));const{filters,variants,warnings,required,literals,unknown}=parsed;
 const outsideScope=parameterExclusion(index,filters.paper);
 if(outsideScope)return {filters,variants,warnings:[outsideScope.reason],groups:[],cards:[],pending:[],recognized:false,outsideScope};
 const hasConditions=variants.some(v=>Object.keys(v).length>0);
 if(unknown.length){
   const canCarryFilters = variants.length===1 && Object.keys(filters).length>0
     && unknown.every(term=>parsed.timingConditions.includes(term));
   return {filters,variants,warnings,groups:[],cards:[],pending:[],recognized:false,canCarryFilters};
 }
 const needsSleepOutcome=asksSleepOutcome(question);
 const matchesConcept=(text,study,paper=study)=>(!needsSleepOutcome||reportsSleepOutcome(study))&&required.every(([,re,scope])=>re.test(scope==='population'?[paper?.title,study?.title_zh,study?.fields.population?.value,verifiedSpecies.get(doi(paper?.doi))].join(' '):scope==='measure'&&study?[...study.measures,study.fields.readout?.value||''].join(' '):text)) && literals.every(term=>normalizeText(text).includes(normalizeText(term)));
 const byDOI=new Map(studies.map(s=>[doi(s.doi),s]));const groups=[],pending=[];
 for(const paper of index.papers){
  const study=byDOI.get(doi(paper.doi));const text=paper.title+' '+(study?texts.get(study.id):'');
  if(!matchesConcept(text,study,paper))continue;
  for(const[group,entries]of Object.entries(paper.groups)){
   const checked=entries.filter(e=>!e.pending&&!e.source_review_required);
   const matching=variants.filter(v=>rowMatches(paper,checked,v,group));
   if(hasConditions&&matching.length&&checked.length)groups.push({paper,group,entries:checked,variants:matching});
   const pendingMatches=variants.filter(v=>rowMatches(paper,entries,v,group));
   if(hasConditions&&entries.some(e=>e.pending||e.source_review_required)&&pendingMatches.length)pending.push({paper,group,entries:entries.filter(e=>e.pending||e.source_review_required),variants:pendingMatches});
  }
 }
 // Same paper + separately identified arms only. No inference about a treatment effect.
 const comparisonPapers=new Set();
 if(variants.length>1){
   const covered=new Map();
   for(const row of groups){
     if(!row.group || row.variants.length!==1)continue;
     if(!covered.has(row.paper))covered.set(row.paper,new Set());
     covered.get(row.paper).add(row.variants[0]);
   }
   for(const [paper,set] of covered)if(set.size===variants.length)comparisonPapers.add(paper);
   groups.sort((a,b)=>Number(comparisonPapers.has(b.paper))-Number(comparisonPapers.has(a.paper)));
 }
 const matchedDOIs=new Set(groups.map(g=>doi(g.paper.doi)));
 groups.sort((a,b)=>Number(Boolean(b.group))-Number(Boolean(a.group)));
 const allScopeHints=variants.flatMap(v=>scopedCardHints(studies,v,numericMatches)),scopeHints=allScopeHints.filter(h=>!h.pending),pendingScopeHints=allScopeHints.filter(h=>h.pending);const scopeIDs=new Set(scopeHints.map(h=>h.study.id));
 const conditionalCards=[];
 const cards=studies.filter(s=>{
  if(!matchesConcept(texts.get(s.id),s))return false;
  if(!hasConditions)return needsSleepOutcome||required.length>0||literals.length>0;
  if(matchedDOIs.has(doi(s.doi))||(Object.keys(filters).length===1&&filters.paper&&doi(s.doi)===doi(filters.paper)))return true;
  if(scopeIDs.has(s.id)||variants.some(v=>cardContainsSimpleParameter(s,v))){conditionalCards.push(s.id);return true;}
  return false;
 });
 const score=study=>required.reduce((sum,[,re])=>sum+(re.test(study.title_zh||'')?4:0)+(re.test(study.title||'')?5:0)+(re.test(study.fields.readout?.value||'')?3:0)+(re.test(study.results.map(r=>r.text).join(' '))?2:0),0)+literals.reduce((sum,t)=>sum+(normalizeText(study.title_zh||'').includes(normalizeText(t))?3:0),0);
 const coverage=study=>new Set(groups.filter(g=>doi(g.paper.doi)===doi(study.doi)).flatMap(g=>g.variants.map(v=>JSON.stringify(v)))).size;
 cards.sort((a,b)=>coverage(b)-coverage(a)||score(b)-score(a)||Number(b.year)-Number(a.year));
 const documentCandidates=[];
 if(hasConditions)for(const study of studies){
  if(cards.includes(study)||!matchesConcept(texts.get(study.id),study))continue;
  const paper=index.papers.find(p=>doi(p.doi)===doi(study.doi));
  const matches=variants.map(v=>({filters:v,clues:documentParameterClues(study,paper,v)})).filter(v=>v.clues);
  if(matches.length)documentCandidates.push({study,matches});
 }
 return{filters,variants,warnings,groups,cards,pending,comparisonPapers,documentCandidates,conditionalCards,scopeHints,pendingScopeHints,recognized:needsSleepOutcome||hasConditions||required.length>0||literals.length>0};
}
