import {observationsFor,observations} from './parameter-reading.mjs?v=3';
// Reviewed bindings to stable card IDs and source keys, never to a paper's rank.
// An empty result list means that only the measure was indexed for this task.
export const categories=new Map();
export const tasks=[];
function route(category,id,zh,en,query,links){
 const refs={},outcomes={};
 for(const [card,measure,...results] of links){
   refs[card]=measure;outcomes[card]=results;
 }
 tasks.push({category,id,label:[zh,en],query,refs,outcomes});
}

categories.set("human",["人体实验任务","Human tasks"]);
route("human","nback","工作记忆 · n-back","Working memory · n-back","n-back",[
  ["barrett-2025-bipolar-practice", "nback", "nback"],
  ["qu-2022","r","r","r2","analysis"],
  ["li-2024-executive-safety","r","r"],
  ["salehpour-2026-adhd","t","r"],
  ["hu-2023-nback","r2","r2","r"],
  ["zhao-2022-scd-sleep","task_nback","task_nback"],
]);
route("human","visual","视觉工作记忆","Visual working memory","visual working memory",[
  ["yang-2024-sentence-memory", "visual", "visual"],
  ["zhao-2022","r","r","r2"],
  ["lundie-2025-two-sessions-course","r","r"],
]);
route("human","span","工作记忆跨度","Working memory span","working memory",[
  ["lee-2025-tbi-crossover","r","r"],
]);
route("human","pvt","持续警觉 · PVT","Vigilance · PVT","psychomotor vigilance",[
  ["holmes-2019","r","r"],
  ["barrett-2013","r","r"],
  ["chaudhari-2023-pvt-repeated","r","r"],
]);
route("human","cpt","持续表现 · CPT","Continuous performance · CPT","continuous performance",[
  ["salehpour-2026-adhd","task_cpt","task_cpt"],
]);
route("human","sustained","持续注意","Sustained attention","sustained attention",[
  ["odonnell-2021-bipolar-course","r","r"],
]);
route("human","dms","延迟样本匹配 · DMS","Delayed matching · DMS","delayed match",[
  ["holmes-2019","r","r"],
  ["barrett-2013","r","r"],
  ["odonnell-2021-bipolar-course","task_dms","task_dms"],
]);
route("human","wcst","规则切换 · 卡片分类","Set shifting · Card sorting","card sorting",[
  ["blanco-2017-executive-wcst","result","r","result"],
]);
route("human","switch","任务切换","Task switching","task switching",[
  ["li-2024-executive-safety","r","r"],
  ["odonnell-2021-bipolar-course","task_switch","task_switch"],
]);
route("human","stroop","干扰抑制 · Stroop","Interference · Stroop","Stroop",[
  ["li-2024-executive-safety","r","r"],
  ["naeser-2011-tbi-cases","r","r"],
  ["naeser-2014-chronic-tbi-course","r","r"],
]);
route("human","gonogo","反应抑制 · Go/No-Go","Response inhibition · Go/No-Go","go/no-go",[
  ["papi-2022-mci-attention","t","r","a"],
]);
route("human","tmt","连线测验 · TMT","Trail Making Test · TMT","trail making",[
  ["barrett-2025-bipolar-practice", "tmt", "tmt"],
  ["chermann-2026-recovery","task_tmt","task_tmt"],
  ["odonnell-2021-bipolar-course","r","r"],
]);
route("human","flanker","侧抑制任务 · Flanker","Flanker task","flanker",[]);
route("human","attention","注意偏向训练","Attention bias training","attention bias",[
  ["disner-2016-attention-training","r","r"],
]);
route("human","recall","词表学习与回忆","List learning and recall","verbal learning",[
  ["naeser-2014-chronic-tbi-course","r","r"],
  ["lee-2025-tbi-crossover","f","f"],
]);
route("human","memory","记忆与延迟回忆","Memory and delayed recall","memory",[
  ["nizamutdinov-2021","memory-t2","memory-t2"],
  ["naeser-2011-tbi-cases","s","s"],
  ["lee-2025-tbi-crossover","f","f"],
]);
route("human","fluency","语言流畅性","Verbal fluency","verbal fluency",[
  ["odonnell-2021-bipolar-course","task_fluency","task_fluency"],
]);
route("human","faces","面孔与图案任务","Face and pattern tasks","face recognition",[
  ["kerppers-2020-945nm-course","task_faces","task_faces"],
]);
route("human","fear","恐惧情境下的行为接近","Behavioral approach to fear","fear",[
  ["zaizar-2023-fear","r","r"],
]);
route("human","eyes","眼动追踪","Eye tracking","eye tracking",[
  ["trofimov-2025-eye-tracking","r","r"],
]);
route("human","rt","反应时测试","Reaction time test","reaction time",[
  ["johnson-2024-rhae-neuromuscular","r","r"],
]);
route("human","tapping","运动表现 · 手指敲击","Motor performance · Finger tapping","finger tapping",[
  ["fekri-2019","task","r"],
  ["bibb-2025","task","r"],
]);
route("human","opposition","手指对指","Finger opposition","finger opposition",[
  ["ma-2026","r2","r2"],
]);
route("human","grip","握力测试","Grip strength","grip strength",[
  ["johnson-2024-rhae-neuromuscular","task_grip","task_grip"],
  ["kerppers-2020-945nm-course","task_grip","task_grip"],
]);
route("human","peg","插板测试","Pegboard test","pegboard",[
  ["johnson-2024-rhae-neuromuscular","task_peg","task_peg"],
]);
route("human","blocks","手部灵巧度 · 移动物块","Manual dexterity · Block transfer","box and block",[
  ["paolillo-2023-stroke-course","r","r"],
]);
route("human","boccia","移球与触碰测试","Ball transfer and reaching","boccia",[
  ["garcez-2025-boccia-fixed-order","r","r"],
]);
route("human","balance","平衡与姿势稳定","Balance and postural stability","balance",[
  ["chermann-2026-recovery","task_balance","task_balance"],
  ["johnson-2024-rhae-neuromuscular","task_balance","task_balance"],
  ["battesha-2025-parkinson-multisite-course","r","r"],
]);
route("human","tug","计时起立行走 · TUG","Timed Up and Go · TUG","timed up and go",[
  ["saltmarche-2025-parkinson-exercise","r","r","g"],
]);
route("human","walk","步速与步行耐力","Walking speed and endurance","walking",[
  ["saltmarche-2025-parkinson-exercise","task_walk","task_walk"],
  ["santos-2019-parkinson-walking","r","r"],
  ["pinto-2023-spasticity-rehab-course","vr","vr"],
]);
route("human","squat","下蹲与肌电","Squat and electromyography","squat",[
  ["pinto-2023-spasticity-rehab-course","r","r"],
]);
route("human","convergence","集合近点测试","Near point of convergence","convergence",[
  ["chermann-2026-recovery","o","o"],
]);
route("human","impact","脑震荡认知测验 · ImPACT","Concussion testing · ImPACT","concussion",[
  ["taylor-2024-concussion","result","result"],
]);

categories.set("animal",["动物行为任务","Animal behavior"]);
route("animal","water","水迷宫","Water maze","water maze",[
  ["li-2023-amyloid-cervical", "behavior", "behavior"],
  ["lin-2025-drainage-ages", "water", "water"],
  ["arias-2026-theta-gamma-rats","l","l"],
  ["xuan-2016-repeated-tbi","task_water","task_water"],
  ["liu-2026-neonatal-hypoxia","f6","f6"],
  ["cao-2025-head-abdomen","r","r"],
  ["ma-2025-bbb","b","b"],
  ["cao-2026-target-dose","b","b"],
  ["gutierrez-menendez-2021-reversal","f","f"],
  ["rodriguez-fernandez-2026-aging-reversal","f","f","s"],
  ["jara-2026-samp8-spatial-memory","f","f","s"],
  ["khuman-2012-tbi-microglia","water","water"],
]);
route("animal","reversal","空间反转学习","Spatial reversal learning","reversal learning",[
  ["gutierrez-menendez-2021-reversal","f","f"],
  ["rodriguez-fernandez-2026-aging-reversal","f","f","s"],
]);
route("animal","barnes","Barnes 迷宫","Barnes maze","Barnes maze",[
  ["meynaghizadeh-2019-stress-mb","task_barnes","task_barnes"],
  ["salehpour-2018-sleep-deprivation","bm","bm"],
  ["athari-2026-dose-synaptic-memory","r","r"],
  ["cardoso-2021-aging-learning-course","r","r"],
  ["salehpour-2017-aging-laser","b","b"],
  ["zhang-2022-pnd-course","r","r"],
  ["salehpour-2018-jove-course","r","r"],
  ["chen-2024-rchi-course","r","r"],
]);
route("animal","ymaze","Y 迷宫","Y maze","Y maze",[
  ["chen-2025-tbi-led","f1","f1"],
  ["blivet-2018-head-or-abdomen","f","f"],
]);
route("animal","tmaze","T 迷宫","T maze","T maze",[
  ["athari-2026-dose-synaptic-memory","r","r"],
]);
route("animal","object","物体识别","Object recognition","object recognition",[
  ["zinchenko-2019-amyloid-drainage", "obj", "obj"],
  ["li-2023-amyloid-cervical", "behavior", "behavior"],
  ["meynaghizadeh-2019-stress-mb","task_object","task_object"],
  ["stevens-2024-transmitted-dose","r","r"],
  ["ma-2025-bbb","task_object","task_object"],
]);
route("animal","www","情景样记忆 · What–Where–Which","What–Where–Which","episodic memory",[
  ["salehpour-2018-sleep-deprivation","m","m"],
  ["salehpour-2017-aging-laser","task_www","task_www"],
]);
route("animal","open","旷场活动","Open field","open field",[
  ["mohammed-2023-open-field","result","result"],
  ["moro-2013-mptp-strains","b","b"],
  ["athari-2026-dose-synaptic-memory","task_open","task_open"],
  ["cardoso-2021-aging-learning-course","task_open","task_open"],
  ["liu-2026-neonatal-hypoxia","f6","f6"],
  ["chen-2024-rchi-course","r","r"],
]);
route("animal","plus","高架十字迷宫与开放臂","Plus maze and open arms","elevated plus maze",[
  ["meynaghizadeh-2019-stress-mb","task_plus","task_plus"],
  ["mazaheri-2026-stress-melatonin","r","r","e"],
  ["cardoso-2021-aging-learning-course","task_plus","task_plus"],
  ["li-2021-underwater","r","r"],
  ["chen-2024-rchi-course","r","r"],
  ["salehpour-2016-red-nir-stress-course","task_plus","task_plus"],
]);
route("animal","swim","强迫游泳","Forced swim","forced swim",[
  ["li-2021-underwater","task_swim","task_swim"],
  ["salehpour-2016-red-nir-stress-course","r","r"],
]);
route("animal","lightdark","明暗箱","Light–dark box","light dark box",[
  ["kazmi-2026-migraine","r","r"],
]);
route("animal","condition","恐惧条件化与消退","Fear conditioning and extinction","fear conditioning",[
  ["li-2021-stress-memory-atp","b","b"],
  ["rojas-2012-extinction-course","r","r"],
]);
route("animal","learn","条件学习与训练达标","Conditioned learning","learning",[
  ["semyachkina-2023-sleep-drainage","l","l","c"],
  ["sleep-aging-2025","f4","f4"],
]);
route("animal","avoid","跳台抑制性回避","Step-down inhibitory avoidance","inhibitory avoidance",[
  ["cardoso-2021-aging-learning-course","task_avoid","task_avoid"],
]);
route("animal","beam","走梁","Beam walking","beam walk",[
  ["stevens-2024-transmitted-dose","f2","f2"],
]);
route("animal","rod","转棒","Rotarod","rotarod",[
  ["chen-2025-tbi-led","task_rod","task_rod"],
]);
route("animal","paw","前肢使用与贴纸移除","Forelimb use and adhesive removal","forelimb",[
  ["oron-2006-stroke-function","task_paw","task_paw"],
  ["argibay-2019-stroke-led-recovery","b","b"],
]);
route("animal","pole","竖杆测试","Pole test","pole test",[
  ["gordon-2023-head-abdomen-leg","b","b"],
]);
route("animal","hold","抓握时间","Grip duration","grip",[
  ["liu-2026-neonatal-hypoxia","f6","f6"],
]);
route("animal","pain","机械痛阈 · von Frey","Mechanical threshold · von Frey","von Frey",[
  ["pires-de-sousa-2016-mechanical-threshold","result","result"],
]);
route("animal","formalin","福尔马林痛行为","Formalin pain behavior","formalin",[
  ["wang-2026-formalin-pain","group","group"],
]);

categories.set("clinical",["临床评估与量表","Clinical assessments"]);
route("clinical","cognitive","总体认知与神经心理测评","Global cognition and neuropsychology","cognitive",[
  ["saltmarche-2017","r","r"],
  ["chao-2020","r","r"],
  ["nizamutdinov-2021","r","r"],
  ["chao-2019-dementia-dmn","v","v"],
  ["papi-2022-mci-attention","t","c"],
  ["chun-2026-early-response","task_cognitive","task_cognitive"],
  ["hassan-2026-chronic-stroke","task_cognitive","task_cognitive"],
  ["blivet-2022-head-abdomen","r","r"],
  ["berman-2017-dementia-helmet","a","a"],
  ["salehpour-2019-multimodal-course","r","r"],
  ["horner-2020-combined-course","r","r"],
  ["taylor-2024-concussion","result","result"],
]);
route("clinical","sleep","睡眠与困倦评估","Sleep and sleepiness","sleep",[
  ["saltmarche-2017","sleep","sleep"],
  ["jung-2026","sleep","sleep","latency"],
  ["mehdizadeh-2025","t2","t2"],
  ["lee-2025-tbi-crossover","s","s"],
  ["zhao-2022-scd-sleep","r","r"],
  ["zhang-2025-acute-sleepiness","r","r"],
  ["hao-2024-mdd-course","r","r"],
  ["lai-2025-nursing-home-light-course","r","r"],
]);
route("clinical","mood","抑郁与焦虑量表","Depression and anxiety scales","depression",[
  ["cassano-2015","r","r"],
  ["schiffer-2009","r","r"],
  ["coelho-2025","task_mood","task_mood"],
  ["cassano-2018-elated2","r","r"],
  ["disner-2016-attention-training","r","r"],
  ["barrett-2025-icbt-add-on","r","r"],
  ["hao-2024-mdd-course","r","r"],
  ["flora-2024-opioid-course","task_mood","task_mood"],
  ["kerppers-2020-945nm-course","r","r"],
  ["wang-2023-gad-820-course","r","r"],
  ["lai-2025-nursing-home-light-course","task_mood","task_mood"],
]);
route("clinical","crave","物质渴求","Substance craving","craving",[
  ["kwon-2026-craving","r","r"],
  ["flora-2024-opioid-course","r","r"],
]);
route("clinical","stroke","卒中功能评估","Stroke outcomes","stroke",[
  ["hacke-2014-nest3","r","r"],
  ["hassan-2026-chronic-stroke","r","r"],
]);
route("clinical","concussion","脑损伤症状评估","Brain injury symptoms","traumatic brain injury",[
  ["longo-2020","r","r"],
  ["chermann-2026-recovery","s","s"],
  ["chan-2024-tbi-rsfc","s","s"],
  ["taylor-2024-concussion","result","result"],
]);
route("clinical","motor","帕金森病运动评估","Parkinson’s motor assessments","Parkinson",[
  ["mcgee-2023-parkinson-motor","result","result"],
  ["herkes-2023-parkinson-helmet","r","r"],
  ["saltmarche-2025-parkinson-exercise","r","r"],
  ["santos-2019-parkinson-walking","task_motor","task_motor"],
  ["battesha-2025-parkinson-multisite-course","r","r"],
]);
route("clinical","asd","孤独症行为评估","Autism assessments","autism",[
  ["leisman-2018-autism","r","r"],
  ["fradkin-2024-asd","r","r"],
  ["fradkin-2025-asd","t","r","t"],
]);
route("clinical","safety","不良事件与盲法","Adverse events and blinding","adverse events",[
  ["chermann-2026-recovery","r","r"],
  ["herkes-2023-parkinson-helmet","s","s"],
  ["cassano-2018-elated2","b","b"],
]);

categories.set("humanlab",["人体生理与影像测量","Human physiology and imaging"]);
route("humanlab","eeg","脑电节律与微状态","EEG rhythms and microstates","EEG",[
  ["zomorrodi-2019","r","r"],
  ["wang-2021-eeg-heat","r","r"],
  ["shahdadian-2022","r","r"],
  ["mehdizadeh-2025","t2","t2"],
  ["he-2026-pulse-eeg-microstates","r","r"],
  ["guimaraes-2026-supraorbital-fixed-order","r","r"],
  ["wang-2019-eeg-rhythms","r","r"],
  ["chaudhari-2023-pvt-repeated","e","e"],
  ["li-2026-resting-dose-drift","r","r","e","s"],
  ["berman-2017-dementia-helmet","task_eeg","task_eeg"],
  ["fradkin-2024-asd","a","a"],
  ["fradkin-2025-asd","e","e"],
  ["zhang-2025-acute-sleepiness","task_eeg","task_eeg"],
]);
route("humanlab","eegnetwork","脑电与脑磁连接","EEG and MEG connectivity","connectivity",[
  ["zomorrodi-2019","r2","r2"],
  ["shahdadian-2022","r2","r2"],
  ["bastola-2026","r","r"],
  ["he-2026-pulse-eeg-microstates","task_eegnetwork","task_eegnetwork"],
  ["shahdadian-2024-physiology-direction","r","r"],
]);
route("humanlab","bold","功能磁共振与脑灌注","Functional MRI and perfusion","fMRI",[
  ["dmochowski-2020","r","r"],
  ["chao-2020","r2","r2"],
  ["van-lankveld-2026","r","r","r2"],
  ["bibb-2025","task","r","r2"],
  ["iosifescu-2026-bold-power","r","r"],
  ["chao-2019-dementia-dmn","r","r"],
  ["motsenyat-2025-pulse-csf","r","r"],
  ["chan-2024-tbi-rsfc","r","r","r2"],
]);
route("humanlab","diffusion","扩散 MRI","Diffusion MRI","diffusion",[
  ["longo-2020","r2","r2"],
  ["bibb-2025","task_diffusion","task_diffusion"],
]);
route("humanlab","nir","脑血氧与代谢光谱","Optical hemodynamics and metabolism","NIRS",[
  ["saucedo-2021-age-cco","age","age","slope"],
  ["tian-2016","r","r"],
  ["wang-2017-heat","r","r"],
  ["holmes-2019","r2","r2"],
  ["pruitt-2020","r","r"],
  ["truong-2022","r","r","r2"],
  ["wang-2022-metabolism","r","r"],
  ["ma-2026","r2","r2"],
  ["schiffer-2009","n","n"],
  ["oconnor-2026","b","b"],
  ["salehpour-2026-adhd","h","s"],
  ["wang-2017-cco-hbo","r","r","c"],
  ["chun-2026-early-response","r","r"],
  ["lee-2025-tbi-crossover","r","r"],
  ["shahdadian-2024-physiology-direction","r","r"],
  ["hu-2023-nback","r","r"],
]);
route("humanlab","mrs","磁共振波谱","MR spectroscopy","spectroscopy",[
  ["coelho-2025","r","r"],
]);
route("humanlab","mep","运动诱发电位 · MEP","Motor evoked potentials","motor evoked potentials",[
  ["ma-2026","r","r"],
]);
route("humanlab","tmseeg","TMS 与 EEG 联合测量","TMS–EEG","TMS EEG",[
  ["hao-2024-mdd-course","task_tmseeg","task_tmseeg"],
  ["wang-2023-gad-820-course","task_tmseeg","task_tmseeg"],
]);
route("humanlab","thermal","人体测温与热对照","Human thermometry and heat controls","temperature",[
  ["wang-2017-heat","r","r"],
  ["wang-2021-eeg-heat","r","r"],
  ["dmochowski-2020","r2","r2"],
  ["van-lankveld-2026","task_thermal","task_thermal"],
  ["paolillo-2023-stroke-course","r","t","r"],
  ["lai-2025-nursing-home-light-course","task_thermal","task_thermal"],
]);
route("humanlab","gut","微生物组成","Microbiome composition","microbiome",[
  ["guimaraes-2026-head-abdomen-microbiome","f","f"],
]);

categories.set("lab",["动物生理与组织测量","Animal physiology and histology"]);
route("lab","nss","神经功能缺损评分","Neurological deficit scoring","neurological deficit",[
  ["ando-2011-pulse-tbi","r","r"],
  ["xuan-2016-repeated-tbi","r","r"],
  ["wu-2012-tbi-wavelengths","f2","f2","f3"],
  ["oron-2006-stroke-function","r","r"],
  ["wider-2023-cardiac-arrest","r","r"],
  ["lapchak-2004-stroke-window","r","r"],
]);
route("lab","seizure","发作行为与脑电放电","Seizures and discharges","seizure",[
  ["tsai-2020-acute-seizure","score","score","rate"],
  ["you-2024-epileptiform-discharges","eeg","eeg","behavior"],
  ["cardoso-2025-spontaneous-seizures","result","result"],
]);
route("lab","drain","脑脊液引流与屏障","Drainage and barrier function","drainage",[
  ["zinchenko-2019-amyloid-drainage", "drain", "drain"],
  ["li-2023-amyloid-cervical", "drain", "drain"],
  ["lin-2025-drainage-ages", "drain", "drain"],
  ["semyachkina-2023-sleep-drainage","r","r"],
  ["sleep-aging-2025","f3","f3"],
  ["ma-2025-bbb","r","r"],
  ["shirokov-2025-gbm-course","r","r"],
  ["blokina-2024-eeg-sleep-course","task_drain","task_drain"],
]);
route("lab","amyloid","淀粉样蛋白与斑块","Amyloid and plaques","amyloid",[
  ["sleep-aging-2025","f3","f3"],
  ["de-taboada-2011-amyloid-808","r","r"],
  ["zhang-2026-glia-amyloid","r","r"],
  ["purushothuman-2014-ad","r","r"],
  ["cao-2026-target-dose","r","r"],
  ["blokina-2024-eeg-sleep-course","r","r"],
]);
route("lab","glia","胶质细胞与炎症","Glial cells and inflammation","glia",[
  ["mazaheri-2026-stress-melatonin","g","g","i"],
  ["xuan-2016-repeated-tbi","g","g"],
  ["feng-2023-stroke-astrocyte","glia","glia"],
  ["stevens-2024-transmitted-dose","glial_f3","glial_f3","glial_f5"],
  ["zhang-2026-glia-amyloid","r","r"],
  ["yang-2018-stroke-glia","f","f","i"],
  ["tsai-2022-seizure-glia","f","f"],
  ["khuman-2012-tbi-microglia","iba","iba"],
  ["liu-2023-diabetic-microglial-response","react","shape","react"],
]);
route("lab","tissue","组织损伤与神经元标记","Tissue injury and neuronal markers","histology",[
  ["moro-2013-mptp-strains","r","r"],
  ["feng-2023-stroke-astrocyte","r","r"],
  ["chen-2025-tbi-led","f2","f2"],
  ["johnstone-2014-head-body","r","r"],
  ["oron-2006-stroke-function","r1","r1"],
  ["wider-2023-cardiac-arrest","r","r"],
  ["argibay-2019-stroke-led-recovery","r","r"],
  ["gordon-2023-head-abdomen-leg","f","f"],
  ["chen-2013-rabbit-thermal-course","task_tissue","task_tissue"],
  ["mccarthy-2010-parietal-course","r","r"],
  ["ilic-2006-rat-safety-course","r","r"],
]);
route("lab","metabolism","代谢、激素与信号通路","Metabolism and signaling","metabolism",[
  ["cardoso-2022-age-cco","globalmean","globalmean","mt","interaction"],
  ["jung-2026","mechanism","mechanism"],
  ["arias-2026-theta-gamma-rats","r","r"],
  ["meynaghizadeh-2019-stress-mb","h","h"],
  ["li-2021-stress-memory-atp","r","r"],
  ["salehpour-2018-sleep-deprivation","b","b"],
  ["li-2021-underwater","a","a"],
  ["salehpour-2017-aging-laser","r","r"],
  ["cardoso-2021-aged-signaling","r","r"],
  ["salehpour-2018-jove-course","r","r"],
  ["gutierrez-menendez-2021-reversal","c","c"],
]);
route("lab","synaptic","突触传递与单单位放电","Synaptic and single-unit recordings","LTP",[
  ["athari-2026-dose-synaptic-memory","e","e","a"],
]);
route("lab","perfusion","局部灌注与诱发信号","Perfusion and evoked signals","perfusion",[
  ["uozumi-2010-local-perfusion","r","r"],
  ["argibay-2019-stroke-led-recovery","r","r"],
]);
route("lab","heating","动物测温","Animal thermometry","temperature",[
  ["sleep-aging-2025","p","p"],
  ["oron-2006-stroke-function","p","p"],
  ["uozumi-2010-local-perfusion","t","t"],
  ["wider-2023-cardiac-arrest","temp","temp"],
  ["chen-2013-rabbit-thermal-course","r","r"],
  ["khuman-2012-tbi-microglia","heat","heat"],
  ["liu-2023-diabetic-microglial-response","heat","heat"],
  ["wang-2026-formalin-pain","thermal","thermal"],
]);

categories.set("physics",["离体、体模与计算研究","Ex vivo and modeling"]);
route("physics","transmission","组织透射与光衰减","Tissue transmission and attenuation","penetration",[
  ["jagdeo-2012","r","r","p"],
  ["enam-2026","r2","r2"],
  ["ando-2011-pulse-tbi","x","x"],
  ["tedford-2015-cadaver-attenuation","r","f","r"],
  ["sleep-aging-2025","p","p"],
  ["stevens-2024-transmitted-dose","f1","f1"],
  ["wider-2023-cardiac-arrest","temp","temp"],
  ["lapchak-2015-cross-species-skull","r","r"],
  ["castano-2024-cranial-dosimetry","r","r"],
  ["wang-2026-optical-detector-calibration","r","r"],
  ["wang-2026-formalin-pain","penetration","penetration"],
]);
route("physics","simulation","光分布与剂量模拟","Light transport and dose modeling","simulation",[
  ["yuan-2020","r","r","r2","e"],
  ["enam-2026","r","r"],
  ["oconnor-2026","s","s"],
  ["chang-2025-individual-fluence","e","r","e"],
  ["yang-2026-mouse-human-fluence","f","r","f","b"],
  ["zhang-2025-incidence-sites","r","r","f"],
  ["cao-2026-target-dose","d","d"],
]);
route("physics","heatmodel","温升模拟","Temperature modeling","thermal model",[
  ["liu-2026-photothermal-fem","r","r","t","v"],
]);

// Explicit human illumination sites in cards that lack a matching structured
// target. Keep these links at study level. Never copy them onto a study arm.
export const cardSites=new Map([
  ["tian-2016",[11]],
  ["dmochowski-2020",[11]],
  ["zhao-2022",[1,11]],
  ["truong-2022",[11]],
  ["barrett-2013",[11]],
  ["ma-2026",[2]],
  ["van-lankveld-2026",[11]],
  ["coelho-2025",[1,11]],
  ["bastola-2026",[11]],
  ["oconnor-2026",[1,11]],
  ["li-2024-executive-safety",[11]],
  ["salehpour-2026-adhd",[11]],
  ["iosifescu-2026-bold-power",[1,11]],
  ["papi-2022-mci-attention",[11]],
  ["motsenyat-2025-pulse-csf",[11]],
  ["he-2026-pulse-eeg-microstates",[11]],
  ["guimaraes-2026-supraorbital-fixed-order",[1,11]],
  ["barrett-2025-icbt-add-on",[11]],
  ["shahdadian-2024-physiology-direction",[1,11]],
  ["trofimov-2025-eye-tracking",[1,11,4,14]],
  ["zaizar-2023-fear",[1,11]],
  ["zhang-2025-acute-sleepiness",[11]],
]);
// Reading links have no authority to create arm records or locate a cortical target.
export const notes=[
 ['nback bold','yang-2025-nback-rest','3-back 与静息连接','3-back and resting connectivity'],
 ['nback','hempel-2004-practice','fMRI · 练习效应','fMRI · Practice effects'],
 ['stroop','kerns-2004-conflict-adjustment','fMRI · 冲突后的行为调整','fMRI · Post-conflict adjustments'],
 ['stroop memory cognitive nir fluency','lee-2024-baseline-fnirs-prediction','基线再认与 Stroop 测试','Baseline recognition and Stroop testing'],
 ['dms sustained','hwang-2016-exercise-dms','照光、运动与延迟匹配','Light, exercise and delayed matching'],
 ['gonogo','wheeler-2026-error-conflict','冲突监测与事件相关电位','Conflict monitoring and ERPs'],
 ['tapping eeg','iravani-2026-light-sma-sequence','辅助运动区与序列敲击','Supplementary motor area and sequential tapping'],
 ['bold','dole-2026-finger-bold-aging','手指按键与任务 BOLD','Button presses and task BOLD'],
 ['mood sleep','guu-2025-home-mdd-sleep','居家照射与抑郁、睡眠','Home treatment, depression and sleep'],
 ['mood','iosifescu-2022-elated3','抑郁试验中的再次随机化','Re-randomization in a depression trial'],
 ['mood','monteiro-2026-resistant-depression-open','难治性抑郁开放试验','Open-label study of treatment-resistant depression'],
 ['sleep eeg','jia-2026-home-sleep-eeg','睡眠脑电与波长、频率','Sleep EEG, wavelength and frequency'],
 ['span object ymaze synaptic','jiao-2026-aging-translational','人体 Corsi 空间广度与小鼠记忆实验','Human Corsi span and mouse memory tests'],
 ['cognitive','chun-2026-mci-confirmatory','轻度认知障碍试验','Trial in mild cognitive impairment'],
 ['bold','nawrocik-madrid-2026-light-asl','多次照射与脑灌注','Repeated exposure and perfusion'],
 ['motor','penuela-2026-parkinson-preliminary','帕金森病运动传感器评估','Motor sensors in Parkinson’s disease'],
 ['memory recall bold','rashidi-ranjbar-2026-mci-memory-dmn','延迟再认与默认网络','Delayed recognition and default network'],
 ['walk motor','santos-2025-parkinson-exercise','运动与光刺激的对照','Exercise and light intervention arms'],
 ['reversal amyloid','zhang-2026-810-reversal-learning','反转学习与斑块','Reversal learning and plaques'],
 ['tissue','kim-2026-arrest-light-hydrogen','心脏骤停模型的组织与运动指标','Tissue and motor outcomes after cardiac arrest'],
 ['pain formalin','wedlock-1996-cranial-laser','其他痛行为任务 · 热板与甩尾','Other pain assays · Hot plate and tail flick'],
 ['paw','shalaby-2025-olfactory-stroke-recovery','其他卒中任务 · 埋食寻找','Other stroke assays · Buried food finding'],
 ['metabolism','kazmi-2026-microgravity-mood','后肢卸载后的行为与生化检测','Behavior and biochemistry after hindlimb unloading']
];
export const readingLinks={
 nback:['2026-08-28-d74f208405970071','HD-tACS · N-back 与投掷双任务','HD-tACS · N-back and throwing'],
 visual:['2026-09-15-371c9f8e45075c73','经颅电刺激 · 视觉工作记忆（预印本）','Electrical stimulation · Visual working memory (preprint)'],
 tmt:['2026-08-28-ab080c1519cff378','超声 · 连线测验','Ultrasound · Trail Making Test'],
 sustained:['2026-10-27-c26a977208c426db','超声 · 丘脑与警觉','Ultrasound · Thalamus and vigilance']
};

export function taskFindings(study,task){
 if(!study)return [];
 if(!task)return study.results;
 // A single table can contain several outcomes. Only show the matching lines.
 const findings=(task.outcomes[study.id]||[]).flatMap(key=>study.results.filter(r=>r.source===key));
 const scoped={
  'barrett-2013':{pvt:/PVT/},
  'mehdizadeh-2025':{sleep:/PSQI/,eeg:/Fz/},
  'saltmarche-2025-parkinson-exercise':{tug:/TUG/},
  'sleep-aging-2025':{heating:/测温/,transmission:/透射/},
  'wider-2023-cardiac-arrest':{nss:/NDS/,tissue:/神经元/},
  'johnson-2024-rhae-neuromuscular':{rt:/反应时/},
  'taylor-2024-concussion':{impact:/多重比较/}
 }[study.id]?.[task.id];
 return scoped?findings.filter(r=>scoped.test(r.text)):findings;
}
export function taskSource(cards,task,paper){
 const card=cards.get(paper.card);
 const source=task?.refs[paper.card];
 if(!source||!card?.sources?.[source]?.url)return null;
 return card.sources[source];
}


// Some cards describe multiple cohorts or independent experiments. Do not
// transfer a task across cases, calibration runs, species or measurement arms.
// Some originally arm-only papers now have study cards. Keep their reviewed
// group restrictions and count each paper once in the task selector.
const promoted=new Map([
 ["28039085", "blanco-2017-category-learning"],
 ["39197357", "yang-2024-sentence-memory"],
 ["39950176", "barrett-2025-bipolar-practice"],
 ["31452991", "zinchenko-2019-amyloid-drainage"],
 ["38095816", "li-2023-amyloid-cervical"],
 ["41091090", "lin-2025-drainage-ages"],
 ['33636401','saucedo-2021-age-cco'],
 ['35368252','cardoso-2022-age-cco'],
 ['37109183','mcgee-2023-parkinson-motor'],
 ['37917308','mohammed-2023-open-field']
]);
export function taskPaperCount(task){
 const ids=new Set(Object.keys(task.refs));
 for(const [pmid,key] of observations)if(key===task.id)ids.add(promoted.get(pmid)??pmid);
 return ids.size;
}
function relevant(task,{group:g,paper:{card:id,id:pmid}}){
  if(task.id==='drain' && promoted.get(pmid)===id && id){
    if(pmid==='31452991')return false; // Healthy tracer cohort, no disease protocol.
    if(pmid==='38095816')return g==='course:lymph2023-32';
    if(pmid==='41091090')return false; // Single tracer session, separate from the course.
  }
  if(promoted.get(pmid)===id&&id)return observations.some(([p,k,groups])=>
    p===pmid&&k===task.id&&groups.includes(g));
  switch(id){
    case 'semyachkina-2023-sleep-drainage': return task.id!=='learn';
    case 'battesha-2025-parkinson-multisite-course': return !g.includes('followup');
    case 'blokina-2024-eeg-sleep-course': return task.id!=='drain';
    case 'chen-2013-rabbit-thermal-course': return task.id!=='tissue';
    case 'naeser-2011-tbi-cases': return !!g?.startsWith('course:naeser2011-p2-');
    case 'zhang-2025-acute-sleepiness': return task.id!=='eeg'||g==='PW';
    case 'saltmarche-2025-parkinson-exercise': return task.id!=='walk'||g.includes('stage1-');
    case 'meynaghizadeh-2019-stress-mb': return !['plus','object','barnes'].includes(task.id)||/^(?:course:.*-)?(?:pbm|sham)-ns$/.test(g);
    case 'lai-2025-nursing-home-light-course':
      return !g.includes('completion');
    case 'salehpour-2017-aging-laser':
      return task.id!=='www'||/^course:salehpour2017-(?:660-8|810-8|sham)$/.test(g);
    case 'ma-2025-bbb': return !/cell/i.test(g);
    case 'chen-2025-tbi-led': return !/BV2|Astro/i.test(g);
    case 'argibay-2019-stroke-led-recovery': return g!=='Cell';
    case 'blivet-2018-head-or-abdomen': return !/inflammation/.test(g);
    case 'gutierrez-menendez-2021-reversal': return g.endsWith('-task-light');
    case 'stevens-2024-transmitted-dose': return /skull-thermal/.test(g)===(task.id==='transmission');
    case 'gordon-2023-head-abdomen-leg': return task.id!=='pole'||g.includes('mouse');
    case 'wider-2023-cardiac-arrest': return g.includes('temperature')===['heating','transmission'].includes(task.id);
    case 'dmochowski-2020': return g===(task.id==='thermal'?'Thermo':'BOLD');
    case 'li-2021-stress-memory-atp': return g==='course:li2021-repeated-trauma';
    case 'sleep-aging-2025': return !['transmission','heating'].includes(task.id)&&!['Confocal','Imaging'].includes(g);
    case 'khuman-2012-tbi-microglia': return task.id==='water';
    case 'ando-2011-pulse-tbi': return task.id!=='transmission';
    case 'cao-2026-target-dose': return task.id!=='simulation';
    case 'wang-2017-heat': return task.id==='thermal'||!g.includes('thermal');
    default:return true;
  }
}

export function taskMatches(cards,task,rows){
 const extras=rows.filter(row=>observationsFor(row.paper,task,row.region).some(([, ,groups])=>
   row.summary ? !groups.length : groups.includes(row.group)));
 return [...matchCards(cards,task,rows),...extras];
}
function matchCards(cards,task,rows){
 const candidates=rows.filter(r=>taskSource(cards,task,r.paper));
 // Do not reassign a different participant's site to the case with a task.
 const participantRows=candidates.filter(r=>r.paper.card!=='naeser-2011-tbi-cases'||relevant(task,r));
 const course=new Set(participantRows.filter(r=>r.group?.startsWith('course:')).map(r=>r.paper));
 const seen=new Set(),matched=[];
 for(const r of participantRows){
   const g=r.group||'';
   if(r.summary||!relevant(task,r)||course.has(r.paper)&&!g.startsWith('course:'))continue;
   matched.push(r);seen.add(r.paper);
 }
 for(const r of participantRows){
   if(seen.has(r.paper))continue;
   seen.add(r.paper);
   matched.push({paper:r.paper,summary:true,entries:[],key:'summary/'+r.paper.card,kind:'summary'});
 }
 return matched;
}

route("human","sentence","复杂句加工","Complex sentence processing","sentence processing",[["yang-2024-sentence-memory", "sentence", "sentence"]]);
route("human","verbalwm","言语工作记忆","Verbal working memory","verbal working memory",[["yang-2024-sentence-memory", "verbalwm", "verbalwm"]]);
route("animal","suspension","悬吊测试","Suspension test","suspension test",[]);
route("animal","location","物体位置记忆","Object location memory","object location",[]);
route("human","category","分类学习","Category learning","category learning",[["blanco-2017-category-learning", "category", "category"]]);
route("human","math","数学能力 · KeyMath","Mathematics · KeyMath","KeyMath",[]);
route("human","naming","图片命名","Picture naming","picture naming",[]);
route("clinical","speech","言语与口腔运动","Speech and oral motor function","speech",[]);
route("clinical","sexual","性功能症状","Sexual symptoms","sexual function",[]);
route("lab","ecog","动物皮层电活动","Animal cortical electrophysiology","electrocorticography",[]);
route("lab","lfp","局部场电位","Local field potentials","local field potential",[]);
route("lab","barrier","血脑屏障通透性","Blood–brain barrier permeability","blood-brain barrier",[]);

// Title-only references stay separate from tPBM task evidence.
export const titlePatterns={
 nback:/\b(?:n|[123])[- ]?back\b/i,visual:/\bvisual working memory\b/i,
 stroop:/\bstroop\b/i,gonogo:/\bgo[ /-]no[- ]?go\b/i,switch:/\btask switching\b/i,
 tapping:/\bfinger tapping\b/i,pvt:/\bpsychomotor vigilance\b/i,
 tmt:/\btrail making\b/i,barnes:/\bbarnes maze\b/i,water:/\bwater maze\b/i,
 dms:/\bdelayed match/i
};
export function relatedTitles(task,catalog,cards){
 const pattern=titlePatterns[task.id];
 if(!pattern)return [];
 const key=r=>r.doi?.trim().toLowerCase()||r.id;
 const seen=new Set([...cards.values()].map(key));
 for(const [id,route] of observations)if(route===task.id){
   const record=catalog.find(r=>r.pmid===id);
   if(record)seen.add(key(record));
 }
 return catalog.filter(r=>{
   if(!pattern.test(r.title)||seen.has(key(r)))return false;
   seen.add(key(r));return true;
 });
}
export function regionGuides(code){
 const parts=[null,['prefrontal-cortex'],['precentral-gyrus','postcentral-gyrus'],['parietal-lobe'],
   ['temporal-lobe'],['occipital-lobe'],['cingulate-cortex'],['insula']];
 const side=code>10?'rh':'lh';
 return (parts[code%10]||[]).map(slug=>({
   slug, url:'https://inneranatomy.com/explore/brain/#/'+slug+'/'+side
 }));
}
