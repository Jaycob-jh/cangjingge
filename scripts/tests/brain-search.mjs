import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findRows,labelRegion,matchTarget,pickRegion} from '../../assets/brain-search.mjs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {restoreParameterRows} from '../../assets/tpbm-evidence.mjs';

test('matching hemisphere and closest visible triangle, with background excluded',()=>{
  const labels=readFileSync(new URL('../../assets/cortex-regions.bin',import.meta.url));
  assert.equal(labels.length,20484);
  assert.equal(labelRegion(27,true),11);
  assert.equal(labelRegion(27,false),1);
  assert.equal(labelRegion(0,true),0);
  const points=[0,0,0,1,0,0,0,1,0,0,0,1,1,0,1,0,1,1];
  const at=(x,y)=>pickRegion(x,y,points,[3,4,5,0,1,2],[1,1,1,11,12,13]);
  assert.equal(at(.1,.1),11);
  assert.equal(at(.8,.1),12);
  assert.equal(at(.9,.8),0);
});
test('prefrontal cortex, related scalp, mixed and unsided records stay distinct',()=>{
  for(const x of ['右侧前额叶','右前额极 BA10','right dorsolateral prefrontal cortex'])assert.equal(matchTarget(11,x),'direct');
  for(const x of ['右额Fp2','右前额','right forehead','F4'])assert.equal(matchTarget(11,x),'scalp');
  for(const x of ['左右前额','left or right DLPFC F3 or F4','双侧前额极 BA10','F3 and F4'])assert.equal(matchTarget(11,x),'mixed');
  for(const x of ['左前额叶','前额叶','右顶区','F44','right primary motor cortex','scalp'])assert.equal(matchTarget(11,x),null);
});
test('pending, unlocated or summary targets cannot transfer parameters to a different arm',()=>{
  const target={field:'Target',value:'右前额叶',where:'Methods'};
  const groups={a:[target],b:[{...target,pending:true}],c:[{...target,source_review_required:true}],d:[{...target,where:''}],e:[{...target,summary_only:true}],left:[{...target,value:'左前额叶'},{field:'Wavelength_nm',value:808,where:'Table'}]};
  const found=findRows({papers:[{id:'42',groups}]},11);
  assert.deepEqual(found.map(r=>r.key),['42:a']);
  assert.deepEqual(found[0].entries,[target]);
});
test('real phase and arm identifiers restore in the parameter comparison',()=>{
  const read=file=>JSON.parse(readFileSync(new URL('../../assets/tpbm-'+file+'.json',import.meta.url)));
  const index=composeCourseIndex(read('parameters'),read('course-arms'));
  const rows=findRows(index,11);
  const keys=['33525934:course:odonnell-2021-bipolar-course-active-first-phase1-right','43104210:course:li2026-exp1-50mw-960s','43104210:course:li2026-exp1-sham-960s'];
  assert(keys.every(k=>rows.some(r=>r.key===k)));
  const restored=restoreParameterRows(index,keys);
  assert.deepEqual(restored.map(r=>r.key),keys);
  assert(!restored[2].entries.some(e=>e.field==='Irradiance_mW_cm2'&&+e.value===50));
});

import {tasks,taskSource,taskMatches,regionGuides} from '../../assets/brain-tasks.mjs';
test('task associations have real readouts, cards, public locators and reported stimulation rows',()=>{
  const read=file=>JSON.parse(readFileSync(new URL('../../assets/tpbm-'+file+'.json',import.meta.url)));
  const cards=new Map(read('studies').studies.map(s=>[s.id,s]));
  const index=composeCourseIndex(read('parameters'),read('course-arms'));
  const codes=[1,2,3,4,5,6,7,11,12,13,14,15,16,17];
  const rows=codes.flatMap(code=>findRows(index,code));
  for(const task of tasks){
    const matched=taskMatches(cards,task,rows);
    assert.deepEqual(new Set(matched.map(r=>r.paper.card)),new Set(Object.keys(task.refs)));
    for(const row of matched){
      assert(cards.get(row.paper.card).fields.readout?.value);
      assert.match(taskSource(cards,task,row.paper).url,/^https:\/\//);
    }
  }
  const nback=tasks.find(t=>t.id==='nback');
  assert.equal(taskMatches(cards,nback,findRows(index,11)).length,0);
  assert.equal(new Set(taskMatches(cards,nback,findRows(index,1)).map(r=>r.paper.id)).size,2);
  const pvt=tasks.find(t=>t.id==='pvt');
  const vigilance=taskMatches(cards,pvt,findRows(index,11));
  assert(vigilance.length>0&&vigilance.every(r=>r.kind==='scalp'));
  assert.equal(taskMatches(new Map(),pvt,rows).length,0);
});
test('anatomy links preserve laterality and split the precentral and postcentral gyri',()=>{
  const urls=[];
  for(let i=1;i<=7;i++)for(const side of [0,10]){
    const guides=regionGuides(i+side);
    assert.equal(guides.length,i===2?2:1);
    for(const g of guides){
      assert.equal(new URL(g.url).origin,'https://inneranatomy.com');
      assert(g.url.endsWith(side?'/rh':'/lh'));urls.push(g.url);
    }
  }
  assert.equal(new Set(urls).size,16);
  assert.deepEqual(regionGuides(0),[]);
});
