import {loadSearchData} from './search-data.mjs?v=20261227-latency';
import {recordLink} from './parameter-reading.mjs';
import {groupLabel,fieldWithUnit,formattedValue,locationText,isEnglish,description} from './parameter-labels.mjs';
import {saveControl} from './workspace.mjs';
import {reason,matrixButtons} from './match-detail.mjs';
import {heatLabels} from './search-intent.mjs';
import {armButton} from './meeting.mjs';
import {siteLabels,methodLabels,hasMethod,targetSites,mountMap,methodLinks} from './research-map.mjs';
import {basketButton} from './reading-basket.mjs';
import {mountParameterOverview} from "./tpbm-overview.mjs?v=20261227";
import {recordBadges,recordHighlights,recordFields,recordComparison,sourceURL} from './research-ui.mjs?v=20261212';
import {parameterExclusion,courseNumeric,courseSelectors,courseValue} from './tpbm-course.mjs?v=20261202-field-links';
import {scopeOptions,scopedCardHints} from './parameter-scope.mjs?v=20261202-wavelength';
import {parseEvidenceQuestion,rowMatches,restoreParameterRows} from './tpbm-evidence.mjs?v=20261212';
import {loadLocalQwen} from './local-qwen.mjs';
import {common, range, targetMatches, categoryMatches, numericMatches, queryWarnings} from './tpbm-query.mjs?v=20261212';
import {collectProtocolReport,protocolLabels,protocolValue,protocolReportMarkdown as protocolReportToMarkdown} from './tpbm-protocol.mjs?v=20261210-pairs';
const $ = id => document.getElementById(id);
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};
const link = (text, href) => {
  const element = node('a', text);
  element.href = href;
  return element;
};
const selectors = {
  site:['点位或部位','__site',siteLabels],
  method:['实验方法','__method',methodLabels],
  ...courseSelectors,
  subject: ['对象', 'Subject_Type', {'Human':'人体','Animal':'动物','Cell':'细胞','Cadaver':'尸体组织','Ex_Vivo':'离体','Simulation':'仿真'}],
  health: ['健康状态', 'Health_Status', {'Healthy':'健康','Disease':'疾病','Mixed':'混合'}],
  mode: ['光模式', 'Light_Mode', {'CW':'连续光','PW':'脉冲光'}],
  control: ['对照', 'Control_Type', {'Sham':'假刺激','Active_Control':'主动对照','Heat_Control':'热对照','No_Treatment':'无处理','None':'无对照','Other':'其他对照'}],
  temperature:['测温记录','Temperature_Measured',Object.fromEntries(Object.entries(heatLabels).map(([k,v])=>[k,v[0]]))],
  excludeAnimal:['排除动物','Subject_Type',{yes:'非动物（已明确对象）'}],
  sham:['排除假刺激','Control_Type',{no:'明确无假刺激'}],
};
for(const[key,spec]of Object.entries(scopeOptions))selectors[key]=[spec.label,'__scope',spec.choices];
const numeric = {
  year:['发表年份','Year'],meanSessions:['平均完成次数','Completed_Sessions_Mean'],completers:['完成者人数','Completers_N'],
  wave:['波长 · nm','Wavelength_nm'], power:['功率 · mW','Power_mW'], irradiance:['辐照度 · mW/cm²','Irradiance_mW_cm2'],
  dose:['能量密度 · J/cm²','Fluence_J_cm2'], duration:['时间 · 分钟','Duration_min'], frequency:['脉冲频率 · Hz','Pulse_Frequency_Hz'],
  duty:['占空比 · %','Duty_Cycle_pct'], spot:['光斑 · cm²','Spot_Area_cm2'], sessions:['总次数','Total_Sessions'], ...courseNumeric,
};
const form = $('parameter-filters');
const coreFields = new Set(['subject','health','target','paper','wave','dose','duration','mode','control']);
const courseKeys=new Set(['perWeek','perDay','courseWeeks','sessions','countBasis','armType']);
const opticalKeys=new Set(['power','irradiance','frequency','duty','spot']);
const primaryGrid=node('div');primaryGrid.className='parameter-filter-grid';
function filterSection(id,title){const box=node('details');box.id=id;box.className='parameter-filter-section';const grid=node('div');grid.className='parameter-filter-grid';box.append(node('summary',title),grid);return [box,grid];}
const [courseBox,courseGrid]=filterSection('parameter-course','疗程与治疗阶段');
const [opticalBox,opticalGrid]=filterSection('parameter-optical','频率、占空比与功率');
const [advanced,advancedGrid]=filterSection('parameter-advanced','测温与参数类型');
const advancedSummary=advanced.querySelector('summary');
const activeFilters=$('parameter-filter-chips');activeFilters.className='parameter-active-filters';activeFilters.setAttribute('aria-label','已选条件');
const inputs = {}, visibleConditions = new Set();
const addTools=node('div');addTools.className='parameter-add-tools';
const pickerLabel=node('label','添加条件');pickerLabel.htmlFor='parameter-add-condition';
const picker=node('select');picker.id='parameter-add-condition';picker.add(new Option('选择需要的条件…',''));
const quick=node('div');quick.className='parameter-quick-conditions';quick.setAttribute('aria-label','常用条件');
addTools.append(pickerLabel,picker,quick);
const emptyConditions=node('p','可添加波长、剂量、疗程等条件，也可直接在上方输入一句话。');emptyConditions.className='parameter-empty-conditions';
form.append(addTools,emptyConditions,primaryGrid,courseBox,opticalBox,advanced);
function syncConditionEditor(){
  for(const [key,input]of Object.entries(inputs))input.closest('[data-filter]').hidden=!visibleConditions.has(key)&&!input.value;
  for(const box of [courseBox,opticalBox,advanced]){
    box.hidden=![...box.querySelectorAll('[data-filter]')].some(row=>!row.hidden);
    if(!box.hidden)box.open=true;
  }
  primaryGrid.hidden=![...primaryGrid.children].some(row=>!row.hidden);
  emptyConditions.hidden=Object.values(inputs).some(input=>!input.closest('[data-filter]').hidden);
  for(const option of picker.options)if(option.value)option.disabled=!inputs[option.value].closest('[data-filter]').hidden;
  for(const button of quick.children)button.hidden=!inputs[button.dataset.addCondition].closest('[data-filter]').hidden;
}
function revealActivePanels(){syncConditionEditor();if(Object.values(inputs).some(input=>input.value))$('parameter-filter-panel').open=true;}
function addCondition(key){
  if(!inputs[key])return;
  visibleConditions.add(key);syncConditionEditor();picker.value='';
  $('parameter-filter-panel').open=true;inputs[key].focus();
}
picker.addEventListener('change',()=>addCondition(picker.value));
function addField(key, label, field) {
  const wrap=node('div');wrap.className='parameter-condition';wrap.dataset.filter=key;
  const caption=node('label',label);field.id='parameter-condition-'+key;caption.htmlFor=field.id;field.name=key;
  const remove=node('button','×');remove.type='button';remove.className='parameter-remove-condition';remove.setAttribute('aria-label','移除条件：'+label);
  remove.onclick=()=>{field.value='';visibleConditions.delete(key);refresh();syncConditionEditor();picker.focus();};
  wrap.append(caption,field,remove);
  (courseKeys.has(key)?courseGrid:opticalKeys.has(key)?opticalGrid:coreFields.has(key)?primaryGrid:advancedGrid).append(wrap);
  inputs[key]=field;
}
for(const[key,[label,,choices]]of Object.entries(selectors)){
  const select=node('select');select.add(new Option('不限',''));
  for(const[value,title]of Object.entries(choices))select.add(new Option(title,value));
  addField(key,label,select);
}
for(const[key,label]of [['target','靶点'],['paper','题名 / DOI / PMID'],...Object.entries(numeric).map(([key,[label]])=>[key,label])]){
  const field=node('input');field.maxLength=160;
  if(key in numeric)field.placeholder='如 8–10、>=10、<=20';
  addField(key,label,field);
}
for(const [title,keys]of [
  ['研究对象与部位',['subject','health','target','paper','mode','control']],
  ['光学参数',['wave','dose','duration',...opticalKeys]],
  ['疗程与阶段',[...courseKeys]],
  ['测温与参数类型',Object.keys(inputs).filter(key=>!coreFields.has(key)&&!courseKeys.has(key)&&!opticalKeys.has(key))]
]){
  const group=node('optgroup');group.label=title;
  for(const key of keys)group.append(new Option(selectors[key]?.[0]||numeric[key]?.[0]||(key==='target'?'靶点':'题名 / DOI / PMID'),key));
  picker.append(group);
}
for(const[key,label]of [['wave','波长'],['dose','剂量'],['perWeek','每周次数'],['temperature','测温']]){
  const button=node('button','＋ '+label);button.type='button';button.dataset.addCondition=key;button.onclick=()=>addCondition(key);quick.append(button);
}
const reset=node('button','清空条件');reset.type='reset';
const filterActions=node('div');filterActions.append(saveControl('params',()=>new URL(location.href).searchParams.get('query')||''));filterActions.className='parameter-actions';
const showResults=node('button','查看结果');showResults.type='button';
function jumpToResults(){
  const dest=$('parameter-results');
  dest.focus({preventScroll:true});
  dest.scrollIntoView({block:'start'});
}
showResults.onclick=jumpToResults;
const mobile=matchMedia('(max-width: 899px)');
function compactControls(){
  const en=isEnglish();
  for(const [id,zh,english] of [['target-panel','头皮点位与方法','Scalp sites'],['protocol-check','核对实验方案','Check plan']]){
    const label=$(id).querySelector('summary');
    if(id==='target-panel'&&label.textContent.includes(' · ')){label.translate=true;continue}
    if(!label.dataset.originalTitle)label.dataset.originalTitle=label.textContent;
    label.translate=!mobile.matches;
    label.textContent=mobile.matches?(en?english:zh):label.dataset.originalTitle;
  }
}
mobile.addEventListener('change',compactControls);
document.addEventListener('cangjingge:language',compactControls);
compactControls();
$('plot-panel').open=!mobile.matches||['#plot-panel','#experiment-plan'].includes(location.hash);
if(mobile.matches)$('parameter-filter-panel').open=false;
filterActions.append(showResults,reset);form.append(filterActions);syncConditionEditor();
function normalize(filters) {
  const clean = {};
  for (const [key, input] of Object.entries(inputs)) {
    const supplied = filters[key];
    const value = key in numeric && typeof supplied === 'number' ? String(supplied) : supplied;
    if (typeof value !== 'string' || !value.trim() || value.length > input.maxLength && input.maxLength > 0) continue;
    if (key in selectors && !Object.hasOwn(selectors[key][2], value)) continue;
    if (key in numeric && !range(value)) continue;
    clean[key] = key === 'paper' ? value.trim().replace(/^(?:doi\s*:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, '').toLowerCase() : value.trim();
  }
  return clean;
}
function groundModel(question, proposed) {
  const explicit = searchConditions(question);
  // Parameter and comparison filters require a corresponding phrase or unit in the query.
  // The model can locate a more specific free-text target without inventing a term.
  const target = proposed.target;
  if (typeof target === 'string' && target.trim().length >= 2 && target.length <= 48) {
    let term = target.trim().replace(/^(?:离体|在体)\s*/, '');
    const prefix=question.slice(0,question.toLowerCase().indexOf(term.toLowerCase())).match(/(?:右侧?|左侧?|双侧|两侧|right|left|bilateral)\s*$/i);
    if(prefix&&!/^(?:右|左|双侧|两侧|right\b|left\b|bilateral\b)/i.test(term))term=prefix[0]+term;
    if (!(Object.keys(scopeOptions).some(k=>explicit[k])&&/^(?:脑内|头皮|表面|皮层表面|brain|scalp|surface)$/i.test(term))&&/(?:脑|皮层|叶|回|核|丘|沟|海马|颅|头皮|cortex|hippocampus|prefrontal|precuneus|scalp|skull|^M1$|^F[34]$)/i.test(term) && question.toLowerCase().includes(term.toLowerCase()) &&
        (!explicit.target || term.includes(explicit.target))) explicit.target = term;
  }
  const paper = proposed.paper;
  if (typeof paper === 'string' && /^(?:10\.\d{4,9}\/\S+|\d{7,9})$/i.test(paper) &&
      question.toLowerCase().includes(paper.toLowerCase())) explicit.paper = paper;
  return explicit;
}
let data, studyData, modelLoading;
async function loadModel(button) {
  return loadLocalQwen(message=>{if(button.disabled)status.textContent=message;});
}
async function withTimeout(work, milliseconds) {
  let timer;
  try {
    return await Promise.race([work, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Model timed out')), milliseconds);
    })]);
  } finally {
    clearTimeout(timer);
  }
}
const selected = new Map();
let offset = 20, pendingOffset = 15, filterRevision = 0, resultSort = 'relevance', resultView = 'cards';
const status = $('parameter-model-status');
const resultSortSelect = $('parameter-sort');
const viewButtons = [...document.querySelectorAll('[data-parameter-view]')];
function saveResultView() {
 const url=new URL(location.href);
 url.searchParams.set('sort',resultSort);
 url.searchParams.set('view',resultView);
 history.replaceState(null,'',url);
}
resultSortSelect.addEventListener('change',()=>{resultSort=resultSortSelect.value;offset=20;saveResultView();render();});
for(const button of viewButtons)button.addEventListener('click',()=>{
 resultView=button.dataset.parameterView;
 for(const option of viewButtons)option.setAttribute('aria-pressed',String(option===button));
 saveResultView();render();
});
function apply(filters, question) {
  const valid = normalize(filters);
  if (!Object.keys(valid).length) return false;
  for (const [key,input] of Object.entries(inputs)) input.value = valid[key] || '';
  overview.reset(true);
  revealActivePanels();
  if(mobile.matches){
    $('parameter-filter-panel').open=false;
    $('plot-panel').open=false;
  }
  refresh(question);
  return true;
}
function searchConditions(question) {
  const text = question.normalize('NFKC').trim();
  const pmid = text.match(/^(?:https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/)?(\d{7,9})\/?$/i);
  if (pmid) return {paper: pmid[1]};
  return common(text);
}
function needsSeparateFilters(question, restoring=false) {
  const parsed=parseEvidenceQuestion(question);
  if(parsed.filters.temperature && (parsed.unknown.length||parsed.unsupportedExclusion)){
    const url=new URL('ask.html',location.href);url.searchParams.set('query',question);
    if(restoring)location.replace(url.href);else location.assign(url.href);
    return true;
  }
  if((parsed.variants.length>1 || /脑温|脑内温|brain temperature/i.test(question)) && !parsed.ambiguous && !parsed.unsupportedExclusion && !parsed.unsupportedSchedule){
    const url=new URL('ask.html',location.href);
    url.searchParams.set('query',question);
    if(restoring)location.replace(url.href);else location.assign(url.href);
    return true;
  }
  if(parsed.variants.length<2&&!parsed.ambiguous&&!parsed.unsupportedExclusion&&!parsed.unsupportedSchedule)return false;
  const target=new URL('ask.html',location.href);target.searchParams.set('query',question);
  status.replaceChildren(node('span',(parsed.warnings.join(' ')||'请分开填写多组条件。')+' 当前筛选已保留。 '),link('按组查证据',target.href));
  return true;
}
$('parameter-query').addEventListener('submit', event => {
  event.preventDefault();
  const question = $('parameter-prompt').value.trim();
  if(needsSeparateFilters(question))return;
  const parsed=parseEvidenceQuestion(question);
  if (parsed.required.length && !parsed.filters.paper) {
    location.assign('ask.html?'+new URLSearchParams({query:question}));
    return;
  }
  status.textContent = apply(searchConditions(question), question)
    ? '已填入可识别条件，请核对或补充。' : '没有可填入的参数，已保留屏幕上的筛选。';
  status.textContent += ' ' + queryWarnings(question).join(' ');
  if(parsed.unknown.length && !parsed.filters.paper)status.textContent+=' 未筛选：'+parsed.unknown.join('、');
  if(!data)status.textContent='正在读取参数，载入后将显示结果。';
});
$('parameter-ai').onclick = async event => {
  const question = $('parameter-prompt').value.trim();
  if (!question) { status.textContent = '请先输入问题。'; return; }
  if(needsSeparateFilters(question))return;
  const button = event.currentTarget;
  const revision = filterRevision;
  const changed = () => revision !== filterRevision || question !== $('parameter-prompt').value.trim();
  button.disabled = true;
  try {
    if (!navigator.gpu) throw Error('WebGPU unavailable');
    if (!modelLoading) {
      status.textContent = '正在准备 Qwen2.5 1.5B……';
      // Ask only on a user action. The browser can decline and still use its normal cache.
      void navigator.storage?.persist?.().catch(() => {});
      modelLoading = loadModel(button)
        .catch(error => { modelLoading = undefined; throw error; });
    }
    const engine = await withTimeout(modelLoading, 900000);
    status.textContent = '正在解析筛选条件……';
    const result = await withTimeout(engine.chat.completions.create({
      messages: [
        {role:'system', content:'你是文献查询字段提取器。只输出 JSON 对象。优先提取照射靶点 target，逐字摘取用户写出的最具体脑区名，不含动词或其他条件。若有明确 DOI 或 PMID，可写 paper。没有给出的键不输出。不要推测实验条件。'},
        {role:'user', content:'想看额中回接受 850 纳米的研究。'},
        {role:'assistant', content:'{"target":"额中回"}'},
        {role:'user', content:'我要核对 PMID 28186867，不要求有假刺激。'},
        {role:'assistant', content:'{"paper":"28186867"}'},
        {role:'user',content:question},
      ],
      temperature:0, max_tokens:250, response_format:{type:'json_object'},
    }), 45000);
    const filters = JSON.parse(result.choices[0].message.content);
    if (changed()) { status.textContent = '筛选已编辑，本次模型结果未应用。'; return; }
    if (!filters || Array.isArray(filters) || typeof filters !== 'object' || !apply(groundModel(question, filters), question)) throw Error('No valid filters');
    status.textContent = 'Qwen 已填入条件，请检查是否漏掉限定词。' + queryWarnings(question).join(' ');
  } catch (error) {
    if (changed()) { status.textContent = '已保留当前筛选。'; return; }
    const applied = apply(searchConditions(question), question);
    status.textContent = applied ? '本次未能使用 Qwen，已用常见条件解析，可手动修正。' : '本次未能使用 Qwen，已保留屏幕上的筛选。';
    status.textContent += ' ' + queryWarnings(question).join(' ');
  } finally { button.disabled = false; }
};
function entriesFor(paper, group, entries, pending) {
  return {paper,group,entries,pending,key:paper.id + ':' + group};
}
function match(row, filters) {
  const {site,method,...other}=filters;
  return (!site||targetSites(row).has(site)) && hasMethod(row,method) && rowMatches(row.paper,row.entries,other,row.group);
}
const origin = paper => paper.doi ? 'https://doi.org/' + encodeURI(paper.doi) : 'https://pubmed.ncbi.nlm.nih.gov/' + paper.id + '/';
function rowTitle(row) { return row.group?groupLabel(row):isEnglish()?'Paper level · groups not specified':'仅按论文记录 · 未区分实验组'; }
function evidence(row){return recordFields(row,data.fields);}
function markdownText(value) {
 return String(value ?? '').replace(/\s+/g, ' ').trim()
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/[\\*_\[\]\x60|]/g, '\\$&');
}

function downloadEvidence(rows) {
 const lines = [isEnglish()?'# Parameter comparison':'# 实验参数对比', ''];
 for (const row of rows) {
  lines.push('## ' + markdownText(row.paper.title), '',
   markdownText(row.paper.author) + ' · ' + markdownText(row.paper.year),
   '', (isEnglish()?'**Record** ':'**记录**　') + markdownText(rowTitle(row)));
  if (row.paper.doi) lines.push('', 'DOI　' + markdownText(row.paper.doi));
  if (row.paper.id && /^\d+$/.test(row.paper.id)) lines.push('', 'PMID　' + row.paper.id);
  lines.push('');
  for (const item of row.entries) {
   if (item.pending || item.source_review_required) continue;
   const label = isEnglish()?fieldWithUnit(item.field):item.field === 'Duration_min' ? '照射时长' : data.fields[item.field] || item.field;
   const note = [description(item.source_note), (isEnglish()?{Converted:'Converted',Calculated:'Calculated'}:{Converted:'换算值',Calculated:'计算值'})[item.kind]].filter(Boolean).join(' · ');
   const locator = markdownText(locationText(item.where || (isEnglish()?'Source':'原文')));
   const address = new URL(sourceURL(item, row.paper)).href.replace(/>/g, '%3E');
   lines.push('- ' + markdownText(label) + '　' + markdownText(formattedValue(item,courseValue(item)))
    + (note ? '（' + markdownText(note) + '）' : '') + '　[' + locator + '](<' + address + '>)');
  }
  lines.push('');
 }
 const file = new Blob([lines.join('\n')], {type:'text/markdown;charset=utf-8'});
 const url = URL.createObjectURL(file);
 const anchor = document.createElement('a');
 anchor.href = url;
 anchor.download = '藏经阁-实验参数对比.md';
 document.body.append(anchor);
 anchor.click();
 anchor.remove();
 window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

let selectionExpanded=false;
function renderPicked(){
 const tray=$('parameter-picked');tray.replaceChildren();if(!selected.size)return;
 const header=node('div');header.className='parameter-picked-header';
 const body=node('div');body.id='parameter-picked-body';body.hidden=!selectionExpanded;
 const toggle=node('button',selectionExpanded?'收起对比':'展开对比');toggle.type='button';toggle.setAttribute('aria-controls',body.id);toggle.setAttribute('aria-expanded',String(selectionExpanded));
 toggle.onclick=()=>{selectionExpanded=!selectionExpanded;body.hidden=!selectionExpanded;toggle.textContent=selectionExpanded?'收起对比':'展开对比';toggle.setAttribute('aria-expanded',String(selectionExpanded));};
 header.append(node('h2','已选对比 · '+selected.size+' / 5'),toggle);tray.append(header,body);
 const chips=node('div');chips.className='selection-chips';
 for(const row of selected.values()){
  const remove=node('button',(row.paper.author||'')+' · '+rowTitle(row)+' ×');remove.type='button';
  remove.setAttribute('aria-label','移除 '+rowTitle(row));remove.onclick=()=>{selected.delete(row.key);saveSelection();syncPicked();};chips.append(remove);
 }body.append(chips);
 const detail=node('details');detail.className='selection-comparison';detail.append(node('summary','逐项对比参数与出处'),recordComparison([...selected.values()],data.fields));body.append(detail);
 const actions=node('div');actions.className='selection-actions';
 const share=node('button','复制对比链接');share.type='button';share.onclick=async()=>{try{await navigator.clipboard.writeText(location.href);share.textContent='链接已复制';}catch{const field=node('input');field.readOnly=true;field.value=location.href;field.setAttribute('aria-label','对比链接');actions.append(field);field.select();share.textContent='请复制链接';}};
 const download=node('button','导出证据笔记');
 download.type='button';
 download.onclick=()=>downloadEvidence([...selected.values()]);
 const clear=node('button','清空');clear.type='button';clear.onclick=()=>{selected.clear();saveSelection();syncPicked();};actions.append(download,share,clear);
 const ids=new Set(),missing=new Set(),params=new URLSearchParams();
 for(const r of selected.values()){
   const id=r.paper.card;
   if(id&&studyData.studies.some(s=>s.id===id))ids.add(id);
   else {missing.add('param-'+r.paper.id);params.append('arm',r.key);}
 }
 const n=ids.size+missing.size;
 params.set('selected',[...ids,...missing].join(','));
 const counts=node('p','已选择 '+n+' 篇研究（'+ids.size+' 篇含完整研究卡，'+missing.size+' 篇按实验参数对比）');
 counts.dataset.uiEn=n+' studies · '+ids.size+' full cards · '+missing.size+' parameters only';
 actions.append(link('对比这些论文的设计与结果','tpbm-compare.html?'+params+'#comparison'));body.append(counts,actions);
}
function syncPicked(){renderPicked();for(const b of document.querySelectorAll('[data-parameter-pick]')){const added=selected.has(b.dataset.parameterPick);b.textContent=added?'已加入对比':'加入对比 ＋';b.disabled=added||selected.size>=5;}}
let lastProtocolReport=null;
const protocolExportButton=$('protocol-check-export');
const protocolExportStatus=$('protocol-check-export-status');
function downloadProtocolReport(report){
 const blob=new Blob([protocolReportToMarkdown(report)],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),anchor=document.createElement('a');
 anchor.href=url;anchor.download='藏经阁-实验方案核对报告.md';document.body.append(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
 if(protocolExportStatus)protocolExportStatus.textContent='已导出 Markdown 核对报告。';
}
if(protocolExportButton)protocolExportButton.onclick=()=>{if(lastProtocolReport)downloadProtocolReport(lastProtocolReport);};
let pendingProtocolQuery = null;
let indexFailed = false;
const indexError = '研究索引加载失败，请刷新页面重试。';
$('protocol-check-input').addEventListener('input', () => {
 if (pendingProtocolQuery !== null) {
  pendingProtocolQuery = null;
  $('protocol-check-status').textContent = '';
 }
 if (!lastProtocolReport) return;
 lastProtocolReport=null;
 protocolExportButton.disabled=true;
 protocolExportStatus.textContent='';
 $('protocol-check-results').replaceChildren();
 $('protocol-check-status').textContent='方案已修改，重新核对后可导出报告。';
});
function comparisonActions(row){
      const actions=node('div');actions.className='record-actions';
      const button=node('button',selected.has(row.key)?'已加入对比':'加入对比 ＋');button.type='button';button.dataset.parameterPick=row.key;button.disabled=selected.has(row.key)||selected.size>=5;
      button.onclick=()=>{selected.set(row.key,row);saveSelection();syncPicked();};actions.append(button,basketButton({doi:row.paper.doi,pmid:row.paper.id,title:row.paper.title}));
      actions.append(armButton(row,data.fields));
      if(row.paper.card)actions.append(link('查看参数与图表','../library/tpbm/'+row.paper.card+'.html'));
      else if(recordLink(row.paper))actions.append(link(isEnglish()?'Library record':'文献记录','../'+recordLink(row.paper)));
      return actions;
}
function protocolCheck(query){
 const result=$('protocol-check-results'),status=$('protocol-check-status');result.replaceChildren();lastProtocolReport=null;if(protocolExportButton)protocolExportButton.disabled=true;if(protocolExportStatus)protocolExportStatus.textContent='';
 if (!data) {
  if (indexFailed) { status.textContent = indexError; return; }
  pendingProtocolQuery = query;
  status.textContent = '正在加载研究索引，完成后自动核对。';
  return;
 }
 const report=collectProtocolReport(data,String(query||'').trim());
 if(report.outsideScope){
   status.textContent='这篇论文不纳入经颅光刺激参数比较。'+report.outsideScope.reason;
   result.append(link('查看 PubMed 记录','https://pubmed.ncbi.nlm.nih.gov/'+report.outsideScope.pmid+'/'));return;
 }
 if(!report.keys.length){status.textContent=report.unparsed.length?`无法解析：${report.unparsed.join('、')}。请改写为对象、波长、靶点、剂量或疗程。`:'没有识别到可核对的条件，请写出对象、波长、靶点、剂量或疗程。';return;}
 lastProtocolReport=report;if(protocolExportButton)protocolExportButton.disabled=false;
 const{keys,rows,exact,near,pending,unparsed}=report;
 status.textContent=`已在同一实验组逐项核对 ${keys.length} 个条件。`+(exact.length?`找到 ${exact.length} 条完全匹配。`:'没有一条记录同时满足全部条件。')+(unparsed.length?` 未解析条件：${unparsed.join('、')}；以下结果未按这些条件筛选。`:'');
 const summary=node('div');summary.className='protocol-check-summary';summary.append(node('span',`条件 ${keys.length}`));if(exact.length){const x=node('span',`完全匹配 ${exact.length}`);x.className='exact';summary.append(x);}if(near.length){const x=node('span',`部分匹配 ${near.length}`);x.className='near';summary.append(x);}if(pending.length){const x=node('span',`含待核 ${pending.length}`);x.className='pending';summary.append(x);}result.append(summary);
 const ordered=[...exact,...near,...pending].slice(0,12);
 if(!ordered.length){const empty=node('p','没有找到可逐项核对的实验组。可以减少条件，或直接查看下面的手动筛选。');empty.className='protocol-check-empty';result.append(empty);return;}
 for(const row of ordered){const card=node('article');card.className='protocol-check-card';const title=rowTitle(row);const h=node('h3',title);const badge=node('span',row.fullyMatched?'完全匹配':row.hasPending?'含待核':'部分匹配');badge.className='protocol-check-badge '+(row.fullyMatched?'exact':row.hasPending?'pending':'near');h.append(' ',badge);card.append(h,node('p',[row.paper.author,row.paper.year,row.paper.title].filter(Boolean).join(' · ')));
  const list=node('ul');for(const c of row.checks){const li=node('li');li.className=c.state;const state={match:'相符',different:'不同',missing:'本组尚无记录',pending:'待核'}[c.state];const requested=`${protocolLabels[c.key]||c.key}：${protocolValue(c.key,c.value)}`;const stored=c.actual?`；文献记载：${c.actual}`:'';const note=c.note?`；${c.note}`:'';li.append(node('strong',state),node('span',requested+stored+note),link(c.sourceLabel||'原文出处',c.source));list.append(li);}card.append(list);
  if(!row.hasPending && !row.ungrouped){
   const verified=row.paper.groups[row.group].filter(e=>!e.pending && !e.source_review_required);
   if(verified.length)card.append(comparisonActions(entriesFor(row.paper,row.group,verified,false)));
  }
  result.append(card);
 }
 if(rows.length>12)result.append(node('p',`先显示 12 条最接近的同组记录，共 ${rows.length} 条。`));
}
const protocolForm = $('protocol-check-form');
protocolForm.addEventListener('submit', event => {
 event.preventDefault();
 protocolCheck($('protocol-check-input').value.trim());
});
protocolForm.querySelector('[type="submit"]').disabled = false;
function renderList(target, rows, limit, more, allowCompare) {
  const active=normalize(Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.value])));
  target.replaceChildren();
  if(resultView==='table'){
    if(allowCompare&&rows.length)target.append(matrixButtons(rows,studyData.studies));
    const region=node('div');region.className='parameter-compact-table-wrap';region.tabIndex=0;region.setAttribute('role','region');region.setAttribute('aria-label','参数结果表，可横向滚动');
    const table=node('table');table.className='parameter-compact-table';
    const columns=[
      ['Target','靶点',''],['Wavelength_nm','波长',' nm'],
      ['Irradiance_mW_cm2','辐照度',' mW/cm²'],['Fluence_J_cm2','能量密度',' J/cm²'],['Duration_min','照射时长',''],
      ['_course','疗程与次数',''],
    ];
    const head=node('thead'),header=node('tr');
    for(const label of ['研究 · 实验组',...columns.map(column=>column[1]),...(allowCompare?['操作']:[])]){const th=node('th',label);th.scope='col';header.append(th);}
    head.append(header);table.append(head);
    const body=node('tbody');
    const displayValue=(row,field,suffix='')=>{
      const entries=field==='_course'
        ? row.entries.filter(item=>['Sessions_Per_Week','Sessions_Per_Day','Course_Weeks','Total_Sessions','Completed_Sessions_Mean'].includes(item.field))
        : row.entries.filter(item=>item.field===field);
      const cell=node('td');
      if(!entries.length){cell.textContent=field==='_course'?'见本组详情':'未记录';return cell;}
      for(const item of entries){
        const block=node('div');block.className='parameter-compact-value';
        const value=formattedValue(item,courseValue(item))+(field==='Duration_min'?'':suffix);
        const anchor=link(value,sourceURL(item,row.paper));anchor.className='record-source';anchor.target='_blank';anchor.rel='noopener';anchor.title=locationText(item.where||(isEnglish()?'Source':'原文定位'));block.append(anchor);
        if(field==='_course'){
          const label={Sessions_Per_Week:'每周次数',Sessions_Per_Day:'每日次数',Course_Weeks:'持续周期',Total_Sessions:'总次数',Completed_Sessions_Mean:'实际完成均值'}[item.field];
          if(label)block.prepend(node('small',label));
        }
        if(item.kind!=='Direct'||item.pending||item.source_review_required)block.append(node('small',item.pending||item.source_review_required?'待核':((isEnglish()?{Converted:'Converted',Calculated:'Calculated'}:{Converted:'换算值',Calculated:'计算值'})[item.kind]||'')));
        cell.append(block);
      }
      return cell;
    };
    for(const row of rows.slice(0,limit)){
      const tr=node('tr'),first=node('th');first.scope='row';
      const title=link(row.paper.title,origin(row.paper));title.className='parameter-compact-title';title.target='_blank';title.rel='noopener';
      const meta=node('div',[row.paper.author,row.paper.year,rowTitle(row)].filter(Boolean).join(' · '),'parameter-compact-meta');
      first.append(title,meta);
      if(inputs.method.value)first.append(methodLinks(row));
      const evidenceStatus=row.pending?'待核':row.hasPending?'含待复核字段':'已核参数';
      first.append(document.createTextNode(' '),node('span',evidenceStatus,'parameter-compact-status '+(row.pending?'pending':row.hasPending?'partial':'verified')));
      const allFields=node('details');allFields.className='parameter-compact-evidence';
      allFields.append(node('summary','组别详情、疗程与出处'),evidence(row));first.append(allFields,reason(row,active));
      tr.append(first);
      for(const[field,,suffix]of columns)tr.append(displayValue(row,field,suffix));
      if(allowCompare){const actions=node('td');if(row.pending)actions.textContent='先核对来源';else{actions.append(comparisonActions(row));}tr.append(actions);}
      body.append(tr);
    }
    table.append(body);region.append(table);target.append(region);
  } else {
  const grid = node('div');
  grid.className = 'parameter-results-grid';
  for (const row of rows.slice(0,limit)) {
    const article = node('article');
    article.append(recordBadges(row),methodLinks(row));if(row.hasPending)article.append(node('span','本组还有参数待核对','record-badge pending'));article.append(node('h3',rowTitle(row)));
    const title=link(row.paper.title,origin(row.paper));title.className='record-paper-title';title.title=row.paper.title;
    const meta=node('p',[row.paper.author,'PMID '+row.paper.id].filter(Boolean).join(' · '));meta.className='record-meta';article.append(title,meta,recordHighlights(row),reason(row,active));
    if(!row.pending&&row.paper.card){
      const study=studyData.studies.find(s=>s.id===row.paper.card&&s.doi?.toLowerCase()===row.paper.doi?.toLowerCase());
      const result=study?.results[0];
      const ref=study?.sources[result?.source];
      if(result&&ref?.url){
        const findings=node('details',undefined,'record-details');
        findings.dataset.reviewId=study.id;
        findings.append(node('summary','论文主要结果（整篇）'),node('p',result.text),link(ref.label,ref.url));
        article.append(findings);
      }
    }
    const details=node('details');details.className='record-details';details.append(node('summary','展开全部参数和出处（'+row.entries.length+'）'));
    // Build the long field list only when the reader actually expands this arm.
    details.ontoggle=()=>{
      if(!details.open)return;
      details.ontoggle=null;
      details.append(evidence(row));
    };
    article.append(details);
    if(allowCompare){
      if(row.pending)article.append(node('p','这些参数待核对，可先查看原文。'));
      else article.append(comparisonActions(row));
    }
    grid.append(article);
  }
  target.append(grid);
  }
  if (rows.length > limit) {
    const button=node('button','再显示 '+Math.min(20,rows.length-limit)+' 条');
    button.type='button';button.onclick=more;target.append(button);
  }
}
const overview = mountParameterOverview($("parameter-overview"), {refresh, sourceURL, rowTitle, comparisonActions});
const mapPanel=$('target-panel');
const updateMap=mountMap(mapPanel,inputs,(key,value)=>{
  if(key==='reset')inputs.site.value=inputs.method.value='';
  else inputs[key].value=value;
  overview.reset();
  refresh();
},jumpToResults);
let renderedEnglish;
function render() {
  syncConditionEditor();
  if (!data) return;
  renderedEnglish=isEnglish();
  const raw = Object.fromEntries(Object.entries(inputs).map(([key,input]) => [key,input.value.trim()]));
  const filters = normalize(raw);
  const invalid = Object.keys(numeric).filter(key => raw[key] && !filters[key]);
  activeFilters.replaceChildren();
  const term=new URL(location.href).searchParams.get('query');
  if(term){
    const missing=parseEvidenceQuestion(term).unknown;
    if(missing.length)activeFilters.append(node('small','未筛选：'+missing.join('、')));
  }
  advancedSummary.textContent='测温与参数类型';
  $('parameter-filter-count').textContent=Object.values(raw).filter(Boolean).length?'已选 '+Object.values(raw).filter(Boolean).length+' 项':'可选';
  for (const [key,value] of Object.entries(raw).filter(([,v]) => v)) {
    const label = selectors[key]?.[0] || numeric[key]?.[0] || (key === 'target' ? '靶点' : '题名 / DOI / PMID');
    const display=selectors[key]?.[2]?.[value]||value;
    const chip = node('button', label + '：' + display + (invalid.includes(key) ? '（检查格式）' : '') + ' ×');
    chip.type = 'button';
    chip.setAttribute('aria-label', '移除' + label + '：' + display);
    chip.onclick = () => { inputs[key].value = ''; visibleConditions.delete(key); refresh(); (activeFilters.querySelector('button') || showResults).focus(); };
    const change=node('button',label+'：'+display);change.type='button';change.onclick=()=>addCondition(key);
    chip.textContent='×';const pair=node('span');pair.className='intent-pair';pair.append(change,chip);activeFilters.append(pair);
  }
  if (invalid.length) advanced.open = true;
  const rows = [], pending = [], candidates = [];
  if (!invalid.length) for (const paper of data.papers) for (const [group,entries] of Object.entries(paper.groups)) {
    const verified = entries.filter(item=>!item.pending && !item.source_review_required);
    const confirmed = entriesFor(paper,group,verified,false);
    if (verified.length) candidates.push(confirmed);
    if (verified.length && match(confirmed,filters)) rows.push(confirmed);
    const unverified = entries.filter(item=>item.pending || item.source_review_required);
    if (unverified.length) candidates.push(entriesFor(paper,group,entries,true));
    if (unverified.length && match(entriesFor(paper,group,entries,true),filters)) pending.push(entriesFor(paper,group,unverified,true));
  }
  const scores=new Map();
  const completeness=row=>{
    if(!scores.has(row))scores.set(row,new Set(row.entries.filter(e=>['Subject_Type','Target','Wavelength_nm','Duration_min','Fluence_J_cm2','Irradiance_mW_cm2'].includes(e.field)).map(e=>e.field)).size);
    return scores.get(row);
  };
  const relevance=(a,b)=>completeness(b)-completeness(a)||Number(Boolean(b.paper.card))-Number(Boolean(a.paper.card))||Number(Boolean(b.group))-Number(Boolean(a.group));
  const sortFields={'wave-asc':['Wavelength_nm',1],'wave-desc':['Wavelength_nm',-1],'irradiance-asc':['Irradiance_mW_cm2',1],'dose-asc':['Fluence_J_cm2',1],'duration-asc':['Duration_min',1]};
  const numericState=(row,field)=>{
    const items=row.entries.filter(entry=>entry.field===field);
    if(!items.length)return {state:'missing'};
    const verified=items.filter(entry=>!entry.pending&&!entry.source_review_required);
    const pending=items.some(entry=>entry.pending||entry.source_review_required);
    const values=verified.map(entry=>String(entry.value).trim());
    const scalarValues=values.map(value=>/^\d+(?:\.\d+)?$/.test(value)?Number(value):null);
    const distinct=new Set(scalarValues.filter(Number.isFinite));
    if(verified.length&&scalarValues.every(Number.isFinite)&&distinct.size===1)return {state:pending?'partial':'single',value:[...distinct][0]};
    if(verified.length)return {state:'multi'};
    return pending?{state:'pending'}:{state:'missing'};
  };
  const uncertaintyRank={single:0,partial:1,multi:2,pending:3,missing:4};
  const waitingKeys = new Set(pending.map(row => row.key));
  if(resultSort==='year-desc')rows.sort((a,b)=>Number(b.paper.year||0)-Number(a.paper.year||0)||relevance(a,b));
  else if(resultSort==='year-asc')rows.sort((a,b)=>Number(a.paper.year||9999)-Number(b.paper.year||9999)||relevance(a,b));
  else if(sortFields[resultSort]){
    const[field,direction]=sortFields[resultSort];
    rows.sort((a,b)=>{const av=numericState(a,field),bv=numericState(b,field);const stateDifference=uncertaintyRank[av.state]-uncertaintyRank[bv.state];if(stateDifference)return stateDifference;if(av.state==='single'||av.state==='partial')return(av.value-bv.value)*direction||relevance(a,b);return relevance(a,b);});
  } else if (resultSort === 'verification') {
    rows.sort((a,b) => Number(waitingKeys.has(a.key)) - Number(waitingKeys.has(b.key)) || relevance(a,b));
    for (const row of rows) row.hasPending = waitingKeys.has(row.key);
  } else rows.sort(relevance);
  const {site,method,...rest}=filters;
  const eligibleRows=invalid.length?[]:(site||method)
    ?candidates.filter(row=>!row.pending&&match(row,rest)):rows;
  const displayed = overview.render(rows);
  updateMap(eligibleRows,rows);
  compactControls();
  const quick=$('quick-results');
  quick.replaceChildren();
  if(Object.keys(filters).length || invalid.length){
    const jump=node('button',invalid.length?'检查筛选条件':displayed.length
      ? '查看 '+new Set(displayed.map(r=>r.paper.id)).size+' 篇研究 · '+displayed.length+' 条记录'
      : '查看匹配情况和建议');
    jump.type='button';jump.onclick=invalid.length?()=>{$('parameter-filter-panel').open=true;inputs[invalid[0]].focus();}:jumpToResults;
    const edit=node('button','改条件');edit.type='button';
    edit.onclick=()=>{$('parameter-filter-panel').open=true;$('parameter-filter-panel').scrollIntoView({block:'start'});};
    if(mobile.matches&&isEnglish()&&displayed.length){
      jump.translate=false;jump.textContent='View '+displayed.length+' records';
      edit.translate=false;edit.textContent='Filters';
    }
    quick.append(jump,edit);
  }
  if(!overview.hasPoints && !overview.hasPlan)$('plot-panel').open=false;
  $('plot-panel').querySelector('summary').textContent=overview.hasPoints?'参数分布图与实验计算器':'实验计算器 · 当前条件无可绘制点';
  $('parameter-status').textContent = invalid.length
    ? '请修正数值范围：' + invalid.map(key=>numeric[key][0]).join('、')
    : resultSort==='verification'
      ? rows.length+' 条已核参数记录 · '+pending.length+' 条待核记录'
      : rows.length+' 条参数记录 · '+new Set(rows.map(r=>r.paper.id)).size+' 篇研究';
  renderPicked();
  const allHints=!invalid.length&&!site&&!method?scopedCardHints(studyData.studies,filters,numericMatches):[],hints=allHints.filter(h=>!h.pending),pendingHints=allHints.filter(h=>h.pending);
  const hintBox=$('parameter-scope-hints');hintBox.replaceChildren();
  if(hints.length){hintBox.append(node('h2','文献中的参数说明 · '+hints.length+' 条'),node('p','以下按文献列出，尚未拆成独立实验组。请按出处核对具体条件。'));for(const hint of hints.slice(0,12)){const card=node('article');card.append(node('h3',hint.study.title_zh||hint.study.title),node('p',hint.text));if(hint.source)card.append(link(hint.source.label,hint.source.url),' · ');card.append(link('查看参数与图表','../library/tpbm/'+hint.study.id+'.html'),' · ',link('加入研究对比','tpbm-compare.html?selected='+encodeURIComponent(hint.study.id)));hintBox.append(card);}}
  const results = $('parameter-results');
  renderList(results, displayed, offset, () => {offset+=20;render();},true);
  if (rows.length && !displayed.length) results.append(node('p','图中所选范围没有匹配的实验组。'));
  const excluded = parameterExclusion(data, filters.paper);
  if (excluded) {
    results.replaceChildren(node('p','这篇论文不纳入经颅光刺激参数比较。'+excluded.reason),
      link('查看 PubMed 记录','https://pubmed.ncbi.nlm.nih.gov/'+excluded.pmid+'/'));
  } else if (!invalid.length && !rows.length) {
    results.prepend(node('p', hints.length?'没有实验组符合这些条件，可查看下方论文的参数说明。':pending.length
      ? '只找到待核对的记录，见下方。'
      : '没有匹配结果。可减少条件，或改用更宽泛的部位。'));
    if (pending.length) $('parameter-pending').open = true;
    if (!pending.length && !hints.length && Object.keys(filters).length) {
      const suggestions = node('div');
      suggestions.className = 'parameter-relax';
      for (const key of Object.keys(filters)) {
        const remaining = {...filters};
        delete remaining[key];
        const count = candidates.filter(row => match(row,remaining)).length;
        if (!count) continue;
        const label = selectors[key]?.[0] || numeric[key]?.[0] || (key === 'target' ? '靶点' : '题名 / DOI / PMID');
        const display=selectors[key]?.[2]?.[filters[key]]||filters[key];
        const button = node('button', '去掉“' + label + '：' + display + '”后可查 ' + count + ' 条记录');
        button.type = 'button';
        button.onclick = () => { inputs[key].value = ''; visibleConditions.delete(key); refresh(); };
        suggestions.append(button);
      }
      if (suggestions.childElementCount) {
        suggestions.prepend(node('p','试试去掉一项条件。结果可能含待核对的记录。'));
        results.append(suggestions);
      }
    }
  }
  const section = $('parameter-pending');
  section.hidden = false;
  section.querySelector('summary').textContent = '待核对的记录 ·' + pending.length + ' 条';
  if(pendingHints.length)section.querySelector('summary').textContent+=' · '+pendingHints.length+' 条论文参数说明待核对';
  const box=section.querySelector('div');
  box.replaceChildren();
  // Always use the current filter and language, including when already open.
  section.ontoggle=()=>{
    if(!section.open)return;
    section.ontoggle=null;
    renderList(box,pending,pendingOffset,()=>{pendingOffset+=20;render();},false);
    for(const h of pendingHints){
      const card=node('article');
      card.append(node('h3',h.study.short+' · 参数类型待核对'),node('p',h.text));
      if(h.source)card.append(link(h.source.label,h.source.url));
      box.append(card);
    }
  };
  if(section.open)section.ontoggle();
}
function saveSelection() {
  const url=new URL(location.href);
  url.searchParams.delete('picked');
  for(const key of selected.keys())url.searchParams.append('picked',key);
  history.replaceState(null,'',url);
}
function restoreSelection(url) {
  selected.clear();
  for(const row of restoreParameterRows(data,url.searchParams.getAll('picked')))selected.set(row.key,row);
  if(selected.size && url.searchParams.get('compare')==='groups'){
    selectionExpanded=true;
    requestAnimationFrame(()=>{
      const tray=$('parameter-picked'),detail=tray.querySelector('.selection-comparison');
      if(detail){detail.open=true;tray.scrollIntoView({block:'nearest'})}
    });
  }
}
function restorePage(url, restorePrompt=true) {
  filterRevision++;offset=20;pendingOffset=15;
  resultSort=url.searchParams.get('sort')||'relevance';
  if(!['relevance','year-desc','year-asc','wave-asc','wave-desc','irradiance-asc','dose-asc','duration-asc','verification'].includes(resultSort))resultSort='relevance';
  resultSortSelect.value=resultSort;
  resultView=url.searchParams.get('view')==='table'?'table':'cards';
  for(const button of viewButtons)button.setAttribute('aria-pressed',String(button.dataset.parameterView===resultView));
  visibleConditions.clear();
  for(const input of Object.values(inputs))input.value='';
  const incoming=url.searchParams.get('query');
  if(restorePrompt)$('parameter-prompt').value=incoming?.slice(0,400)||'';
  status.textContent=incoming ? queryWarnings(incoming).join(' ') : '';
  if(url.searchParams.get('filters')==='1') {
    const saved=normalize(Object.fromEntries(Object.keys(inputs).map(key=>[key,url.searchParams.get('f_'+key)||''])));
    for(const[key,value]of Object.entries(saved))inputs[key].value=value;
  } else if(incoming&&!needsSeparateFilters(incoming,true))apply(searchConditions(incoming), incoming);
  if(inputs.site.value||inputs.method.value||url.hash==='#target-panel')mapPanel.open=true;
  revealActivePanels();if(mobile.matches)$('parameter-filter-panel').open=false;restoreSelection(url);render();
}
window.addEventListener('popstate',()=>{if(data)restorePage(new URL(location.href));});
function refresh(submittedQuery) {
  filterRevision++; offset=20; pendingOffset=15;
  const url=new URL(location.href);url.searchParams.set('filters','1');
  if(typeof submittedQuery==='string') {
    if(submittedQuery)url.searchParams.set('query',submittedQuery);
    else url.searchParams.delete('query');
  }
  for(const [key,input]of Object.entries(inputs)){url.searchParams.delete(key);url.searchParams.delete('f_'+key);if(input.value.trim())url.searchParams.set('f_'+key,input.value.trim());}
  history.replaceState(null,'',url);render();
}
form.addEventListener('input', refresh);
form.addEventListener('reset', () => setTimeout(() => {
  visibleConditions.clear();overview.reset(true);$('parameter-prompt').value='';status.textContent='';refresh('');
},0));
form.addEventListener('submit', event => event.preventDefault());
$('parameter-prompt').value ||= new URL(location.href).searchParams.get('query')?.slice(0,400)||'';
try {
  ({index:data,studies:studyData}=await loadSearchData());
  restorePage(new URL(location.href),false);
  if(location.hash==='#plot-panel'){
    $('plot-panel').open=true;
    requestAnimationFrame(()=>$('plot-panel').scrollIntoView({block:'start'}));
  }
  if (pendingProtocolQuery !== null) {
   const query = pendingProtocolQuery;
   pendingProtocolQuery = null;
   protocolCheck(query);
  }
} catch {
  indexFailed = true;
  $('parameter-status').textContent = indexError;
  $('protocol-check-status').textContent = indexError;
  pendingProtocolQuery = null;
}

document.addEventListener('cangjingge:language',()=>{
 if(!data||renderedEnglish===isEnglish())return;
 const open=[...document.querySelectorAll('#parameter-results details,#parameter-picked details')].map(d=>d.open);
 render();
 document.querySelectorAll('#parameter-results details,#parameter-picked details').forEach((d,i)=>{if(i<open.length)d.open=open[i]});
});
