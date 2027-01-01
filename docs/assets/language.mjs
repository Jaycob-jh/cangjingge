import * as labelsModule from './parameter-labels.mjs';
const {translations,description,studyText,loadEnglish}=labelsModule;
// A prior cached version of parameter-labels only supports a single request.
const dictionary=labelsModule.dictionary??(primary=>primary());
// Chinese UI text | English UI text
const labels=new Map(`改良 MDS-UPDRS-III|Modified MDS-UPDRS-III
旷场跨格、中央停留、静止与直立|Open-field crossings, center time, immobility & rearing
怎样判断运动表现是否真正改善？|How can we tell whether motor performance truly improved?
分别检查动物行为和患者的组间差异。|Compare groups separately on animal behavior and patient motor scores.
帕金森病研究中，照光后脑内指标改善，能说明患者运动也改善了吗？|Do changes in brain markers after tPBM predict motor improvement in Parkinson’s disease?
区分诱发后的评分、发作间期放电和自发发作次数。|Distinguish provoked seizure scores, interictal discharges and spontaneous seizure counts.
区分照光后的机械痛阈和诱发疼痛后的行为评分。|Separate mechanical pain thresholds after irradiation from behavioral scores after pain induction.
按研究方向浏览领域动态|Browse field updates by topic
经颅电刺激与磁刺激|tES & TMS
白质功能|White-matter function
脑梯度与连接组学|Cortical gradients & connectomics
脑发育与个体差异|Brain development & individual differences
1. 找到论文|1. Find the paper
可保存一篇草稿到此浏览器，包括编辑、来源页码和 PDF 摘录；不保存 PDF 文件，不上传。共用电脑请下载 JSON 后删除已保存草稿。|This browser can store one draft with your edits, page references and PDF excerpts. The PDF is neither saved nor uploaded. On shared devices, download the draft and delete the saved copy.
题名、作者、年份或 DOI|Title, author, year or DOI
论文|Paper
选脑区或任务|Region or task
拖动旋转，点选脑区查研究|Drag to rotate · Select a region
按脑区查研究|Browse by region
按任务或脑区查研究|Search by task or region
赵晨光|Chenguang Zhao
李智林|Zhilin Li
贾海|Hai Jia
照光后更快找到平台，是记住了位置，还是换了搜索策略？|Faster platform finding after light exposure: spatial memory or a different search strategy?
表面肌电|Surface EMG
持续注意|Sustained attention
代谢|Metabolism
动物生存|Animal survival
动物行为|Animal behavior
耳温|Ear temperature
工作记忆|Working memory
海马 ATP|Hippocampal ATP
焦虑样行为|Anxiety-like behavior
渴求量表|Craving scale
空间行为|Spatial behavior
离体透射率|Ex vivo transmittance
淋巴示踪|Lymphatic tracing
脑内实测温度|Measured brain temperature
脑与垂体组织学|Brain and pituitary histology
脑组织可溶性 Aβ|Soluble Aβ in brain tissue
皮层表面实测温度|Measured cortical surface temperature
皮层组织学|Cortical histology
疲劳量表|Fatigue scale
强迫游泳|Forced swimming
情绪量表|Mood scale
认知量表|Cognitive scale
认知灵活性|Cognitive flexibility
手部灵巧度|Manual dexterity
双光子动态成像|Time-lapse two-photon imaging
水迷宫|Water maze
睡眠 EEG|Sleep EEG
探测试次|Probe trial
头皮测温|Scalp thermometry
围手术期|Perioperative period
细胞形态|Cell morphology
心率变异性|Heart rate variability
嗅觉|Olfaction
血液学|Hematology
游速|Swimming speed
运动量表|Motor scale
运动耐量|Exercise tolerance
肢内协调|Intralimb coordination
姿势稳定性|Postural stability
卒中康复|Stroke rehabilitation
组织测温|Tissue thermometry
组织光传输|Light propagation in tissue
Iba-1 免疫组化|Iba-1 immunohistochemistry
连续与脉冲|Continuous and pulsed light
快速检索 · Ctrl+K|Quick search · Ctrl+K
提及测温|Temperature mentioned
头皮实测温度|Scalp temperature measured
皮肤实测温度|Skin temperature measured
皮层实测温度|Cortex temperature measured
颅骨实测温度|Skull temperature measured
实际测温|Measured temperature
报告温升数值|Temperature change reported
组别、部位和时间明确|Group, location and time reported
温度匹配热对照|Temperature-matched control
排除动物|Exclude animals
非动物（已明确对象）|Known non-animal population
排除假刺激|Exclude sham
明确无假刺激|Confirmed no sham
平均完成次数|Mean completed sessions
完成者人数|Number of completers
发表年份|Publication year
测温|Temperature
实验阶段|Experiment stage
计划实验方案|Planned experiment
已实施实验|Completed experiment
波形|Waveform
未指定|Not specified
连续光 CW|Continuous wave (CW)
矩形脉冲|Rectangular pulses
正弦或其他波形|Sinusoidal or other waveform
峰值功率（仅矩形脉冲）|Peak (rect. pulses only)
导入备份|Import backup
导出工作台备份 (.json)|Export workspace (.json)
已合并，原有收藏和检索已保留|Merged without replacing saved items
导入失败，请检查格式或容量（60 篇、20 条检索）|Check file format and limits (60 papers, 20 searches)
保存失败，请检查容量|Could not save. Check storage limits.
已保存检索|Saved searches
已保存|Saved
实测温度|Measured temperature
细胞实测|Cell measurement
暂无已保存的检索|No saved searches yet
仅参数记录（全文卡待补）|Parameters only · full card pending
匹配依据|Match details
快速检索 · ⌘K|Quick search · ⌘K
前沿研究问题|Research frontiers
个体化靶点与脑网络导航|Personalized targets and brain network navigation
两个人都刺激 F3，覆盖的是同一个网络吗？|Does F3 stimulation reach the same network in two people?
tPBM、TMS 与 tES：跨模态选择与方法对比|Choosing between tPBM, TMS and tES
从主要终点出发，比较光、磁、电刺激与对照设计。|Compare methods and controls by primary outcome.
作用机制|Mechanisms
· 光照后先改变了什么？|· What changes first after illumination?
闭环调控|Closed-loop stimulation
· 什么时候触发刺激？|· When should stimulation be triggered?
临床证据|Clinical evidence
· 怎样区分生理变化与临床获益？|· How do physiological changes differ from clinical benefits?
· 围绕一个问题读一组论文和解读。|· Read a group of papers on one question.
按问题查参数|Parameters by question
· 查找对应实验组、参数和原文出处。|· Find study arms, parameters and sources.
光刺激参数、剂量与研究发展史|Optical parameters, dose and research history
光刺激专题|tPBM topics
相关研究方向|Related fields
设备与校准|Device and calibration
使用说明|How to use
请填入正数。平均功率已计入占空比，峰值模式需填写 0 到 100% 之间的占空比（不含 0）。|Use positive values. Peak power requires a duty cycle above zero and up to 100%. Average power already accounts for duty cycle.
复制组会笔记 (MD)|Copy meeting notes (MD)
复制组会笔记|Copy notes
读取失败，点击重试|Could not load. Retry
加载失败，点击重试|Could not load. Retry
复制段落|Copy paragraph
订阅 RSS|Subscribe via RSS
脉冲平均功率|Time-averaged pulsed power
脉冲频率（Hz）|Pulse frequency (Hz)
头皮靶区与定位|Scalp target and placement
温度监测|Temperature monitoring
假刺激与盲法|Sham and blinding
仪器、位置与时间|Device, site and timing
假刺激方法及盲法|Sham and blinding details
生成论文 Methods 段落|Draft a Methods paragraph
按单点入射量生成草稿。请用实际记录替换 TODO，并核对设备与校准信息。|Based on incident exposure at one site. Replace TODOs with recorded details and check device calibration.
接收稿全文及作者公开统计图|Accepted manuscript and public statistical maps
研究设计、全部结果与出处|Design, outcomes and sources

光源|Light source
混合人群|Mixed population
测量类别|Measurement type
假刺激方法|Sham procedure
对象类型|Study population
测温位置|Measurement site
原文结果|Reported outcomes
原文中有这些条件|Papers mentioning these conditions
以下条件在同一篇文献中有记录，尚未对应到同一实验组。方法与结果按原有原文位置列出。|Conditions occur in the same paper but may belong to different arms. Check the linked methods and results.
原文报告的结果|Reported outcomes
论文图表（按原文核对组别）：|Figures and tables (check group assignment)
能量 · J|Energy · J
次数|Sessions
方案说明|Protocol notes
照射间隔|Interval
照射模式|Exposure mode
时间|Time
测量|Measurement
经颅聚焦超声|Transcranial focused ultrasound
fMRI 脑网络|fMRI and brain networks
本次核对公开摘要|Public abstract checked
本次核对公开正文|Public full text checked
下方按日期列出单篇笔记。|Notes are listed by date.
收录各天推送的论文解读。想把几篇论文放在一起读，可| collects daily write-ups. For related papers,

在本页读取英文摘要|Load abstract
看主要结果|Key findings
遮光对照|Light-blocked control
皮温实测|Skin temperature measured
另组 MR 测温|MR thermometry in a separate group
低剂量对照|Low-dose control
部分条件 MR 测温|MR thermometry in selected conditions
设备发热|Device heating
温升模拟|Simulated temperature rise
关光对照|Light-off control
颅骨与脑表测温|Skull and brain surface temperature
离体测温|Ex vivo thermometry
头皮测温|Scalp thermometry
另剂量标定|Separate dose calibration
另组测温|Temperature measured in a separate group
左前额|Left prefrontal
右前额|Right prefrontal
左前额叶|Left prefrontal cortex
右前额叶|Right prefrontal cortex
次数标准差|SD of sessions completed
完成者人数|Completers
实际完成均值|Mean completed
持续周期|Course length
读取失败，请重试或前往 PubMed|Retry or visit PubMed
如 1064 nm 右额|Try 1064 nm
匹配的参数记录|Matching parameter records
疗程 / 次数|Course / sessions
测温|Temperature
实测|Measured
离体实测|Measured (ex vivo)
细胞实验实测|Measured (in vitro)
测温样本|Temperature sample
模拟温度|Simulated temperature
精准神经调控|Precision neuromodulation
经颅静磁刺激|Transcranial static magnetic stimulation
新生鼠缺氧缺血｜7天真刺激|Neonatal hypoxia–ischemia · 7 days of active stimulation
论文摘要（Abstract）|Abstract
展开完整摘要|Read full abstract
本站整理 · 据原文摘要|Editorial summary of the published abstract
首页|Home
文献库|Library
光刺激证据|Evidence search
论文笔记|Paper notes
每日推荐|Daily recommendations
领域动态|Field updates
公众号文献|WeChat articles
神经调控与光刺激|Neuromodulation and light stimulation
在其他栏目检索|Search other sections
用相同关键词查|Also search
搜索题名或主题|Search by title or topic
正在读取目录…|Loading articles…
按推送日期读论文|Browse by send date
筛选每日推荐|Filter daily recommendations
题名、作者、DOI 或研究问题|Title, author, DOI or research question
推荐日期|Date
本次解读链接|Link to this recommendation
按实际推送日期浏览（北京时间）。|Browse by the original recommendation date (Beijing time).
返回问题导读|Browse reading guides
经颅超声|Transcranial ultrasound
神经调控方法|Neuromodulation methods
论文链接|Paper links
关键词|Keywords
全部主题|All topics
加载更多|Show more
没有匹配的荐读，请调整筛选条件。|No recommendations match these filters.
浏览全部论文笔记|Browse all paper notes
按问题查光刺激证据|Browse light stimulation evidence by question
研究专题|Topics
团队与贡献|Community
团队成员|Team
学术成果|Publications
补充文献与纠错|Contribute or report an error
搜索|Search
取消|Cancel
清除|Clear
关闭|Close
搜索题名、作者或 DOI|Search by title, author or DOI
展开或折叠导航栏|Toggle navigation
切换深色模式|Toggle dark mode
GitHub 仓库|GitHub repository
回到顶部|Back to top
目录|Contents
神经调控文献库|Neuromodulation Library
查论文、比较实验参数，追溯到原文图表。|Find papers, compare protocols and check the original figures.
检索范围|Search scope
自动识别|Auto
实验参数|Parameters
保存检索|Saved searches
保存当前检索|Save this search
仅保存在此浏览器，共用电脑请勿保存私人内容。|Saved in this browser only. Avoid saving private searches on shared devices.
此浏览器暂时无法保存检索。|This browser could not save your search.
搜索文献与实验条件|Search papers and experiment settings
输入题名、DOI 或实验条件|Enter a title, DOI or protocol
题名、DOI 或实验条件|Title, DOI or protocol
试试「健康成人右额 1064 nm」|Try “1064 nm”
题名、作者、DOI 或 PMID|Title, author, DOI or PMID
波长、剂量、实验对象或疗程|Wavelength, dose or schedule
例如，808 nm 有没有测温？|Try “808 nm”
检索|Search
经颅光刺激|Transcranial photobiomodulation
808 nm 测温|808 nm & heat
睡眠与脉冲光|Pulsed light & sleep
按头皮点位查|Scalp map
按任务或脑区查研究|Browse tasks and regions
篇文献|papers
篇已归档|archived papers
篇有参数|with parameters
篇可对比|to compare
皮层示意 · fsaverage|Cortical model · fsaverage
查看模型来源|Model credits
暂停动画|Pause animation
播放动画|Play animation
大脑皮层三维示意，光点与连线为装饰|3D model of the cortex with illustrative lights and connections
查照射方案与剂量分布|Explore dose distributions
研究对比|Compare studies
并排看方法、对照与结果|See methods and outcomes
按问题读|Reading guides
围绕一个问题，串读四篇论文|One question, four papers
从机制、剂量到临床研究|From mechanisms to trials
最近导读|Latest guides
全部论文笔记|All notes
查看历期导读|All reading guides
研究方向|Research areas
研究发展史|Research timelines
头皮点位图|Scalp map
经颅磁刺激|Transcranial magnetic stimulation
经颅电刺激|Transcranial electrical stimulation
发展史|Timeline
fMRI 与脑网络|fMRI and brain networks
脑电与认知|EEG and cognition
有新论文或发现错误？|Found a paper or spotted an error?
帕金森病光刺激试验里，走得更快和站得更稳是同一件事吗？|In Parkinson’s light therapy trials, do faster walking and better balance go together?
已有抑郁干预时，怎么测出加做光刺激的额外收益？|How can we measure what light stimulation adds to depression treatment?
从一个研究问题出发，对照四篇论文。|Explore one research question through four papers.
收藏|Save
已收藏|Saved
收藏文献|Saved papers
移除|Remove
分享的文献|Shared papers
在论文旁点「收藏」，就能在这里找到它。|Select Save on a paper to add it here.
收藏保存在当前浏览器，可导出引用或选论文做对比。|Papers are saved in this browser. Export citations or select papers to compare.
收藏已满，请先移除一篇文献。|Your saved list is full. Remove one paper to make room.
勾选最多 5 篇已有参数卡的论文，带入研究对比。|Select up to five papers with parameter cards to compare.
已取消收藏。|Removed from saved papers.
已收藏。|Paper saved.
文献分享链接|Share link
复制分享链接|Copy share link
将分享文献存入本机|Save these papers on this device
按主题查找论文、书籍和报告|Browse papers, books and reports by topic
完整文献目录|All references
按实验条件查光刺激参数|Search by stimulation parameters
检索文献|Search the library
题名、作者、期刊、年份、DOI、PMID 或文献 ID|Title, author, DOI or PMID
全部方向|All areas
细分主题|Subtopic
全部细分主题|All subtopics
阅读进度|Reading progress
全部进度|Any stage
用途与笔记|Use and notes
全部|All
文献合集|Collection
全部合集|All sets
排序方式|Sort by
年份从新到旧|Newest first
年份从旧到新|Oldest first
日期从早到晚|Oldest first
日期从晚到早|Newest first
在公开数据库继续查|Search public databases
按实验参数查|Search by parameters
经颅光刺激文献|tPBM papers
热安全文献|Thermal safety papers
按问题读光刺激研究|tPBM reading guides
目录怎么用|Library guide
清空筛选|Reset filters
清除筛选|Reset filters
上一页|Previous
下一页|Next
引用这篇文献|Cite
参数与图表|Parameters and figures
加入对比|Add to comparison
论文解读|Paper notes
阅读笔记|Notes
已编目|Catalogued
仅收录|Citation only
摘要已读|Abstract read
全文已读|Full text read
精读完成|Reviewed in depth
方法参考|Methods reference
有论文笔记|Has notes
读论文时记下的问题、方法和结果|Research questions, methods and findings
最近更新|Recent updates
下方按日期列出单篇笔记。想把几篇论文放在一起读，可按研究问题浏览。|Browse individual notes by date or read several papers on one question.
按研究问题浏览|Browse by question
筛选|Filter
笔记于|Notes from
围绕实验问题并读经颅光刺激论文和 fMRI 与脑网络研究。|Read tPBM and fMRI studies together, one experimental question at a time.
返回论文笔记|Back to notes
刺激参数与剂量|Stimulation and dose
脑活动与脑网络|Brain activity and networks
认知与睡眠|Cognition and sleep
安全与临床转化|Safety and clinical translation
光怎样进入脑组织？波长和脉冲怎么选？怎样测量脑活动、升温和睡眠？|How does light reach the brain? Explore wavelength, pulsing, brain activity, heating and sleep.
查看光刺激总览|tPBM overview
浏览光刺激文献|Browse tPBM papers
经颅光刺激专题|tPBM topics
热效应与假刺激|Heating and sham controls
查看温升、温热感觉和匹配对照，比较照光与加热的结果。|Compare light and heat using temperature readings, perceived warmth and matched controls.
波长与光穿透|Wavelength and penetration
按波长、组织和个体头部结构，查进入脑内的光。|Explore how wavelength, tissue and anatomy affect light penetration.
脉冲频率与占空比|Pulse frequency and duty cycle
并排查看频率、占空比、连续光与脉冲光的实验。|Compare continuous and pulsed light across frequencies and duty cycles.
剂量与疗程|Dose and schedule
从单次照射到重复疗程，核对功率、时长、次数和随访。|Check power, duration, session count and follow-up.
睡眠与经颅光刺激|Sleep and tPBM
按刺激时相查睡眠量表、体动和夜间脑电研究。|Explore sleep scales, actigraphy and overnight EEG by stimulation timing.
其他专题|More topics
查论文|Find papers
个体化脑网络与神经调控|Personalized networks and neuromodulation
成员的期刊论文与预印本|Journal articles and preprints by the team
检索成果|Find publications
题名、作者、期刊或 DOI|Title, author, journal or DOI
成员|Member
全部成员|All members
发表状态|Publication status
全部状态|All statuses
预印本|Preprint
已发表|Published
文献与相关笔记|Paper and notes
推荐一篇论文|Suggest a paper
自己整理 DOI 或 PDF，下载可编辑草稿|Start from a DOI or PDF and download an editable draft
分享笔记或指出错误|Share notes or report an error
在 GitHub 提交建议|Suggest a change on GitHub
查看仓库和贡献模板|Repository and templates
分享笔记时，写明论文题名，并标出讨论的页码、图号或表号。纠错请附页面链接和建议改法。|Include the paper title and relevant pages, figures or tables. For corrections, share the page link and suggested wording.
证据检索 · 经颅光刺激|tPBM evidence search
经颅光刺激 · 研究工具|tPBM research tools
证据检索|Evidence search
你想弄清什么？|What are you looking for?
例如：健康人右额照 1064 nm、8 分钟，哪些研究有假刺激？|Try 808 nm or a sample
查找证据|Find evidence
每周两次照射|Twice a week
50% 占空比|50% duty cycle
比较照射次数|Compare session counts
比较两套参数|Compare protocols
本机模型辅助|On-device model
可选|Optional
原文支持的内容|Source evidence
研究与证据|Studies and evidence
改用参数筛选|Filter by parameters
输入研究问题，或选一个例子。|Enter a research question (English or Chinese) or choose an example.
这些结果怎样用？|How to read these results
实验参数 · 经颅光刺激|tPBM parameters
按实验条件、PMID 或 DOI 查找|Search by protocol, PMID or DOI
例如：健康成人，右额，1064 nm，8分钟，有假刺激|E.g. human 1064 nm 8 min sham
查找研究|Find studies
右额 · 1064 nm|Right forehead · 1064 nm
810 nm · 头部与腹部照射|810 nm · head and abdomen
每周2次 · 8周|Twice weekly · 8 weeks
动物 · 七天疗程|Animals · 7 days
按头皮点位和实验方法筛选|Filter by scalp location and method
逐项核对实验方案|Review protocol details
组合检索条件|Combine filters
添加条件|Add filter
选择需要的条件…|Choose a filter…
＋ 波长|+ Wavelength
＋ 剂量|+ Dose
＋ 每周次数|+ Sessions per week
＋ 测温|+ Temperature
可添加波长、剂量、疗程等条件，也可直接在上方输入一句话。|Add filters for wavelength, dose or schedule, or use the search box above.
对象|Population
不限|Any
人体|Human
动物|Animal
细胞|Cell
尸体组织|Cadaver
离体|Ex vivo
仿真|Simulation
健康状态|Health status
健康|Healthy
疾病|Clinical
混合|Mixed
光模式|Light mode
连续光|Continuous
脉冲光|Pulsed
对照|Control
假刺激|Sham
真刺激|Active
主动对照|Active control
热对照|Heat control
无处理|Untreated
无对照|No control
其他对照|Other control
靶点|Target
题名 / DOI / PMID|Title / DOI / PMID
波长 · nm|Wavelength · nm
如 8–10、>=10、<=20|e.g. 8–10, >=10, <=20
能量密度 · J/cm²|Fluence · J/cm²
时间 · 分钟|Time · min
疗程与治疗阶段|Schedule and phases
总次数口径|Session counts
方案规定|Planned
实际完成|Completed
照射组别|Study arm
总次数|Total sessions
每周次数|Sessions per week
每日次数|Sessions per day
持续 · 周（本方案或阶段）|Duration · weeks
频率、占空比与功率|Frequency, duty cycle and power
功率 · mW|Power · mW
辐照度 · mW/cm²|Irradiance · mW/cm²
脉冲频率 · Hz|Frequency · Hz
占空比 · %|Duty cycle · %
光斑 · cm²|Spot area · cm²
测温与数值口径|Temperature and measurement types
点位或部位|Site or region
实验方法|Method
测温记录|Temperature
记录测温|Temperature recorded
测量位置|Measurement site
查看结果|Show results
清空条件|Reset filters
按实验组浏览|Browse by study arm
匹配的研究|Matching studies
排序|Sort
相关度|Relevance
紧凑表格|Table
研究卡片|Cards
参数怎么看？|Reading the parameters
参数分布图与实验计算器|Parameter map and calculator
参数分布图|Parameter map
标出我的实验参数|Plot my protocol
纵轴|Y-axis
辐照度（mW/cm²）|Irradiance (mW/cm²)
全部测温状态|All temperature records
全部测量位置|All sites
研究对比 · 经颅光刺激|Compare tPBM studies
按整篇研究比较设计与结论。需要对到某个实验组或治疗阶段？|Compare designs and findings across papers. For individual arms or phases,
查看实验参数|View parameters
搜索研究|Search studies
作者、题名、DOI、参数或结果|Author, title or DOI
研究问题|Research question
研究类型|Study type
波长（nm）|Wavelength (nm)
观察指标|Outcomes
出光方式|Light mode
方法记录|Methods
研究分布 · 按波长和研究对象选论文|Browse by wavelength and population
查看对比|View comparison
已选研究|Selected studies
在下方选择研究，选中后即可比较参数、对照和结果。|Choose studies below to compare parameters, controls and outcomes.
参数卡|Parameter card
光在脑组织里怎么传播，照射条件怎样影响研究结果|How light travels through tissue and how exposure affects results
查看热效应与热安全文献|Thermal effects and safety
按问题读论文|Reading guides
光能到达哪里？|Where does the light reach?
波长和脉冲怎么选？|Which wavelength and pulse pattern?
期刊原文|Original article
下载 BibTeX|Download BibTeX
下载 RIS|Download RIS
按主题查找更多文献|Browse the library by topic
比较经颅光刺激研究|Compare tPBM studies
按靶点、波长或剂量查证据|Search by target, wavelength or dose
读研究发展史|Explore research timelines
· 经颅光刺激、电刺激、磁刺激、睡眠脑电与脑功能网络|· tPBM, tES, TMS, sleep EEG and brain networks
· 单脉冲、重复刺激与脑网络靶点。|· Single pulses, repetitive stimulation and network targets.
· 从皮层兴奋性到电场靶向。|· From cortical excitability to electric field targeting.
· 怎么为不同的人选刺激靶点和频率？|· How can targets and frequencies be personalized?
· 怎样用脑电研究注意和运动想象？|· How can EEG measure attention and motor imagery?
没有结果|No results
没有找到结果|No results
阅读导引|Reading guide
文献记录|Paper record
相关论文|Related papers
相关笔记|Related notes
返回文献库|Back to library
论文录入助手|Paper intake
引用|Cite
复制链接|Copy link
复制引用|Copy citation
返回|Back
研究兴趣|Research interests
研究方向与经历|Research and experience
个人简介|Profile
论文与预印本|Papers and preprints
返回团队成员|Back to team
课题组负责人|Principal investigator
神经调控与脑刺激|Neuromodulation and brain stimulation
脑影像、计算与方法|Neuroimaging and methods
光学脑成像与头部光传输|Optical neuroimaging and light transport in the head
睡眠与昼夜节律|Sleep and circadian rhythms
动物模型与跨物种转化|Animal models and translation
调控靶点、闭环与个体化|Targets and personalized stimulation
经颅光生物调节（tPBM）|Transcranial photobiomodulation (tPBM)
经颅磁刺激（TMS/TBS）|Magnetic stimulation (TMS/TBS)
经颅电刺激（tDCS/tACS）|Electrical stimulation (tDCS/tACS)
临床疗效与康复|Clinical outcomes and rehabilitation
脑网络分析方法|Network analysis
脑网络与连接组学专题|Brain networks and connectomics
默认模式网络（DMN）|Default mode network (DMN)
参数、剂量、安全与机制|Parameters, dose, safety and mechanisms
已复制|Copied
摘要|Abstract
方法|Methods
结果|Results
原文|Source
研究对象|Population
波长|Wavelength
剂量|Dose
记录|Record
临床|Clinical
健康人|Healthy participants
温度|Temperature
对比|Compare
全选|Select all
清空|Clear
下一步|Next
查看原文|Original paper
图表|Figures
原文图表|Source figures
展开|Expand
收起|Collapse
题名|Title
作者|Authors
年份|Year
期刊|Journal
摘要笔记|Abstract notes
主题|Topics
透射|Transmission
关闭搜索|Close search
· 藏经阁|· Cangjingge
脑网络与连接组学|Brain networks and connectomics
脑电、脑振荡与源定位|EEG, oscillations and source imaging
认知、记忆与执行功能|Cognition, memory and executive function
临床神经精神疾病与康复|Clinical neuroscience and rehabilitation
生命历程、脑状态与转化研究|Lifespan, brain states and translation
个体化脑网络与脑图谱|Individual networks and atlases
功能梯度|Functional gradients
结构-功能耦合|Structure–function coupling
脑网络基础|Network fundamentals
网络控制与认知控制机制|Network control and cognition
有效连接与因果分析|Effective connectivity and causality
白质连接与个体化网络（Cui Lab）|White matter and individual networks (Cui Lab)
超声、DBS与其他调控|Ultrasound, DBS and other techniques
神经调控与脑网络/成像|Neuromodulation and imaging
光刺激热效应与热安全|Thermal effects and safety
EEG/MEG 数据与预处理|EEG/MEG preprocessing
源定位与电生理连接|Source imaging and connectivity
神经振荡与频谱|Neural oscillations and spectra
非周期活动与兴奋/抑制平衡|Aperiodic activity and excitation–inhibition balance
微状态、ERP与神经标志物|Microstates, ERPs and biomarkers
记忆、学习与海马|Memory, learning and hippocampus
执行功能、注意与认知控制|Attention and cognitive control
情绪、奖赏与社会认知|Emotion, reward and social cognition
语言、语义与阅读|Language, semantics and reading
认知的网络与脑刺激机制|Networks, stimulation and cognition
抑郁、焦虑与双相障碍|Depression, anxiety and bipolar disorder
精神分裂症、孤独症与 ADHD|Schizophrenia, autism and ADHD
阿尔茨海默病、帕金森病与认知障碍|Alzheimer's, Parkinson's and cognitive impairment
卒中、脑损伤与神经康复|Stroke, brain injury and rehabilitation
癫痫、疼痛与其他神经疾病|Epilepsy, pain and other disorders
MRI采集、预处理与质量控制|MRI acquisition and preprocessing
静息态指标（ALFF/ReHo等）|Resting-state measures
机器学习、深度学习与神经解码|Machine learning and neural decoding
预测、规范模型与个体差异|Prediction, normative models and individual variation
统计、复现性与开放方法|Statistics and reproducibility
儿童、青少年与脑发育|Brain development
衰老与全生命周期|Aging and lifespan
意识、麻醉与静息脑状态|Consciousness, anesthesia and resting states
脑淋巴、CSF与代谢清除|Glymphatics, CSF and clearance
精读已整理|Reviewed in depth
崔再续实验室论文（Cui Lab）|Cui Lab papers
题名字母顺序|Title A–Z
沿用上方关键词，打开数据库检索结果。|Use the current query to search these databases.
Google 学术|Google Scholar
输入题名、作者、期刊、年份、DOI、PMID 或文献 ID；|Enter a title, author, journal, year, DOI, PMID or record ID.
按研究方向、主题或阅读进度筛选；|Filter by topic or reading progress.
打开文献，查看文献信息、原文和相关笔记。|Open a record for the source and related notes.
期刊论文 · 已编目|Journal article · Catalogued
下方按日期列出单篇笔记。想把几篇论文放在一起读，可|Notes are listed by date.
选主题，或搜索题名与关键词；|Choose a topic or search for a title or keyword.
打开笔记，读方法和结果；|Open a note for methods and results.
沿出处查看原文图表。|Check figures and tables at the source.
默认|Default
标题|Title
无匹配项|No matches
想分享阅读笔记？写清论文问了什么、怎么做、得到了什么结果。关键结果可标注原文页码或图表。|Share the question, methods and results with page or figure numbers.
查看提交方式|How to contribute
选择感兴趣的研究问题；|Choose a research question.
读相关文献和论文笔记；|Read the papers and notes.
查实验参数，或把研究加入对比。|Check parameters or compare studies.
输入研究问题；|Enter a research question.
查看结果与原文出处；|Review the results and sources.
调整条件，或加入对比。|Refine the filters or compare studies.
从一个问题开始|Examples
直接检索无需模型。Qwen只从本次找到的研究中挑选证据，首次约下载 869 MB，耗时取决于网速。刷新后可复用浏览器缓存。|Search works without a model. Optional Qwen runs locally and uses a cached download of about 869 MB.
用 Qwen 挑选相关证据|Select evidence with Qwen
展开证据，查看结果和实验组；|Expand a result to see the study arm.
点出处，核对原文方法或图表；|Follow the source to check methods and figures.
比较对象、对照、剂量与测量时间。|Compare participants, controls, dose and timing.
输入研究条件，或按需添加筛选项；|Describe a protocol or add filters.
查看匹配实验组，核对参数与原文图表；|Check matched arms against the original figures.
将实验组加入对比，逐项比较参数与出处。|Compare study arms and their sources.
试一试|Examples
普通搜索直接可用。Qwen 在浏览器本机解析语句；首次需下载约869 MB，之后复用缓存。需要支持WebGPU的浏览器。|Search works without a model. Qwen requires WebGPU and a cached download of about 869 MB.
用 Qwen 解析这句话|Parse with Qwen
左|Left
右|Right
照射部位|Site
额部|Frontal
背外侧前额叶|Dorsolateral prefrontal cortex
运动皮层|Motor cortex
枕部|Occipital
头盔|Helmet
鼻内|Intranasal
实测温度|Temperature measured
含假刺激对照|Sham control
波长、辐照度与时长齐全|Wavelength, irradiance and duration reported
10–20 系统俯视图，鼻尖朝上。数字为去重篇数，含附近、多点和模拟研究。方法可多选，只匹配同组有出处的记录。|10–20 view from above, nose up. Counts include nearby sites, multisite studies and models. Each filter must match the same sourced arm.
清除图中条件|Clear plot selection
方案条件|Protocol
开始核对|Check protocol
导出核对报告|Export report
功率位置|Power location
剂量：平均 / 峰值|Dose type
功率口径|Power type
辐照度口径|Irradiance type
辐照度位置|Irradiance site
剂量位置|Dose location
时间口径|Duration type
测温和假刺激|Temperature and sham
测温和三项光参数|Temperature and all three parameters
假刺激和三项光参数|Sham and all three parameters
测温、假刺激和三项光参数|Temperature, sham and all three parameters
表面 / 入射处|Surface / incident
脑内（不限估算/实测）|Intracranial
估算脑内|Estimated intracranial
实测脑内|Measured intracranial
离体颅骨内侧|Inner skull, ex vivo
平均|Average
峰值|Peak
累计点亮|Total light-on time
设备运行 / 总历时|Total elapsed time
每个照射点|Per site
年份：新到旧|Newest first
年份：旧到新|Oldest first
波长：低到高|Wavelength ↑
波长：高到低|Wavelength ↓
辐照度：低到高|Irradiance ↑
能量密度：低到高|Fluence ↑
照射时长：短到长|Duration ↑
核验状态：已核在前|Verified first
输入光斑处的入射功率和单次总时长。按均匀光斑计算，峰值模式按矩形脉冲计算。|Enter incident power and session length. Calculations assume a uniform spot and rectangular pulses for peak power.
功率（mW）|Power (mW)
功率类型|Power type
平均功率 / 连续光|Mean power / CW
矩形脉冲峰值|Rectangular pulse peak
占空比（%）|Duty cycle (%)
光斑尺寸|Spot size
面积（cm²）|Area (cm²)
圆形直径（cm）|Diameter (cm)
总时长（分钟）|Total duration (min)
清空方案|Clear protocol
能量密度（J/cm²）|Fluence (J/cm²)
有实测|Measured
有模拟|Simulated
测温待核|Pending review
未记录测温|No temperature record
表面|Surface
脑内|Intracranial
脑内实测|Measured intracranial
脑内估算|Estimated intracranial
位置未标|Unspecified
蓝色＝人体，棕色＝动物，紫色＝细胞，灰色＝其他或重叠。绿环标记有实测温度。桌面可拖框筛选。|Blue: humans. Brown: animals. Purple: cells. Gray: other or overlap. Green rings indicate temperature measurements. Drag to select on desktop.
辐照度（mW/cm²，对数轴）|Irradiance (mW/cm², log)
波长下限|Min wavelength
波长上限|Max wavelength
纵轴下限|Min Y
纵轴上限|Max Y
应用范围|Apply range
恢复结果|Restore results
查看点位与原文|Site and source
选择一个实验组|Select a study arm
按对象、波长或测量指标筛选研究；|Filter by population, wavelength or outcome.
选择需要比较的论文，最多5篇；|Select up to five papers.
并排查看参数、研究设计与结果。|Compare parameters, designs and findings.
论文对比|Compare papers
波长与脉冲|Wavelength and pulses
热效应与对照|Heating and controls
脑活动与连接|Brain activity and connectivity
注意与记忆|Attention and memory
疗程与临床|Treatment and outcomes
光怎样进入脑内|Light transport
睡眠与腺苷|Sleep and adenosine
选择研究问题，打开导读；|Choose a research question.
按问题比较几篇论文；|Compare papers in a reading guide.
查原文，或进入对应研究对比。|Read the originals or compare studies.
按成员、发表状态或关键词筛选；|Filter by member, status or keyword.
打开原文，或查看文献卡片与笔记；|Open the paper, record or notes.
在同一条记录中切换预印本和正式版。|Switch between the preprint and published version.
提供论文题名、DOI 或公开链接；|Include the title, DOI or a public link.
写一句推荐理由；|Explain why you recommend the paper.
通过下方 GitHub 入口提交。|Submit via GitHub below.
选一个专题或实验问题；|Choose a topic or experimental question.
查相关文献、笔记与参数；|Find papers, notes and parameters.
加入对比，核对原文方法和图表。|Compare studies and check the original methods and figures.
© 2026 藏经阁 Cangjingge|© 2026 Cangjingge
查看藏经阁成员的个人简介、研究兴趣与公开论文。|Explore profiles, research interests and publications.
查看个人主页|View profile
博士后|Postdoctoral researcher
研究生|Graduate students
博士研究生|PhD student
参与贡献|Contribute
通过 GitHub 提交文献、笔记和专题，参与内容维护与修订。|Submit papers, notes or topic updates via GitHub.
文献卡片|Paper record
发表版本：|Versions
输入方案条件，逐组核对参数和出处。标为「本组尚无记录」的条件，可打开原文查看。|Check each study arm against your protocol. Consult the paper for missing values.
动物研究|Animal studies
患者|Patients
计算模型|Computational models
离体组织|Ex vivo tissue
人体研究|Human studies
实测温度（含另组与离体）|Temperature measured, including separate arms or tissue
温升模拟|Simulated heating
设备发热或另剂量标定|Device heating or separate calibration
数字表示论文篇数。一篇论文可以包含多种波长，点击数字筛选。具体实验组请查实验参数。|Select a count to filter papers. A study can use multiple wavelengths. See Parameters for individual arms.
查看已选对比|View comparison
未报告|Not reported
未明确|Unspecified
其他已标对照|Other controls
模型|Model
间歇照射|Intermittent
连续+脉冲|Continuous and pulsed
连续光 / 脉冲光|Continuous / pulsed
全部研究 · 文字目录|All studies
照光后认知分数升高，怎样判断它比假刺激有效？|Does cognitive improvement exceed the effect of sham stimulation?
使用步骤|Instructions
当前位置|Breadcrumbs
研究工具|Research tools
参数查证|Parameter search
试试这些条件|Sample filters
常用研究工具|Research tools
论文与笔记|Papers and notes
参数、疗程与原文定位怎么看？|Reading parameters, schedules and sources
展开实验组，查看参数、治疗阶段和出处；|Expand an arm to see parameters, phases and sources.
按每周次数、周数或总次数筛选，区分方案与实际完成；|Filter by frequency, duration or total sessions. Distinguish planned and completed sessions.
在“参数口径”中选择峰值或平均值、头皮或脑内剂量、点亮或运行时间。|Choose peak or average, scalp or brain dose, and light-on or elapsed time.
推荐论文或纠错|Suggest a paper or report an error
自动查找|Auto search
查论文、比实验参数、看原文图表。|Find papers, compare parameters and check the original figures.
按推荐日期读论文|Read papers by recommendation date
最近更新的研究问题|Recent research questions
急性发作减轻，停光后也会少发作吗？|If acute seizures improve, do seizures also become less frequent after stimulation stops?
照光后痛反应的变化能维持多久？|How long do changes in pain responses last after light stimulation?
代谢组学|Metabolomics
癫痫持续状态|Status epilepticus
发作评分|Seizure score
机械痛阈|Mechanical pain threshold
抬爪时间|Paw lifting time
舔爪时间|Paw licking time
痛行为评分|Pain behavior score
行为发作|Behavioral seizures
自发发作频率|Spontaneous seizure frequency
经颅照光后，痛反应减弱能维持多久？|How long does the reduction in pain responses last after transcranial light stimulation?
经颅照光后，急性发作减轻，停光后也会少发作吗？|If light stimulation reduces acute seizures, do seizures also become less frequent after stimulation stops?
照光后胶质标记变了，怎么判断细胞功能真的变了？|Do changes in glial markers reflect changes in cell function?
查看全部研究问题|All questions
用 DOI 或 PDF 整理论文草稿|Start a paper draft from a DOI or PDF
查看提交示例|View contribution templates
查找文献|Find papers
用途或笔记|Research use or notes
去 PubMed 等数据库查找|Search PubMed and other databases
点击数据库名称，用同一关键词继续查找。|Choose a database to search with the same keywords.
怎么查找文献？|How do I find a paper?
已整理的论文|Reviewed papers
文献详情|Paper details
按推荐日期查看论文和解读（北京时间）。|Find papers and their write-ups by recommendation date (Beijing time).
没找到符合条件的推荐，请调整筛选。|No recommendations match. Try different filters.
显示更多推荐|Show more recommendations
按研究问题读论文|Browse papers by research question
用 Qwen 帮你找证据|Find evidence with Qwen
输入光刺激研究问题|Enter a light stimulation research question
试试这些问题|Try these questions
搜索可直接使用。Qwen 帮你从结果里挑选证据，首次需下载约 869 MB，之后可用浏览器缓存。|Search works immediately. Qwen selects evidence from the results and uses a cached download of about 869 MB.
怎么核对研究结果？|How do I verify a finding?
辐照度类型|Irradiance type
照射计时方式|How time is measured
用 Qwen 识别筛选条件|Extract filters with Qwen
识别筛选条件|Extract filters
用已有研究核对方案|Check your plan against published studies
输入实验方案|Enter your study plan
输入方案后，逐组查看哪些参数相符。若本组没有记录，可到原文核对。|Enter a plan to check which parameters match within each group. Check the paper for unlisted values.
下载核对结果|Download the plan check
筛选实验条件|Filter by study conditions
添加或修改|Add or edit
已核对的参数优先|Verified parameters first
表格|Table
卡片|Cards
计算并标出我的剂量|Calculate and plot my dose
取消范围筛选|Clear the range filter
按范围筛选|Filter by range
选择数据点，查看原文|Select a data point to view its source
怎么查参数、疗程和出处？|How do I find parameters, schedules and sources?
按需选择峰值或平均值、头皮或脑内剂量，以及点亮时间或总运行时间。|Choose peak or average values, scalp or brain dose, and light-on or elapsed time.
文献中的参数说明|Parameters reported in the paper
待核对的记录|Records to verify
查看可比较的全部论文|See all papers available to compare
这里按论文比较设计和结果。要比较实验组或治疗阶段，请|Compare papers here. To compare study groups or treatment phases,
整理论文草稿|Organize a paper draft
核对文献并新建草稿|Check & start draft
从 PDF 提取文字|Extract text from a PDF
提取所选页面|Extract the selected pages
此浏览器的草稿|Draft in this browser
保存到此浏览器|Save in this browser
打开已保存草稿|Open the saved draft
删除已保存草稿|Delete the saved draft
核对 Crossref 记录|Check the Crossref record
PDF 摘录（待核对）|PDF excerpts to verify
个人备注（随草稿保存）|Personal notes saved with the draft
下载可编辑草稿（.json）|Download editable draft (.json)
下载论文笔记模板（.qmd）|Download paper note template (.qmd)
下载草稿后可重新打开继续编辑。也可下载笔记模板，交给维护者核对后发布。|Download the draft to edit later, or send the note template for review.
最多选 5 篇有实验参数的论文一起比较。|Compare up to five papers with experiment parameters.
总次数类型|Session count type
仅按论文记录 · 未区分实验组|Paper-level record · no group details
仅按论文记录|Paper-level record
展开全部参数和出处|Show all parameters and sources
没有找到符合条件且已核对的参数。|No verified parameters match these conditions.
去参数页查看待核对的记录|View records to verify on the parameter page
部分条件未识别。可以改写问题，也可以在参数页手动筛选。|Some conditions were not recognized. Try rephrasing or setting filters on the parameters page.
打开参数页后，只会按光照条件筛选。|Only light exposure filters transfer to the parameters page.
修改参数筛选条件|Adjust the parameter filters
手动筛选参数|Set parameter filters manually
没找到符合条件的证据。请调整问题，或查看下方待核对的记录。|No evidence matches. Try adjusting the question or review the records below.
查看参数与图表|View parameters and figures

文献日报|Literature digest
推荐类型|Type
全部类型|All types
分享这条推荐|Share this recommendation
结果出处|Result location
原推送未注明|Not stated in the original recommendation
阅读范围|Reading scope
文献编号|Publication identifiers
摘要阅读|Abstract reviewed
全文阅读|Full text reviewed
作者稿或校样全文|Author manuscript or proof reviewed
部分图表|Selected figures and tables
摘要与公开图表|Abstract and public figures
摘要与部分正文|Abstract and selected sections
期刊全文|Full journal article
预印本，原推送未注明阅读范围|Preprint, reading scope not specified
预印本全文|Full preprint
作者稿全文|Full author manuscript
预印本摘要|Preprint abstract
期刊更正后全文|Corrected full journal article
仅核对书目信息|Bibliographic details checked
本次核对公开正文结果|Public results checked in this review
全文与图注|Full text and figure captions
公开全文|Public full text
预印本 DOI|Preprint DOI
题名、作者、DOI、PMID 或研究问题|Title, author, DOI or PMID
英文题名待核|English title pending verification
DOI／PMID 待核|DOI / PMID pending verification
查看导读|View reading guide
按北京时间查看文献日报和按问题读。|Browse literature digests and reading guides by Beijing date.
先显示 12 篇已整理全文的论文。可补充条件缩小范围。|Showing 12 papers with reviewed full text. Add conditions to narrow the results.
测温与参数类型|Temperature and parameter types
本组还有参数待核对|This group has more parameters to verify
这些参数待核对，可先查看原文。|These parameters still need verification. Check the paper.
没有实验组符合这些条件，可查看下方论文的参数说明。|No study group matches these conditions. See the notes from the papers below.
只找到待核对的记录，见下方。|Only records that need verification matched.
没有匹配结果。可减少条件，或改用更宽泛的部位。|No matches. Remove a filter or try a broader target.
试试去掉一项条件。结果可能含待核对的记录。|Try removing one filter. Results may include records that need verification.
找不到这篇文献，请返回文献库搜索。|Paper not found. Search the library to try again.
文献库未能加载，请刷新重试。|The library failed to load. Refresh to try again.
已打开保存的草稿。可勾选「自动保存」继续编辑。|Saved draft opened. You can turn on autosave before editing.
已按原文核对这一组的数据（仍是草稿）|I checked this group against the paper (still a draft)
文献库已收录，沿用原分类。|Paper found in the library. Its existing categories are retained.
文献库中还没找到这篇论文。草稿可下载后提交。|Paper not found in the library. Download the draft when ready to submit it.
输入 DOI 或题名新建草稿，也可以打开之前保存的草稿。|Enter a DOI or title to start, or open a saved draft.
查看相关研究问题|View the related research question
编辑研究问题|Edit research question
公开数据库检索|Search public databases
文献分页（结果前）|Pagination before results
文献分页（结果后）|Pagination after results
论文发表信息|Publication details
阅读入口|Reading links
文献库匹配|Matching papers
专题与笔记|Topics and notes
正在查找论文、专题与笔记…|Searching papers, topics and notes…
没找到直接匹配的结果，可换个关键词去文献库查找。|No direct matches. Try different keywords in the library.
这篇论文的研究资料|Resources for this paper
期刊论文|Journal article
勘误|Correction
图书|Book
书籍章节|Book chapter
学位论文|Thesis
报告|Report
课程讲义|Lecture notes
软件手册|Software manual
作者信息整理中|Author details pending
实验组与参数|Study groups and parameters
查看原始资料|View original source
整理这篇论文 · 补充实验参数|Draft notes or add parameters for this paper
原文摘要|Original abstract
摘要暂未载入|Abstract unavailable
随机对照试验|Randomized controlled trial
临床试验|Clinical trial
荟萃分析|Meta-analysis
综述|Review
系统综述|Systematic review
比较研究|Comparative study
病例报告|Case report
多中心研究|Multicenter study
对照临床试验|Controlled clinical trial
Ⅱ 期临床试验|Phase II clinical trial
Ⅲ 期临床试验|Phase III clinical trial
已撤稿|Retracted
社论|Editorial
评论|Comment
来信|Letter
在 PubMed 读摘要|Read the abstract on PubMed
查看原文摘要|View original abstract
正在载入摘要……|Loading abstract…
开放全文|Open full text
转载许可|License
摘要暂未载入，可稍后重试或打开 PubMed。|The abstract could not load. Retry or open PubMed.
阅读摘要|Reading summary
阅读已整理卡片|Read the paper summary
相关问题与延伸阅读|Related questions and further reading
排序：题名|Sort: Title
没有匹配文献，可更换检索词或分类。|No matching papers. Try different keywords or filters.
正在读取实验组…|Loading study groups…
证据暂未载入，可收起后重试，或打开「查看实验参数」。|The study groups could not load. Reopen this section or use “View study parameters”.
实验组未载入|Study groups unavailable
没有同篇实验组|No study-group data for this paper
实验组或治疗阶段|Study group or treatment phase
打开原文|Open the original paper
直接报告|Directly reported
单位换算|Unit conversion
计算值|Calculated
待核|Needs verification
复制本组参数和出处|Copy group parameters and sources
本组参数和出处|Group parameters and sources
已选中，可手动复制|Selected. Copy manually.
用这组开始对比|Compare this study group
文献库暂时无法加载|The library could not load
复制文本引用|Copy citation
复制 BibTeX|Copy BibTeX
请选择并复制引用|Select and copy the citation
查看文献详情|View paper details
查看文献记录|View paper details
这篇论文的整理范围：|What was reviewed:
已选实验组对比|Selected study groups
已选参数对比|Selected study groups
已选条件|Active filters
常用条件|Common filters
手动筛选|Manual filters
检索结果|Results
结果显示方式|Results layout
用数值范围筛选下方结果|Filter results by numeric range
例如：健康成人，右额，810 nm，脉冲光，每周 3 次，持续 8 周|E.g. 810 nm, 20 min, 50% duty cycle
研究对象与部位|Population and site
光学参数|Optical parameters
疗程与阶段|Treatment schedule and phases
加入对比 ＋|Add to comparison
加入研究对比|Add to comparison
加入参数对比|Add to comparison
加入文献对比|Add to comparison
加入论文对比|Add to comparison
已加入对比|Added to comparison
已加入 ✓|Added to comparison
改条件|Edit filters
按组查证据|Find evidence by study group
请分开填写多组条件。|Enter each set of conditions separately.
当前筛选已保留。|Your current filters are still applied.
已填入可识别条件，请核对或补充。|Review or add to the filters we identified.
没有可填入的参数，已保留屏幕上的筛选。|No filters were recognized. Your current filters are still applied.
正在读取参数，载入后将显示结果。|Loading parameters. Results will appear when ready.
请先输入问题。|Enter a question first.
正在准备 Qwen2.5 1.5B……|Preparing Qwen2.5 1.5B…
正在解析筛选条件……|Finding filters in your query…
筛选已编辑，本次模型结果未应用。|Filters changed while the model was running. Its results were discarded.
Qwen 已填入条件，请检查是否漏掉限定词。|Qwen added filters. Check that all your conditions are included.
已保留当前筛选。|Your current filters are still applied.
本次未能使用 Qwen，已用常见条件解析，可手动修正。|Qwen was unavailable. Review or edit the filters found without it.
本次未能使用 Qwen，已保留屏幕上的筛选。|Qwen was unavailable. Your current filters are still applied.
收起对比|Hide comparison
展开对比|Show comparison
逐项对比参数与出处|Compare parameters and sources
复制对比链接|Copy comparison link
链接已复制|Link copied
对比链接|Comparison link
请复制链接|Copy this link
导出证据笔记|Download evidence notes
对比这些论文的设计与结果|Compare study designs and results
已导出 Markdown 核对报告。|Plan check downloaded as Markdown.
研究索引加载失败，请刷新页面重试。|The study index could not load. Refresh to try again.
方案已修改，重新核对后可导出报告。|Your plan changed. Run the check again to download a new report.
正在加载研究索引，完成后自动核对。|Loading studies. The check will start automatically.
没有识别到可核对的条件，请写出对象、波长、靶点、剂量或疗程。|No conditions were recognized. Enter a population, wavelength, target, dose or schedule.
没有一条记录同时满足全部条件。|No study group matches all conditions.
没有找到可逐项核对的实验组。可以减少条件，或直接查看下面的手动筛选。|No study groups found. Remove a condition or try the manual filters below.
完全匹配|Exact match
含待核|Some values need verification
部分匹配|Partial match
相符|Matches
不同|Different
本组尚无记录|Not recorded for this group
参数结果表，可横向滚动|Parameter table, scroll horizontally
研究 · 实验组|Study and group
操作|Actions
见本组详情|See group details
未记录|Not recorded
原文定位|Location in paper
持续周期|Treatment duration
实际完成均值|Mean sessions completed
含待复核字段|Some values need verification
已核参数|Verified parameters
组别详情、疗程与出处|Group details, schedule and sources
先核对来源|Check sources first
论文主要结果（整篇）|Main findings across the paper
检查筛选条件|Check your filters
查看匹配情况和建议|View matches and suggestions
实验计算器 · 当前条件无可绘制点|Dose calculator · No points match these filters
以下按文献列出，尚未拆成独立实验组。请按出处核对具体条件。|These parameters are listed by paper. Check the source for the conditions of each study group.
图中所选范围没有匹配的实验组。|No study groups match the selected range.
参数类型待核对|Parameter type needs verification
混合对象|Mixed populations
对象未标|Population unspecified
与方案数值相近的研究|Studies with similar parameters
仅看明确为表面平均值或表面连续光的记录|Only include confirmed surface averages or continuous-wave surface values
当前范围内没有可比较的实验组。|No comparable study groups in this range.
平均或连续光|Average or continuous wave
需核对口径|Measurement basis needs verification
下限须小于或等于上限。|The lower bound must be at most the upper bound.
此点重叠的实验组|Study groups at this point
波长出处|Wavelength source
能量密度出处|Fluence source
辐照度出处|Irradiance source
测温出处|Temperature source
皮肤|Skin
皮层|Cortex
颅骨|Skull
其他位置|Other location
只看这个实验组|Show only this group
实验组 / 阶段|Study group or phase
原文位置|Location in paper
打开论文|Open the paper
这组的行为结果|Behavioral results for this group
所选记录的参数对比，可横向滚动|Selected group parameters, scroll horizontally
参数|Parameters
换算值|Converted
研究设计|Study design
连续光 / 脉冲|Continuous or pulsed
照射位置|Illumination site
辐照度 / 功率|Irradiance or power
光斑|Spot size
时间与疗程|Timing and schedule
对照怎么做|Control conditions
测量时间|Measurement timing
主要结果|Main findings
比较时注意|Points to consider
当前没有标明波长的研究。|No matching studies report a wavelength.
已选论文对比|Selected studies for comparison
清空已选|Clear selection
已复制，可以分享当前筛选和已选研究。|Link copied with the current filters and selected studies.
复制此链接：|Copy this link:
没有符合条件的研究。试试减少筛选条件。|No studies match. Try fewer filters.
点击方法标签查看原文。测温可能来自独立实验，假刺激不代表盲法成功。单点、单次与整个疗程的剂量分开比较。|Open the method labels for sources. Temperatures may come from a separate experiment. Check how blinding was assessed. Compare per-site, per-session and total course doses separately.
研究对比表，可横向滚动|Study comparison table, scroll horizontally
经颅光刺激：参数、设计与结果|tPBM: parameters, design and results
比较项目|Comparison item
隐藏表述完全相同的行|Hide identical rows
研究数据暂未载入，请刷新重试。下方文字目录仍可阅读。|Study data did not load. Refresh or browse the list below.
导出对比表|Export comparison
复制到 Word / Excel|Copy to Word or Excel
可在 Word 或 Excel 粘贴表格。若浏览器限制复制，请打开下载的表格文件。|Paste the table into Word or Excel. If copying is unavailable, open the downloaded table.
下载 CSV|Download CSV
下载 LaTeX|Download LaTeX
下载 Markdown|Download Markdown
暂时无法在文献库匹配所选论文。|The selected papers could not be matched in the library.
已生成下载文件。|Download ready.
EEG、fNIRS、fMRI分别测什么？|What do EEG, fNIRS and fMRI measure?
对比导出|Comparison export
问题示例|Example questions
研究设计、全部结果与出处|Study design, all results and sources
其他研究|Other research
作者（分号分隔）|Authors (separate with semicolons)
卷|Volume
期|Issue
页码 / 文章号|Pages or article number
可填已有分类 ID 或新主题名称|Enter a category ID or new topic name
在此浏览器自动保存此草稿|Autosave this draft in this browser
尚未保存本机副本。自动保存默认关闭。|No draft saved in this browser. Autosave is off by default.
打开草稿（.json）|Open draft (.json)
查询 Crossref|Search Crossref
没有 DOI 时填题名|Enter the title if there is no DOI
添加一条参数或结果|Add a parameter or result
经颅电刺激（tES）|Transcranial electrical stimulation (tES)
经颅磁刺激（TMS）|Transcranial magnetic stimulation (TMS)
脑电（EEG，含睡眠）|EEG (including sleep)
起始页|First page
结束页|Last page
选择 PDF|Choose PDF
补充分类（逗号分隔）|Additional categories (comma-separated)
草稿已建立。请核对文献信息，再按实验组整理。|Draft created. Verify the paper details before recording study groups.
皮温|Skin temperature
行为|Behavior
MR测温|MR thermometry
量表|Rating scales
扩散MRI|Diffusion MRI
透射测量|Optical transmission measurements
光传播模拟|Light propagation simulation
睡眠脑电|Sleep EEG
体动记录|Actigraphy
睡眠量表|Sleep scales
腺苷|Adenosine
光传输模型|Light transport model
组织学|Histology
脑脊液信号|Cerebrospinal fluid signal
光传输|Light transport
激素|Hormones
氧化应激|Oxidative stress
基因表达|Gene expression
认知行为|Cognitive behavior
眼动|Eye movements
不良事件|Adverse events
运动行为|Motor behavior
认知|Cognition
预测模型|Predictive model
线粒体|Mitochondria
荧光示踪|Fluorescent tracing
单单位|Single-unit recording
蛋白表达|Protein expression
炎症标记|Inflammatory markers
细胞实验|Cell experiments
临床量表|Clinical scales
明暗箱行为|Light–dark box behavior
荧光成像|Fluorescence imaging
神经功能评分|Neurological scores
离体光学测量|Ex vivo optical measurements
热成像|Thermal imaging
免疫荧光|Immunofluorescence
脑内测温|Intracranial temperature measurement
抑郁量表|Depression scales
注意偏向|Attentional bias
步速|Gait speed
运动评分|Motor scores
淀粉样蛋白|Amyloid
激光多普勒|Laser Doppler
未单列|Not reported separately
电生理|Electrophysiology
睡眠|Sleep
脑电|EEG
神经行为|Neurobehavior
前肢行为|Forelimb behavior
任务 fMRI|Task fMRI
结构 MRI|Structural MRI
Y 迷宫|Y-maze
竖杆行为|Pole test behavior
粪便菌群|Fecal microbiota
组织染色|Tissue staining
炎症因子|Inflammatory mediators
怎样区分光照与加热效应？|How can we separate light and heating effects?
脑电、血氧和功能连接为什么会给出不同结果？|Why might EEG, blood oxygenation and connectivity give different results?
注意与记忆改善，应该看哪些指标？|Which outcomes show changes in attention or memory?
单次与重复照射，哪些变化能持续？|Which effects persist after single or repeated sessions?
相同头皮剂量，进入脑内的光一样多吗？|Does the same scalp dose deliver the same light to the brain?
光刺激后，主观睡眠与脑电指标是否同步变化？|Do reported sleep and EEG change together after light stimulation?
应激后，行为改善一定伴随激素下降吗？|Does behavioral improvement after stress always come with lower hormone levels?
帕金森病运动改善，怎样分清光照与其他干预？|How can we isolate the effect of light on motor outcomes in Parkinson’s disease?
早期脑反应，能预测十二周后的认知获益吗？|Can early brain responses predict cognitive improvements at 12 weeks?
抑郁分数下降，怎样判断照光的额外作用？|How can we identify what light adds to depression treatment?
卒中康复中，怎样判断照光带来的额外改善？|How can we identify what light adds to stroke rehabilitation?
联合干预比单独照光多带来什么？|What does combined treatment add to light alone?
同一套光照参数，用在睡眠和清醒时，结果一样吗？|Do the same parameters give similar results during sleep and wakefulness?
脑外伤动物实验比波长，光强应该在哪里匹配？|Where should irradiance be matched in animal TBI wavelength comparisons?
细胞保护能否转化为功能恢复？|Does cellular protection translate into functional recovery?
小鼠照光后，淀粉样斑块变少就意味着记忆或脑网络恢复吗？|Does lower amyloid plaque burden indicate memory or network recovery in mice?
孤独症量表总分下降，孩子和别人的互动也变多了吗？|Do lower autism scale scores also reflect more social interaction?
照光后胶质标记变了，怎样验证神经炎症？|How can glial marker changes after light exposure be linked to neuroinflammation?
阅读进度从「仅收录」到「精读已整理」。「仅收录」表示目前有论文的基本信息。精读笔记标出关键结果的原文页码或图表。|“Citation only” means basic paper details are available. In-depth notes link key findings to the original pages or figures.
启用 JavaScript 后可搜索完整文献库。下方也可直接浏览已整理的论文。|Enable JavaScript to search the full library, or browse the reviewed papers below.
正在载入文献目录……|Loading the library…
打开论文卡片可查文献信息、研究内容和相关笔记。|Open a paper to find its details, findings and notes.
推荐新文献时，可提供 DOI 或原文链接。|Use a DOI or original link when suggesting a paper.
交互对比需要JavaScript。也可以阅读下方文字目录。|Enable JavaScript to compare studies, or browse the list below.
EEG记录脑电，fNIRS测血氧，bbNIRS还可观察oxCCO代谢相关变化，fMRI记录磁共振信号及其相关性，ASL测脑灌注，MEP观察运动通路响应。不同指标分开比较。|EEG records electrical activity, fNIRS measures blood oxygenation and bbNIRS can track changes related to oxCCO. fMRI measures MR signals and their correlations, ASL measures brain perfusion, and MEPs assess motor pathway responses. Compare each measure separately.
当前浏览器不支持 WebGPU，仍可直接查证据。|WebGPU is unavailable in this browser. Direct search is still available.
阅读入口暂未载入，请刷新重试。|Reading links did not load. Refresh to try again.
再次查找|Search again
已复制所列文献的链接。|Link to these papers copied.
已移除这篇文献。|Paper removed.
已将分享文献存入本机。|Shared papers saved in this browser.
一次可对比 5 篇。|You can compare up to five papers.
这篇论文暂未匹配到文献库记录。|This paper could not be matched in the library.
研究对比目录暂未载入。|The comparison list did not load.
摘要，辐照度与剂量口径|Abstract, irradiance and dose definitions
账户登录|Sign in
查找本专题论文|Find papers in this topic
没有匹配论文，试试更短的词或 DOI。|No papers match. Try a shorter search or a DOI.
修改论文列表|Edit the paper list
关注本专题|Follow this topic
关注本问题|Follow this question
关注保存在此浏览器。|Followed topics are saved in this browser.
关注后，再来可看到新增论文、参数和笔记。|Follow to see new papers, parameters and notes on your next visit.
已关注，从本次开始比较。|Followed. Updates will be tracked from now on.
已读完当前更新。|You’re up to date.
标为已读|Mark as read
本次更新已读。|Updates marked as read.
取消关注|Unfollow
已取消关注。|Unfollowed.
我关注的专题和问题|Followed topics and questions
浏览器未能保存关注设置。|Your follow settings could not be saved.
当前浏览器无法读取关注设置。|Your follow settings could not load.
请选择一个时间条件：每点照射多久、整次用了多久，或累计点亮多久|Choose time per site, elapsed session time, or total light-on time
尚未支持该复合单位，请换成mW、mW/cm²、J/cm²或分钟|That compound unit is unsupported. Use mW, mW/cm², J/cm² or minutes
尚未自动应用排除口径，请直接选择需要的口径|Exclusions are not applied automatically. Select the measurement basis you want
平均值与峰值请分别查询，避免把两个口径合成一个条件|Search separately for average and peak values
请为该口径的数值写明单位|Include a unit for this value
同一参数有多个数值或口径，请分开查询|Search separately for different values or measurement bases
该数值的限定没有对应筛选项，请明确参数名称或分开查询|This qualifier has no matching filter. Specify the parameter or search separately
该参数的平均或峰值口径尚不能筛选，请明确参数名称|Peak and average filters need a specific parameter
辐照度|Irradiance
能量密度|Fluence
照射时长|Exposure duration
疗程与次数|Schedule and session count
排除条件尚未自动应用，请核对筛选；当前结果不保证满足排除要求。|Exclusions are not applied automatically. Check the filters against your intended exclusions.
检索可列出研究用过的参数；研究条件不同，不能据此自动判定最佳方案。|Search shows parameters used in published studies. Study conditions vary, so the results cannot identify an optimal protocol.
结果见各研究卡，请结合对象、剂量和对照阅读。|Read each study’s results alongside its population, dose and controls.
请改写为对象、波长、靶点、剂量或疗程。|Enter a population, wavelength, target, dose or schedule.
正在载入研究……|Loading studies…
正在加载证据……|Loading evidence…
正在载入参数分布……|Loading the parameter chart…`.split("\n").map(line=>line.split("|")));

// The source language stays in the document and data files. Localize only public UI.
for(const [zh,en] of translations)if(!labels.has(zh))labels.set(zh,en);
const key='cangjingge-ui-language';
const home=document.querySelector('.atlas-home');
const toolbar=document.querySelector('#quarto-header .quarto-navbar-tools');
const root=new URL('../',import.meta.url);
const detailLabels=new Map([
 [
  "查看更多参数记录",
  "Show more parameter records"
 ],
 [
  "阅读范围：",
  "Reading scope: "
 ],
 [
  "睡眠与光刺激",
  "Sleep & tPBM"
 ],
 [
  "研究方向",
  "Research areas"
 ],
 [
  "tES 刺激参数与脑网络相关论文",
  "Papers on tES parameters and brain networks"
 ],
 [
  "查看李智林的个人主页",
  "View Zhilin Li’s profile"
 ],
 [
  "查看贾海的个人主页",
  "View Hai Jia’s profile"
 ],
 [
  "对比本页研究",
  "Compare these studies"
 ],
 [
  "全部问题",
  "All questions"
 ],
 [
  "问题更新",
  "Question updates"
 ],
 [
  "对比两项研究",
  "Compare both studies"
 ],
 [
  "编辑问题页",
  "Edit this question"
 ],
 [
  "修改这页内容",
  "Edit this page"
 ],
 [
  "发布于",
  "Published"
 ],
 [
  "安全与临床转化",
  "Safety and clinical translation"
 ],
 [
  "赵晨光，北京脑科学与类脑研究所副研究员。主要研究视觉注意、神经血氧耦合与经颅光生物调节，结合 EEG–fNIRS 等多模态记录方法探索非侵入性神经调控的作用机制。",
  "Chenguang Zhao is an associate investigator at the Chinese Institute for Brain Research, Beijing. He studies visual attention, neurovascular coupling and transcranial photobiomodulation. He combines EEG and fNIRS to investigate how noninvasive neuromodulation works."
 ],
 [
  "帕金森病研究中，照光后脑内指标改善，能说明患者运动也改善了吗？",
  "In Parkinson's disease, do improved brain markers after light stimulation imply better motor performance?"
 ],
 [
  "急性发作减轻，停光后也会少发作吗？",
  "If acute seizures improve, do seizures also become less frequent after stimulation stops?"
 ],
 [
  "照光后痛反应的变化能维持多久？",
  "How long do changes in pain responses last after light stimulation?"
 ],
 [
  "三项大鼠研究分别覆盖急性发作、脑电放电和照射期行为。要检验效果能否维持，需要预先设定停光后的观察窗。",
  "Three rat studies examined acute seizures, EEG discharges and behavior during illumination. To test whether the effects persist, specify the observation period after stimulation in advance."
 ],
 [
  "小鼠的机械痛阈在照光后 6 小时仍较对照高，24 小时已恢复。大鼠实验只观察注射后的第一个小时，无法据此比较两种照射方案的持续时间。",
  "In mice, the mechanical pain threshold was still higher than in controls after 6 hours and had returned to baseline by 24 hours. The rat study only tracked the first hour after injection, so the duration of the two effects cannot be compared."
 ],
 [
  "不能直接推断。要把脑内变化和运动表现放在同一批受试者身上追踪，还要检验真刺激组是否比假刺激组改善更多。",
  "Not necessarily. Track brain markers and motor performance in the same participants and test whether the active group improves more than the sham group."
 ],
 [
  "先看计时从哪里开始，再看测的是哪种反应。小鼠实验中，照光后 6 小时仍能测到机械痛阈升高，24 小时已回到基线。另一项大鼠实验只追踪了注射致痛剂后的 1 小时。",
  "Check when timing starts and what response was measured. In mice, the mechanical pain threshold remained elevated at 6 hours and returned to baseline at 24 hours. One rat study tracked only the first hour after injection of the pain-inducing agent."
 ],
 [
  "还不能这样推断。要看研究数的是哪种发作，尤其要看最后一次照光之后还观察了多久。",
  "We cannot conclude that yet. Check which seizure types were counted and how long observation continued after the last exposure."
 ]
]);
const page=location.pathname.slice(root.pathname.length).replace(/index\.html$/,'');
const dailyPage=page==='notes/daily.html';
const questionList=page==='notes/questions.html';
const articleContents=new Map([
  ["把研究放在一起看", "Comparing the studies"],
  ["做实验时看什么", "Design considerations"],
  ["相关研究", "Related studies"],
  ["对实验设计有什么用", "Implications for study design"],
  ["Tsai · 2020：诱发后一小时的发作评分能说明什么？", "Tsai · 2020: What do seizure scores in the first hour after induction tell us?"],
  ["You · 2025：放电减少，行为发作也会减少吗？", "You · 2025: Do fewer discharges mean fewer behavioral seizures?"],
  ["Dos Santos Cardoso · 2025：照光期间发作较少，停光后还会维持吗？", "Dos Santos Cardoso · 2025: Does the reduction in seizures persist after illumination ends?"],
  ["Pires de Sousa · 2016：照光后 6 小时的机械痛阈还有变化吗？", "Pires de Sousa · 2016: Is the mechanical pain threshold still altered at 6 hours?"],
  ["Wang · 2026：照光后再诱发疼痛，观察窗从何时算起？", "Wang · 2026: When does observation begin if pain is induced after illumination?"]
]);
const deep=/^(?:notes\/issues\/2026-12-27-parkinson-motor-markers|research\/questions\/(?:seizure-endpoints|pain-response-timing))\.html$/.test(page);
const guide=questionList||/^research\/(?:$|(?:topic-[^/]+|history[^/]*|personalized-networks|tpbm|eeg-cognition|tpbm-questions)\.html$)/.test(page);
let guideLabels,evidenceLabels;
const landing=guide||['','library/','library/wechat.html','library/record.html','notes/','notes/questions.html','notes/daily.html','research/','research/tpbm.html','research/ask.html','research/tpbm-parameters.html','research/tpbm-compare.html','research/reading-intake.html','people/','publications/','join/'].includes(page);
const sourceLang=document.documentElement.lang||'zh';
const originalTitle=document.title;
const originals=new WeakMap();
const fields=['aria-label','placeholder','title','alt','label'];
const excluded=(questionList||page==='notes/daily.html'?'' :page==='notes/'?'.listing-description,':'.listing-description,.listing-title,')+'.lang-switch,script,style,code:not(pre.text>code),pre:not(.text),kbd,textarea,[contenteditable],.saved-popover a,.aa-Item,.aa-InputWrapper,.topic-doi,.basket-list a,[translate=no]';
const studyId=document.querySelector('#study-reading-links')?.dataset.study;
const sections='.tp-study-fields,#结果怎么看,#对实验设计有什么用';
const chrome=(deep?'#title-block-header,main>p,main>section>p:last-child,':'')+(studyId?'#怎么做,#结果怎么看,#对实验设计有什么用,':'')+'.tp-study-fields,.tp-study-actions,.meeting-copy,.study-flags,#quarto-header,footer,.basket-dialog,.basket-message,.aa-DetachedContainer,#quarto-back-to-top,.zk-related-reading,.basket-add,#TOC,.research-tools,.topic-bibliography,#topic-updates,[data-topic-overview],.zk-reading-links,.record-citations';
let lang='zh';
try{if(localStorage.getItem(key)==='en')lang='en';}catch{}

const countLabels = [
  [/^匹配 ([\d,]+) 条，共 ([\d,]+) 条$/, '$1 of $2 papers'],
  [/^查看实验组参数（(\d+) 组或阶段）$/, 'View study parameters ($1 groups or phases)'],
  [/^对象、疗程与其他记录（(\d+)）$/, 'Population, schedule and other records ($1)'],
  [/^待核字段（(\d+)）$/, 'Fields to verify ($1)'],
  [/^查看 (\d+) 篇研究 · (\d+) 条记录$/, 'View $1 studies · $2 records'],
  [/^再显示 (\d+) 条$/, 'Show $1 more'],
  [/^已选 1 项$/, '1 filter applied'],
  [/^已选 (\d+) 项$/, '$1 filters applied'],
  [/^已选对比 · (\d+ \/ 5)$/, 'Selected for comparison · $1'],
  [/^已选 (\d+ \/ 5) 条参数记录$/, 'Selected study groups · $1'],
  [/^待核对的记录\s*·\s*(\d+) 条(?: · (\d+) 条论文参数说明待核对)?$/, (_, count, notes) => count + ' records to verify' + (notes ? ' · ' + notes + ' paper-level notes to verify' : '')],
  [/^(\d+) 条已核参数记录 · (\d+) 条待核记录$/, '$1 verified records · $2 to verify'],
  [/^(\d+) 条参数记录还需核对$/, '$1 parameter records to verify'],
  [/^(\d+) 条论文参数说明待核对$/, '$1 paper-level notes to verify'],
  [/^找到 (\d+) 篇已整理全文的论文、(\d+) 条附原文出处的参数记录。(?:另有 (\d+) 篇文献可核对。)?$/, (_, papers, records, extra) => papers + (+papers===1?' paper':' papers')+' with reviewed full text · '+records+(+records===1?' source-linked record':' source-linked records') + (extra ? ' · ' + extra + (+extra===1?' additional paper to check':' additional papers to check') : '')],
  [/^文献中的参数说明 · (\d+) 条$/, 'Parameters reported in the paper · $1 records'],
  [/^已在同一实验组逐项核对 (\d+) 个条件。/, 'Checked $1 conditions within each study group.'],
  [/^找到 (\d+) 条完全匹配。$/, 'Found $1 exact matches.'],
  [/^未解析条件：(.+)；以下结果未按这些条件筛选。$/, 'These conditions were not applied: $1.'],
  [/^无法解析：(.+)。$/, 'Unrecognized: $1.'],
  [/^请回原文核对「(.+)」，当前筛选尚未覆盖这些时间条件。$/, 'Check these timing conditions in the paper: $1. They are not applied as filters.'],
  [/^(完全匹配|部分匹配|含待核|条件) (\d+)$/, (_, label, n) => (labels.get(label) || 'Conditions') + ': ' + n],
  [/^已导出 (\d+) 篇引用。$/, 'Exported $1 citations.'],
  [/^图中 ([\d,]+) 个实验组 · ([\d,]+) 篇文献。$/, '$1 study groups from $2 papers.'],
  [/^此处有 (\d+) 个实验组，可用下方列表查看各组。$/, '$1 study groups overlap here. Use the list below to view them.'],
  [/^已联动下方结果 · (\d+) 组$/, 'Results filtered to $1 groups'],
  [/^(\d+) 组$/, '$1 groups'],
  [/^(\d+) 条记录$/, '$1 records'],
  [/^(\d+) 天 · (\d+) 条推荐$/, '$1 dates · $2 recommendations'],
  [/^共 (\d+) 期荐读$/, '$1 reading guides'],
  [/^PubMed 页面 · (\d+)$/, 'PubMed · $1'],
  [/^PMC 原文 · (PMC\d+)$/, 'Full text on PMC · $1'],
  [/^按头皮点位和实验方法筛选 · (.+)$/, (_, value) => 'Filter by scalp location and method · ' + enParts(value)],
  [/^去掉“(.+?)”后可查 (\d+) 条记录$/, (_, filter, n) => 'Remove “' + enParts(filter) + '” to see ' + n + ' records'],
  [/^([^，]+)，(\d+) 篇$/, (_, label, n) => enParts(label) + ', ' + n + ' papers'],
  [/^([\d.]+) nm，([^，]+)，(\d+) 篇$/, (_, wavelength, kind, n) => wavelength + ' nm, ' + enParts(kind) + ', ' + n + ' papers'],
];
function enParts(text) {
  if(labels.has(text))return labels.get(text);
  return text.split(' · ').map(part => {
    const direct=labels.get(part);
    if(direct)return direct;
    const pair=part.match(/^([^：]+)：(.*)$/);
    if(pair&&labels.has(pair[1]))return labels.get(pair[1])+': '+(labels.get(pair[2])||pair[2]);
    return part;
  }).join(' · ');
}
const filterNames={检索:'Search',方向:'Area',主题:'Topic',进度:'Reading status',合集:'Collection'};
function runtimeLabel(text, el) {
  if(text.startsWith('★ 我的方案'))return text.replace('我的方案','My plan').replace('平均辐照度','Mean irradiance').replace('单次能量密度','Radiant exposure').replace('面积','Area');

  if(/^先查看 \d+ 条。/.test(text))return 'Showing the first '+text.match(/\d+/)[0]+' records. Open the parameter filters for more.';
  if(el.matches('.listing-date')&&text==='笔记于')return 'Note dated';
  if(/^[\d.]+ (秒|分钟)$/.test(text))return text.replace('秒','s').replace('分钟','min');
  if(el.matches('.recommendation-meta dd')&&text.includes(' · '))return enParts(text);
  for(const [pattern, replacement] of countLabels) {
    if(pattern.test(text))return text.replace(pattern,replacement);
  }
  const choice=text.match(/^(展开全部参数和出处|测温出处)（(.+)）$/);
  if(choice)return labels.get(choice[1])+' ('+enParts(choice[2])+')';
  const prefixed=text.match(/^(移除条件|移除检索|阅读进度|作者|未筛选|请修正数值范围)：\s*(.+)$/);
  if(prefixed) {
    const prefix={移除条件:'Remove filter',移除检索:'Remove search',阅读进度:'Reading status',作者:'Authors',未筛选:'Not applied',请修正数值范围:'Check the numeric range for'}[prefixed[1]];
    return prefix+': '+(prefixed[1]==='作者'||prefixed[1]==='移除检索'?prefixed[2]:enParts(prefixed[2]));
  }
  if(el.matches('.zk-catalog-filter-chip,#parameter-filter-chips button')) {
    const chip=text.match(/^(移除)?([^：×]+)(?:：(.+?))?(（检查格式）)?( ×)?$/);
    if(chip) {
      const [,remove,field,value,invalid,close]=chip;
      const isQuery=field==='检索'||field==='靶点'||field==='题名 / DOI / PMID';
      const label=filterNames[field]||labels.get(field)||field;
      return (remove?'Remove filter: ':'')+label+(value?': '+(isQuery?value:enParts(value)):'')+(invalid?' (check format)':'')+(close||'');
    }
  }
  const picked=text.match(/^(加入|移除) (.+)$/);
  if(picked&&el.matches('#tpbm-workbench button,#parameter-picked button,#evidence-picked button'))return (picked[1]==='加入'?'Add to comparison: ':'Remove from comparison: ')+picked[2];
  const suffix=text.match(/^(.+)文献$/);
  if(el.matches('#catalog-view-title h2')&&suffix&&labels.has(suffix[1]))return labels.get(suffix[1])+' papers';
  if(text.startsWith('＋ '))return '+ '+enParts(text.slice(2));
  if(text.startsWith('论文解读：'))return 'Paper notes: '+text.slice('论文解读：'.length);
  if(text.startsWith('打开论文 · '))return 'Open the paper · '+text.slice('打开论文 · '.length).replace(/^正文/,'Full text').replace(/^摘要/,'Abstract').replace(/^方法/,'Methods').replace(/^PDF 第 ([\d–-]+) 页/, 'PDF p. $1');
  if(text.startsWith('PubMed 类型 · '))return 'Publication type · '+text.slice(12).split(' / ').map(enParts).join(' / ');
  if(text.includes(' · ')||text.includes('：'))return enParts(text);
  return text;
}


// Quarto uses the same sort key for both directions. Preserve that key
// separately so the select can restore ascending and descending independently.
const noteSort=document.getElementById('listing-notes-sort');
if(noteSort){
  for(const o of noteSort.options){
    if(!o.dataset.direction)continue;
    o.dataset.sortKey=o.value;
    if(o.dataset.direction==='desc')o.value+='-desc';
  }
  noteSort.onchange=()=>{
    const item=noteSort.selectedOptions[0];
    if(item?.dataset.sortKey)window['quarto-listings']['listing-notes'].sort(item.dataset.sortKey,{order:item.dataset.direction});
  };
}
function english(text,el){
  if(text==='该页面内容')return 'On this page';
  if(detailLabels.has(text))return detailLabels.get(text);
  if(deep&&el.closest('#TOC')&&articleContents.has(text))return articleContents.get(text);
  if(deep&&el.matches('.date'))return text.replace(/(\d+)年(\d+)月(\d+)日/,'$1-$2-$3');
  if(el.matches('[data-flag]')&&text.includes(' · ')){
    const i=text.indexOf(' · ');
    return english(text.slice(0,i),el)+' · '+description(text.slice(i+3),true);
  }
  if(el.closest('.tp-card,#evidence-results,#tpbm-workbench,.tp-table,.tp-selected')){
    const authors=text.replace('刘欣彤等','Liu et al.').replace('（水下创伤）',' (underwater trauma)').replace(/([A-Za-zÀ-ž])\s*等(?=\s*(?:·|：|$))/g,'$1 et al.');
    if(authors!==text)return english(authors,el);
    const scope=text.match(/^(?:阅读范围：|Reading scope:\s*)(.+)$/);
    if(scope)return 'Reading scope: '+description(scope[1],true);
  }
  if(text==='快速检索 / Quick search (Ctrl+K)')return 'Quick search (Ctrl+K)';
  if(text==='快速检索 / Quick search')return 'Quick search';
  if(text.endsWith('810 nm 和 1064 nm 光刺激，运动皮层有什么反应？'))return (text.startsWith('论文解读')?'Paper notes: ':'')+'How does motor cortex respond to 810 and 1064 nm?';
  if(el.matches('.overview-dot')&&text.endsWith(' 组'))return text.replace(/ (\d+) 组$/,(_,n)=>' '+n+(n==='1'?' group':' groups'));
  if(el.matches('.basket-add')&&/^(取消)?收藏：/.test(text)){
    const title=el.closest('[data-index]')?.querySelector('.listing-title')?.dataset.uiEn;
    if(title)return (text.startsWith('取消')?'Unsave: ':'Save: ')+title;
    if(/[\u4e00-\u9fff]/.test(text.split('：').slice(1).join('')))return text.startsWith('取消')?'Remove this paper from saved papers':'Save this paper';
  }
  if(el.matches('[data-methods=zh]'))return 'Chinese';
  if(text==='。')return '.';
  if(text==='发表版本：')return 'Versions: ';
  if(text.startsWith('成员关联：'))return 'Team member: '+text.slice(5).split('、').map(n=>labels.get(n.trim())||n.trim()).join(', ');
  if(/预印本（\d{4}）/.test(text))return text.replace(/预印本（(\d{4})）/,'preprint ($1)');
  if(text.startsWith('笔记于 '))return text.replace(/^笔记于 /,'Note · ').replace(/年|月/g,'-').replace('日','');
  if(text.includes('duty cycle, 假刺激'))return text.replace('假刺激','sham');
  if(text==='藏经阁 Cangjingge')return 'Cangjingge';

  if(text==='在家照光半年，怎么测认知变化？')return 'How should cognition be measured after six months of home illumination?';
  if(text==='戴同样的头盔，怎么测出经颅光刺激对认知有没有帮助？')return 'How can identical helmets reveal a cognitive benefit from light?';
  if(text==='PI 邮报导读')return 'PI reading guides';
  if(text==='经颅光刺激往期导读')return 'Earlier tPBM guides';
  if(guide&&text==='、')return ', ';
  if(/^\d+(?: \/ \d+)? 篇论文$/.test(text))return text.replace('篇论文','papers');
  if(text==='公开正文｜表 3–4 已复核')return 'Public full text · Tables 3–4 checked';
  if(text==='公开正文｜结果段已复核')return 'Public full text · Results checked';
  if(text==='公开正文｜综述')return 'Public full text · Review';
  if(text==='全文与图注')return 'Full text and figure legends';
  if(text==='仅核对书目信息')return 'Citation only';
  if(text==='作者接收稿')return 'Accepted manuscript';
  if(evidenceLabels?.has(text))return evidenceLabels.get(text);
  if(guideLabels?.has(text))return guideLabels.get(text);
 if(text==='含相关参数，具体组别见原文研究设计。')return 'Relevant parameters are reported. Check the original design for arm details.';
  if(el.closest('#evidence-results')){
    const comparison=text.match(/^对比这 (\d+) 篇论文$/);
    if(comparison)return 'Compare '+comparison[1]+' studies';
    const authors=text.replace(/([A-Za-zÀ-ž][\wÀ-ž.'-]*)\s*等(?=\s*(?:·|：|$))/g,'$1 et al.');
    if(authors!==text)return authors.replace('：',': ');
  }
  const id=el.closest('[data-review-id]')?.dataset.reviewId||studyId;
  if(id){
    const v=text.replace(/（$/,'');
    const t=studyText(id,v,true);
    if(t!==v)return t+(v!==text?' (':'');
    if(studyId){
      const title={'怎么做':'Methods','结果怎么看':'Findings','对实验设计有什么用':'Implications and limitations','接着读':'Further reading','）':')'}[text];
      if(title)return title;
    }
  }
  if(el.closest('.digest-heading')){
    if(text==='摘要阅读')return 'Abstract only';
    if(text==='全文阅读')return 'Full text';
  }
  if(text==='复制组会笔记 (MD)'&&el.matches('.meeting-copy'))return 'Copy meeting notes (Markdown)';
  if(text==='经颅光刺激'&&el.closest('button,.btn'))return 'tPBM';
  if(text==='背外侧前额叶'&&el.matches('[data-site]'))return 'DLPFC';
  if(text==='波长、辐照度与时长齐全'&&el.matches('[data-method]'))return 'λ, irradiance & duration';
  const wording=description(text,true);
  if(wording!==text&&el.closest('.research-tools,.tp-card,#tpbm-workbench,.tp-study-fields,.record-fields,#catalog-record,.record-evidence,main select'))return wording;
  if(el.closest('.tp-study-fields dd'))return text;
  if(el.closest('.tool-tabs')){
    const short={'证据检索':'Evidence','研究对比':'Compare','实验参数':'Parameters','参数图谱':'Parameters'}[text];
    if(short)return short;
  }
  if(el.closest('.record-actions,.research-tools')){
    const short={'加入对比 ＋':'Compare +','已加入对比':'Added','查看参数与图表':'Study details','复制组会笔记 (MD)':'Copy notes','保存当前检索':'Save search','清空条件':'Reset','清空筛选':'Reset','查看结果':'Results','加入参数对比':'Compare +','加入组间对比':'Compare +','加入研究对比':'Compare +'}[text];
    if(short)return short;
  }
  if(text==='经颅光刺激'&&el.closest('.home-samples'))return 'tPBM';
  if(text==='保存检索'&&el.closest('.home-saved'))return 'Saved';
  if(text==='文献库'&&el.closest('.home-modes'))return 'Papers';
  if(el.closest('.atlas-tools')){
    if(text==='研究专题')return 'Research topics';
    if(text==='每日推荐')return 'Daily reading';
    if(text==='领域动态')return 'Field updates';
    if(text==='按推荐日期读论文')return 'Browse papers by date';
  }
  if(text==='NEUROMODULATION')return 'RESEARCH COLLECTION';
  if(text==='题名、DOI 或实验条件')return 'Title, DOI or protocol';
  if(text==='题名、作者、期刊、年份、DOI、PMID 或文献 ID')return 'Title, author or DOI';
  if(text==='输入题名、DOI 或实验条件')return 'Title, DOI or protocol';
  if(text==='按研究问题浏览'&&page==='notes/')return ' Browse by question';
  if(text==='。'&&page==='notes/'&&el.querySelector('a[href*="questions"]'))return '.';
  if(text==='经颅光刺激'&&el.closest('.tool-breadcrumb'))return 'tPBM';
  if(text==='经颅光刺激'&&el.closest('.quarto-category,.category'))return 'tPBM';
  if(el.matches('#recommendation-topic option'))return ({'经颅光刺激':'tPBM','经颅磁刺激':'TMS','经颅电刺激':'tES','经颅静磁刺激':'Static magnetic stimulation','经颅超声':'Transcranial ultrasound'})[text]||labels.get(text)||text;
  if(el.tagName==='OPTION'){
    const match=text.match(/^(\d+\.\d+ )?(.+?) ([(][\d,]+[)])$/);
    if(match&&labels.has(match[2]))return (match[1]||'')+labels.get(match[2])+' '+match[3];
  }
  if(labels.has(text))return labels.get(text);
  if(!/[\u3400-\u9fff]/.test(text))return text;
  if(el.matches('[role=status],.tool-feedback')){
    if(/^找到 \d+ 篇已整理全文/.test(text))return runtimeLabel(text,el);
    const messages=text.split(/(?<=。)(?=\s*\S)/);
    if(messages.length>1)return messages.map(message=>english(message.trim(),el)).join(' ');
  }
  const dynamic=runtimeLabel(text,el);
  if(dynamic!==text)return dynamic;
  return text
    .replace(/^已选 (\d+) \/ 5 篇$/,'Selected $1 / 5')
    .replace(/^([\d,]+) 条记录 · 已标波长 (.+)$/,'$1 records · $2')
    .replace(/^查看 ([\d,]+) 篇研究$/,'View $1 studies')
    .replace(/^图中 ([\d,]+) 个实验组 · ([\d,]+) 篇文献。另有 ([\d,]+) 条记录缺少同组、可核对的参数组合。$/,'$1 study arms from $2 papers. Another $3 records lack verified parameter pairs for the same arm.')
    .replace(/^成员关联：/,'Team member: ')
    .replace(/^收藏文献（(\d+)）$/,'Saved ($1)')
    .replace(/^移除检索 (.*)$/,'Remove search $1')
    .replace(/^在完整文献库中查「(.*)」$/,'Search the library for “$1”')
    .replace(/^([\d,]+) 天 · ([\d,]+) 条推荐$/,(_,days,n)=>days+(days==='1'?' day':' days')+' · '+n+(n==='1'?' recommendation':' recommendations'))
    .replace(/^共 ([\d,]+) 条文献$/,'$1 references')
    .replace(/^(\d+) \/ (\d+) 篇研究 · 全文整理 · 可选 1–5 篇对比$/,'$1 of $2 full-text studies · Compare up to 5')
    .replace(/^(\d+) 条参数记录 · (\d+) 篇研究$/,'$1 parameter records · $2 studies')
    .replace(/^研究对比（(\d+ \/ 5)）$/,'Compare ($1)')
    .replace(/^\+(\d+) 个主题$/,'+$1 topics')
    .replace(/^收藏：/,'Save: ').replace(/^取消收藏：/,'Unsave: ')
    .replace(/^(\d+) 项成果 · 已发表 (\d+) · 预印本 (\d+)$/,'$1 works · $2 published · $3 preprints')
    .replace(/^已发表 (\d{4})$/,'Published $1').replace(/^预印本 (\d{4})$/,'Preprint $1')
    .replace(/^原文 · DOI:/,'Source · DOI:')
    .replace(/^(\d+)年(\d+)月(\d+)日$/,(_,y,m,d)=>[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-'));
}
// Record the text we wrote. If a component re-renders, its new value takes precedence.
function localize(node,field=''){
  const el=field?node:node.parentElement;
  if(!el)return;
  if(dailyPage&&lang==='zh'&&!originals.has(node))return;
  const value=field?el.getAttribute(field):node.data;
  if(!value?.trim()||el.closest(excluded))return;
  const record=originals.get(node);
  const prev=record?.[field];
  const source=prev?.written===value?prev.source:value;
  const trimmed=source.trim();
  const alternate=field==='aria-label'?el.getAttribute('data-ui-en-label'):field==='title'?el.getAttribute('data-ui-en-title'):field?'':el.getAttribute('data-ui-en');
  const translated=lang==='en'&&dailyPage&&el.matches('.meeting-copy')&&trimmed==='复制组会笔记 (MD)'?
    'Copy meeting notes (Markdown)':lang==='en'&&!el.closest('[data-original-zh]')?
    (alternate&&alternate!==trimmed?alternate:english(trimmed,el)):trimmed;
  let next=source.replace(trimmed,()=>translated);
  if(!field&&el.closest('#evidence-results [data-review-id]')&&el.matches('p,dd,span')&&/\p{Script=Han}/u.test(translated)&&trimmed.length>12){
    el.classList.toggle('cn-original',lang==='en');
  }
  if(guide&&lang==='en'&&!field&&el.closest('main p, main li, main td, main blockquote')){
    if(next==='、'||next==='，')next=', ';
    if(next==='。')next='.';
    if(next==='：')next=' ';
    if(trimmed.startsWith('。')&&/^[A-Z]/.test(next))next='. '+next;
    // Chinese prose often has no space between a bold phrase and its neighbors.
    if(node.previousSibling?.nodeType===1&&/^[\w“—(]/.test(next))next=' '+next;
    if(node.nextSibling?.nodeType===1&&/[\w.,?”)—]$/.test(next))next+=' ';
  }
  if(lang==='en'&&!field&&!el.closest('[data-original-zh]')){
    next=next.replace(/\u3000/g,' ').replace(/([A-Za-z])’\s*(?=[A-Za-z])/g,"$1'").replace(/、/g,', ').replace(/([^\s])·/g,'$1 ·').replace(/·([^\s])/g,'· $1');
    if(!/\p{Script=Han}/u.test(next))next=next.replace(/。/g,'.');
  }
  if(next===value)return;
  const memory=record||{};
  memory[field]={source,written:next};originals.set(node,memory);
  if(field)el.setAttribute(field,next);
  else{
    if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value;
    node.data=next;
  }
}
// Do not walk archived days, filtered cards or a closed article's body.
// Restore the current language when a result is shown or opened, including
// deep links, keyboard navigation and articles opened before a switch.
const inactiveDaily='.recommendation-day[hidden],.recommendation-source[hidden],.recommendation-card[hidden],.recommendation-entry > details:not([open]) > .recommendation-text';
if(dailyPage){
 const results=document.getElementById('recommendation-results');
 const reveal=node=>{
   if(!node.closest(inactiveDaily))apply(node);
 };
 // The toggle event may arrive after a frame. Apply the current locale
 // in the mutation microtask, before the opened content is painted.
 if(results)new MutationObserver(changes=>{
   for(const {target} of changes){
     if(target.open&&target.matches('.recommendation-entry > details')){
       const body=target.querySelector('.recommendation-text');
       if(body)reveal(body);
     }
   }
 }).observe(results,{attributes:true,subtree:true,attributeFilter:['open']});
 document.addEventListener('cangjingge:recommendation-shown',event=>reveal(event.detail));
}
function apply(node){
  if(node.nodeType===3){localize(node);return;}
  if(node.nodeType!==1||node.matches(excluded))return;
  if(dailyPage&&node.matches(inactiveDaily)){
    for(const nav of node.querySelectorAll('nav[aria-label]'))localize(nav,'aria-label');
    // Keep the copy action and its accessible name ready for keyboard users.
    for(const copy of node.querySelectorAll('.meeting-copy')){
      localize(copy,'aria-label');
      localize(copy,'title');
      if(node.classList.contains('recommendation-text'))apply(copy.firstChild);
    }
    return;
  }
  for(const attr of fields)if(node.hasAttribute(attr))localize(node,attr);
  for(const child of node.childNodes)apply(child);
}
document.addEventListener('cangjingge:note-title',event=>{
 if(lang==='en')apply(event.detail);
});
function eligible(node){
  const el=node.nodeType===3?node.parentElement:node;
  if(dailyPage&&el?.closest?.(inactiveDaily)&&!el.closest('.meeting-copy'))return false;
  return el?.closest?.(chrome)||(landing&&el?.closest?.('main,.zk-team-page'));
}
const observer=new MutationObserver(records=>{
  for(const record of records){
    if(record.type==='childList'){
      for(const node of record.addedNodes)if(node.isConnected&&eligible(node))apply(node);
    }else{
      const field=record.attributeName||'';
      const previous=originals.get(record.target)?.[field];
      const value=field?record.target.getAttribute(field):record.target.data;
      if(previous&&previous.written===value)continue;
      if(eligible(record.target))localize(record.target,field);
    }
  }
});
let revision=0;
const originalButton=document.createElement('button');
originalButton.type='button';originalButton.translate=false;originalButton.className='btn btn-outline-primary';
if(studyId)document.querySelector('.tp-study-actions p')?.append(' ',originalButton);
function original(on){
  originalButton.setAttribute('aria-pressed',String(on));
  originalButton.textContent=on?'Back to English':'View original Chinese';
  if(studyId)for(const el of document.querySelectorAll(sections)){
    el.toggleAttribute('data-original-zh',on);
    el.lang=on||lang==='zh'?'zh':'en';
    apply(el);
  }
}
originalButton.onclick=()=>original(originalButton.getAttribute('aria-pressed')!=='true');
async function change(next){
  const request=++revision;
  if(page==='notes/'){
    for(const title of document.querySelectorAll('#listing-notes .listing-title')){
      const card=title.closest('.card-body');
      if(!card)continue;
      card.classList.add('note-cn');
      const original=card.querySelector('.listing-description')?.textContent.trim().match(/^英文题名\s*(.+)$/)?.[1];
      if(!title.dataset.uiEn&&original&&!original.endsWith('…'))title.dataset.uiEn=original;
      if(!title.dataset.uiEn)title.dataset.langOriginal='zh';
    }
  }
  if(next==='en'&&page==='notes/daily.html'){
    try{evidenceLabels=(await dictionary(()=>import('./digest-english.mjs'),()=>import('./digest-english.mjs?retry=1'))).evidenceLabels}
    catch(error){console.warn('English digest unavailable',error)}
    if(request!==revision)return;
  }
  if(next==='en'&&guide){
    try{guideLabels=(await dictionary(()=>import('./topic-english.mjs'),()=>import('./topic-english.mjs?retry=1'))).topicEnglish}
    catch(error){console.warn('Topic translation unavailable',error)}
    if(request!==revision)return;
  }
  if(next==='en'&&(/^(?:library\/tpbm\/|research\/(?:ask|tpbm-parameters|tpbm-compare)\.html)/.test(page)||
     (page==='library/record.html'&&document.querySelector('.catalog-evidence[open],.catalog-evidence select')))){
    try{await loadEnglish()}catch(error){console.warn('English study text unavailable',error)}
    if(request!==revision)return;
  }
  observer.disconnect();
  lang=next;
  const en=lang==='en';
  originalButton.hidden=!en;
  if(studyId){
    originalButton.setAttribute('aria-pressed','false');
    originalButton.textContent='View original Chinese';
    for(const el of document.querySelectorAll(sections)){
      el.removeAttribute('data-original-zh');
      el.lang=lang;
    }
  }
  document.documentElement.lang=en?'en':sourceLang;
  document.documentElement.setAttribute('xml:lang',document.documentElement.lang);
  document.documentElement.dataset.ui=lang;
  const title=originalTitle.split(' – ')[0];
  const paperTitle=page==='library/record.html'?document.querySelector('#catalog-record')?.dataset.paperTitle:'';
  document.title=en?(home?'Neuromodulation Library · Cangjingge':(paperTitle||detailLabels.get(title)||guideLabels?.get(title)||labels.get(title)||title)+' · Cangjingge'):(paperTitle?paperTitle+' – 藏经阁 Cangjingge':originalTitle);
  for(const button of switcher.children)button.setAttribute('aria-pressed',String(button.lang===lang));
  const roots=dailyPage?'#quarto-header,footer,.basket-dialog,.basket-message,.aa-DetachedContainer,#quarto-back-to-top,main':chrome+(landing?',main,.zk-team-page':'');
  for(const root of document.querySelectorAll(roots)){
    if(!root.parentElement?.closest(roots))apply(root);
  }
  if(!landing){
    document.querySelector('main')?.setAttribute('lang',sourceLang);
  }
  if(en)observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:fields,characterData:true});
  document.dispatchEvent(new CustomEvent('cangjingge:language',{detail:lang}));
}
// Keep the original article intact when only the introduction is translated.
if(deep){
 const lead=document.querySelector('main > header + p');
 if(lead){
   const intro=document.createElement('aside');
   intro.className='ui-reading-intro';intro.translate=false;intro.lang='en';intro.hidden=true;
   intro.append('Full commentary in Chinese. ');
   const back=document.createElement('a');
   back.href=new URL(page.startsWith('notes/')?'notes/questions.html':'research/tpbm-questions.html',root);
   back.textContent='Back to questions';intro.append(back);lead.after(intro);
   document.addEventListener('cangjingge:language',()=>{intro.hidden=lang!=='en'});
   for(const item of document.querySelectorAll('main>ol,main>section')){
     item.dataset.langOriginal='zh';item.lang='zh';
   }
 }
}
const switcher=document.createElement('div');
switcher.className='lang-switch';switcher.setAttribute('role','group');switcher.setAttribute('aria-label','语言 / Language');
for(const [code,name,label] of [['zh','中','中文'],['en','EN','English']]){
  const btn=document.createElement('button');
  btn.type='button';btn.lang=code;btn.textContent=name;btn.title=label;btn.setAttribute('aria-label',label);
  btn.onclick=()=>{
    if(lang===code&&document.documentElement.dataset.ui===code){revision++;return;}
    try{localStorage.setItem(key,code);}catch{}
    change(code);
  };
  switcher.append(btn);
}
const header=document.getElementById('quarto-header');
const narrow=matchMedia('(max-width:767.98px)');
function navigation(){
  const brand=header?.querySelector('.navbar-title');
  if(brand){
    brand.translate=false;
    const name=lang==='en'?'Cangjingge':narrow.matches?'藏经阁':'藏经阁 Cangjingge';
    if(brand.textContent!==name)brand.textContent=name;
  }
  const zh=switcher.querySelector('[lang=zh]');
  switcher.setAttribute('aria-label',lang==='en'?'Language':'语言');
  zh.title=lang==='en'?'Chinese':'中文';zh.setAttribute('aria-label',zh.title);
  for(const link of document.querySelectorAll('link[type="application/rss+xml"]'))link.title=lang==='en'?'Cangjingge RSS':'藏经阁 · RSS';
  themeLabel();
}
function themeLabel(){
  const dark=document.body.classList.contains('quarto-dark');
  for(const button of document.querySelectorAll('.quarto-color-scheme-toggle')){
    button.translate=false;
    button.title=lang==='en'?(dark?'Toggle light mode':'Toggle dark mode'):(dark?'切换浅色模式':'切换深色模式');
    button.setAttribute('aria-label',button.title);
  }
}
if(header){
 new ResizeObserver(()=>{
   if(!header.querySelector('.navbar-collapse.show,.navbar-collapse.collapsing')){
     document.documentElement.style.setProperty('--closed-nav-height',Math.ceil(header.getBoundingClientRect().height)+'px');
   }
 }).observe(header);
 new MutationObserver(themeLabel).observe(document.body,{attributes:true,attributeFilter:['class']});
 narrow.addEventListener('change',navigation);
 document.addEventListener('cangjingge:language',navigation);
 navigation();
}
if(toolbar){
  toolbar.insertBefore(switcher,toolbar.querySelector('.quarto-color-scheme-toggle'));
  change(lang);
  window.addEventListener('pageshow',e=>{
    if(e.persisted)try{change(localStorage.getItem(key)==='en'?'en':'zh');}catch{}
  });
}


// Load section text only on a search, not on ordinary visits to the topic list.
if(page==='research/'){
 const panel=document.createElement('search');
 panel.className='guide-finder';panel.translate=false;
 const input=document.createElement('input');
 input.type='search';input.className='form-control';input.id='guide-keyword';
 input.value=new URLSearchParams(location.search).get('keyword')||'';
 const label=document.createElement('label');label.htmlFor=input.id;
 const status=document.createElement('small');status.setAttribute('role','status');
 const list=document.createElement('ol');
 panel.append(label,input,status,list);
 document.querySelector('#title-block-header')?.after(panel);
 let pending,sequence=0;
 async function search(){
   const seq=++sequence, en=lang==='en';
   label.textContent=en?'Search within guides':'检索专题正文';
   input.placeholder=en?'e.g. duty cycle, sham, 810 nm':'例如 占空比、sham、810 nm';
   const value=input.value.trim();
   list.replaceChildren();list.hidden=true;status.textContent='';
   if(!value)return;
   try{
     pending??=Promise.all([import('./reading-query.mjs'),import('./topic-english.mjs'),
       fetch(new URL('./guide-sections.json',import.meta.url)).then(r=>r.json())]);
     const [{normalize,readingQuery},{topicEnglish},docs]=await pending;
     if(seq!==sequence)return;
     const match=readingQuery(value),tr=s=>topicEnglish.get(s)||labels.get(s)||s;
     const hits=[];
     for(const [file,sections] of Object.entries(docs)){
       const title=sections[0][1][0];
       for(const [id,parts] of sections){
         if(!id&&sections.slice(1).some(([_,other])=>other[0]===title))continue;
         const keys=[...parts,...parts.map(tr)];
         if(!match(normalize(keys.join(' '))))continue;
         const item=document.createElement('li'),a=document.createElement('a');
         a.href=file+(id?'#'+encodeURIComponent(id):'');
         const show=s=>en?tr(s):s;
         a.textContent=show(title)+(id&&parts[0]!==title?' · '+show(parts[0]):'');
         item.append(a);
         const snippet=parts.slice(1).find(s=>s.length>6&&match(normalize(s+' '+tr(s))));
         if(snippet){
           const line=document.createElement('span');line.textContent=show(snippet);item.append(line);
         }
         hits.push({item,heading:match(normalize(parts[0]+' '+tr(parts[0])))});
       }
     }
     status.textContent=hits.length?(en?hits.length+' matching sections':'找到 '+hits.length+' 个相关章节'):
       (en?'No matching section. Try fewer keywords.':'没有匹配的章节，试试更短的词。');
     list.hidden=!hits.length;
     list.append(...hits.sort((a,b)=>b.heading-a.heading).map(h=>h.item));
   }catch{
     pending=null;
     if(seq===sequence)status.textContent=en?'Please retry or browse below.':'请重试，或直接浏览下方专题。';
   }
 }
 input.addEventListener('input',()=>{
   const url=new URL(location.href);
   if(input.value.trim())url.searchParams.set('keyword',input.value.trim());
   else url.searchParams.delete('keyword');
   history.replaceState(null,'',url);
   search();
 });
 document.addEventListener('cangjingge:language',search);
 search();
}
