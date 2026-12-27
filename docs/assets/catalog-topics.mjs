// Classify public titles locally. Match acronyms as complete tokens, including next to Han text.
export const subjectNames = {
  "01": ["脑网络与连接组学", "Brain networks and connectomics"],
  "01.01": ["个体化脑网络与脑图谱", "Individual networks and atlases"],
  "01.02": ["功能梯度", "Functional gradients"],
  "01.03": ["结构-功能耦合", "Structure–function coupling"],
  "01.04": ["脑网络基础", "Network fundamentals"],
  "01.05": ["脑网络分析方法", "Network analysis"],
  "01.06": ["脑网络与连接组学专题", "Brain networks and connectomics"],
  "01.07": ["网络控制与认知控制机制", "Network control and cognition"],
  "01.08": ["默认模式网络（DMN）", "Default mode network (DMN)"],
  "01.09": ["有效连接与因果分析", "Effective connectivity and causality"],
  "01.10": ["白质连接与个体化网络（Cui Lab）", "White matter and individual networks (Cui Lab)"],
  "02": ["神经调控与脑刺激", "Neuromodulation and brain stimulation"],
  "02.01": ["调控靶点、闭环与个体化", "Targets and personalized stimulation"],
  "02.02": ["经颅磁刺激（TMS/TBS）", "Magnetic stimulation (TMS/TBS)"],
  "02.03": ["经颅电刺激（tDCS/tACS）", "Electrical stimulation (tDCS/tACS)"],
  "02.04": ["经颅光生物调节（tPBM）", "Transcranial photobiomodulation (tPBM)"],
  "02.05": ["超声、DBS与其他调控", "Ultrasound, DBS and other techniques"],
  "02.06": ["参数、剂量、安全与机制", "Parameters, dose, safety and mechanisms"],
  "02.07": ["神经调控与脑网络/成像", "Neuromodulation and imaging"],
  "02.08": ["临床疗效与康复", "Clinical outcomes and rehabilitation"],
  "02.09": ["光刺激热效应与热安全", "Thermal effects and safety"],
  "03": ["脑电、脑振荡与源定位", "EEG, oscillations and source imaging"],
  "03.01": ["EEG/MEG 数据与预处理", "EEG/MEG preprocessing"],
  "03.02": ["源定位与电生理连接", "Source imaging and connectivity"],
  "03.03": ["神经振荡与频谱", "Neural oscillations and spectra"],
  "03.04": ["非周期活动与兴奋/抑制平衡", "Aperiodic activity and excitation–inhibition balance"],
  "03.05": ["微状态、ERP与神经标志物", "Microstates, ERPs and biomarkers"],
  "04": ["认知、记忆与执行功能", "Cognition, memory and executive function"],
  "04.01": ["记忆、学习与海马", "Memory, learning and hippocampus"],
  "04.02": ["执行功能、注意与认知控制", "Attention and cognitive control"],
  "04.03": ["情绪、奖赏与社会认知", "Emotion, reward and social cognition"],
  "04.04": ["语言、语义与阅读", "Language, semantics and reading"],
  "04.05": ["认知的网络与脑刺激机制", "Networks, stimulation and cognition"],
  "05": ["临床神经精神疾病与康复", "Clinical neuroscience and rehabilitation"],
  "05.01": ["抑郁、焦虑与双相障碍", "Depression, anxiety and bipolar disorder"],
  "05.02": ["精神分裂症、孤独症与 ADHD", "Schizophrenia, autism and ADHD"],
  "05.03": ["阿尔茨海默病、帕金森病与认知障碍", "Alzheimer’s, Parkinson’s and cognitive impairment"],
  "05.04": ["卒中、脑损伤与神经康复", "Stroke, brain injury and rehabilitation"],
  "05.05": ["癫痫、疼痛与其他神经疾病", "Epilepsy, pain and other disorders"],
  "06": ["脑影像、计算与方法", "Neuroimaging and methods"],
  "06.01": ["MRI采集、预处理与质量控制", "MRI acquisition and preprocessing"],
  "06.02": ["静息态指标（ALFF/ReHo等）", "Resting-state measures"],
  "06.03": ["机器学习、深度学习与神经解码", "Machine learning and neural decoding"],
  "06.04": ["预测、规范模型与个体差异", "Prediction, normative models and individual variation"],
  "06.05": ["统计、复现性与开放方法", "Statistics and reproducibility"],
  "06.06": ["光学脑成像与头部光传输", "Optical neuroimaging and light transport in the head"],
  "07": ["生命历程、脑状态与转化研究", "Lifespan, brain states and translation"],
  "07.01": ["儿童、青少年与脑发育", "Brain development"],
  "07.02": ["衰老与全生命周期", "Aging and lifespan"],
  "07.03": ["睡眠与昼夜节律", "Sleep and circadian rhythms"],
  "07.04": ["意识、麻醉与静息脑状态", "Consciousness, anesthesia and resting states"],
  "07.05": ["脑淋巴、CSF与代谢清除", "Glymphatics, CSF and clearance"],
  "07.06": ["动物模型与跨物种转化", "Animal models and translation"]
};

const rules = {
  '01.01': /precision functional mapping|precision mapping|parcellation|individualized (?:functional )?networks?|brain atlas|个体化脑网络|脑图谱/,
  '01.02': /(?:connectivity|cortical|functional|connectome) gradients?|功能梯度/,
  '01.03': /structure function coupling|structural functional coupling|结构功能耦合/,
  '01.04': /(?:functional|brain|cortical|structural|resting state) connectivity|(?:functional|cortical|brain|resting state) networks?|connectomes?|connectomics|功能连接|脑网络|认知网络|连接组学/,
  '01.05': /tractography|graph theor\w*|graph metrics|network topology|network hubs|connectome based predictive modeling|network mapping|network segregation|community detection|网络拓扑|图论/,
  '01.07': /network control|brain controllability|cognitive control|认知控制|网络控制/,
  '01.08': /default mode|dmn|默认模式/,
  '01.09': /granger causality|effective connectivity|dynamic causal model\w*|有效连接/,
  '02.02': /(?:transcranial |repetitive )+magnetic stimul\w*|[ri]?tms|[ic]tbs|theta burst stimulation|stanford neuromodulation therapy|经颅磁刺激|斯坦福脑刺激/,
  '02.03': /transcranial (?:electrical|electric|alternating|direct|random noise)|t(?:dcs|acs|rns|tis)|temporal interference stimulation|经颅电刺激|时域干涉刺激/,
  '02.04': /tpbm|transcranial (?:near infrared(?! spectroscopy)|infrared|laser|light|photobiomodulation)|经颅(?:近红外|光刺激|光生物)/,
  '02.05': /deep brain stimulation|dbs|tfus|transcranial (?:focused )?ultrasound|vagus nerve stimulation|optogenetic\w*|迷走神经刺激|脑深部刺激|经颅超声|光遗传/,
  '03.01': /eeg|meg|electroencephalogra\w*|magnetoencephalogra\w*|脑电|脑磁/,
  '03.02': /source localization|eeg source|电生理连接|脑电源定位/,
  '03.03': /(?:brain|neuronal|neural|theta|alpha|gamma|cortical|thalamocortical) (?:oscillations?|rhythms?|power)|cross frequency coupling|phase amplitude coupling|脑振荡|脑电功率|跨频耦合/,
  '03.04': /aperiodic|excitation inhibition balance|非周期活动/,
  '03.05': /event related potentials?|microstates?|erp|事件相关电位|微状态/,
  '04.01': /(?:episodic |working |spatial |verbal )?memory|hippocamp\w*|记忆|海马/,
  '04.02': /executive functions?|attention\w*|cognitive control|inhibitory control|执行功能|注意力/,
  '04.03': /emotions?|emotional|reward|social cognition|anhedonia|情绪|奖赏/,
  '04.04': /language processing|speech perception|dyslexia|reading skills|语义加工/,
  '05.01': /depressed|depressive|anxiety|bipolar|mood disorders?|抑郁|焦虑|双相障碍/,
  '05.02': /schizophren\w*|autism|autistic|adhd|attention deficit hyperactivity disorder|psychosis|自闭症|孤独症|精神分裂/,
  '05.03': /alzheimer\w*|parkinson\w*|dementia|cognitive impairment|阿尔茨海默|帕金森|认知障碍/,
  '05.04': /stroke|brain injur\w*|neurorehabilitation|脑卒中|脑损伤/,
  '05.05': /epilep\w*|seizures?|migraine|multiple sclerosis|tinnitus|neuropathic pain|癫痫|偏头痛/,
  '06.01': /(?:rs )?fmri|mri|dvars|gibbs ringing|bold signals?|brain image alignment|neuroimaging pipelines?|magnetic resonance imaging|diffusion tensor imaging|磁共振/,
  '06.02': /falff|alff|regional homogeneity|reho|低频振幅/,
  '06.03': /machine learning|deep learning|neural decoding|brain decoding|机器学习|深度学习/,
  '06.04': /individual differences|normative model\w*|个体差异/,
  '06.05': /reproducibility|replicability of|replicability|meta analysis|统计推断/,
  '07.01': /adolescen\w*|child\w*|infants?|pediatric|paediatric|neurodevelopment\w*|brain development|儿童|青少年|脑发育/,
  '07.02': /ageing|aging|lifespan|older adults|elderly|衰老|老年人/,
  '07.03': /sleep\w*|insomnia|circadian|睡眠|失眠/,
  '07.04': /consciousness|anaesthesia|anesthesia|wakefulness|意识障碍|麻醉/,
  '07.05': /glymphatic|cerebrospinal fluid|脑脊液|脑淋巴/,
  '07.06': /mouse|mice|rats?|macaques?|monkeys?|non human primates?|小鼠|猕猴/
};
const patterns = Object.entries(rules).map(([id,re])=>[id,new RegExp('(?:^|[^a-z0-9])(?:'+re.source+')(?![a-z0-9])')]);

export function inferTopics(title) {
  const s=String(title||'').normalize('NFKC').toLowerCase().replace(/[-‐‑‒–—/]+/g,' ').replace(/([a-z0-9])(?=\p{Script=Han})|(\p{Script=Han})(?=[a-z0-9])/gu,'$1$2 ').replace(/\s+/g,' ');
  const neural=/neuro|brain|neur[ao]|cogniti|cerebr|cortic|cortex|cranial|synap|脑|神经|\b(?:tpbm|eeg|fmri|tms|tdcs|tacs|alzheimer|parkinson)\b/.test(s);
  if(!neural && /dent(?:al|ist)|periodont|wound|skin|tumou?r|cancer|prostate|kidney|cardiac|orthodont|breast|retina|cornea|bone fracture|muscle recovery|sports|respiratory|economic|sensor networks|wireless/.test(s))return [];
  const ids=new Set(patterns.filter(([,re])=>re.test(s)).map(([id])=>id));
  if(!neural)for(const id of ['06.05','06.03','07.06','07.01','07.02','06.04','04.01'])ids.delete(id);
  if(/channel attention|attention mechanism|self attention|attention deficit hyperactivity disorder/.test(s))ids.delete('04.02');
  if(/(?:mi bci|brain computer interface)/.test(s)&&/classifier|classification|decoding|cnn/.test(s))ids.add('06.03');
  if(/\bdepression\b/.test(s)&&!/synaptic|long term depression|spreading depression|respiratory|economic/.test(s))ids.add('05.01');
  // Cellular and peripheral light studies do not imply a transcranial exposure.
  if(/photobiomodulation|low level (?:laser|light) therapy/.test(s) && /neuronal|neural|neuropath|neuromodulation|neurons|brain/.test(s))ids.add('02');
  if(/neuromodulation|brain stimulation|神经调控|脑刺激/.test(s)||[...ids].some(id=>id.startsWith('02.'))){
    ids.add('02');
    if(/closed loop|neuronavigat|personalized|individualized|stimulation targets?|精准|闭环|靶点|靶向/.test(s))ids.add('02.01');
    if(/dosimetry|dosing|\bdose|electric field|safety|motor threshold|剂量|阈值/.test(s))ids.add('02.06');
    if(ids.has('06.01')||ids.has('01.04')||/neuroimaging|脑成像/.test(s))ids.add('02.07');
    if(/rehabilitation|treatment resistant|clinical trial|clinical efficacy|疗效|治疗|康复/.test(s))ids.add('02.08');
    if(ids.has('02.04')&&/thermal|heating|temperature|热效应|温升/.test(s))ids.add('02.09');
    if(/cognition|cognitive|认知/.test(s))ids.add('04.05');
  }
  if(/stimulat|脑刺激/.test(s)&&/closed loop|闭环|双靶点|靶向/.test(s))ids.add('02.01');
  // Head optical measurements and photon transport are distinct from stimulation.
  const optics=/\b(?:fnirs|nirs|near infrared spectroscopy|diffuse optical tomography|optical properties|light propagation|photon transport|optical imaging)\b|近红外光谱|漫射光学成像|光传输|光学成像/;
  if(![...ids].some(id=>id.includes('.'))&&optics.test(s)&&/\b(?:brain|cerebral|cortex|cortical|skull|cranial|scalp|prefrontal|head model)\b|脑|颅骨|头部/.test(s))ids.add('06.06');
  if(/neuroimaging|white matter|gray matter|grey matter|optical properties of human heads|photon transport in (?:the |an )?(?:adult |human )?head/.test(s))ids.add('06');
  if(/(?:brain|cortical|intrinsic|functional) (?:network organization|dynamics|networks?|architecture)|functional connectome|脑功能网络/.test(s))ids.add('01.04');
  if(/cognitive|cognition|decision making/.test(s))ids.add('04');
  if(/psychopathology|psychiatric disorders/.test(s))ids.add('05');
  if(/visual stimulation|gamma (?:sensory )?stimulation|sensory entrainment/.test(s) && /gamma|40 hz/.test(s))ids.add('02');
  if(/phase locking value/.test(s)&&/eeg|meg|electrophysiolog/.test(s))ids.add('03.02');
  if(/^(?:correction|erratum|retraction|withdrawn)\b/.test(s))return [];
  return [...new Set([...ids].flatMap(id=>[id.slice(0,2),id]))].sort();
}

export function fillTopics(record) {
  const kept=record.topics;
  if(kept.some(k=>k.includes('.')))return kept;
  const extra=inferTopics(record.title).filter(id=>!kept.length||kept.includes(id.slice(0,2))||kept.every(k=>k==='cuilab'));
  return [...new Set([...kept,...extra])];
}
