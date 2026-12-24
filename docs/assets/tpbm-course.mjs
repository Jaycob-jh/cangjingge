// Course facts are explicit, source-linked arm/phase records, never inherited from another group.
export const courseNumeric={perWeek:['每周次数','Sessions_Per_Week'],perDay:['每日次数','Sessions_Per_Day'],courseWeeks:['持续 · 周（本方案或阶段）','Course_Weeks']};
export const courseSelectors={countBasis:['总次数类型','Session_Count_Basis',{Planned:'方案规定',Completed:'实际完成'}],armType:['照射组别','Intervention_Arm',{Active:'真刺激',Sham:'假刺激',Comparator:'其他对照'}]};
export const courseKeys=new Set([...Object.keys(courseNumeric),...Object.keys(courseSelectors)]);
const origin=p=>p.doi?'https://doi.org/'+encodeURI(p.doi):'https://pubmed.ncbi.nlm.nih.gov/'+p.id+'/';
export function sourceURL(item,paper){return /^https:\/\//i.test(item.source_url||'')?item.source_url:/^PMC\d+$/.test(item.source_pmc||'')?'https://pmc.ncbi.nlm.nih.gov/articles/'+item.source_pmc+'/':/^\d+$/.test(item.source_pmid||'')?'https://pubmed.ncbi.nlm.nih.gov/'+item.source_pmid+'/':origin(paper);}

export function courseValue(item){
 if(item.summary_only)return item.value+(item.field==='Duration_min'?' 分钟':'')+'（各阶段范围）';
 if(item.field==='Duration_min'){
  const minutes=Number(item.value),seconds=minutes*60;
  const shortTime=minutes>0 && minutes<1;
  const mixed=minutes>=1 && !Number.isInteger(minutes) && Math.abs(seconds-Math.round(seconds))<1e-7;
  const time=shortTime?Number(seconds.toPrecision(8))+' 秒':mixed?Math.floor(Math.round(seconds)/60)+' 分 '+Math.round(seconds)%60+' 秒':item.value+' 分钟';
  const basis={on:'累计点亮',elapsed:'总历时',per_site:'每个照射点',on_and_elapsed:'全程出光'}[item.durationBasis];
  return (basis?basis+' ':'')+time+(item.kind==='Calculated'?'（按方案计算）':'');
 }
 if (item.field === 'Irradiance_mW_cm2' && item.irradiancePlane === 'ex_vivo_skull') return '离体颅骨内侧 '+item.value;
 if(item.field==='Fluence_J_cm2' && item.dosePlane){
  const plane={surface:'表面',brain:'脑内',brain_estimated:'估算脑内',brain_measured:'实测脑内',ex_vivo_skull:'离体颅骨内侧'}[item.dosePlane];
  if(plane)return plane+' '+item.value;
 }
 if(item.field==='Course_Weeks'&&+item.value>0&&+item.value<1&&Math.abs(item.value*7-Math.round(item.value*7))<1e-8)return Math.round(item.value*7)+' 天';
 const labels={Temperature_Measured:{Yes:'实测',Measured:'实测',Simulated:'模拟温度'},Session_Count_Basis:{Planned:'方案规定',Completed:'实际完成'},Intervention_Arm:{Active:'真刺激',Sham:'假刺激',Comparator:'其他对照'},Subject_Type:{Human:'人体',Animal:'动物',Cell:'细胞'},Health_Status:{Healthy:'健康',Disease:'疾病',Mixed:'混合人群'},Light_Mode:{CW:'连续光',PW:'脉冲光'}};
 return labels[item.field]?.[item.value]||item.value;
}

export function parseCourseQuery(text){
 const filters={},errors=[],spans=[];
 const num='\\d+(?:\\.\\d+)?(?:\\s*[-–—~～至到]\\s*\\d+(?:\\.\\d+)?)?';
 const cmp='至少|不低于|不小于|超过|大于|不超过|至多|最多|不高于|低于|小于|>=|<=|≥|≤|>|<';
 const op=s=>!s?'':/^(?:至少|不低于|不小于|>=|≥)$/.test(s)?'>=':/^(?:超过|大于|>)$/.test(s)?'>':/^(?:低于|小于|<)$/.test(s)?'<':'<=';
 const rate=(key,period)=>{
  const re=new RegExp('('+cmp+')?\\s*每(?:'+period+')\\s*(?:共|总共|合计)?\\s*('+cmp+')?\\s*('+num+')\\s*次|('+cmp+')?\\s*(?:共|总共|合计)?\\s*('+num+')\\s*次\\s*(?:/|每)\\s*(?:'+period+')','g');
  const values=[];for(const m of text.matchAll(re)){values.push(op(m[1]||m[2]||m[4])+(m[3]||m[5]).replace(/\s+/g,''));spans.push([m.index,m.index+m[0].length]);}
  if(new Set(values).size>1)errors.push('同一查询包含多个'+(key==='perWeek'?'每周':'每日')+'次数，请分别查询或填写范围');
  if(values.length)filters[key]=values[0];
 };
 rate('perWeek','周|星期');rate('perDay','天|日');
 let masked=text;for(const[a,b]of spans.slice().sort((a,b)=>b[0]-a[0]))masked=masked.slice(0,a)+' '.repeat(b-a)+masked.slice(b);
 if(/(?:随访|停治|洗脱).{0,6}\d+\s*(?:周|天|日)/.test(masked))errors.push('随访、停治或洗脱时间不是照射疗程，请分开查询');
 const durations=[];
 const duration=new RegExp('(?:持续|连续|疗程(?:为)?|为期|治疗|照射|共)?\\s*('+cmp+')?\\s*('+num+')\\s*(周|星期|天|日)(?!龄)','g');
 for(const m of masked.matchAll(duration)){
  if(m[3]==='天'||m[3]==='日'){
   if(!/(?:持续|连续|疗程|为期|治疗|照射|共)/.test(m[0]))continue;
  }
  const scale=/周|星期/.test(m[3])?1:1/7;
  const value=m[2].split(/\s*[-–—~～至到]\s*/).map(v=>String(Number((Number(v)*scale).toPrecision(12)))).join('–');
  durations.push(op(m[1])+value);spans.push([m.index,m.index+m[0].length]);
 }
 if(new Set(durations).size>1)errors.push('同一查询包含多个疗程时长，请分别查询');
 if(durations.length)filters.courseWeeks=durations[0];
 const total=masked.match(new RegExp('(?:总共|一共|共计|合计|总计|累计|总次数(?:为)?|总疗程|共)\\s*('+cmp+')?\\s*('+num+')\\s*次'));
 if(total)filters.sessions=op(total[1])+total[2].replace(/\s+/g,'');
 if(!total){const counts=[...masked.matchAll(new RegExp('('+cmp+')?\\s*('+num+')\\s*次','g'))];if(counts.length===1)filters.sessions=op(counts[0][1])+counts[0][2].replace(/\s+/g,'');else if(counts.length>1 && spans.length)errors.push('多个总次数请分别查询');}
 const completedCount=new RegExp('(?:实际|已经|已)\\s*(?:完成|接受|做过|照射)(?:了)?(?:的)?\\s*(?:(?:总次数(?:为)?\\s*)?(?:'+cmp+')?\\s*'+num+'\\s*次|总次数)|实际(?:的)?\\s*总次数','i').test(text);
 if(/(?:实际|已经|已)\s*(?:完成|接受)(?:了)?\s*(?:至少|约)?\s*\d+(?:\.\d+)?\s*(?:分钟|min\b|秒|小时)/i.test(text))errors.push('实际完成情况按次数登记。查询时长请用方案时间，或改查实际完成几次。');
 const plannedPrefix='(?:(?:计划|方案)(?:规定)?|规定)';
 const plannedCount=new RegExp(plannedPrefix+'(?:的)?\\s*(?:(?:总共|总计|总次数(?:为)?|共)\\s*)?(?:'+cmp+')?\\s*'+num+'\\s*次|'+plannedPrefix+'(?:的)?\\s*总次数','i').test(text);
 if(completedCount&&plannedCount)errors.push('实际完成与方案规定次数口径不能混合，请分别查询');
 else if(completedCount)filters.countBasis='Completed';
 else if(plannedCount)filters.countBasis='Planned';
 // “设有假刺激组” describes a study design; “假刺激组” alone selects its arm.
 const designText=text.replace(/(?:设有|设置(?:了)?|设|含有|含|包括|有)(?:一个)?(?:假刺激(?:对照)?组|假光组)/g,'有假刺激对照');
 const shamRole=/假刺激(?:对照)?组|假光组|\bsham\s+(?:arm|group)\b/gi;
 const activeRole=/主动(?:光|刺激)?组|真光组|\bactive\s+(?:arm|group)\b/gi;
 const comparatorText=designText.replace(shamRole,' ');
 const hasShamArm=comparatorText!==designText;
 const hasActiveArm=designText.replace(activeRole,' ')!==designText;
 if(hasShamArm&&hasActiveArm)errors.push('请分别查询真刺激组和假刺激组，再加入对比');
 else if(hasShamArm)filters.armType='Sham';
 else if(hasActiveArm)filters.armType='Active';
 for(const[a,b]of spans.slice().sort((a,b)=>b[0]-a[0]))masked=masked.slice(0,a)+' '.repeat(b-a)+masked.slice(b);
 // Masking changes only lengths with spaces, preserving all other input positions.
 const hasSchedule=spans.length>0||/每(?:周|星期|天|日)/.test(text);
 if(/每(?:周|星期|天|日)/.test(masked))errors.push('频次尚未识别，请写成每周2次或每日1次');
 if(/每(?:周|星期|天|日)\s*\d+\s*次?\s*(?:和|与|或|、)\s*\d+\s*次/.test(text))errors.push('多个频次请分别查询或填写范围');
 return {filters,errors,hasSchedule,comparatorText,masked:masked.replace(shamRole,' ').replace(activeRole,' ')};
}

export function courseFieldLabels(baseFields) {
  return {...Object.fromEntries(Object.values(courseNumeric).map(([label,field])=>[field,label])),...Object.fromEntries(Object.values(courseSelectors).map(([label,field])=>[field,label])),Behavioral_Outcome:'行为结果',Protocol_Note:'方案说明',Completion_Summary:'完成情况',Treatment_Interval:'照射间隔',Completed_Sessions_Mean:'平均完成次数',Completed_Sessions_SD:'次数标准差',...baseFields};
}

export function composeCourseIndex(base,course){
 if(!course||course.schema_version!==1||!Array.isArray(course.arms))throw Error('疗程索引格式无效');
 const copy=structuredClone(base);copy.fields=courseFieldLabels(copy.fields);
 const normalize=d=>String(d||'').trim().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi.org\/)/i,'').toLowerCase();
 const seen=new Set();
 for(const arm of course.arms){
  if(!arm.id||seen.has(arm.id)||!Array.isArray(arm.entries))throw Error('疗程组ID无效');seen.add(arm.id);
  const doi=normalize(arm.doi),document=course.documents?.[arm.paper_id];
  let paper=doi?copy.papers.find(p=>normalize(p.doi)===doi):copy.papers.find(p=>p.id===arm.paper_id&&!normalize(p.doi));
  if(!doi&&(!paper||document?.pmid!==arm.paper_id||document?.identity_source!=='original_pmc_article'||!/^PMC\d+$/.test(document?.pmcid||'')||normalize(document?.doi)||document?.url!==`https://pmc.ncbi.nlm.nih.gov/articles/${document.pmcid}/`))throw Error('无DOI记录缺少原文身份核验');
  if(paper&&paper.id!==arm.paper_id)throw Error('疗程论文身份冲突');
  if(!paper){if(copy.papers.some(p=>p.id===arm.paper_id))throw Error('疗程论文身份冲突');paper={id:arm.paper_id,doi:arm.doi,title:arm.title,author:arm.author,year:arm.year,card:arm.study_id,groups:{}};copy.papers.push(paper);}
  const key='course:'+arm.id;if(Object.hasOwn(paper.groups,key))throw Error('疗程组已有人工记录，未替换');
  paper.groups[key]=structuredClone(arm.entries);paper.group_labels={...paper.group_labels,[key]:arm.label.replaceAll('主动光','真刺激')};
 }
 const excluded = new Set((base.exclusions || []).map(review=>review.pmid));
 if(course.arms.some(arm=>excluded.has(arm.paper_id)))throw Error('已核实验组与文献范围记录冲突');
 copy.papers = copy.papers.filter(paper=>!excluded.has(paper.id));
 return copy;
}

export function parameterExclusion(index, value) {
 if (!value) return;
 const key=String(value).trim().toLowerCase().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/|pmid\s*:\s*)/,'');
 return index.exclusions?.find(review=>review.pmid===key || review.doi.toLowerCase()===key);
}
