import {intent,electrode} from './search-intent.mjs';
import {parseScopeQuery,skullCalibration} from './parameter-scope.mjs?v=20261202-wavelength';
import {parseCourseQuery} from './tpbm-course.mjs?v=20261202-field-links';
const targetNames = {'前额叶':'prefrontal','运动皮层':'motor cortex','顶叶':'parietal','枕叶':'occipital','海马':'hippocamp','头皮':'scalp'};
const targetAliases = {...targetNames, '中央后回':'postcentral', '楔前叶':'precuneus', '背外侧前额叶':'dorsolateral prefrontal', '颅骨':'skull', '额部':'forehead', '前额':'forehead', '额':'forehead', 'M1':'motor cortex', ...Object.fromEntries(['Fp1','Fp2','Fpz','F3','F4','O1','O2','F7','F8','P3','P4','Pz','T3','T4','Fz','C3','C4','Cz'].map(k=>[k,k.toLowerCase()]))};
const sideTerms = {
  right: /右(?:侧|半球)?|\b(?:right|rt\.?)\b/i,
  left: /左(?:侧|半球)?|\b(?:left|lt\.?)\b/i,
  bilateral: /双侧|两侧|\bbilateral(?:ly)?\b|\bboth sides\b/i,
};
function targetSide(text) {
  if (sideTerms.bilateral.test(text) || (sideTerms.left.test(text) && sideTerms.right.test(text))) return 'bilateral';
  if (sideTerms.right.test(text)) return 'right';
  if (sideTerms.left.test(text)) return 'left';
  return '';
}
function targetMatches(value, query) {
  const side = targetSide(query);
  const region = query.toLowerCase().replace(/^((?:(?:right|left|bilateral) )?)prefrontal cortex$/,'$1prefrontal').replace(/^(?:右侧?|左侧?|双侧|两侧|right\b|left\b|bilateral\b)\s*/u, '');
  const synonyms = [region, targetAliases[region]];
  if (/^(?:dlpfc|dorsolateral prefrontal(?: cortex)?|背外侧前额叶)$/i.test(region)) synonyms.push('dlpfc', 'dorsolateral prefrontal', 'dorsolateral pfc');
  if (region === '前额叶' || region === 'prefrontal') synonyms.push('dlpfc');
  if (region === '背外侧前额叶') synonyms.push('dlpfc');
  if (/^(?:运动皮层|motor cortex|m1)$/i.test(region)) synonyms.push('m1','primary motor cortex','运动皮层');
  if (/^(?:前额叶|prefrontal|前额|额部|额|forehead)$/i.test(region)) synonyms.push('forehead','prefrontal','前额','右额','左额');
  const text = value.toLowerCase();
  const isPoint=term=>electrode.test(term);
  const includes=part=>synonyms.some(term=>term&&(isPoint(term)?new RegExp('(?:^|[^a-z0-9])'+term+'(?=$|[^a-z0-9])','i').test(part):part.includes(term)));
  if (!isPoint(region)&&text.includes(query.toLowerCase()) && (!side || targetSide(text) === side)) return true;
  if (!side) return includes(text);
  // Bind the side to the same target phrase and exclude combined or alternative laterality.
  if (targetSide(text) !== side) return false;
  return text.split(/[,;，；、]|\b(?:and|or)\b/).some(part =>
    targetSide(part) === side && includes(part));
}
function range(value) {
  const bound = value.trim().normalize('NFKC').match(/^(>=|<=|>|<|≥|≤)\s*(\d+(?:\.\d+)?)$/);
  if (bound) {
    const n = Number(bound[2]);
    // Open bounds keep their exact operator; matching is handled by numericMatches.
    return bound[1].includes('>') || bound[1] === '≥' ? [n,Infinity] : [0,n];
  }
  const match = value.trim().match(/^(\d+(?:\.\d+)?)\s*(?:[-–—~～至到]\s*(\d+(?:\.\d+)?))?$/);
  if (!match) return null;
  const min = Number(match[1]), max = Number(match[2] ?? match[1]);
  return Number.isFinite(max) && min <= max ? [min,max] : null;
}
// A time relative to sleep, treatment or measurement is a separate condition.
const timeNumber = '(?:半|[0-9０-９零〇一二两三四五六七八九十百千点.．]+)';
const timeUnit = '(?:毫秒|分钟|小时|星期|个月|周|天|日|秒|milliseconds?\\b|ms\\b|minutes?\\b|min\\b|seconds?\\b|s\\b|weeks?\\b|days?\\b|hours?\\b)';
const timeRangeSeparator = '\\s*[-–—~～至到]\\s*';
const quantity = timeNumber + '(?:(?:\\s*' + timeUnit + ')?' + timeRangeSeparator + timeNumber + ')?\\s*' + timeUnit;
const measurement = '(?:随访|复查|复测|评估|测量|采集|记录)';
const sleepTiming = '(?:入睡前|睡前|入睡后|醒后|起床后)';
const interventionTiming = '(?:照射|照光|刺激)(?:结束)?[前后]';
const beforeQuantity = [
  sleepTiming, '伤后', '术后', interventionTiming, '停光后', '休息', '随访期?', '洗脱期?',
  '脉冲宽度', '脉宽', '(?:两次照射|两次刺激)间隔', '基线(?:脑电|EEG)?(?:记录|采集)?',
].join('|');
const timeQualifier = '\\s*(?:' + measurement + '|等待|间隔)?\\s*(?:约为|约|为|长达|至少|最多|不超过)?\\s*';
const timingPatterns = [
  '(?:' + beforeQuantity + ')' + timeQualifier + quantity + '(?:开始|(?:的)?基线)?',
  quantity + '\\s*(?:后(?:再|进行)?' + measurement + '|(?:的)?(?:基线(?:记录|脑电|EEG)|洗脱期|随访期|脉宽)|龄)',
  sleepTiming,
];
const relativeTiming = new RegExp(timingPatterns.join('|'), 'giu');

export function splitTimingConditions(question) {
  const conditions = [];
  const searchable = String(question).replace(relativeTiming, phrase => {
    conditions.push(phrase);
    return ' ';
  });
  return {searchable, conditions: [...new Set(conditions)]};
}

export function normalizeQueryText(text) {
  const cn='零〇一二两三四五六七八九十百千点';
  const number=value=>{
    if(/^\d+(?:\.\d+)?$/.test(value))return value;
    const digits={'零':0,'〇':0,'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
    const integer=v=>{let total=0,current=0;if(!/[十百千]/.test(v))return Number([...v].map(c=>digits[c]).join(''));for(const c of v){if(c in digits)current=digits[c];else {total+=(current||1)*({'十':10,'百':100,'千':1000}[c]);current=0;}}return total+current;};
    const [a,b]=value.split('点');return String(integer(a||'零'))+(b?'.'+[...b].map(c=>digits[c]).join(''):'');
  };
  text=String(text).normalize('NFKC').replace(/\bt[- ]pbm\b|\btranscranial photo[- ]?biomodulation\b/gi,'tPBM').replace(/连续激光/g,'连续光').replace(/脉冲激光/g,'脉冲光');
  text=text.replace(/https?:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{7,9})\/?(?:[?#][^\s，。；;、]*)?(?=$|[\s，。；;、,)）])/gi,'PMID $1');
  if (/^\s*\d{7,9}\s*$/.test(text)) text='PMID '+text.trim();
  text=text.replace(/(?:大于等于|大于或等于|不少于)/g,'≥')
    .replace(/(?:小于等于|小于或等于|不大于|不多于)/g,'≤')
    .replace(/少于|不到/g,'<').replace(/多于/g,'>');
  text=text.replace(new RegExp('百分之(['+cn+'0-9.]+)','g'),(_,v)=>number(v)+'%');
  const unit='纳米|毫瓦|瓦特|瓦|焦耳|分钟|分(?=[零〇一二两三四五六七八九十百千0-9])|秒|小时|赫兹|次|周|星期|天|日|nm|mW|W|Hz|%';
  text=text.replace(new RegExp('(['+cn+']+)(?:\\s*([到至–—~～-])\\s*(['+cn+']+))?(?=\\s*(?:'+unit+'))','g'),(_,a,op,b)=>number(a)+(b?'–'+number(b):''));
  text=text.replace(/半小时/g,'30分钟').replace(/单次照射|单次刺激/g,'1次照射');
  text=text.replace(/平方厘米/g,'cm2').replace(/毫瓦/g,'mW').replace(/瓦特|瓦/g,'W').replace(/焦耳/g,'J');
  text=text.replace(/每\s*cm2\s*(\d+(?:\.\d+)?)\s*(mW|W|J)/gi,'$1$2/cm2').replace(/(mW|W|J)\s*每\s*cm2/gi,'$1/cm2');
  const convert=(value,scale)=>value.split(/\s*[-–—~～至到]\s*/).map(v=>String(Number((Number(v)*scale).toPrecision(12)))).join('–');
  text=text.replace(/(\d+(?:\.\d+)?(?:\s*[-–—~～至到]\s*\d+(?:\.\d+)?)?)\s*(?:小时|hours?\b)/gi,(_,v)=>convert(v,60)+'分钟');
  text=text.replace(/(\d+)\s*分(?:钟)?\s*(\d+(?:\.\d+)?)\s*秒/g,(_,minutes,seconds)=>String(Number(minutes)*60+Number(seconds))+'秒');
  text=text.replace(/(\d+(?:\.\d+)?(?:\s*[-–—~～至到]\s*\d+(?:\.\d+)?)?)\s*W(?![a-z])/g,(_,v)=>convert(v,1000)+'mW')
    .replace(/(\d+(?:\.\d+)?(?:\s*[-–—~～至到]\s*\d+(?:\.\d+)?)?)\s*(?:秒|seconds?\b|s\b)/gi,(_,v)=>convert(v,1/60)+'分钟');
  // Once both endpoints use minutes, keep the complete interval as one filter.
  text=text.replace(/(\d+(?:\.\d+)?)\s*(?:分钟|minutes?\b|min\b)\s*[-–—~～至到]\s*(\d+(?:\.\d+)?)\s*(?:分钟|minutes?\b|min\b)/gi,'$1–$2分钟');
  return text;
}
export function excludesThermometry(text) {
  return /(?<!有)没有\s*(?:做过|做)?\s*测温|未(?:做|进行)?测温|(?<!有)无测温/.test(text);
}
function common(text) {
  const parsed=intent(text);text=parsed.text;
  text = normalizeQueryText(splitTimingConditions(text).searchable);
  // Convert an entire reported range, not only its upper endpoint.
  const convert = (value, scale) => value.split(/\s*[-–—~～至到]\s*/).map(n => String(Number((Number(n)*scale).toPrecision(12)))).join('–');
  text = text.replace(/(\d+(?:\.\d+)?(?:\s*[-–—~～至到]\s*\d+(?:\.\d+)?)?)\s*W(?![a-z])/g, (_,n) => convert(n,1000)+'mW')
    .replace(/(\d+(?:\.\d+)?(?:\s*[-–—~～至到]\s*\d+(?:\.\d+)?)?)\s*(?:秒|seconds?\b|s\b)/gi, (_,n) => convert(n,1/60)+'分钟');
  const out = {};
  const course=parseCourseQuery(text);
  for (const [key, unit] of Object.entries({wave:'nm|纳米',power:'mw(?!\\s*/)',irradiance:'mw\\s*/\\s*cm[²2]',dose:'j\\s*/\\s*cm[²2]',duration:'分钟|min',frequency:'hz|赫兹',duty:'%',spot:'cm[²2]',sessions:'次'})) {
    const m = text.match(new RegExp('(\\d+(?:\\.\\d+)?(?:\\s*[-–—~～至到]\\s*\\d+(?:\\.\\d+)?)?)\\s*(?:' + unit + ')','i'));
    if (m && !(key === 'spot' && /\/\s*$/.test(text.slice(0,m.index)))) out[key] = m[1];
  }
  const number = '(\\d+(?:\\.\\d+)?(?:\\s*[-–—~～至到]\\s*\\d+(?:\\.\\d+)?)?)';
  for (const [key, unit, scale] of [
    ['power', 'W(?!\\s*/)', 1000],
    ['irradiance', 'W\\s*/\\s*cm2', 1000],
    ['duration', '秒|seconds?\\b|s\\b', 1 / 60],
  ]) {
    if (out[key]) continue;
    const found = text.match(new RegExp(number + '\\s*(?:' + unit + ')', 'i'));
    if (found) out[key] = found[1].split(/\s*[-–—~～至到]\s*/).map(v => String(Number((Number(v) * scale).toPrecision(12)))).join('–');
  }
  // Associate a comparator with the same quantity, before or after the unit.
  const specs = {wave:['nm|纳米',1],power:['mW(?!\\s*/)',1],irradiance:['mW\\s*/\\s*cm2',1],dose:['J\\s*/\\s*cm2',1],duration:['分钟|min',1],frequency:['hz|赫兹',1],duty:['%',1],spot:['cm2',1],sessions:['次',1]};
  for (const [key,[unit]] of Object.entries(specs)) {
    const pattern = new RegExp('(至少|不低于|大于等于|不小于|超过|大于|不超过|至多|最多|不高于|小于等于|低于|小于|>=|<=|≥|≤|>|<)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:' + unit + ')', 'i');
    const m = text.match(pattern);
    if (m && !(key === 'spot' && /\/\s*$/.test(text.slice(0,m.index)))) {
      const op = /^(?:至少|不低于|大于等于|不小于|>=|≥)$/.test(m[1]) ? '>=' : /^(?:超过|大于|>)$/.test(m[1]) ? '>' : /^(?:低于|小于|<)$/.test(m[1]) ? '<' : '<=';
      out[key] = op + m[2];
    }
  }
  const scoped = parseScopeQuery(text);
  const anatomyText = Object.values(scoped.filters).includes('ex_vivo_skull') ? text.replace(skullCalibration, ' ') : text;
  if (/成人|患者|人体|人脑|人类|健康人|被试|受试者|志愿者|human/i.test(text)) out.subject = 'Human';
  if (/小鼠|大鼠|动物|mouse|rat\b/i.test(text)) out.subject = 'Animal';
  if (/离体|ex vivo/i.test(anatomyText)) out.subject = 'Ex_Vivo';
  if (/细胞|cell/i.test(text)) out.subject = 'Cell';
  if (/仿真|模拟|simulation/i.test(text)) out.subject = 'Simulation';
  if (/患者|疾病|disease/i.test(text)) out.health = 'Disease';
  if (/健康/.test(text)) out.health = 'Healthy';
  if (!/非连续|不要连续|排除连续/.test(text) && /连续光|连续波|\bcw\b/i.test(text)) out.mode = 'CW';
  if (!/非脉冲|不要脉冲|排除脉冲/.test(text) && /脉冲(?:光|照射)?|\bpw\b/i.test(text)) out.mode = 'PW';
  if (!/无假刺激|没有假刺激|不要求(?:有)?假刺激/.test(course.comparatorText) && /假刺激|sham/i.test(course.comparatorText)) out.control = 'Sham';
  if (/热对照|温热对照|heat.control/i.test(text)) out.control = 'Heat_Control';
  if (/无处理|不处理|no.treatment/i.test(text)) out.control = 'No_Treatment';
  if (/无对照|没有对照/.test(text)) out.control = 'None';
  if (!excludesThermometry(text) && !/不要求.*(?:测温|温升)/.test(text) && /必须.*测温|只看.*测温|必须.*温升|只看.*实测温升|(?:有没有|有无|是否有?|哪些.{0,6}(?:有|做了)|做过|做了|有)\s*(?:客观)?测温|实测(?:温升|温度)/.test(text)) out.temperature = 'Yes';
  for (const term of Object.keys(targetAliases).sort((a,b) => b.length-a.length)) {
    const side='(?:右侧?|左侧?|双侧|两侧|right\\b|left\\b|bilateral\\b)\\s*';
    const latin=/^[A-Za-z]/.test(term);
    const found = anatomyText.match(new RegExp((latin?'(?<![A-Za-z0-9])':'')+(term==='额'?side:'(?:'+side+')?')+term+(latin?'(?![A-Za-z0-9])':''),latin?'i':''));
    if (found) { out.target = found[0]; break; }
  }
  if (!out.target) {
    const found = text.match(/\b(?:(?:right|left|bilateral)\s+)?(?:dorsolateral\s+(?:prefrontal(?:\s+cortex)?|pfc)|prefrontal(?:\s+cortex)?|motor cortex|parietal|occipital|hippocampus|precuneus|postcentral|scalp|skull|dlpfc)\b/i);
    if (found) out.target = found[0];
  }
  const identifier = text.match(/(?:doi\s*:\s*|https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[^\s，。；;]+)/i)
    || text.match(/\bPMID\s*:?\s*(\d{7,9})\b/i);
  if (identifier) out.paper = identifier[1].replace(/[.,]+$/, '').toLowerCase();
  const total=text.match(/(?:总共|一共|共计|合计|总计|累计)\s*(\d+)\s*次/);
  if(total)out.sessions=total[1];
  else if(/每(?:天|日|周|星期).{0,10}\d+\s*次/.test(text))delete out.sessions;
  if(course.hasSchedule)delete out.sessions;Object.assign(out,course.filters);
  Object.assign(out,scoped.filters);
  if(out.target==='头皮'&&(scoped.filters.dosePlane||scoped.filters.irradiancePlane)&&/头皮(?:表面)?(?:的)?\s*(?:剂量|能量密度|辐照度|\d)/.test(text))delete out.target;
  if(!excludesThermometry(text)&&!/(?:不要求|不限).*测温/.test(text)&&/测温/.test(text))out.temperature='Yes';
  return Object.assign(Object.fromEntries(Object.entries(out).filter(([,v]) => v)),parsed.extra);
}

export {common, range, targetMatches};
// Keep stored scientific values intact; normalize only known filter vocabulary.
export function categoryMatches(field, value, query) {
  const actual = String(value).toLowerCase(), requested = String(query).toLowerCase();
  if (field === 'Temperature_Measured' && requested === 'yes') {
    return actual === 'measured' || actual === 'yes';
  }
  return actual === requested;
}

// Compare the stored reported interval as a whole; never infer its midpoint.
export function numericMatches(actualValue, requested) {
  // Natural-language unit conversion keeps 12 significant digits (e.g. 40 s in minutes).
  const comparable = value => range(String(value))?.map(n => Number(n.toPrecision(12)));
  const actual = comparable(actualValue), wanted = comparable(requested);
  if (!actual || !wanted) return false;
  const op = String(requested).trim().match(/^(>=|<=|>|<|≥|≤)/)?.[1];
  if (op === '>') return actual[0] > wanted[0];
  if (op === '<') return actual[1] < wanted[1];
  return actual[0] >= wanted[0] && actual[1] <= wanted[1];
}

export function queryWarnings(text) {
  const {conditions} = splitTimingConditions(text);
  const warnings = conditions.length ? ['请回原文核对「' + conditions.join('」「') + '」，当前筛选尚未覆盖这些时间条件。'] : [];
  if (/不要(?!求)|排除|非连续|非脉冲|不含|除了/.test(intent(text).text)) warnings.push('排除条件尚未自动应用，请核对筛选；当前结果不保证满足排除要求。');
  if (/最佳|最优|哪个更好|哪种更好|推荐.*参数|应该.*(?:剂量|波长)/.test(text)) warnings.push('检索可列出研究用过的参数；研究条件不同，不能据此自动判定最佳方案。');
  if (/显著|疗效|改善|提升|有效|机制|结果/.test(text)) warnings.push('结果见各研究卡，请结合对象、剂量和对照阅读。');
  return warnings;
}
