import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {common} from '../../assets/tpbm-query.mjs';
import {composeCourseIndex,parseCourseQuery} from '../../assets/tpbm-course.mjs';
import {retrieveEvidence,restoreParameterRows} from '../../assets/tpbm-evidence.mjs';
const read=f=>JSON.parse(readFileSync(new URL('../../'+f,import.meta.url),'utf8'));
const base=read('assets/tpbm-parameters.json'),before=JSON.stringify(base),courses=read('assets/tpbm-course-arms.json');
const index=composeCourseIndex(base,courses),studies=read('data/tpbm-studies.json');
import {studyText} from '../../assets/parameter-labels.mjs';
const cases=[
  ["Which human trials used 808 nm twice a week for three weeks, planned six sessions, at 84 J/cm²?", "cassano2015-active"],
  ["Did any sham group receive two sessions per week for three weeks, total of six sessions?", "cassano2015-sham"],
  ["Which trials planned 16 sessions at 823 nm twice weekly for eight weeks?", "elated2-active-plan"],
  ["Who completed 16 sessions at 823 nm?", "elated2-active-completed-01"],
  ["Who completed at least 12 sessions at 823 nm?", "elated2-active-completed-01"],
  ["Which 810 nm studies used 24.6 J/cm² twice a week for two weeks?", "salt2017-tc-phase1"],
  ["Which 810 nm studies used 24.6 J/cm² once per week for ten weeks?", "salt2017-tc-phase2"],
  ["Which 1060–1080 nm trials used twice daily treatment for eight weeks?", "nizam2021-active"],
  ["Which human studies used 1064 nm seven times per week for one week, total of seven sessions?", "qu2022-active"],
  ["Which healthy volunteers received continuous-wave 1064 nm light over the right PFC with sham control?", "wang-2022-metabolism"],
  ["Which 808-nm studies measured temperature?", "oron-2006-stroke-function"],
  ["Which studies reported a temperature increase at 808 nm?", "delta"],
  ["Which human studies used 1064 nm without sham?", "tian-2016"],
  ["Which trials used 40-Hz pulsed light in rats?", "rodriguez-fernandez-2026-aging-reversal"],
  ["Which studies measured scalp temperature?", "wang-2017-heat"],
  ["Which studies measured cortical temperature?", "li-2021-stress-memory-atp"],
  ["Which studies used 808 nm in rats?", "ilic-2006-rat-safety-course"],
  ["Which trials used 40-Hz pulsed light in mice?", "cao-2026-target-dose"],
  ["Which studies used 810 nm twice weekly for ten weeks at 24.6 J/cm²?", "crossPhase"],
  ["Which sham-controlled studies in healthy adults used 1064 nanometers over the right prefrontal cortex?", "wang-2022-metabolism"],
  ["Which trials used 10 Hz pulsed light in healthy adults?", "candidate"],
  ["Which studies measured EEG microstates at 10 Hz?", "he-2026-pulse-eeg-microstates"],
  ["Which studies assessed functional connectivity with fMRI?", "dmochowski-2020"],
  ["Which studies examined light penetration at 810 nm?", "cao-2026-target-dose"],
  ["Which studies compared 1064 nm with sham in healthy volunteers?", "qu-2022"],
  ["Which studies examined sleep quality?", "jung-2026"],
  ["Which trials measured working memory at 1064 nm?", "qu-2022"],
  ["Which studies reported cognitive outcomes?", "berman-2017-dementia-helmet"],
  ["Which studies used a 50% duty cycle at 40 Hz?", "zhang-2026-glia-amyloid"],
  ["Which studies used continuous light at 1064 nm for 8 minutes?", "shahdadian-2022"],
  ["Which 808 nm studies examined thermal effects?", "chen-2013-rabbit-thermal-course"],
  ["Which studies used 1064 nm at 250 mW/cm²?", "li-2026-resting-dose-drift"],
  ["Which trials used 810 nm with irradiance below 100 mW/cm²?", "liu-2026-neonatal-hypoxia"],
  ["Which studies used 40 Hz in mice?", "zhang-2026-glia-amyloid"],
  ["Which studies used an unrecognizedxyz control at 810 nm?", "unknown"],

];
for(const [q,id] of cases){
 const r=retrieveEvidence(index,studies,q);
 if(/\bin rats\b/.test(q))assert(!r.cards.some(s=>s.id==='cao-2026-target-dose'),q);
 if(/\bin mice\b/.test(q))assert(!r.cards.some(s=>s.id==='rodriguez-fernandez-2026-aging-reversal'),q);
 if(/measured (scalp|cortical) temperature/.test(q)){
   const site=q.includes('scalp')?'Scalp':'Cortex';
   assert.equal(r.filters.temperature,site);
   assert(r.groups.length&&r.groups.every(g=>g.entries.some(e=>e.field==='Temperature_Location'&&e.value===site)),q);
 }
 assert.equal(r.recognized,id!=='unknown',q);
 if(id==='unknown')assert.equal(r.groups.length+r.cards.length,0,q);
 else if(id==='delta')assert.equal(r.filters.temperature,'delta',q);
 else if(id==='crossPhase')assert(!r.groups.some(g=>g.group.startsWith('course:salt2017-tc')),q);
 else if(id==='candidate'){
   const paper='he-2026-pulse-eeg-microstates';
   assert(r.documentCandidates.some(c=>c.study.id===paper),q);
   assert(!r.cards.some(s=>s.id===paper),q);
 }else if(id.includes('-active')||id.includes('-sham')||id.includes('-tc-')){
   assert(r.groups.some(g=>g.group==='course:'+id),q);
   if(r.filters.countBasis==='Completed')assert(!r.groups.some(g=>g.group==='course:elated2-active-plan'),q);
 }else assert(r.cards.some(s=>s.id===id),q);
}
const source=studies.studies.find(s=>s.id==='shahdadian-2022').fields.design.value;
assert.notEqual(studyText('shahdadian-2022',source,true),source);
assert.equal(studyText('shahdadian-2022',source,false),source);
assert.equal(studyText('shahdadian-2022',source+' revised',true),source+' revised');
assert.equal(JSON.stringify(base),before);
console.log(cases.length,'English evidence questions passed');
