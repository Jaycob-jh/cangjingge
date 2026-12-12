// A scalp landmark is an explicit label in Target. Do not translate cortex names to electrodes.
import {sourceURL} from './tpbm-course.mjs?v=20261202-field-links';

const sites = {
  Fp1:[107,61], Fp2:[213,61],
  F7:[52,113], F3:[106,120], Fz:[160,120], F4:[214,120], F8:[268,113],
  T3:[38,177], C3:[99,177], Cz:[160,177], C4:[221,177], T4:[282,177],
  T5:[52,241], P3:[106,234], Pz:[160,234], P4:[214,234], T6:[268,241],
  O1:[107,293], O2:[213,293]
};
const regions={
  frontal:['额部',/前额|额头|额叶|额部|[左右]额|额极|frontal|forehead|pfc|(?:^|[^a-z0-9])(?:af|fp|f)[1-8z](?![a-z0-9])/i],
  dl:['背外侧前额叶',/DLPFC|dorsolateral prefrontal|背外侧前额叶/i],
  motor:['运动皮层',/运动皮层|运动区|motor cortex|\bM1\b/i],
  back:['枕部',/枕部|枕叶|occipital|inion|\bO[12]\b/i],
  cap:['头盔',/头盔|helmet/i],
  nose:['鼻内',/经鼻|鼻内|intranasal|nasal cavity/i]
};
export const siteLabels=Object.fromEntries([...Object.keys(sites).map(k=>[k,k]),
  ...Object.entries(regions).map(([k,r])=>[k,r[0]])]);
const criteria={measured:'实测温度',sham:'含假刺激对照',optics:'波长、辐照度与时长齐全'};
const fields=Object.keys(criteria);
const combine=keys=>fields.filter(k=>keys.includes(k)).join('-');
export const methodLabels={...criteria,'measured-sham':'测温和假刺激','measured-optics':'测温和三项光参数',
  'sham-optics':'假刺激和三项光参数','measured-sham-optics':'测温、假刺激和三项光参数'};
const eligible=e=>!e.pending&&!e.source_review_required&&!e.summary_only&&!!e.where?.trim();
const patterns=Object.entries(siteLabels).map(([id])=>[id,regions[id]?.[1]||
  new RegExp('(?:^|[^a-z0-9])'+id+'(?![a-z0-9])','i')]);
export function targetSites(row){
  const set=new Set();
  for(const e of row.entries){
    if(e.field!=='Target'||!eligible(e))continue;
    const text=String(e.value).normalize('NFKC').replace(/非经颅头盔|不使用头盔|未使用头盔|without (?:a )?helmet/ig,'');
    for(const [key,re] of patterns)if(re.test(text))set.add(key);
  }
  return set;
}
export function methods(row){
  const found={};
  if(!row.group||row.pending)return found;
  const values=row.entries.filter(eligible);
  const temp=values.find(e=>e.field==='Temperature_Measured'&&e.value==='Measured');
  const sham=values.find(e=>e.field==='Control_Type'&&e.value==='Sham');
  if(temp)found.measured=[temp];
  if(sham)found.sham=[sham];
  const items=['Wavelength_nm','Irradiance_mW_cm2','Duration_min'].map(field=>
    values.find(e=>e.field===field&&Number.isFinite(Number(e.value))&&Number(e.value)>0));
  if(items.every(Boolean))found.optics=items;
  return found;
}
export function hasMethod(row,method){
  if(!method)return true;
  const matches=methods(row);
  return method.split('-').every(k=>Object.hasOwn(matches,k));
}
const el=(tag,text,cls)=>{
  const n=document.createElement(tag);if(cls)n.className=cls;
  if(text)n.textContent=text;return n;
};
export function methodLinks(row){
  const list=el('div',null,'method-links');
  for(const [key,entries] of Object.entries(methods(row))){
    const detail=el('details');
    detail.append(el('summary',methodLabels[key]));
    for(const e of entries){
      const unit={Wavelength_nm:' nm',Duration_min:' min',Irradiance_mW_cm2:' mW/cm²'}[e.field];
      const a=el('a',(unit?e.value+unit+' · ':'')+e.where);
      a.href=sourceURL(e,row.paper);a.target='_blank';a.rel='noopener';
      detail.append(a);
    }
    list.append(detail);
  }
  return list;
}
export function mountMap(panel,inputs,change,jump){
  const figure=el('div',null,'scalp-figure'),controls=el('div',null,'scalp-controls');
  const drawing=document.createElementNS('http://www.w3.org/2000/svg','svg');
  drawing.setAttribute('viewBox','0 0 320 336');
  drawing.setAttribute('aria-hidden','true');
  drawing.innerHTML='<g stroke="currentColor" fill="none" stroke-width="1.5"><path d="M141 39 L160 12 179 39M22 151 Q-8 177 22 203 M298 151 Q328 177 298 203"/><circle cx="160" cy="177" r="140"/><g stroke-dasharray="4 5" opacity=".5"><path d="M20 177H300 M160 37V317 M52 113Q160 127 268 113 M52 241Q160 227 268 241"/><ellipse cx="160" cy="177" rx="61" ry="139"/></g></g>';
  figure.append(drawing);
  for(const [title,x] of [['左',12],['右',88]]){
    const n=el('span',title);n.style.left=x+'%';figure.append(n);
  }
  const buttons=[];
  function choice(host,field,id,label){
    const button=el('button');button.type='button';button.dataset[field]=id;
    const count=el('small');
    button.append(label,count);
    button.onclick=()=>{
      const current=inputs[field].value;
      if(field==='site')return change(field,current===id?'':id);
      const active=new Set(current.split('-'));
      if(active.has(id))active.delete(id);else active.add(id);
      change(field,combine([...active]));
    };
    buttons.push({field,id,label,count,button});host.append(button);return button;
  }
  for(const [id,[x,y]] of Object.entries(sites)){
    const b=choice(figure,'site',id,id);
    b.style.left=x/3.2+'%';b.style.top=y/3.36+'%';
  }
  const area=el('div'),flags=el('div'),result=el('button');
  for(const k in regions)choice(area,'site',k,siteLabels[k]);
  for(const k in criteria)choice(flags,'method',k,methodLabels[k]);
  result.type='button';result.onclick=jump;result.className='tool-primary';
  const reset=el('button','清除图中条件');reset.type='button';reset.onclick=()=>change('reset');
  const note=el('p','10–20 系统俯视图，鼻尖朝上。数字为去重篇数，含附近、多点和模拟研究。方法可多选，只匹配同组有出处的记录。');
  const stats=el('p');stats.setAttribute('aria-live','polite');
  controls.append(el('h3','照射部位'),area,el('h3','实验方法'),flags,note,stats,result,reset);
  const grid=el('div',null,'scalp-grid');grid.append(figure,controls);panel.append(grid);
  return (rows,shown)=>{
    const site=inputs.site.value,method=inputs.method.value;
    const selectedMethods=method?method.split('-'):[];
    const counts=new Map(buttons.map(b=>[b.id,new Set()]));
    for(const row of rows){
      const tags=targetSites(row);
      const checks=Object.keys(methods(row));
      if(!selectedMethods.every(id=>checks.includes(id)))continue;
      for(const id of tags)counts.get(id).add(row.paper.id);
      if(!site||tags.has(site))for(const id of checks)counts.get(id).add(row.paper.id);
    }
    const max=Math.max(1,...Object.keys(sites).map(k=>counts.get(k).size));
    for(const {field,id,label,count,button} of buttons){
      const size=counts.get(id).size,active=field==='method'?selectedMethods.includes(id):site===id;
      button.setAttribute('aria-pressed',String(active));button.disabled=!size&&!active;
      button.setAttribute('aria-label',label+'，'+size+' 篇');
      count.textContent=String(size);
      if(sites[id])button.style.setProperty('--heat',Math.round(Math.sqrt(size/max)*57+12)+'%');
    }
    const selected=[siteLabels[site],methodLabels[method]].filter(Boolean).join(' · ');
    panel.querySelector('summary').textContent='按头皮点位和实验方法筛选'+(selected?' · '+selected:'');
    reset.hidden=!selected;
    const waves=shown.flatMap(r=>r.entries.filter(e=>eligible(e)&&e.field==='Wavelength_nm').map(e=>Number(e.value))).filter(n=>Number.isFinite(n)&&n>0);
    const range=waves.length?[...new Set([Math.min(...waves),Math.max(...waves)])].join('–'):'';
    stats.textContent=shown.length+' 条记录'+(range?' · 已标波长 '+range+' nm':'');
    result.textContent='查看 '+new Set(shown.map(r=>r.paper.id)).size+' 篇研究';
    result.disabled=!shown.length;
  };
}

// Reviewed against each public study card. Hide outdated badges if its source changes.
const controls={
  "zomorrodi-2019": [
    "假刺激",
    "同设备假刺激；主动与假刺激交叉"
  ],
  "wang-2021-eeg-heat": [
    "假刺激",
    "遮光假刺激；热刺激33→41°C，热假刺激33°C"
  ],
  "qu-2022": [
    "假刺激",
    "首30秒出光，随后关闭；重复假刺激对照"
  ],
  "cassano-2015": [
    "假刺激",
    "同设备主动冷却及相同声光界面，假刺激不出光"
  ],
  "nizamutdinov-2021": [
    "假刺激",
    "外观相同、不发近红外光的头盔"
  ],
  "longo-2020": [
    "假刺激",
    "同头盔风扇开启，LED关闭"
  ],
  "ma-2026": [
    "假刺激",
    "外观相同设备，不发近红外光"
  ],
  "jung-2026": [
    "假刺激",
    "人体假刺激设备外观和使用方法相同，关闭治疗用近红外光。论文未做正式热匹配。小鼠假刺激沿用同一装置及对应时段，不出近红外光。"
  ],
  "bibb-2025": [
    "假刺激",
    "假光输出 0.1 W，光路以黑色电工胶带遮挡；另设主动及假 TMS"
  ],
  "coelho-2025": [
    "假刺激",
    "设备待机、可见指示光，无近红外照射"
  ],
  "mehdizadeh-2025": [
    "假刺激",
    "外观、声音、位置一致，金属滤片阻挡逾 99% 能量"
  ],
  "bastola-2026": [
    "假刺激",
    "同设备 0.1 W 档，5 mm 不透光盖，透射低于仪器约 3 µW/cm² 噪声底"
  ],
  "oconnor-2026": [
    "假刺激",
    "近红外关闭，两种条件均用 650 nm、0.08 mW/cm² 导引光"
  ],
  "salehpour-2026-adhd": [
    "假刺激",
    "同设备、同部位同时间及同样声音，假刺激不出 1064 nm 光"
  ],
  "wang-2017-cco-hbo": [
    "假刺激",
    "设备保持运行声音，光束不发出"
  ],
  "iosifescu-2026-bold-power": [
    "假刺激",
    "设备待机、有可见光、无近红外输出"
  ],
  "chan-2024-tbi-rsfc": [
    "假刺激",
    "相同头盔但 LED 关闭；23 名健康人仅作单次扫描参照"
  ],
  "herkes-2023-parkinson-helmet": [
    "假刺激",
    "外观操作一致但不开光；要求药物、运动及饮食不变；后期停照与主动非对称延长"
  ],
  "saltmarche-2025-parkinson-exercise": [
    "假刺激",
    "第一阶段两组同样运动，装置真实或无光；第二阶段全部主动；第三阶段由患者选择是否继续"
  ],
  "cassano-2018-elated2": [
    "假刺激",
    "假装置匹配外观、声音和温热；正文报告真光与假照射及分组猜测"
  ],
  "he-2026-pulse-eeg-microstates": [
    "假刺激",
    "假刺激图示输出 0 mW/cm²；受试者戴护目镜、闭眼；未报告热匹配对照"
  ],
  "wang-2019-eeg-rhythms": [
    "假刺激",
    "假刺激设备0.1W设置，加黑盖；实测出光0mW/cm²；无匹配热对照"
  ],
  "chaudhari-2023-pvt-repeated": [
    "假刺激",
    "设备0W假刺激，PVT安排相同"
  ],
  "li-2026-resting-dose-drift": [
    "假刺激",
    "0mW假刺激；仅主观感觉问卷，无温度实测或独立热匹配对照"
  ],
  "hacke-2014-nest3": [
    "假刺激",
    "相同操作流程，假刺激设备不发出激光能量。"
  ],
  "hassan-2026-chronic-stroke": [
    "假刺激",
    "对照组相同时长和放置方式，发光器关闭；两组均接受个体化康复。"
  ],
  "kazmi-2026-migraine": [
    "假刺激",
    "假处理组和模型组按相同安排固定、放置探头，设备关闭。"
  ],
  "wu-2012-tbi-wavelengths": [
    "假刺激",
    "受伤的假刺激组接受相同固定和操作，设备不出光。"
  ],
  "stevens-2024-transmitted-dose": [
    "假刺激",
    "假刺激组按相同顺序移动探头，暴露于环境光。另有未受伤对照。"
  ],
  "lee-2025-tbi-crossover": [
    "假刺激",
    "外观相同的假设备不出光，保留起止提示音。"
  ],
  "cao-2025-head-abdomen": [
    "假刺激",
    "AD 假刺激组接受等时束缚、设备不出光。"
  ],
  "berman-2017-dementia-helmet": [
    "假刺激",
    "假刺激头盔；公开作者稿未详述出光与匹配设置"
  ],
  "zhao-2022": [
    "低剂量对照",
    "开始与结束各30秒出光；总光能约主动的1/12"
  ],
  "barrett-2013": [
    "低剂量对照",
    "每分钟出光5秒，其余55秒关闭；能量约主动的1/12"
  ],
  "li-2024-executive-safety": [
    "低剂量对照",
    "同部位开始和结束各照 30 秒，中间 7 分钟关光，累计能量密度约为主动的 1/8"
  ],
  "papi-2022-mci-attention": [
    "低剂量对照",
    "每分钟 30 秒少量光；未给假刺激功率"
  ],
  "blivet-2022-head-abdomen": [
    "低剂量对照",
    "假设备关闭近红外，红光降至 10%，磁场降低 50%。"
  ],
  "blanco-2017-executive-wcst": [
    "低剂量对照",
    "每分钟照 5 秒，其余 55 秒移向墙面；累计约为真刺激的 1/12"
  ],
  "disner-2016-attention-training": [
    "低剂量对照",
    "右侧假刺激，每个 60 秒区块出光 5 秒"
  ],
  "barrett-2025-icbt-add-on": [
    "低剂量对照",
    "假刺激每个 60 秒区块出光 5 秒；iCBT 相同"
  ],
  "santos-2019-parkinson-walking": [
    "低剂量对照",
    "假刺激每区块只出光 5 秒，两组戴眼罩"
  ],
  "pruitt-2020": [
    "遮光对照",
    "0.1 W档位 + 黑帽遮光"
  ],
  "truong-2022": [
    "遮光对照",
    "0.1 W档位，黑帽遮光"
  ],
  "shahdadian-2022": [
    "遮光对照",
    "0.1 W档位，黑帽遮光"
  ],
  "wang-2022-metabolism": [
    "遮光对照",
    "0.1 W档位 + 黑帽遮光；非接触约2 cm"
  ],
  "fekri-2019": [
    "遮光对照",
    "相同位置和操作，中间放挡光滤片"
  ],
  "ando-2011-pulse-tbi": [
    "关光对照",
    "损伤后无出光对照"
  ],
  "arias-2026-theta-gamma-rats": [
    "关光对照",
    "相同固定和装置摆位，激光不开启"
  ],
  "meynaghizadeh-2019-stress-mb": [
    "关光对照",
    "应激动物采用同样探头无光加生理盐水；另设亚甲蓝 0.5 mg/kg 每日腹腔注射及联合组"
  ],
  "li-2021-stress-memory-atp": [
    "关光对照",
    "同样束缚无光组；另有无束缚和未条件化组用于分开判断应激来源"
  ],
  "mazaheri-2026-stress-melatonin": [
    "关光对照",
    "应激组、无光同样固定组、盐水组及褪黑素 20 mg/kg 腹腔注射；应激组按照光×药物比较"
  ],
  "moro-2013-mptp-strains": [
    "关光对照",
    "相同手持固定和 LED 位置，但装置不开光；含盐水加光对照"
  ],
  "salehpour-2018-sleep-deprivation": [
    "关光对照",
    "宽平台与剥夺组同样取出、固定，设备不出光；无匹配加热组"
  ],
  "athari-2026-dose-synaptic-memory": [
    "关光对照",
    "载体假手术与模型组探头定位但不出光；相同固定操作，未报告匹配加热对照"
  ],
  "cardoso-2021-aging-learning-course": [
    "关光对照",
    "对照同样固定操作，激光关闭"
  ],
  "guimaraes-2026-supraorbital-fixed-order": [
    "关光对照",
    "同样放置、LED关闭；研究者不盲，温度及眼部辐照度未实测"
  ],
  "chen-2025-tbi-led": [
    "关光对照",
    "脑外伤组照常放入光箱并关闭光源，假手术组仅开窗。"
  ],
  "liu-2026-neonatal-hypoxia": [
    "关光对照",
    "损伤对照和假手术组都按同样方式操作，均不照光。"
  ],
  "johnstone-2014-head-body": [
    "关光对照",
    "相同束缚下设备关灯。"
  ],
  "oron-2006-stroke-function": [
    "关光对照",
    "同样操作，激光不打开"
  ],
  "wang-2017-heat": [
    "热对照",
    "热刺激从32°C升至41°C；另有遮光假刺激描述"
  ]
};
const thermal={
  "wang-2017-heat": [
    "皮温实测",
    "heat",
    "图 4–5·温度与热对照"
  ],
  "dmochowski-2020": [
    "另组 MR 测温",
    "r2",
    "图 7·MR测温"
  ],
  "van-lankveld-2026": [
    "部分条件 MR 测温",
    "mri",
    "方法·MRI 采集"
  ],
  "enam-2026": [
    "设备发热",
    "heat",
    "已接收稿 PDF 第 20 页·图 13 设备自发热"
  ],
  "liu-2026-photothermal-fem": [
    "温升模拟",
    "r",
    "图 4｜800 nm 各层组织温度分布"
  ],
  "sleep-aging-2025": [
    "颅骨与脑表测温",
    "p",
    "方法 · EEG 触发、光源、颅骨透射和测温"
  ],
  "stevens-2024-transmitted-dose": [
    "离体测温",
    "f1",
    "图 1a–e · 颅内侧光强、光斑和温度"
  ],
  "liu-2026-neonatal-hypoxia": [
    "头皮测温",
    "p",
    "方法 · 经颅照射与头皮测温"
  ],
  "oron-2006-stroke-function": [
    "另剂量标定",
    "p",
    "Laser Treatment·标定参数与温升；PDF第2页"
  ],
  "wider-2023-cardiac-arrest": [
    "另组测温",
    "temp",
    "图4C、D·独立穿透与20分钟测温"
  ]
};
export function studyFlags(s){
  const flags=[];
  const ctrl=controls[s.id],field=s.fields.control;
  if(ctrl&&ctrl[1]===field.value&&s.sources[field.source]?.url){
    flags.push({kind:ctrl[0]==='假刺激'?'sham':'control',label:ctrl[0],source:field.source});
  }
  const temp=thermal[s.id];
  if(temp&&s.sources[temp[1]]?.label===temp[2]&&s.sources[temp[1]].url){
    const kind=temp[0]==='温升模拟'?'model':/设备|标定/.test(temp[0])?'calibration':'temp';
    flags.push({kind,label:temp[0],source:temp[1]});
  }
  return flags;
}
