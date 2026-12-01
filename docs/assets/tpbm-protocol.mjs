import {scopeOptions} from './parameter-scope.mjs';
import {parseEvidenceQuestion,rowMatches} from './tpbm-evidence.mjs?v=20261201-protocol-report';
import {common} from './tpbm-query.mjs?v=20261201-protocol-report';
import {courseValue,sourceURL} from './tpbm-course.mjs?v=20261201-protocol-report';

export const protocolLabels={subject:'研究对象',health:'健康状态',target:'靶点',wave:'波长',power:'功率',irradiance:'辐照度',dose:'能量密度',duration:'照射时间',frequency:'脉冲频率',duty:'占空比',spot:'光斑',sessions:'总次数',perWeek:'每周次数',perDay:'每日次数',courseWeeks:'持续周数',countBasis:'次数口径',armType:'照射组别',mode:'光模式',control:'对照',temperature:'测温',paper:'文献',...Object.fromEntries(Object.entries(scopeOptions).map(([key,spec])=>[key,spec.label]))};
const protocolFieldMap={subject:'Subject_Type',health:'Health_Status',target:'Target',wave:'Wavelength_nm',power:'Power_mW',irradiance:'Irradiance_mW_cm2',dose:'Fluence_J_cm2',duration:'Duration_min',frequency:'Pulse_Frequency_Hz',duty:'Duty_Cycle_pct',spot:'Spot_Area_cm2',sessions:'Total_Sessions',perWeek:'Sessions_Per_Week',perDay:'Sessions_Per_Day',courseWeeks:'Course_Weeks',countBasis:'Session_Count_Basis',armType:'Intervention_Arm',mode:'Light_Mode',control:'Control_Type',temperature:'Temperature_Measured'};
const scopeQuantity={powerPlane:'power',doseBasis:'dose',powerBasis:'power',irradianceBasis:'irradiance',irradiancePlane:'irradiance',dosePlane:'dose',durationBasis:'duration'};
const labels={Human:'人体',Animal:'动物',Cell:'细胞',Ex_Vivo:'离体',Simulation:'仿真',Healthy:'健康',Disease:'疾病',CW:'连续光',PW:'脉冲光',Sham:'假刺激',Active:'主动光',Comparator:'其他对照',Planned:'方案规定',Completed:'实际完成'};
const statusLabels={match:'相符',different:'不同',missing:'本组尚无记录',pending:'待核'};
const origin=paper=>paper.doi?'https://doi.org/'+encodeURI(paper.doi):'https://pubmed.ncbi.nlm.nih.gov/'+paper.id+'/';

export function protocolValue(key,value){return scopeOptions[key]?.choices[value]||labels[value]||value;}
export function protocolStatusText(state){return statusLabels[state]||state;}

export function collectProtocolReport(data,query){
 query=String(query||'').trim();
 const timing = [...query.matchAll(/(?:睡前|入睡前|起床后|醒后|入睡后)\s*[\d.一二三四五六七八九十半]+\s*(?:分钟|小时|秒)/g)].map(match=>match[0]);
 let searchable = query;
 for (const phrase of timing) searchable = searchable.replace(phrase, ' ');
 const filters=common(searchable),keys=Object.keys(filters),parsed=parseEvidenceQuestion(searchable,'');
 const targetText=String(filters.target||'').toLowerCase();
 const unparsed=[...new Set([...timing, ...(parsed.unknown||[]).filter(token=>String(token).length>1&&!targetText.includes(String(token).toLowerCase())&&!/^(?:研究|人员|记录|条件|方面|是否|请问)$/.test(String(token)))])];
 if (parsed.variants.length > 1) unparsed.push('多组备选条件请分别核对');
 const rows=[];
 if(keys.length)for(const paper of data.papers)for(const[group,entries]of Object.entries(paper.groups||{})){
  // A DOI/PMID is an identity constraint, not a scoreable field. Apply it
  // before evaluating individual conditions so other papers cannot leak in.
  if (filters.paper) {
   const id = filters.paper.toLowerCase();
   if (/^\d+$/.test(id) ? paper.id !== id : String(paper.doi || '').toLowerCase() !== id) continue;
  }
  const pendingEntries=entries.some(e=>e.pending||e.source_review_required);
  const checked=entries.filter(e=>!e.pending&&!e.source_review_required);
  if(!checked.length&&!pendingEntries)continue;
  const checks=keys.map(key=>{
   const one={[key]:filters[key]},match=rowMatches(paper,checked,one),quantity=scopeQuantity[key]||key,field=protocolFieldMap[key]||protocolFieldMap[quantity];
   const fieldEntries=field?entries.filter(e=>e.field===field):[];
   const same=fieldEntries.length>0,hasPendingEntry=fieldEntries.some(e=>e.pending||e.source_review_required),pending=hasPendingEntry&&!match;
   const sourceFilters={};
   if(filters[quantity])sourceFilters[quantity]=filters[quantity];
   for(const[scopeKey,scopeKind]of Object.entries(scopeQuantity))if(scopeKind===quantity&&filters[scopeKey])sourceFilters[scopeKey]=filters[scopeKey];
   if(!Object.keys(sourceFilters).length&&filters[key])sourceFilters[key]=filters[key];
   const sourceItem=fieldEntries.find(e=>!e.pending&&!e.source_review_required&&rowMatches(paper,[e],sourceFilters))||fieldEntries.find(e=>!e.pending&&!e.source_review_required&&rowMatches(paper,[e],one))||fieldEntries.find(e=>!e.pending&&!e.source_review_required)||fieldEntries[0];
   const actual=[...new Set(fieldEntries.map(e=>courseValue(e)+(e.pending||e.source_review_required?'（待核）':'')).filter(Boolean))].join('；');
   return {key,value:filters[key],actual,state:match?'match':pending?'pending':same?'different':'missing',source:sourceItem?sourceURL(sourceItem,paper):origin(paper),sourceLabel:sourceItem?.where||'原文出处'};
  });
  // A numeric value and its scope (for example dose + brain_estimated) must
  // match the same source row. Independent per-field hits are not enough.
  for(const quantity of new Set(Object.values(scopeQuantity))){
   const qualifiers=Object.keys(scopeQuantity).filter(key=>scopeQuantity[key]===quantity&&filters[key]);
   if(!qualifiers.length)continue;
   const related=[...qualifiers, ...(filters[quantity]?[quantity]:[])];
   const together=Object.fromEntries(related.map(key=>[key,filters[key]]));
   if(rowMatches(paper,checked,together))continue;
   const hasField=entries.some(entry=>entry.field===protocolFieldMap[quantity]);
   const pairState=!hasField?'missing':rowMatches(paper,entries,together)?'pending':'different';
   for(const check of checks)if(related.includes(check.key)){
    check.state=pairState;
    if(hasField)check.note='没有一条记录同时满足这里的数值和口径';
   }
  }
  const matched=checks.filter(c=>c.state==='match').length,hasPending=checks.some(c=>c.state==='pending'),represented=checks.filter(c=>c.state!=='missing').length;
  if(matched||hasPending)rows.push({paper,group,checks,matched,hasPending,represented,ungrouped:!group,fullyMatched:matched===keys.length&&Boolean(group)&&!unparsed.length});
 }
 rows.sort((a,b)=>b.matched-a.matched||b.represented-a.represented||Number(a.hasPending)-Number(b.hasPending));
 const exact=rows.filter(r=>r.fullyMatched),near=rows.filter(r=>!r.fullyMatched&&!r.hasPending),pending=rows.filter(r=>r.hasPending);
 return {input:query,filters,keys,unparsed,generatedAt:new Date().toLocaleString('zh-CN'),rows,exact,near,pending};
}

function markdownText(value){return String(value??'').replace(/\s+/g,' ').trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\\*_\[\]\x60|]/g,'\\$&');}
export function protocolReportMarkdown(report){
 const lines=['# 实验方案逐项核对报告','',`- 查询输入：${markdownText(report.input)}`,`- 生成时间：${markdownText(report.generatedAt)}`,`- 已识别条件：${report.keys.length?report.keys.map(key=>`${protocolLabels[key]||key}=${protocolValue(key,report.filters[key])}`).map(markdownText).join('；'):'无'}`];
 if(report.unparsed.length)lines.push(`- 未解析条件：${report.unparsed.map(markdownText).join('；')}`);
 lines.push('',`## 结果概览`,`- 完全匹配：${report.exact.length} 个实验组`,`- 近似命中：${report.near.length} 个实验组`,`- 含待核：${report.pending.length} 个实验组`,`- 可核对条件：${report.keys.length}`,'');
 if(!report.rows.length){lines.push('未找到能对应到已记录条件的实验组。');return lines.join('\n');}
 const exportRows=[...report.exact,...report.near,...report.pending].slice(0,50);
 for(const[rowIndex,row]of exportRows.entries()){
  const label=row.paper.group_labels?.[row.group]||row.group||'文献层记录 · 组别未拆分';
  const kind=row.fullyMatched?'完全匹配':row.hasPending?'含待核':'近似命中';
  lines.push(`## ${rowIndex+1}. ${kind} · ${markdownText(label)}`);
  lines.push(`- 文献：${markdownText(row.paper.title||'未记录题名')}`);
  if(row.paper.author||row.paper.year)lines.push(`- 作者 / 年份：${markdownText([row.paper.author,row.paper.year].filter(Boolean).join(' · '))}`);
  if(row.paper.doi)lines.push(`- DOI：${markdownText(row.paper.doi)}`);
  if(row.paper.id&&/^\d+$/.test(String(row.paper.id)))lines.push(`- PMID：${row.paper.id}`);
  lines.push(`- 实验组：${markdownText(label)}`,'','### 条件核对');
  for(const check of row.checks){
   const requested=`${protocolLabels[check.key]||check.key}：${protocolValue(check.key,check.value)}`;
   const actual=check.actual?`；文献记载：${markdownText(check.actual)}`:'';
   const address=/^https?:\/\//i.test(check.source||'')?` [${markdownText(check.sourceLabel||'原文出处')}](${check.source})`:'';
   const note=check.note?`；${markdownText(check.note)}`:'';
   lines.push(`- ${protocolStatusText(check.state)} · ${markdownText(requested)}${actual}${note}${address}`);
  }
  const missing=row.checks.filter(check=>check.state==='missing').map(check=>protocolLabels[check.key]||check.key);
  if(missing.length)lines.push('','**缺项：** '+missing.map(markdownText).join('、'));
  lines.push('');
 }
 if(report.rows.length>exportRows.length)lines.push(`> 页面与报告先列最接近的 ${exportRows.length} 个实验组；另有 ${report.rows.length-exportRows.length} 个较远记录未展开，可继续缩小条件后核对。`,'');
 return lines.join('\n');
}
