// Regenerate via scripts/build_brain_index.mjs before running this regression.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtlas,openAtlas} from '../../assets/brain-search.mjs';
import {tasks,taskMatches,taskPaperCount} from '../../assets/brain-tasks.mjs';
import {composeCourseIndex,sourceURL,courseValue} from '../../assets/tpbm-course.mjs';
import {groupLabel,formattedValue,locationText,studyText} from '../../assets/parameter-labels.mjs';

const read=path=>JSON.parse(readFileSync(new URL('../../assets/'+path+'.json',import.meta.url)));
const manifest=read('atlas/index');
const visible=new Set('Target Protocol_Note Session_Count_Basis Wavelength_nm Light_Mode Power_mW Irradiance_mW_cm2 Fluence_J_cm2 Duration_min Pulse_Frequency_Hz Duty_Cycle_pct Total_Sessions Sessions_Per_Week Sessions_Per_Day Course_Weeks'.split(' '));

test('Compact atlas retains the reviewed papers, group order, evidence and locations for every region and task',async t=>{
  const cards=new Map(read('tpbm-studies').studies.map(s=>[s.id,s]));
  const original=buildAtlas(composeCourseIndex(read('tpbm-parameters'),read('tpbm-course-arms')),cards);
  const calls=new Set();
  const compact=openAtlas(manifest,async id=>{
    assert(!calls.has(id),'duplicate request for '+id);
    calls.add(id);
    return read('atlas/'+id);
  });
  let cases=0,hits=0;
  for(const [code,region] of [[0,original.rows],...original.byRegion]){
    for(const task of code?[null,...tasks]:tasks){
      const expected=task?taskMatches(cards,task,region):region;
      const actual=compact.matches(code,task);
      const label=code+'/'+(task?.id||'region');
      assert.equal(actual.length,expected.length,label);
      if(!code)assert.equal(new Set(actual.map(r=>r.paper.id)).size,taskPaperCount(task),label);
      cases++;hits+=expected.length;
      await Promise.all(actual.map(row=>compact.load([row])));
      for(const [i,row] of actual.entries()){
        const old=expected[i],p=old.paper;
        assert.deepEqual([row.key,row.kind,row.region,row.summary],[old.key,old.kind,old.region,!!old.summary],label);
        for(const field of ['id','title','doi','author','year','card']){
          assert.equal(row.paper[field]??null,p[field]??null,label+' '+field);
        }
        const study=cards.get(p.card);
        if(study){
          const {translations,...copy}=compact.cards.get(p.card);
          assert.deepEqual(copy,study);
          for(const r of study.results)assert.equal(translations.get(r.text)??r.text,studyText(p.card,r.text,true));
        }
        if(row.summary){assert.equal(row.entries.length,0);continue}
        assert.deepEqual(row.labels,[groupLabel(old,false),groupLabel(old,true)]);
        const entries=old.entries.filter(e=>visible.has(e.field)).map(e=>({
          field:e.field,value:e.value,where:e.where,source_url:sourceURL(e,p),cn:courseValue(e),
          english:e.field==='Protocol_Note'?studyText(p.card,e.value,true):formattedValue(e,courseValue(e),true),
          location:locationText(e.where,true)
        }));
        assert.deepEqual(row.entries,entries,label+' '+old.key);
      }
    }
  }
  assert.equal(calls.size,manifest.papers.length);
  t.diagnostic(cases+' scopes, '+hits+' row matches, '+calls.size+' paper payloads');
});
test('Concurrent reads reuse the request, failed or stale packets can be retried',async()=>{
  let n=0;
  const view=openAtlas(manifest,async id=>{
    n++;
    const packet=read('atlas/'+id);
    if(n===1)packet.version='outdated';
    return packet;
  });
  const row=view.matches(11)[0];
  assert.equal(n,0);
  await assert.rejects(view.load([row]),/update/);
  assert.equal(row.entries,undefined);
  await Promise.all([view.load([row]),view.load([row])]);
  assert.equal(n,2);
  assert(row.entries.length||row.summary);
});
