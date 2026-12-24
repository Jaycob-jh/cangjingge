import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fieldLabel,formattedValue,groupLabel} from '../../assets/parameter-labels.mjs';
import {matrix,parameterStudies} from '../../assets/match-detail.mjs';
import {comparisonData} from '../../assets/research-exports.mjs';
import {courseValue} from '../../assets/tpbm-course.mjs';

test('all fields in the parameter index and course records have bilingual names',()=>{
 const load=id=>JSON.parse(readFileSync(new URL('../../assets/tpbm-'+id+'.json',import.meta.url),'utf8'));
 const keys=new Set([...Object.keys(load('parameters').fields),...load('course-arms').arms.flatMap(a=>a.entries.map(e=>e.field))]);
 for(const k of keys){
  assert.match(fieldLabel(k,false),/\p{Script=Han}/u,k);
  assert.doesNotMatch(fieldLabel(k,true),/[_\p{Script=Han}]/u,k);
 }
});

test('group, temperature and dose use the interface language without changing evidence',()=>{
 const entry=(field,value,scope={})=>({field,value,kind:'Direct',where:'PDF 第 4 页',...scope});
 const row={paper:{title:'Example',id:'99',doi:'10.1234/example'},group:'ExVivo',entries:[
  entry('Temperature_Measured','Measured'),entry('Measurement_Type','Behavioral'),
  entry('Duration_min','0.5',{durationBasis:'per_site'}),entry('Control_Type','Heat_Control'),
  entry('Fluence_J_cm2','5',{dosePlane:'brain_estimated'}),entry('Total_Sessions','12'),
  entry('Session_Count_Basis','Planned'),entry('Intervention_Arm','Active')]};
 const previous=globalThis.document,original=structuredClone(row);
 try{
  for(const lang of ['zh','en','zh']){
   globalThis.document={documentElement:{dataset:{ui:lang}}};
   const en=lang==='en',data=matrix([row])[1],studies=parameterStudies([row]);
   assert.equal(data[1],en?'Ex vivo measurement':'离体实测');
   assert.ok(data[4].includes(en?'Estimated brain 5 J/cm²':'估算脑内 5 J/cm²'));
   assert.ok(data[5].includes(en?'Per site 30 s':'每个照射点 30 秒'));
   assert.ok(data[5].includes(en?'Planned':'方案规定'));
   assert.doesNotMatch(data[5],/Completed|实际完成/);
   assert.doesNotMatch(data[6],/Behavioral|行为/);
   assert.ok(data[7].includes(en?'Heat control':'热对照'));
   assert.ok(data[9].includes(en?'PDF p. 4':'PDF 第 4 页'));
   const comparison=comparisonData(studies,{design:'研究设计'});
   assert.equal(comparison[2][0],en?'Study design':'研究设计');
   assert.ok(comparison[2][1].includes(en?'Active stimulation':'真刺激'));
   assert.deepEqual(row,original);
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('free text and custom site codes are retained',()=>{
 const item={field:'Protocol_Note',value:'Active_Control'};
 assert.equal(formattedValue(item,courseValue(item),true),item.value);
 assert.equal(groupLabel({paper:{group_labels:{x:'A17 (visit B)'}},group:'x'},true),'A17 (visit B)');
});
