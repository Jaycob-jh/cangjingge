import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseEvidenceQuestion as parse,rowMatches,retrieveEvidence} from '../../assets/tpbm-evidence.mjs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {destination} from '../../assets/home-search.mjs';
import {buildSearchIndex,matchesQuery} from '../../assets/catalog-search.mjs';
const data=k=>JSON.parse(fs.readFileSync(new URL('../../assets/'+k+'.json',import.meta.url)));
const db=composeCourseIndex(data('tpbm-parameters'),data('tpbm-course-arms'));
const query=q=>retrieveEvidence(db,{studies:[]},q).groups;
const count=q=>new Set(query(q).map(r=>r.paper.id)).size;
for(const [expect,qs] of [
 [{wave:'1064',excludeAnimal:'yes'},['非动物','不要动物','不含动物','排除动物','没有动物','无动物','不包括动物','exclude animals','non-animal','without animal','no animals'].map(t=>'1064nm '+t)],
 [{wave:'1064',sham:'no'},['无假刺激','不含假刺激','没有假刺激','排除假刺激','非假刺激','no sham','non-sham','without sham','exclude sham'].map(t=>t+' 1064 nm')],
 [{temperature:'Yes',wave:'808'},['测温','是否测温','有无测温','有没有测温','实测温度','temperature measured','temperature'].map(t=>'808 nm '+t)],
 ...[['mentioned','提及测温','temperature mentioned'],['delta','报告温升数值','temperature change reported'],['anchored','测温定位','anchored temperature'],['matched','温度匹配热对照','temperature-matched control']].map(([temperature,...forms])=>[{wave:'808',temperature},forms.map(t=>'808 nm '+t)]),
 [{subject:'Human',health:'Healthy',wave:'1064'},['healthy adults','健康成人','健康成年人'].map(t=>'1064 nm '+t)],
 [{frequency:'40'},['40 Hz','40赫兹','40Hz']],
 [{sessions:'12',countBasis:'Completed'},['完成12次','实际完成12次','已完成12次','completed 12 sessions']],
 [{sessions:'12',countBasis:'Planned'},['计划12次','方案规定12次','planned 12 sessions']],
 [{meanSessions:'12'},['平均完成12次','mean 12 sessions']],
 [{completers:'12'},['完成者12人','12 completers']],
 [{year:'2026'},['2026']], [{wave:'2026'},['2026 nm','2026纳米','2026 波长']],
])for(const q of qs)test(q,()=>{const r=parse(q);assert.deepEqual(r.filters,expect);assert.deepEqual(r.unknown,[]);assert.equal(destination(q),expect.year?'library':expect.temperature?'ask':'params')});
for(const target of ['F3','F4','Fp1','Fp2','C3','C4','O1','O2','M1'])test(target,()=>{
 const id='paper-'+target.toLowerCase()+'00000000000000',idx=buildSearchIndex([{id,title:'unrelated',doi:'10.1234/'+target+'0'}]).get(id);
 assert(!matchesQuery(idx,target));assert(matchesQuery(idx,id));assert(!matchesQuery(idx,id.slice(0,-2)));
 assert.equal(parse(target).filters.target,target);assert.equal(destination(target),'params');
 assert(!rowMatches({},[{field:'Target',value:target+'0'}],{target}));if(/^F[34]$/.test(target))assert(count(target)>0);
});
test('actual papers',()=>{
 for(const q of ['808 nm','808 nm 测温','40赫兹','1064nm 非动物','计划12次','1064 nm healthy adults','完成12次','实际完成12次','40 Hz','F3','F4','no sham 1064 nm'])console.log(q,count(q));
 assert(count('808 nm 测温')>0&&count('808 nm 测温')<count('808 nm')/2);
 assert(count('40赫兹')>0&&count('40赫兹')===count('40 Hz'));
 assert(count('1064nm 非动物')>0);assert(count('1064 nm healthy adults')>0);
 for(const [q,key,v] of [['完成12次','Session_Count_Basis','Completed'],['计划12次','Session_Count_Basis','Planned'],['1064 nm healthy adults','Health_Status','Healthy']])
 for(const r of query(q))assert(r.entries.some(e=>e.field===key&&e.value===v));
 for(const r of query('1064nm 非动物'))assert(!r.entries.some(e=>e.field==='Subject_Type'&&e.value==='Animal'));
 for(const r of query('no sham 1064 nm'))assert(!r.entries.some(e=>e.value==='Sham'));
 assert(!rowMatches({},[],{sham:'no'}));assert(!rowMatches({},[],{excludeAnimal:'yes'}));
 assert(rowMatches({},[{field:'Control_Type',value:'None'}],{sham:'no'}));
});
