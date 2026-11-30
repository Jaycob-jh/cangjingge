import assert from 'node:assert/strict';import fs from 'node:fs';
import {scopedQuantities,parseScopeQuery,scopedCardHints} from '../../assets/parameter-scope.mjs';
import {common,numericMatches} from '../../assets/tpbm-query.mjs';
import {rowMatches,parseEvidenceQuestion,retrieveEvidence,restoreParameterRows} from '../../assets/tpbm-evidence.mjs';
import {makeEvidencePacket} from '../../assets/evidence-grounding.mjs';
const root=new URL('../../',import.meta.url),index=JSON.parse(fs.readFileSync(new URL('assets/tpbm-parameters.json',root),'utf8')),studies=JSON.parse(fs.readFileSync(new URL('assets/tpbm-studies.json',root),'utf8'));
import {composeCourseIndex,sourceURL} from '../../assets/tpbm-course.mjs';
let passed=0;const reports=[];function test(name,fn){fn();passed++;reports.push(name);}
test('Natural explicit scopes and unit conversions',()=>{
 for(const[q,expected]of [['平均300mW/cm²',{irradiance:'300',irradianceBasis:'average'}],['峰值477.71mW/cm²',{irradiance:'477.71',irradianceBasis:'peak'}],['平均辐照度不超过0.3W/cm²',{irradiance:'<=300',irradianceBasis:'average'}],['估算脑内剂量0.5J/cm²',{dose:'0.5',dosePlane:'brain_estimated'}],['实测脑内剂量0.5J/cm²',{dose:'0.5',dosePlane:'brain_measured'}],['头皮剂量43.2J/cm²',{dose:'43.2',dosePlane:'surface'}],['累计点亮600秒',{duration:'10',durationBasis:'on'}],['设备运行20分钟',{duration:'20',durationBasis:'elapsed'}],['平均功率0.05W',{power:'50',powerBasis:'average'}]])assert.deepEqual(common(q),expected,q);
});
test('A generic value cannot silently satisfy a scope',()=>{const p={};assert.equal(rowMatches(p,[{field:'Irradiance_mW_cm2',value:'300'}],{irradiance:'300',irradianceBasis:'average'}),false);});
test('Scope and value bind to the same entry, within the same group',()=>{const e=[{field:'Irradiance_mW_cm2',value:'50',irradianceBasis:'average'},{field:'Irradiance_mW_cm2',value:'100',irradianceBasis:'peak'}];assert(rowMatches({},e,{irradiance:'50',irradianceBasis:'average'}));assert(!rowMatches({},e,{irradiance:'100',irradianceBasis:'average'}));assert(rowMatches({},e,{irradianceBasis:'peak'}));});
test('Home device runtime is explicit; old pending ten minutes stays separate',()=>{const r=retrieveEvidence(index,studies,'设备运行20分钟');assert(r.groups.some(g=>g.paper.id==='36777329'&&g.group==='Home'));assert(!retrieveEvidence(index,studies,'累计点亮20分钟').groups.some(g=>g.paper.id==='36777329'&&g.group==='Home'));});
const hits=(q)=>retrieveEvidence(index,studies,q);
test('300 average is distinct from 900 peak',()=>{const r=hits('平均300mW/cm²');assert(r.recognized);assert(r.cards.some(s=>s.id==='coelho-2025'));assert(r.cards.some(s=>s.id==='iosifescu-2026-bold-power'));assert(!hits('平均900mW/cm²').cards.some(s=>s.id==='iosifescu-2026-bold-power'));assert(hits('峰值900mW/cm²').cards.some(s=>s.id==='iosifescu-2026-bold-power'));});
test('He pulsed average and peak cannot exchange values',()=>{assert(hits('平均238.85mW/cm²').cards.some(s=>s.id==='he-2026-pulse-eeg-microstates'));assert(!hits('峰值238.85mW/cm²').cards.some(s=>s.id==='he-2026-pulse-eeg-microstates'));assert(hits('峰值477.71mW/cm²').cards.some(s=>s.id==='he-2026-pulse-eeg-microstates'));});
test('Estimated brain dose is not measured brain dose or surface dose',()=>{const q='估算脑内剂量0.5J/cm²';assert(hits(q).cards.some(s=>s.id==='moro-2013-mptp-strains'));assert(!hits('实测脑内剂量0.5J/cm²').cards.some(s=>s.id==='moro-2013-mptp-strains'));assert(!hits('头皮剂量0.5J/cm²').cards.some(s=>s.id==='moro-2013-mptp-strains'));});
test('Surface locator after the quantity does not become measured brain',()=>{assert(hits('头皮剂量43.2J/cm²').cards.some(s=>s.id==='chan-2024-tbi-rsfc'));assert(!hits('实测脑内剂量43.2J/cm²').cards.some(s=>s.id==='chan-2024-tbi-rsfc'));});
test('Total Joules and LED milliwatts are not J/cm2 or mW/cm2',()=>{assert(!hits('脑内剂量396J/cm²').cards.some(s=>s.id==='bibb-2025'));const p=studies.studies.find(s=>s.id==='herkes-2023-parkinson-helmet');assert(!scopedCardHints([p],{irradiance:'52',irradianceBasis:'average'},numericMatches).length);});
test('W/cm2 and mJ/cm2 normalize without changing the original text',()=>{const text='平均辐照度4.75 W/cm²';const q=scopedQuantities(text);assert.equal(q[0].value,'4750');assert.equal(text,'平均辐照度4.75 W/cm²');assert.equal(scopedQuantities('估算脑内500mJ/cm²')[0].value,'0.5');});
test('Shared-unit list inherits only within that list',()=>{const q=scopedQuantities('平均50、300、300mW/cm²；峰值850');assert.deepEqual(q.map(q=>[q.value,q.basis]),[['50','average'],['300','average'],['300','average']]);assert(!q.some(q=>q.value==='850'));assert.equal(scopedQuantities('未报告脑内0.5J/cm²').length,0);});
test('A following quantity cannot label the preceding number',()=>{const q=scopedQuantities('5W average 50mW');assert.equal(q[0].basis,null);assert.equal(q[1].basis,'average');assert.equal(scopedQuantities('5W峰值；50mW')[0].basis,'peak');});
test('Conflicting scopes and quantities require clarification',()=>{for(const q of ['平均300和峰值900mW/cm²','平均和峰值300mW/cm²','平均辐照度300'])assert(parseEvidenceQuestion(q).ambiguous,q);});
test('Hints never merge multiple parameter fields or inherit a group',()=>{assert(!scopedCardHints(studies.studies,{irradiance:'300',irradianceBasis:'average',duration:'20'},numericMatches).length);const r=hits('平均300mW/cm²');assert(r.scopeHints.every(h=>!h.group&&h.source?.url));assert(r.scopeHints.every(h=>h.study.fields[h.field].value===h.text));});
test('Cortical surface is not scalp, and uncertain fields remain pending',()=>{const q=scopedQuantities('皮层表面平均8J/cm²')[0];assert.equal(q.plane,'brain');assert(!hits('头皮剂量8J/cm²').cards.some(s=>s.id==='salehpour-2018-sleep-deprivation'));const r=hits('脑内剂量8J/cm²');assert(!r.cards.some(s=>s.id==='salehpour-2018-sleep-deprivation'));assert(r.pendingScopeHints.some(h=>h.study.id==='salehpour-2018-sleep-deprivation'));});
test('Pending passages are excluded from every Qwen packet',()=>{const study=studies.studies.find(s=>s.id==='salehpour-2018-sleep-deprivation');assert(!makeEvidencePacket([study],{fieldHints:[{study,field:'dose'}]}).some(p=>p.field==='dose'));});
test('A scope is never dropped just because its quantity is different',()=>{assert.deepEqual(common('脑内功率50mW'),{power:'50',powerPlane:'brain'});assert.deepEqual(common('平均剂量8J/cm²'),{dose:'8',doseBasis:'average'});assert(parseEvidenceQuestion('平均照射时间20分钟').ambiguous);assert(parseEvidenceQuestion('810nm平均时间').ambiguous);assert(parseEvidenceQuestion('不是脑内0.5J/cm²').ambiguous);});
test('Document-level population uses existing study kinds without joining groups',()=>{assert(hits('人体平均300mW/cm²').cards.some(s=>s.id==='coelho-2025'));assert(!hits('健康成人平均300mW/cm²').cards.some(s=>s.id==='coelho-2025'));assert(hits('动物平均50mW/cm²').cards.some(s=>s.id==='ando-2011-pulse-tbi'));assert(hits('人体平均300mW/cm²').scopeHints.every(h=>['健康人','临床','人体研究'].includes(h.study.kind)));});
test('Unknown compound units never become bare power',()=>{for(const q of ['平均3mW/mm²','峰值3W/mm²','平均3mW/LED']){assert(!common(q).power,q);assert(parseEvidenceQuestion(q).ambiguous,q);}assert.deepEqual(common('平均3mW'),{power:'3',powerBasis:'average'});assert.equal(common('平均3mW/cm²').irradiance,'3');for(const q of ['3mW/cm²/s','平均3J/cm²/s','3分钟/Hz'])assert(parseEvidenceQuestion(q).ambiguous,q);assert(!parseEvidenceQuestion('头皮剂量3J/cm²/次').ambiguous);});
test('Qwen packet keeps the exact source parameter passage',()=>{const r=hits('平均300mW/cm²'),p=makeEvidencePacket(r.cards,{fieldHints:r.scopeHints});assert(p.some(p=>p.field==='irradiance'));for(const entry of p.filter(p=>p.field==='irradiance'))assert(r.scopeHints.some(h=>h.study.id===entry.studyId&&h.text===entry.text&&h.source.url===entry.url));});

const fullIndex=composeCourseIndex(index,JSON.parse(fs.readFileSync(new URL('data/tpbm-course-arms.json',root),'utf8')));
const groupsFor=question=>retrieveEvidence(fullIndex,studies,question).groups.map(g=>g.group);
test('Query timed sham and active arms in the original clinical studies',()=>{
for (const [pmid, question, expected] of [
 ['36254133','假刺激组设备运行10分钟','papi2022-sham'],
 ['36254133','假刺激组累计点亮5分钟','papi2022-sham'],
 ['39990627','假刺激组设备运行8分钟','icbt2025-sham'],
 ['39990627','假刺激组累计点亮40秒','icbt2025-sham'],
 ['36177151','假刺激组累计点亮30秒','qu2022-sham'],
 ['36177151','主动组累计点亮12分钟','qu2022-active'],
 ['37030744','假刺激组累计点亮5秒','hu2023-baseline'],
 ['27267860','假刺激组累计点亮40秒','abm2016-sham'],
 ['27267860','假刺激组设备运行8分钟','abm2016-sham'],
]){
 const q='PMID '+pmid+' '+question;
 assert(groupsFor(q).includes('course:'+expected),q);
}
for (const q of ['PMID 36254133 假刺激组累计点亮10分钟','PMID 39990627 假刺激组累计点亮8分钟','PMID 36177151 假刺激组累计点亮12分钟','PMID 37030744 假刺激组设备运行5秒','PMID 27267860 假刺激组累计点亮少于40秒']){
 assert.equal(groupsFor(q).length,0,q);
}
assert.equal(common('假刺激组').control,undefined);
assert.equal(common('假刺激对照组').armType,'Sham');
assert.equal(common('设有假刺激组的研究').control,'Sham');
assert.equal(common('设有假刺激组的研究').armType,undefined);
assert.equal(common('有假刺激对照的主动组').control,'Sham');
assert.equal(common('有假刺激对照的主动组').armType,'Active');
assert.equal(common('sham arm').control,undefined);
assert.equal(common('sham group').armType,'Sham');
});

test('Sham parameters without arm-specific evidence stay in the pending results',()=>{
 for(const [pmid,id,minutes] of [
  ['31590236','mptp2019-off',3],['41204266','tbi2025-1064-off',12],['28593105','dementia2017-placebo',6],
 ]){
  const r=retrieveEvidence(fullIndex,studies,'PMID '+pmid+' 假刺激组 '+minutes+'分钟');
  assert(!r.groups.some(g=>g.group==='course:'+id));
  const pending=r.pending.find(g=>g.group==='course:'+id);
  assert(pending?.entries.some(e=>e.field==='Duration_min'&&e.source_note&&e.source_url));
  const saved=restoreParameterRows(fullIndex,[pmid+':course:'+id]);
  assert(!saved[0].entries.some(e=>e.field==='Duration_min'));
 }
});
test('A field-specific Methods link takes precedence over article-level identifiers',()=>{
 const paper={doi:'10.1016/j.bpsgos.2025.100449',id:'39990627'};
 const item={source_pmid:paper.id,source_pmc:'PMC11847300',source_url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11847300/#sec1.2'};
 assert.equal(sourceURL(item,paper),item.source_url);
 assert.equal(sourceURL({...item,source_url:''},paper),'https://pmc.ncbi.nlm.nih.gov/articles/PMC11847300/');
 assert.equal(sourceURL({source_pmid:paper.id},paper),'https://pubmed.ncbi.nlm.nih.gov/39990627/');
 assert.equal(sourceURL({},paper),'https://doi.org/'+paper.doi);
});
test('Each placement has its own time, separate from the session and other subjects',()=>{
 const has=(pmid,q,id)=>groupsFor('PMID '+pmid+' '+q).includes('course:'+id);
 assert(has('31621498','每个照射点9分45秒 13 J/cm²','naeser2019-c'));
 assert(has('31621498','整次19分30秒 13 J/cm²','naeser2019-c'));
 assert(has('31621498','设备运行19分30秒 13 J/cm²','naeser2019-c'));
 assert(!has('31621498','每个照射点19分30秒 13 J/cm²','naeser2019-c'));
 assert(has('21182447','每个部位8分钟 10.6 J/cm²','naeser2011-p2-week2'));
 assert(!has('21182447','每个部位8分钟 12 J/cm²','naeser2011-p2-week2'));
 assert.equal(groupsFor('PMID 21182447 每点8分钟 12 J/cm²').length,0);
 assert(has('36999917','每个照射点1分钟 850nm','aphasia2023-cluster'));
 assert.equal(groupsFor('PMID 36999917 每个照射点1分钟 810nm').length,0);
 assert.equal(common('每个部位九分四十五秒').duration,'9.75');
 assert.equal(parseEvidenceQuestion('9分钟/部位').filters.durationBasis,'per_site');
 for(const mixed of ['每点累计点亮12分11秒','累计点亮9分钟/部位','每个照射点整次用时10分钟']){
  assert(parseEvidenceQuestion('PMID 31621498 '+mixed).ambiguous,mixed);
 }

});
test('Fractionated study doses match the documented pair, not a range made from all visits',()=>{
 const groups=q=>groupsFor('PMID 30346890 '+q);
 assert(groups('25分钟 50 J/cm²').includes('course:elated2-active-dose-25'));
 assert.equal(groups('20分钟 60 J/cm²').length,0);
 assert.equal(groups('24分钟 48 J/cm²').length,0);
 assert(!groups('实际完成25分钟 50 J/cm²').some(id=>id.startsWith('course:elated2-active-dose-')));
});
test('Animal cortical dose and dose at the scalp remain independently searchable',()=>{
 const one=q=>groupsFor('PMID 28735143 660nm '+q);
 assert(one('估算脑内剂量4 J/cm²').includes('course:salehpour2017-660-4'));
 assert(!one('头皮剂量4 J/cm²').includes('course:salehpour2017-660-4'));
 assert(!one('实测脑内剂量4 J/cm²').includes('course:salehpour2017-660-4'));
 assert(groupsFor('PMID 30385146 头皮剂量33.3 J/cm²').includes('course:restraint2018-vehicle'));
});
console.log(JSON.stringify({passed,reports},null,2));
