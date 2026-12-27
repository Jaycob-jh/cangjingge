let descriptions=new Map(), studies={}, loading;
// A delayed translation must not block ordinary paper and arm retrieval.
// Keep the original request eligible if the alternate URL fails.
export function dictionary(primary,backup){
 if(typeof window==='undefined'||!Promise.any)return primary();
 let timer,start;
 const alternate=new Promise(resolve=>{start=()=>{
   clearTimeout(timer);
   if(!started){started=true;resolve(backup())}
 }});
 let started=false;
 timer=setTimeout(start,4500);
 const first=primary().catch(error=>{start();throw error});
 return Promise.any([first,alternate]).finally(()=>clearTimeout(timer));
}
// Each static study page can resolve its own text and notes offline.
export const cardData=(()=>{
 const packet=globalThis.document?.getElementById?.('card-data');
 if(!packet)return null;
 try{
  const data=JSON.parse(packet.textContent);
  if(data.study.id===document.getElementById('study-reading-links')?.dataset.study
    &&Array.isArray(data.labels))return data;
 }catch{/* Older pages and damaged packets use the full dictionaries. */}
 return null;
})();
export function loadEnglish(){
 if(cardData&&!loading){
  descriptions=new Map(cardData.labels);
  studies={[cardData.study.id]:cardData.english};
  loading=Promise.resolve();
 }
 return loading??=Promise.all([
   dictionary(()=>import('./parameter-english.mjs'),()=>import('./parameter-english.mjs?retry=1')),
   dictionary(()=>import('./study-english.mjs'),()=>import('./study-english.mjs?retry=1'))
 ])
   .then(([params,cards])=>{descriptions=new Map([...params.descriptions,...cards.sourceEnglish]);studies=cards.studyEnglish})
   .catch(error=>{loading=null;throw error});
}
export function studyText(id,value,en=isEnglish()){
 if(!en)return value;
 const pair=studies[id], index=pair?.[0].indexOf(value);
 return pair?.[1][index]||description(value,true);
}
export function studyMatches(id,q){
 return isEnglish()&&!!studies[id]?.[1].some(s=>s.toLowerCase().includes(q));
}
if(typeof window==='undefined')await loadEnglish();
// In browsers language.mjs requests the dictionaries on the pages that
// actually display study text. Never block the entire static module graph.
// Presentation only. Keep original values, group keys and citations in the index.
export const isEnglish=()=>globalThis.document?.documentElement?.dataset?.ui==='en';
export const names={
 Wavelength_nm:['波长','Wavelength','nm'], Light_Source:['光源','Light source'],
 Power_mW:['功率','Power','mW'], Irradiance_mW_cm2:['辐照度','Irradiance','mW/cm²'],
 Spot_Area_cm2:['光斑面积','Spot area','cm²'], Fluence_J_cm2:['能量密度','Fluence','J/cm²'],
 Total_Energy_J:['总能量','Total energy','J'], Duration_min:['照射时长','Exposure time','min'],
 Total_Sessions:['总次数','Total sessions'], Light_Mode:['光模式','Light mode'],
 Pulse_Frequency_Hz:['脉冲频率','Pulse frequency','Hz'], Duty_Cycle_pct:['占空比','Duty cycle','%'],
 Target:['靶点','Target'], Cooling:['冷却','Cooling'], Subject_Type:['对象类型','Population'],
 Health_Status:['健康状态','Health status'], Measurement_Type:['测量类别','Measurement'],
 Temperature_Measured:['测温','Temperature monitoring'], Temperature_Location:['测温位置','Temperature site'],
 Temperature_Timepoint:['测温时间','Temperature timing'], Thermal_Matched:['温度匹配','Temperature matched'],
 Max_Delta_T_C:['最大温升','Maximum temperature rise','°C'], Mean_Delta_T_C:['平均温升','Mean temperature rise','°C'],
 Warmth_Reported:['报告热感','Warmth reported'], Adverse_Event_Occurred:['报告不良事件','Adverse events reported'],
 Control_Type:['对照','Control'], Sham_Method:['假刺激方法','Sham method'],
 Sessions_Per_Day:['每日次数','Sessions per day'], Sessions_Per_Week:['每周次数','Sessions per week'],
 Course_Weeks:['持续周数','Duration in weeks'],Session_Count_Basis:['次数类型','Session count type'],
 Intervention_Arm:['照射组别','Study arm'], Behavioral_Outcome:['行为结果','Behavioral outcome'],
 Protocol_Note:['方案说明','Protocol notes'],Completion_Summary:['完成情况','Completion'],
 Treatment_Interval:['照射间隔','Session interval'], Completed_Sessions_Mean:['平均完成次数','Mean sessions completed'],
 Completed_Sessions_SD:['完成次数标准差','SD of sessions completed'],Completers_N:['完成者人数','Completers'],
 year:['年份','Year'],paper:['文献','Paper'],method:['方法','Method'],site:['部位','Site'],
 excludeAnimal:['排除动物','Exclude animals'],excludeSham:['排除假刺激','Exclude sham']
};
const values={
 Laser:['激光','Laser'],Laser_Diode:['激光二极管','Laser diode'],Other:['其他','Other'],
 CW:['连续光','Continuous wave'],PW:['脉冲光','Pulsed light'],'Home:PW':['居家脉冲光','Home pulsed light'],
 Human:['人体','Human'],Animal:['动物','Animal'],Cell:['细胞','Cell'],Simulation:['模拟','Simulation'],
 Ex_Vivo:['离体','Ex vivo'],Cadaver:['遗体','Cadaver'],Healthy:['健康','Healthy'],Mixed:['混合人群','Mixed population'],Disease:['疾病','Clinical population'],
 Neural:['神经活动','Neural activity'],Behavioral:['行为','Behavioral'],Hemodynamic:['血流动力学','Hemodynamics'],
 Optical:['光学','Optical'],Temperature:['温度','Temperature'],Safety:['安全性','Safety'],Metabolic:['代谢','Metabolic'],
 Measured:['实测','Measured'],Simulated:['模拟温度','Simulated temperature'],Scalp:['头皮','Scalp'],Skull:['颅骨','Skull'],
 Cortex:['皮层','Cortex'],Skin:['皮肤','Skin'],Yes:['是','Yes'],No:['否','No'],
 Sham:['假刺激','Sham'],No_Treatment:['无处理','No treatment'],None:['无对照','No control'],Active_Control:['主动对照','Active control'],
 Dose_Control:['剂量对照','Dose control'],Heat_Control:['热对照','Heat control'],Light_Off:['不出光','Light off'],
 Brief_Light:['短暂出光','Brief light'],Low_Dose:['低剂量','Low dose'],Planned:['方案规定','Planned'],
 Completed:['实际完成','Completed'],Active:['真刺激','Active stimulation'],Comparator:['其他对照','Other control']
};
export function description(text,en=isEnglish()){
 return en?descriptions.get(text)??descriptions.get(String(text).replace(/[\u00a0\u202f]/g,' '))??text:text;
}
const armLabels={InVitro:['体外','In vitro'],Model:['模型','Model'],Imaging:['成像','Imaging'],
 Nasal:['鼻内','Intranasal'],HeadRed:['头部红光','Head · red light'],HeadNIR:['头部近红外光','Head · near infrared'],
 ShamDevice:['假刺激设备','Sham device'],Peripheral:['外周','Peripheral'],BrainSurface:['脑表面','Brain surface'],
 Mouse:['小鼠','Mouse'],Rat:['大鼠','Rat'],Animal:values.Animal,Scalp:values.Scalp,Cortex:values.Cortex,
 PerLocation:['每个部位','Per site'],Thermo:['实测温度','Temperature measurement'],ExVivo:['离体实测','Ex vivo measurement'],
 Cell:['细胞实验实测','Cell measurement'],ThermalSample:['测温样本','Temperature sample'],
 InVivo:['在体','In vivo'],Head:['头部','Head'],Active:values.Active,Sham:values.Sham,
 '缓解期双相障碍 · 左前额组件':['缓解期双相障碍 · 左前额组件','Bipolar disorder in remission · left prefrontal component']};
export const translations=[...Object.values(names),...Object.values(values),...Object.values(armLabels)];
export function fieldLabel(key,en=isEnglish()){
 return names[key]?.[+en]??key.replaceAll('_',' ');
}
export function enumLabel(field,v,en=isEnglish()){
 if(field==='Control_Type'&&v==='Other')return en?'Other control':'其他对照';
 if(field==='Temperature_Measured'&&v==='Yes')v='Measured';
 if(!Object.hasOwn(names,field)||/^(Target|Behavioral_Outcome|Protocol_Note|Completion_Summary|Treatment_Interval)$/.test(field))return v;
 return Object.hasOwn(values,v)?values[v][+en]:v;
}
export function temperatureLabel(value,group,en=isEnglish()){
 if(!/^Measured(?:\s*·\s*(?:Thermo|ExVivo|Cell))?$/i.test(value))return value;
 const key=value.split('·')[1]?.trim()||group;
 const labels={ExVivo:['离体实测','Ex vivo measurement'],Cell:['细胞实测','Cell measurement']};
 return (labels[key]||['实测温度','Measured temperature'])[+en];
}
export function groupLabel(row,en=isEnglish()){
 const key=row.paper.group_labels?.[row.group]||row.group;
 if(!key)return en?'Paper level':'文献记录';
 if(['Thermo','ExVivo','Cell','ThermalSample'].includes(key)&&row.entries?.some(item=>item.field==='Temperature_Measured'&&item.value==='Measured'))return temperatureLabel('Measured',key,en);
 const label=key.replaceAll('主动光','真刺激');
 if(en&&descriptions.has(label))return descriptions.get(label);
 return armLabels[key]?.[+en]??label;
}
export function locationText(v,en=isEnglish()){
 if(en&&descriptions.has(v))return descriptions.get(v);
 if(en&&v==='正式版 §2.2、图 2A–B｜F5 位置、每日分段照射与关灯对照')
   return 'Published article §2.2, Fig. 2A–B · F5 placement, daily exposure intervals and light-off control';
 return en?v.replace(/^原文\s*(?=PDF)/,'').replace(/方法｜/g,'Methods · ').replace(/结果｜/g,'Results · ').replace(/^方法\s*(?=\d)/,'Methods ').replace('摘要及',' Abstract and ').replace('头盔组','helmet group').replace(/PDF\s*第?\s*(\d+)\s*页/g,'PDF p. $1').replace(/第\s*(\d+)\s*页/g,'p. $1')
   .replace(/图\s*(\d+)/g,'Fig. $1').replace(/表\s*(\d+)/g,'Table $1'):v;
}

export function formattedValue(item,zh,en=isEnglish()){
 if(!en)return zh;
 if(descriptions.has(item.value))return descriptions.get(item.value);
 const v=enumLabel(item.field,item.value,true);
 if(v!==item.value||item.field==='Temperature_Measured')return v;
 if(item.field==='Target')return ({左前额:'Left prefrontal',右前额:'Right prefrontal',左前额叶:'Left prefrontal cortex',右前额叶:'Right prefrontal cortex'})[v]||v;
 if(!['Duration_min','Fluence_J_cm2','Irradiance_mW_cm2','Course_Weeks'].includes(item.field)&&!item.summary_only)return item.value;
 return String(zh).replace('（各阶段范围）',' (range across phases)').replace('（按方案计算）',' (calculated from protocol)')
  .replace('累计点亮','Light-on time').replace('总历时','Elapsed').replace('每个照射点','Per site').replace('全程出光','Light on for')
  .replace('离体颅骨内侧','Inner skull surface ex vivo').replace('估算脑内','Estimated brain').replace('实测脑内','Measured brain')
  .replace('表面','Surface').replace('脑内','Brain').replace(' 分钟',' min').replace(' 分 ',' min ').replace(' 秒',' s').replace(' 天',' days').replace(/^1 days$/,'1 day');
}

export function fieldWithUnit(key,en=isEnglish()){
 const unit=key==='Duration_min'?'':names[key]?.[2];
 return [fieldLabel(key,en),unit].filter(Boolean).join(' · ');
}
