// Shared by catalog, command palette, evidence and parameter search.
export const electrode=/^(?:fp[12z]|[fcp][3478z]|m1|o[12]|t[34])$/i;
export const publicationYear=q=>/^(?:19[5-9]\d|20[0-2]\d|203[0-5])$/.test(String(q).trim())?String(q).trim():'';
const temperatureSites={Scalp:'头皮',Skin:'皮肤',Cortex:'皮层',Skull:'颅骨'};
export const heatLabels={
 ...Object.fromEntries(Object.entries(temperatureSites).map(([site,cn])=>[site,[cn+'实测温度',site+' temperature measured']])),
 mentioned:['提及测温','Temperature mentioned'],Yes:['实际测温','Measured temperature'],
 delta:['报告温升数值','Temperature change reported'],anchored:['组别、部位和时间明确','Group, location and time reported'],
 matched:['温度匹配热对照','Temperature-matched control']
};
export function thermal(entries,group){
 const has=(field,re)=>entries.some(e=>e.field===field&&re.test(String(e.value).trim()));
 const temp_measured=has('Temperature_Measured',/^(Measured|Yes)$/i);
 const temp_delta_reported=temp_measured&&entries.some(e=>/^(Max|Mean)_Delta_T_C$/.test(e.field)&&/[-+]?\d/.test(e.value));
 const sites=Object.keys(temperatureSites).map(site=>[site,temp_measured&&has('Temperature_Location',new RegExp('^'+site+'$','i'))]);
 return {...Object.fromEntries(sites),temp_mentioned:entries.some(e=>/^(Temperature_Measured|Temperature_Location|Max_Delta_T_C|Mean_Delta_T_C)$/.test(e.field)),
 temp_measured,temp_delta_reported,temp_anchored:Boolean(group&&temp_measured&&has('Temperature_Location',/^(?!unknown|unclear|NR|未).+/i)&&has('Temperature_Timepoint',/^(?!unknown|unclear|NR|未).+/i)),
 thermal_matched_sham:has('Thermal_Matched_Sham',/^(yes|true)$/i)};
}
export const heatKeys={...Object.fromEntries(Object.keys(temperatureSites).map(site=>[site,site])),mentioned:'temp_mentioned',Yes:'temp_measured',delta:'temp_delta_reported',anchored:'temp_anchored',matched:'thermal_matched_sham'};
export function intent(raw){
 let text=String(raw).normalize('NFKC').trim(),extra={};
 if(!/10\.\d{4,9}\/|^PMID/i.test(text)){
   // Bind thermometer sites before anatomy and dose parsing. Brain is not a synonym for cortex.
   const markSite=site=>{
     if(extra.temperature&&extra.temperature!==site)return ' distinctMeasurementSites ';
     extra.temperature=site;
     return ' ';
   };
   text=text
    .replace(/(?:测温|温度测量)\s*(?:位置|部位)?\s*[:：]?\s*(头皮|皮肤|颅骨|皮层)(?!剂量|照射|辐照度)/g,'$1测温')
    .replace(/\b(?:measured|recorded|monitored) temperature (?:of|on|at) (?:the )?(scalp|skin|skull|cortex)\b/gi,'measured $1 temperature')
    .replace(/\bcompared (?:to|with)\b/gi,'vs')
    .replace(/(?:实测|测量|监测|记录)?\s*(头皮|皮肤|大脑皮层|皮层|颅骨)(?:表面)?(?:的)?\s*(?:实测温度|温度(?:测量|实测|监测)?|测温)/g,
     (_,s)=>markSite(({头皮:'Scalp',皮肤:'Skin',皮层:'Cortex',大脑皮层:'Cortex',颅骨:'Skull'})[s]))
    .replace(/\b(?:(?:monitored|recorded|measured|monitor|measure|record)\s+(?:the )?)?(scalp|skin|cortex|cortical|skull)\s+temperature(?: measurements?| was measured| was monitored)?\b/gi,
     (_,s)=>markSite(({scalp:'Scalp',skin:'Skin',cortex:'Cortex',cortical:'Cortex',skull:'Skull'})[s.toLowerCase()]))
    .replace(/(?:实测|测量|监测)?脑(?:内)?温(?:度)?|\b(?:measured )?brain temperature\b/gi,' brainTemperatureSite ');
   // A bare year may accompany a wavelength. Never strip a quantity with units.
   if(!publicationYear(text)&&/(?:年|\bnm\b|\d\s*nm|纳米|\bin\s+\d{4})/i.test(text))text=text.replace(/(?<![\d./–~-])(?:\b(?:published\s+)?in\s+|发表于\s*)?(19[5-9]\d|20[0-2]\d|203[0-5])(?:\s*年(?:发表的?)?|(?=\s*(?:$|[,，]|(?:\d+\s*(?:nm|纳米)))))/gi,(all,y)=>{
     if(extra.year&&extra.year!==y)return all;
     extra.year=y;return ' ';
   });
   text=englishConditions(text);
   if(/\b(?:sleep|insomnia)\b/i.test(text)){
     text=text.replace(/\b(?:improve[sd]?|improving|improvement in)\s+(?:sleep(?: quality)?|insomnia)\b/gi,'改善睡眠')
       .replace(/\bmore\s*[,，]?\s*(?=\d+\s*Hz)/gi,' ')
       .replace(/(Hz)\s+or\s+(?=连续光)/gi,'$1 vs ');
   }
 }
 if(!extra.year&&publicationYear(text))return {text:'',extra:{year:text}};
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


function englishConditions(text){
 const nums='zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
 return text.replace(/[‐‑–-](?=(?:nm|Hz|week|day|minute|second|mW|J)\b)/gi,' ')
 .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?=[ -]+(?:times?|sessions?|weeks?|days?|minutes?)\b)/gi,n=>nums.indexOf(n.toLowerCase()))
 .replace(/\b(completed|planned)\s+(at least|at most|more than|less than)\s+(\d+)\s+sessions?\b/gi,(_,b,c,n)=>(b.toLowerCase()==='completed'?'实际完成':'计划')+({'at least':'>=','at most':'<=','more than':'>','less than':'<'})[c.toLowerCase()] +n+'次')
 .replace(/\b(once|twice|thrice)\b/gi,n=>({once:1,twice:2,thrice:3})[n.toLowerCase()]+' times')
 .replace(/\b(\d+)\s*(?:times?|sessions?|treatments?)\s*(?:per\s+|a\s+|each\s+|\/\s*)?(week(?:ly)?|day|daily)\b/gi,(_,n,u)=>/^week/i.test(u)?'每周'+n+'次':'每天'+n+'次')
 .replace(/\b(?:follow[- ]up|washout)\s+(?:of\s+)?(\d+)\s*weeks?\b|\b(\d+)\s*weeks?[\s-]+(?:follow[- ]up|washout)\b/gi,(_,a,b)=>'随访'+(a||b)+'周')
 .replace(/\b(\d+)\s*weeks?\b/gi,'持续$1周')
 .replace(/\b(\d+)\s+(?:treatment )?sessions?\s+(completed|planned)\b/gi,'$2 $1 sessions')
 .replace(/\b(?:total of|total)\s+(\d+)\s+sessions?\b/gi,'共$1次')
 .replace(/\b(healthy (?:human )?(?:volunteers?|participants?|subjects?|individuals?)|healthy humans?)\b/gi,'健康人')
 .replace(/\b(?:thermal effects?|heat effects?)\b/gi,'热效应')
 .replace(/\b(?:light penetration|penetration depth|light transmission)\b/gi,'光穿透')
 .replace(/\b(?:functional connectivity|brain networks?)\b/gi,'功能连接')
 .replace(/\b(?:microstates)\b/gi,'microstate')
 .replace(/\b(?:cognitive outcomes?|cognitive performance)\b/gi,'认知')
 .replace(/\bpatients?\b/gi,'患者').replace(/\b(?:rats?|rodents?|murine)\b/gi,'动物')
 .replace(/\b(?:right|left|bilateral)[- ](?=PFC|DLPFC|prefrontal)/gi,v=>v.slice(0,-1)+' ')
 .replace(/\bPFC\b/gi,'prefrontal').replace(/\bcontinuous (?:light|illumination|stimulation)\b/gi,'连续光')
 .replace(/\b(?:temperature (?:rise|change|increase) (?:was )?reported|rise in temperature reported)\b/gi,'报告温升数值')
 .replace(/\b(?:monitored|recorded|measured|monitor|measure|record)\s+(?:the )?temperature\b|\btemperature (?:measurement[s]?|was measured|was monitored)\b/gi,'实测温度')
 .replace(/\b(?:reported|report|quantified)\s+(?:a |the )?(?:temperature (?:rise|increase|change)|rise in temperature)\b/gi,'报告温升数值')
 .replace(/\b(?:at least|no less than)\s+(?=\d)/gi,'>=').replace(/\b(?:at most|no more than)\s+(?=\d)/gi,'<=')
 .replace(/\b(?:less than|below)\s+(?=\d)/gi,'<').replace(/\b(?:above|more than)\s+(?=\d)/gi,'>')
 .replace(/\b(nanometers?|nanometres?)\b/gi,'nm').replace(/cm\^2/gi,'cm2');
}
