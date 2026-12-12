import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {retrieveEvidence,parseEvidenceQuestion} from '../../assets/tpbm-evidence.mjs';
import {buildSearchIndex,matchesQuery,parseQuery} from '../../assets/catalog-search.mjs';
import {destination} from '../../assets/home-search.mjs';
import {incidentPlan,closestPapers} from '../../assets/experiment-plan.mjs';
const read=f=>JSON.parse(readFileSync(new URL('../../assets/'+f+'.json',import.meta.url)));
const data=composeCourseIndex(read('tpbm-parameters'),read('tpbm-course-arms'));
const studies=read('tpbm-studies');
const search=q=>retrieveEvidence(data,studies,q);
const records=read('catalog').records;
const index=buildSearchIndex(records);
const ids=q=>{const terms=parseQuery(q);return [...index].filter(([,entry])=>matchesQuery(entry,terms)).map(([id])=>id);};
for(const term of ['经颅光刺激','经颅光生物调节','t-PBM','transcranial photobiomodulation']){
  assert.deepEqual(ids(term),ids('tPBM'),term);
}
assert(ids('tPBM').length>500);
assert.deepEqual(ids('经颅磁刺激'),ids('TMS'));
assert.deepEqual(ids('经颅电刺激'),ids('tES'));
assert(!ids('tPBM').includes(ids('10.1186/s12916-026-04983-w')[0]));
assert.equal(destination('10.1002/lsm.22471'),'library');
assert.equal(destination('TMS 40Hz'),'library');
assert.equal(destination('右侧前额叶'),'params');
assert.equal(destination('健康成人右额1064纳米，照八分钟，有假刺激'),'params');
assert.equal(destination('40 Hz 和连续光相比，哪种更能改善睡眠？'),'ask');

const cases=[
 ['健康人右额照 1064 nm、8 分钟，有假刺激','35050164'],
 ['人脑右侧前额叶'],['808 nm 有没有测温'],['健康成人810纳米，占空比百分之五十'],
 ['人体808纳米每周两次持续三周共六次剂量84J/cm2','cassano2015-active'],
 ['823纳米每周2次持续8周总16次','elated2-active-plan'],
 ['823纳米每周2次持续8周剂量40到60J/cm2','elated2-active-plan'],
 ['810纳米每周2次持续2周24.6J/cm2','salt2017-tc-phase1'],
 ['810纳米每周1次持续10周24.6J/cm2','salt2017-tc-phase2'],
 ['810纳米每周1到2次持续12周24.6J/cm2','salt2017-tc-whole'],
 ['1060到1080纳米每天2次持续8周','nizam2021-active'],
 ['1064纳米每周7次持续1周总7次','qu2022-active'],
 ['实际完成16次','elated2-active-completed-01'],
 ['假刺激组每周2次持续3周共6次','cassano2015-sham'],
 ['人体823纳米实际完成至少12次','elated2-active-completed-01'],
 ['经颅光刺激的热效应和假刺激','wang-2021-eeg-heat'],
 ['睡眠剥夺后的记忆光刺激','salehpour-2018-sleep-deprivation'],
 ['3次和14次照射的脑损伤研究','xuan-2016-repeated-tbi'],
 ['10Hz脉冲光和连续光的脑电微状态结果','he-2026-pulse-eeg-microstates'],
 ['帕金森 670 nm 的步态结果','santos-2019-parkinson-walking'],
 ['工作记忆有没有改善','zhao-2022'],['左侧运动皮层808纳米，单次照射的运动研究','fekri-2019'],
 ['40 Hz 和连续光相比，哪种更能改善睡眠？'],['C3','31875125'],
 ['健康成人1064纳米，每平方厘米250毫瓦，照8分钟','wang-2022-metabolism']
];
function signature(result){
 return [...result.groups.map(g=>g.paper.id+':'+g.group),...result.cards.map(c=>c.id),
   ...(result.documentCandidates||[]).map(c=>'candidate:'+c.study.id)];
}
for(const [q,id] of cases){
 const expected=signature(search(q));
 assert(expected.length,q);
 if(id)assert(expected.some(v=>v.includes(id)),q);
 for(const variant of ['请问，'+q,'帮我查找 '+q,'哪些研究，'+q+'？']){
    assert.deepEqual(signature(search(variant)),expected,variant);
 }
}
assert.deepEqual(signature(search('健康人右额照 1064 nm、8 分钟，哪些研究有假刺激？')),signature(search(cases[0][0])));
assert.deepEqual(signature(search('经颅光刺激调控人脑右侧前额叶')),signature(search(cases[1][0])));
for(const q of ['40 Hz 和连续光相比，哪种更能改善睡眠？','连续光与40赫兹','40 Hz 脉冲光与连续光','40 Hz vs CW']){
 const parsed=parseEvidenceQuestion(q);
 assert.deepEqual(parsed.variants,[{frequency:'40',mode:'PW'},{mode:'CW'}],q);
}
const sleep=search('40 Hz 和连续光相比，哪种更能改善睡眠？');
assert(sleep.cards.some(s=>s.id==='mehdizadeh-2025'));
assert(sleep.cards.some(s=>s.id==='lee-2025-tbi-crossover'));
assert(!sleep.cards.some(s=>['li-2026-resting-dose-drift','cassano-2018-elated2'].includes(s.id)));
assert(!sleep.groups.some(g=>['43104210','30346890'].includes(g.paper.id)));
assert(!search('40Hz连续光').recognized);
assert(!search('40Hz黄光治愈癌症').recognized);
assert(!search('睡前2小时照射810nm').recognized);
const sample={wave:810,power:250,size:1,basis:'average',geometry:'area',minutes:8};
const plan=incidentPlan(sample);
assert.deepEqual(plan,{wave:810,area:1,irradiance:250,dose:120});
assert.equal(incidentPlan({...sample,duty:50}).dose,120);
assert.equal(incidentPlan({...sample,basis:'peak',duty:50}).dose,60);
assert.equal(incidentPlan({...sample,size:2,geometry:'diameter'}).area,Math.PI);
for(const change of [{size:0},{minutes:-1},{power:NaN},{wave:Infinity},{basis:'peak',duty:110}])assert.equal(incidentPlan({...sample,...change}),null);
const point=(id,value,plane='表面',basis='average')=>({plane,wave:{value:810},amount:{value,item:{irradianceBasis:basis}},row:{paper:{id},entries:[]}});
const points=[point(1,250,'脑内'),point(2,255),point(2,261),point(3,251,'位置未标'),point(4,250,'表面','peak')];
assert.deepEqual(closestPapers(points,plan,'irradiance').map(x=>x.point.amount.value),[251,255]);
assert.deepEqual(closestPapers(points,plan,'irradiance',true).map(x=>x.point.amount.value),[255]);
console.log(cases.length+' real research topics × 4 phrasings, identifier, safety and numeric checks passed');
