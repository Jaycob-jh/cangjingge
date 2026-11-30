import fs from 'node:fs';
import assert from 'node:assert/strict';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {common} from '../../assets/tpbm-query.mjs';
import {rowMatches} from '../../assets/tpbm-evidence.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const base=read('../../assets/tpbm-parameters.json'),course=read('../../data/tpbm-course-arms.json'),index=composeCourseIndex(base,course);
function rows(q,id){const f=common(q);return index.papers.filter(p=>p.id===id).flatMap(p=>Object.entries(p.groups).filter(([g])=>g.startsWith('course:')).map(([g,e])=>({p,g,e}))).filter(r=>rowMatches(r.p,r.e,f)).map(r=>r.g);}
const yes=[['人体1064纳米150mW/cm2照射16分钟','43104210','course:li2026-exp1-150mw-960s'],['人体1064纳米250mW/cm2照射9.6分钟144J/cm2','43104210','course:li2026-exp3-250mw-576s'],['人体1064纳米150mW/cm2照射16分钟144J/cm2','43104210','course:li2026-exp3-150mw-960s'],['人体1064纳米162mW/cm2照射11分钟107J/cm2','31259198','course:wang2019-eeg-active'],['人体810纳米每周2次持续4周共8次照射10分钟','37760145','course:pvt2023-active']];
for(const [q,id,key]of yes)assert(rows(q,id).includes(key),q);
const no=[['人体1064纳米250mW/cm2照射16分钟144J/cm2','43104210'],['人体1064纳米每周1次持续3周','43104210'],['人体1064纳米40Hz','43104210'],['人体810纳米每周2次持续4周共8次照射20分钟','37760145'],['人体810纳米实际完成8次','37760145']];
for(const[q,id]of no)assert.equal(rows(q,id).length,0,q);
const sham=course.arms.filter(a=>a.id.startsWith('li2026-')&&a.emission==='none');assert.equal(sham.length,3);for(const a of sham)assert(!a.entries.some(e=>['Wavelength_nm','Irradiance_mW_cm2','Power_mW','Course_Weeks','Total_Sessions','Sessions_Per_Week'].includes(e.field)));
for(const a of course.arms.filter(a=>a.id.startsWith('li2026-')))assert(!a.entries.some(e=>['Course_Weeks','Total_Sessions','Sessions_Per_Week','Sessions_Per_Day'].includes(e.field)));
console.log(JSON.stringify({positive:yes.length,negative:no.length,crossoverNotCourse:true,shamCannotBorrowLight:true,actualAttendanceNotInvented:true}));
