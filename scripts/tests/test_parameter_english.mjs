import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {descriptions} from '../../assets/parameter-english.mjs';
import {description,formattedValue,groupLabel,locationText} from '../../assets/parameter-labels.mjs';
import {courseValue} from '../../assets/tpbm-course.mjs';

const load=id=>JSON.parse(readFileSync(new URL('../../assets/tpbm-'+id+'.json',import.meta.url),'utf8'));
const {arms}=load('course-arms'),{papers}=load('parameters');
const han=/\p{Script=Han}/u;
const entries=[...arms.flatMap(a=>a.entries),...papers.flatMap(p=>Object.values(p.groups).flat())];
const numbers=s=>String(s).match(/\d+(?:\.\d+)?/g)||[];

test('English arm and phase labels preserve source keys and custom text',()=>{
 const labels=new Set([...arms.map(a=>a.label),...papers.flatMap(p=>Object.values(p.group_labels||{}))]);
 for(const label of labels){
  const row={paper:{group_labels:{id:label}},group:'id'};
  assert.doesNotMatch(groupLabel(row,true),han,label);
  assert.equal(groupLabel(row,false),label.replaceAll('主动光','真刺激'));
  assert.equal(row.paper.group_labels.id,label);
 }
 assert.equal(description('未审自定义记录 · 8',true),'未审自定义记录 · 8');
});

test('indexed descriptions and source locators resolve without modifying source data',()=>{
 for(const item of entries){
  const zh=courseValue(item);
  if(han.test(item.value)){
   assert.doesNotMatch(formattedValue(item,zh,true),han,item.value);
   assert.equal(formattedValue(item,zh,false),zh);
  }
  for(const [value,fn] of [[item.where,locationText],[item.source_note,description]]){
   if(!value||!han.test(value))continue;
   assert.doesNotMatch(fn(value,true),han,value);
   assert.equal(fn(value,false),value);
  }
 }
});

test('reviewed wording preserves reported numbers, attendance caveats and conflicting reports',()=>{
 for(const [zh,en] of descriptions){
  assert.ok(en.trim());
  assert.doesNotMatch(en,/[\p{Script=Han}@]/u,zh);
  const tokens=numbers(en);
  for(const n of numbers(zh)){
   const i=tokens.indexOf(n);
   assert.notEqual(i,-1,zh+' → '+en);
   tokens.splice(i,1);
  }
 }
 const completion=entries.find(e=>e.field==='Completion_Summary'&&e.value.includes('22 人完成。摘要写 23'));
 assert.match(description(completion.value,true),/22 completers.+23.+No individual/i);
 assert.match(description('同一病例系列实际完成子集 · 5次',true),/subset completing 5 sessions/);
 for(const study of load('studies').studies){
  for(const key of ['mode','wavelength','target','irradiance','spot','duration','dose']){
   const v=study.fields[key]?.value;
   if(v)assert.doesNotMatch(description(v,true),han,v);
  }
  assert.doesNotMatch(description(study.mode_filter,true),han);
 }
});
