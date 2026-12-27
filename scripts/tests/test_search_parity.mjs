import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseEvidenceQuestion as parse,retrieveEvidence,rowMatches} from '../../assets/tpbm-evidence.mjs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {destination} from '../../assets/home-search.mjs';
const load=k=>JSON.parse(fs.readFileSync(new URL('../../assets/tpbm-'+k+'.json',import.meta.url)));
const index=composeCourseIndex(load('parameters'),load('course-arms')), studies=load('studies');
function ids(q){
 const r=retrieveEvidence(index,studies,q);
 assert.ok(r.recognized,q);
 return [r.groups.map(g=>[g.paper.id,g.group]),r.cards.map(c=>c.id),r.pending.map(g=>[g.paper.id,g.group])];
}
test('measurement site is distinct from exposure site, regardless of word order',()=>{
 assert.equal(destination('808 nm 测温'),'ask');
 const reference=ids('808 nm measured scalp temperature');
 for(const q of ['808 nm 实测头皮温度','808 nm 头皮实测温度','808 nm 头皮测温','808 nm 头皮温度','808 nm scalp temperature','808 nm 头皮温度实测','808 nm 测温位置：头皮','808 nm measured temperature on the scalp']){
   assert.deepEqual(parse(q).filters,{wave:'808',temperature:'Scalp'},q);
   assert.deepEqual(ids(q),reference);
 }
 const entries=[{field:'Target',value:'Scalp'},{field:'Temperature_Measured',value:'Measured'},{field:'Temperature_Location',value:'Cortex'}];
 assert(!rowMatches({},entries,{temperature:'Scalp'}));
 assert(rowMatches({},entries,{temperature:'Cortex'}));
 assert.deepEqual(ids('皮层测温'),ids('measured cortical temperature'));
});
test('brain temperature never falls back to studies with no temperature evidence',()=>{
 for(const q of ['808 nm brain temperature','808 nm 脑温','808 nm 实测脑温']) {
  const r=retrieveEvidence(index,studies,q);
  assert(!r.recognized);assert.equal(r.groups.length,0);assert(!parse(q).unknown.includes('tempe'));
 }
});
test('sleep comparisons return the same experimental groups and papers',()=>{
 const a=ids('40Hz和连续光相比哪种更能改善睡眠');assert(a[0].length);
 for(const q of ['40 Hz vs continuous light for improving sleep','40 Hz compared with continuous light for sleep quality','40 Hz vs continuous light for sleep quality','Which improves sleep more, 40 Hz or continuous light?'])assert.deepEqual(ids(q),a,q);
});
test('publication year and wavelength compose without treating doses as years',()=>{
 for(const q of ['2024年 1064 nm','1064 nm in 2024','1064 nm 2024年发表','2024年发表的1064 nm研究','1064 nm 2024']){
  assert.deepEqual(parse(q).filters,{year:'2024',wave:'1064'},q);
  assert.deepEqual(parse(q).unknown,[]);assert.equal(destination(q),'params');
  assert.deepEqual(ids(q),ids('2024年 1064 nm'));
 }
 assert.equal(parse('2024 nm').filters.wave,'2024');
 assert.equal(parse('1064 nm 2024 mW').filters.year,undefined);
});

import {reportingGaps} from '../../assets/experiment-plan.mjs';
test('reporting checklist distinguishes average and peak pulse duty',()=>{
 const plan={wave:1064,power:250,size:1,minutes:8,waveform:'cw',scalp:'F4',temperatureText:'IR',shamText:'masked'};
 assert.deepEqual(reportingGaps(plan),[]);
 assert.deepEqual(reportingGaps({...plan,waveform:'rect',basis:'peak',dutyAverage:50}),['hz','duty']);
 assert.deepEqual(reportingGaps({...plan,waveform:'rect',basis:'pulsed-average',dutyAverage:50,hz:40}),[]);
});
