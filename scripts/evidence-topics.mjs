// Add evidence-backed subjects at intake. Never infer a topic from a venue,
// a single dose, an unverified field, or discussion of an unrelated study.
function topicText(v){
  if(Array.isArray(v))return v.map(topicText).join(' ');
  return typeof v==='string'?v.normalize('NFKC').toLowerCase().replace(/<[^>]*>|&\w+;|[-_‐‑–—]/g,' ').replace(/\s+/g,' ').trim():'';
}
function topicFacts(groups){
  const out=[];
  for(const g of Array.isArray(groups)?groups:[]){
    if(!g||/待核|推测|未确认|inferred|pending/i.test(g?.basis))continue;
    for(const fact of Array.isArray(g?.facts)?g.facts:[]){
      if(!Array.isArray(fact))continue;
      const [key,value,where]=fact;
      if(!key||!value||!where||/待核|推断|估算|pending/i.test(where)||/未报告|待核|未提供|未使用|不适用|\b(?:none|unknown|pending|not reported|not used|n\/a)\b/i.test(value))continue;
      out.push(topicText([key,String(value)]));
    }
  }
  return out;
}
const subjectTests=[
  ['01.01',/precision functional mapping|individual(?:ized| specific) (?:brain |functional )?(?:parcellation|networks?|atlases)|个体化脑图谱/],
  ['01.02',/(?:functional|connectivity|connectome|cortical) gradients?|功能梯度/],
  ['01.03',/structur(?:e|al) (?:to )?function(?:al)? coupling|结构功能耦合/],
  ['01.05',/functional connectivity|connectome based predictive modeling|brain connectom|功能连接|脑连接组/],
  ['01.08',/default mode network|默认模式网络/],
  ['01.09',/dynamic causal model|effective connectivity|有效连接/],
  ['02.02',/\b(?:rtms|itbs|ctbs)\b|transcranial magnetic stimulation|经颅磁刺激/],
  ['02.03',/\b(?:tdcs|tacs|ttis|trns)\b|transcranial (?:direct current|alternating current|electric(?:al)?|temporal interference) stimulation|经颅电刺激/],
  ['02.04',/\b(?:tpbm|tpbmt|t p b m)\b|transcranial (?:laser |infrared |near infrared )?(?:photobiomodulation|light stimulation|laser stimulation)|经颅光刺激|经颅光生物调节/],
  ['02.05',/deep brain stimulation|transcranial (?:focused )?ultrasound (?:stimulation|neuromodulation)|\btfus\b|脑深部刺激/],
  ['03.01',/\b(?:eeg|meg)\b|electroencephalogra|magnetoencephalogra|脑电图|脑磁图/],
  ['03.02',/eeg source (?:localization|imaging)|electrophysiological connectivity|脑电源定位/],
  ['03.03',/(?:alpha|beta|gamma|theta|delta) (?:oscillations?|power|band)|neural oscillations|脑电频谱/],
  ['03.04',/aperiodic (?:activity|exponent|slope)|非周期活动/],
  ['03.05',/event related potentials?|eeg microstates|事件相关电位/],
  ['04.01',/episodic memory|memory consolidation|hippocampal memory|情景记忆/],
  ['04.02',/executive function|cognitive control|selective attention|执行功能/],
  ['04.03',/emotion regulation|reward processing|social cognition|情绪调节/],
  ['04.04',/language processing|semantic processing|语言加工/],
  ['05.01',/major depress|depressive disorder|bipolar disorder|anxiety disorder|抑郁症/],
  ['05.02',/schizophren|autism spectrum|\badhd\b|精神分裂症/],
  ['05.03',/alzheimer|parkinson.s disease|mild cognitive impairment|阿尔茨海默/],
  ['05.04',/ischemic stroke|post stroke|traumatic brain injury|脑卒中/],
  ['05.05',/epilepsy|epileptic seizures|neuropathic pain|癫痫/],
  ['06.01',/echo planar imaging|multiband fmri|fmri preprocessing|diffusion weighted imaging|磁共振预处理/],
  ['06.02',/\b(?:falff|alff|reho)\b|regional homogeneity|低频振幅/],
  ['06.03',/brain decoding|neural decoding|脑解码/],
  ['06.04',/brain age prediction|normative model(?:l)?ing|脑龄预测/],
  ['06.06',/\bfnirs\b|functional near infrared spectroscopy|diffuse optical tomography|功能近红外光谱/],
  ['07.01',/brain development|developing brain|neurodevelopment|脑发育/],
  ['07.02',/brain aging|brain ageing|lifespan changes in brain|脑老化/],
  ['07.03',/sleep deprivation|sleep stages?|sleep quality|circadian rhythm|polysomnography|睡眠分期/],
  ['07.04',/disorders of consciousness|loss of consciousness|意识障碍/],
  ['07.05',/glymphatic|cerebrospinal fluid flow|脑脊液流动/]
];
function evidenceTopics(p,meta={},titleCodes=[]){
  const kept=p.topics||[], title=topicText(p.title);
  if(!title||kept.some(k=>k.includes('.'))||/^(?:correction|erratum|retraction|withdrawn|corrigendum|retracted)\b/.test(title))return kept;
  const sources=[p,meta];
  const tags=sources.flatMap(x=>[x.keywords,x.keywordList?.keyword,x.mesh,x.abstractTags,
    x.meshHeadingList?.meshHeading?.filter?.(m=>m.majorTopic_YN==='Y').map(m=>m.descriptorName)]).flat(2).map(topicText);
  const sentences=sources.flatMap(x=>[x.abstractText,x.abstract]).filter(s=>typeof s==='string').flatMap(s=>s.slice(0,16000).split(/[.!?。！？;\n]/)).map(topicText)
    .filter(s=>/\b(?:methods?|results?|we|participants|patients|recorded|received|underwent|measured|collected|acquired|assessed|analy[sz]ed|randomi[sz]ed)\b|方法|结果|本研究|受试者|记录了/.test(s));
  const facts=topicFacts(p.studyGroups);
  const positive=s=>!/\b(?:without|no|not|excluded|excluding|absence of|previous studies|prior studies|unlike|rather than|history of)\b|排除|未采用|既往研究|未发现/.test(s);
  const key=tags.filter(positive), direct=[...facts,...sentences].filter(positive);
  const context=[title,...key,...direct].join(' ');
  const brain=/brain|cerebr|cort(?:ex|ical)|prefrontal|neuroimag|skull|scalp|脑|颅/.test(context);
  const added=new Set(titleCodes);
  const neural=brain||/connectome|neural|fmri|神经|功能连接|默认模式网络/.test(context);
  for(const [code,re] of subjectTests){
    if(code==='06.06'&&!brain)continue;
    if(code.startsWith('01.')&&!neural&&!/precision functional mapping|default mode network/.test(context))continue;
    if(code==='03.03'&&!neural&&!/eeg|magnetoencephalogra|脑电/.test(context))continue;
    const match=s=>re.test(s)&&(code!=='03.01'||!/^meg$/.test(s)||brain);
    if(key.some(match)||direct.some(s=>match(s)&&(!code.startsWith('05.')||/patients|participants|diagnos|患者/.test(s)))||
       (positive(title)&&match(title)))added.add(code);
  }
  if(facts.some(s=>/脑电|eeg/.test(s))&&facts.some(s=>/电极|导联|采样率|sampling rate/.test(s)))added.add('03.01');
  for(const group of Array.isArray(p.studyGroups)?p.studyGroups:[]){
    const local=topicFacts([group]).filter(positive);
    if(local.some(s=>/prefrontal|cortical|scalp|前额叶|皮层|经颅/.test(s))&&
       local.some(s=>/经颅光刺激|photobiomodulation|经颅激光/.test(s))&&local.some(s=>/wavelength|波长/.test(s)))added.add('02.04');
  }
  const allowed=[...added].filter(k=>!kept.some(id=>/^\d\d$/.test(id))||kept.includes(k.slice(0,2)));
  return [...new Set([...kept,...allowed.flatMap(k=>[k.slice(0,2),k]).sort()])];
}

// A query contains only well-formed public identifiers. Never send notes,
// local titles, credentials, or parameter values. Reject ambiguous joins.
function topicIdentity(p,m){
  const normTitle=t=>topicText(t).replace(/[^\p{L}\p{N}]/gu,'');
  const doi=x=>String(x.doi||'').trim().toLowerCase();
  if(m.isRetracted==='Y'||!normTitle(p.title)||normTitle(p.title)!==normTitle(m.title))return false;
  if(p.pmid&&m.pmid&&String(p.pmid)!==String(m.pmid))return false;
  if(doi(p)&&doi(m))return doi(p)===doi(m);
  return !!p.pmid&&String(p.pmid)===String(m.pmid);
}
async function topicLookup(rows,network=fetch){
  const found=new Map(), queries=new Map();
  for(const p of rows){
    const doi=String(p.doi||'').toLowerCase();
    const q=/^10\.\d{4,9}\/[-a-z0-9._;()/:+]{1,120}$/.test(doi)?'DOI:"'+doi+'"':
      /^[1-9]\d{0,8}$/.test(p.pmid)?'(SRC:MED AND EXT_ID:'+p.pmid+')':'';
    if(q)queries.set(p,q);
  }
  const entries=[...queries];
  for(let i=0;i<entries.length;i+=12){
    const batch=entries.slice(i,i+12);
    const params=new URLSearchParams({query:batch.map(([,q])=>q).join(' OR '),format:'json',resultType:'core',pageSize:'60'});
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),5500);
    try{
      const response=await network('https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+params,{signal:controller.signal,redirect:'error'});
      if(!response.ok)continue;
      const matches=(await response.json()).resultList.result;
      for(const [p] of batch){
        const hit=matches.filter(v=>topicIdentity(p,v));
        if(hit.length===1)found.set(p,hit[0]);
      }
    }catch{/* Local evidence remains available on a timeout. */}
    finally{clearTimeout(timer)}
  }
  return found;
}
export {evidenceTopics,topicLookup,topicIdentity};
