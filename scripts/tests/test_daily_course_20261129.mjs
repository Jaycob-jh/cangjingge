import assert from 'node:assert/strict';
import fs from 'node:fs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {retrieveEvidence} from '../../assets/tpbm-evidence.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const base=read('assets/tpbm-parameters.json'),courses=read('data/tpbm-course-arms.json'),index=composeCourseIndex(base,courses),studies=read('data/tpbm-studies.json');
const cases=[
 ['人体810纳米每周3到4次持续8周照射20分钟75mW/cm2','johnson2024-frontal',true],
 ['人体810纳米每周3到4次持续8周照射20分钟25mW/cm2','johnson2024-nasal',true],
 ['人体810纳米每周3到4次持续8周照射20分钟100mW/cm2','johnson2024-left-angular',true],
 ['动物808纳米每天1次持续7天照射2分钟350mW/cm2','feng2023-pt-seven-day',true],
 ['人体810纳米每周3到4次持续8周照射20分钟75mW/cm2','johnson2024-nasal',false],
 ['人体810纳米每周3到4次持续8周照射10分钟','johnson2024-whole-plan',false],
 ['人体810纳米实际完成26次','johnson2024-completion',false],
 ['人体810纳米每周3到4次实际完成28次','johnson2024-completion',false],
 ['动物808纳米每天1次持续7天实际完成7次','feng2023-pt-seven-day',false],
];
for(const[q,id,expected]of cases){const r=retrieveEvidence(index,studies,q);assert(r.recognized,q);assert.equal(r.groups.some(g=>g.group==='course:'+id),expected,q+' '+id);}
const completion=courses.arms.find(a=>a.id==='johnson2024-completion');assert(!completion.entries.some(e=>e.field==='Total_Sessions'));
const priorVisits=courses.arms.filter(a=>a.paper_id==='43057202');assert.equal(priorVisits.length,0,'fixed order visits promoted into repeated treatment');
for(const a of courses.arms.filter(a=>a.id.startsWith('johnson2024-')))assert(!a.entries.some(e=>e.field==='Total_Energy_J'&&e.value==='120'),'conflicting whole-device energy copied');
console.log('Daily course: 4 source-based combination queries, 5 anti-borrowing checks; actual attendance, visit distinction and conflicting energy protected.');
