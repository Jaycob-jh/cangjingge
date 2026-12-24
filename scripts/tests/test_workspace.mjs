import test from 'node:test';
import assert from 'node:assert/strict';
import {thermal} from '../../assets/search-intent.mjs';
import {dailyMetadata} from '../../assets/daily-metadata.mjs';
import {parameterStudies,matrix,explain} from '../../assets/match-detail.mjs';
import {restoreBackup} from '../../assets/workspace.mjs';
import {waveConflict} from '../../assets/experiment-plan.mjs';
const e=(field,value)=>({field,value,kind:'Direct',where:'Fig 3'});
test('separate temperature claims and locations',()=>{
 const entries=[e('Temperature_Measured','Simulated')];
 assert(thermal(entries).temp_mentioned);assert(!thermal(entries).temp_measured);
 entries[0].value='Measured';entries.push(e('Max_Delta_T_C','0.1'),e('Temperature_Location','Cortex'));
 assert(thermal(entries).temp_delta_reported);assert(!thermal(entries,'a').temp_anchored);
 entries.push(e('Temperature_Timepoint','5 min'),e('Control_Type','Heat_Control'));
 assert(thermal(entries,'a').temp_anchored);assert(!thermal(entries,'a').thermal_matched_sham);
 entries.push(e('Thermal_Matched_Sham','Yes'));assert(thermal(entries).thermal_matched_sham);
});
test('metadata precedence and missing values',()=>{
 const body='来源与日期：Calvin W. Howard 等；Nature Communications；2026-12-20';
 assert.deepEqual(dailyMetadata({}, {}, body),{author:'Calvin W. Howard',year:'2026'});
 assert.equal(dailyMetadata({}, {},'Howard et al. (2023)').author,'Howard');
 assert.equal(dailyMetadata({authors:['A'],year:2018},{author:'B'},body).author,'A');
 assert(!dailyMetadata({}, {},'治疗组 2021 人').year);
});
test('parameter-only study keeps both arms distinct, with provenance',()=>{
 const paper={id:'39950176',title:'Barrett',author:'Barrett',year:2025,groups:{a:[e('Wavelength_nm','810')],b:[e('Wavelength_nm','820'),e('Control_Type','Sham')]}};
 const rows=Object.keys(paper.groups).map(group=>({paper,group,entries:paper.groups[group]}));
 const [s]=parameterStudies(rows);
 assert(s.fields.wavelength.value.includes('810')&&s.fields.wavelength.value.includes('820'));
 assert.equal(explain(rows[0],{control:'Sham'})[0].status,'other');
 assert.equal(explain(rows[0],{dose:'12'})[0].status,'missing');
 assert.equal(explain(rows[0],{wave:'810'})[0].status,'Direct');
 assert.equal(matrix(rows).length,3);assert(!matrix(rows)[1].join('').includes('820'));
 assert(matrix(rows)[2].join('').includes('Fig 3'));
});
test('backup merge keeps local names and rejects foreign URLs',()=>{
 const q={q:'a',scope:'params',name:'local',filters:{f_wave:'810'}};
 const data={version:1,papers:['paper-1234567890abcdef'],searches:[{...q,name:'remote'}]};
 assert.equal(restoreBackup(data,[],[q]).searches[0].name,'local');
 assert.throws(()=>restoreBackup({...data,searches:[{scope:'https://x',q:'test'}]},[],[]));
 assert.throws(()=>restoreBackup({...data,papers:['<script>']},[],[]));
});
test('waveform and basis',()=>{
 assert(waveConflict('peak',''));assert(waveConflict('peak','other'));assert(waveConflict('pulsed-average','cw'));
 assert(!waveConflict('peak','rect'));assert(!waveConflict('average','cw'));
});

test('electronic year, identifier normalization and personal corrections',()=>{
 const key=' DOI:10.1016/J.NEUCLI.2026.103225 ';
 assert.equal(dailyMetadata({doi:key}).year,'2026');
 assert.equal(dailyMetadata({doi:key,author:'Corrected'}).author,'Corrected');
 assert.equal(dailyMetadata({doi:key},{year:'2025'}).year,'2025');
 assert.equal(dailyMetadata({}, {},'来源与日期：Anxing Huang、Keke Jiang 等，2026年').author,'Anxing Huang、Keke Jiang');
});
