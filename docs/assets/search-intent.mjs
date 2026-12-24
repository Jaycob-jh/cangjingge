// Shared by catalog, command palette, evidence and parameter search.
export const electrode=/^(?:fp[12z]|[fcp][3478z]|m1|o[12]|t[34])$/i;
export const publicationYear=q=>/^(?:19[5-9]\d|20[0-2]\d|203[0-5])$/.test(String(q).trim())?String(q).trim():'';
export const heatLabels={
 mentioned:['提及测温','Temperature mentioned'],Yes:['实际测温','Measured temperature'],
 delta:['报告温升数值','Temperature change reported'],anchored:['组别、部位和时间明确','Group, location and time reported'],
 matched:['温度匹配热对照','Temperature-matched control']
};
export function thermal(entries,group){
 const has=(field,re)=>entries.some(e=>e.field===field&&re.test(String(e.value).trim()));
 const temp_measured=has('Temperature_Measured',/^(Measured|Yes)$/i);
 const temp_delta_reported=temp_measured&&entries.some(e=>/^(Max|Mean)_Delta_T_C$/.test(e.field)&&/[-+]?\d/.test(e.value));
 return {temp_mentioned:entries.some(e=>/^(Temperature_Measured|Temperature_Location|Max_Delta_T_C|Mean_Delta_T_C)$/.test(e.field)),
 temp_measured,temp_delta_reported,temp_anchored:Boolean(group&&temp_measured&&has('Temperature_Location',/^(?!unknown|unclear|NR|未).+/i)&&has('Temperature_Timepoint',/^(?!unknown|unclear|NR|未).+/i)),
 thermal_matched_sham:has('Thermal_Matched_Sham',/^(yes|true)$/i)};
}
export const heatKeys={mentioned:'temp_mentioned',Yes:'temp_measured',delta:'temp_delta_reported',anchored:'temp_anchored',matched:'thermal_matched_sham'};
export function intent(raw){
 let text=String(raw).normalize('NFKC').trim(),extra={};
 if(publicationYear(text))return {text:'',extra:{year:text}};
 if(/^\d{3,4}$/.test(text))text+=' nm';
 text=text.replace(/^(\d{3,4})\s*波长$/,'$1 nm').replace(/^波长\s*(\d{3,4})$/,'$1 nm')
 .replace(/只看(?=人体|动物|健康成)/g,"").replace(/有无测温/g,'有没有测温')
 .replace(/不要求(?:有)?假刺激/g,' ')
 .replace(/(?:排除|不要|不包括|不含|没有|非|无|不|\b(?:no|without|non|exclude)\b[- ]*)\s*(动物|animals?\b|假刺激(?:对照)?(?:组)?|sham\b(?:\s+control)?)/gi,(_,noun)=>{
 if(/动物|animal/i.test(noun))extra.excludeAnimal='yes';else extra.sham='no';return ' ';})
 .replace(/\bhealthy\s+adults?\b|健康成年人/gi,'健康成人').replace(/\b(?:mice|animals?)\b/gi,'动物')
 .replace(/\bcontinuous[- ]wave\b/gi,'连续光').replace(/\bpulsed(?: light)?\b/gi,'脉冲光')
 .replace(/\b(?:temperature measured|measured temperature|thermometry|temperature monitoring)\b/gi,'测温')
 .replace(/^(.*\d\s*nm)\s+temperature$/i,'$1 测温')
 .replace(/(?:平均(?:完成)?|mean\s*)\s*(\d+(?:\.\d+)?)\s*(?:次|sessions?)/gi,(_,v)=>{extra.meanSessions=v;return ' '})
 .replace(/(?:完成者(?:人数)?[为 ]*(\d+)\s*人|(\d+)\s*(?:人完成(?!\d)|completers?))/gi,(_,a,b)=>{extra.completers=a||b;return ' '})
 .replace(/\b(completed|planned)\s+(\d+)\s+sessions?\b/gi,(_,k,n)=>(k.toLowerCase()==='planned'?'计划':'实际完成')+n+'次')
 .replace(/(?<!已|实际|已经|未)完成(?=\s*\d+\s*次)/g,'实际完成')
 .replace(/\btemperature mentioned\b/gi,'提及测温')
 .replace(/\btemperature change reported\b/gi,'报告温升数值')
 .replace(/\b(?:anchored temperature|temperature by group, location and time)\b/gi,'测温定位')
 .replace(/\btemperature[- ]matched (?:sham|control)\b/gi,'温度匹配热对照')
 .replace(/提及测温|测温提及|报告温升数值|具体温升|测温定位|温度匹配热对照|匹配温度的热对照/g,t=>{
 extra.temperature=t.includes('提及')?'mentioned':t.includes('温升')?'delta':t.includes('定位')?'anchored':'matched';return ' '});
 return {text:text.trim(),extra};
}
export function structured(q){
 return /(?:\d\s*(?:nm|纳米|赫兹|hz\b)|排除动物|非动物|不要动物|测温|温升|温度匹配|假刺激|\b(?:sham|temperature|thermometry)\b|\d\s*(?:次|周|sessions?\b)|占空比|辐照度)/i.test(q)||electrode.test(q.trim());
}
