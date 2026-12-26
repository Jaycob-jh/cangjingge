// Paper-level reading routes. Each reference is a study ID and a source
// inside that card. The matching rows supply the actual reported site(s).
export const tasks=[
 {id:'nback',label:['工作记忆 · n-back','Working memory · n-back'],query:'n-back',
  cue:['比较不同记忆负荷下的正确率、反应时或辨别力。脑血氧变化单独看。','Compare accuracy, response time or sensitivity across memory loads. Read oxygenation separately.'],
  refs:{'hu-2023-nback':'m','qu-2022':'r'}},
 {id:'pvt',label:['持续警觉 · PVT','Vigilance · PVT'],query:'psychomotor vigilance',
  cue:['先看反应时如何变化，再看研究有没有直接比较两组的变化。','Check reaction times and whether the study directly compared changes between groups.'],
  refs:{'chaudhari-2023-pvt-repeated':'r','holmes-2019':'r'}},
 {id:'dms',label:['延迟样本匹配 · DMS','Delayed matching · DMS'],query:'delayed match',
  cue:['样本消失后再做匹配，分别看答对多少和用了多久。','After a delay, participants match the sample. Read accuracy and response time separately.'],
  refs:{'holmes-2019':'r','odonnell-2021-bipolar-course':'r'}},
 {id:'wcst',label:['规则切换 · 卡片分类','Set shifting · Card sorting'],query:'card sorting',
  cue:['区分整体正确率、初次学会规则和规则改变后的表现。','Distinguish overall accuracy from initial learning and performance after rule changes.'],
  refs:{'blanco-2017-executive-wcst':'r'}},
 {id:'attention',label:['注意偏向训练','Attention bias training'],query:'attention bias',
  cue:['分别看注意偏向和症状评分，再核对训练反应与照射条件的交互。','Read attention bias and symptoms separately. Check the interaction between training response and stimulation.'],
  refs:{'disner-2016-attention-training':'r'}},
 {id:'tapping',label:['运动表现 · 手指敲击','Motor performance · Finger tapping'],query:'finger tapping',
  cue:['先分清照射侧与测试手，再看固定时间内的敲击次数。','Check the stimulation side and the tested hand before comparing tap counts.'],
  refs:{'fekri-2019':'task'}}
];

export function taskSource(cards,task,paper){
 const card=cards.get(paper.card);
 const source=task?.refs[paper.card];
 if(!source||!card?.sources?.[source]?.url)return null;
 return card.sources[source];
}

export function taskMatches(cards,task,rows){
 return rows.filter(r=>taskSource(cards,task,r.paper));
}

export function regionGuides(code){
 const parts=[null,['prefrontal-cortex'],['precentral-gyrus','postcentral-gyrus'],['parietal-lobe'],
   ['temporal-lobe'],['occipital-lobe'],['cingulate-cortex'],['insula']];
 const side=code>10?'rh':'lh';
 return (parts[code%10]||[]).map(slug=>({
   slug, url:'https://inneranatomy.com/explore/brain/#/'+slug+'/'+side
 }));
}
