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
import {buildAtlas} from '../../assets/brain-search.mjs';
import {taskFindings,notes,readingLinks,relatedTitles} from '../../assets/brain-tasks.mjs';
test('reviewed studies retain source-specific findings, targets and exact comparison keys',()=>{
 const read=file=>JSON.parse(readFileSync(new URL('../../assets/tpbm-'+file+'.json',import.meta.url)));
 const cards=new Map(read('studies').studies.map(s=>[s.id,s]));
 const index=composeCourseIndex(read('parameters'),read('course-arms'));
 const {rows,byRegion}=buildAtlas(index,cards);
 const all=new Set(),ids=new Set();
 for(const t of tasks){
   assert(!ids.has(t.id));ids.add(t.id);
   const matched=taskMatches(cards,t,rows);
   assert.deepEqual(new Set(matched.filter(r=>r.paper.card).map(r=>r.paper.card)),new Set(Object.keys(t.refs)));
   for(const id of Object.keys(t.refs)){
     const study=cards.get(id);all.add(id);
     assert.match(study.sources[t.refs[id]].url,/^https:\/\//);
     assert(study.fields.readout.value&&study.fields.target.value);
     const findings=taskFindings(study,t);
     if(t.outcomes[id].length)assert(findings.length>0,t.id+'/'+id);
     for(const key of t.outcomes[id])assert(study.results.some(r=>r.source===key&&r.text)&&study.sources[key].url.startsWith('https://'));
   }
   for(const r of matched){
     if(r.summary){assert(!r.entries.length);continue}
     assert.equal(restoreParameterRows(index,[r.key])[0].key,r.key);
     for(const e of r.entries)assert(e.where&&!e.pending&&!e.source_review_required&&!e.summary_only);
   }
 }
 assert(all.size>=151);
 const of=id=>tasks.find(t=>t.id===id);
 assert.equal(new Set(taskMatches(cards,of('nback'),byRegion.get(1)).map(r=>r.paper.id)).size,3);
 assert(taskMatches(cards,of('nback'),byRegion.get(11)).filter(r=>r.paper.card).every(r=>r.summary));
 assert(taskMatches(cards,of('pvt'),byRegion.get(11)).every(r=>r.kind==='scalp'||r.summary));
 assert(taskMatches(new Map(),of('pvt'),rows).every(r=>!r.paper.card));
 assert(taskMatches(cards,of('stroop'),rows).filter(r=>r.paper.card==='naeser-2011-tbi-cases').every(r=>r.group.includes('p2-')));
 assert(!taskMatches(cards,of('water'),rows).some(r=>/cell|untested/i.test(r.group)));
 assert.match(taskFindings(cards.get('zhao-2022-scd-sleep'),of('nback'))[0].text,/摘要/);
 assert(!taskFindings(cards.get('papi-2022-mci-attention'),of('gonogo')).some(r=>/MMSE/.test(r.text)));
 assert(!taskFindings(cards.get('barrett-2013'),of('pvt')).some(r=>r.text.startsWith('DMS')));
 assert.equal(taskMatches(cards,of('glia'),rows).find(r=>r.paper.card==='khuman-2012-tbi-microglia').summary,true);
 const daily=readFileSync(new URL('../../docs/notes/daily.html',import.meta.url),'utf8');
 for(const [id] of Object.values(readingLinks))assert(daily.includes('id="'+id+'"'));
 for(const [keys,slug] of notes){
   assert(keys.split(' ').every(k=>ids.has(k)));
   assert(readFileSync(new URL('../../notes/posts/'+slug+'.qmd',import.meta.url)).length);
 }
 const related=relatedTitles(of('nback'),[{id:'n',title:'N-back',doi:'10.1/n'},{id:'r',title:'n-back',doi:'10.1/N'}],cards);
 assert.equal(related.length,1);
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

import {recordLink,observations,protocols,observationsFor} from '../../assets/parameter-reading.mjs';
test('catalog and original evidence resolve by identifier without transferring results across cohorts',()=>{
 const read=file=>JSON.parse(readFileSync(new URL('../../assets/'+file+'.json',import.meta.url)));
 const index=composeCourseIndex(read('tpbm-parameters'),read('tpbm-course-arms'));
 const catalog=new Map(read('catalog').records.map(r=>[r.id,r]));
 const cards=new Map(read('tpbm-studies').studies.map(s=>[s.id,s]));
 const {rows}=buildAtlas(index,cards);
 for(const p of index.papers){
   const url=recordLink(p);
   if(!url)continue;
   const record=catalog.get(url.split('=')[1]);
   assert.equal(record.pmid,p.id);
   assert.equal((record.doi||'').toLowerCase(),p.doi.toLowerCase());
 }
 for(const [id,key,groups,url] of observations){
   const task=tasks.find(t=>t.id===key);
   const found=taskMatches(cards,task,rows).filter(r=>r.paper.id===id);
   const same=observations.filter(r=>r[0]===id&&r[1]===key);
   const expected=new Set(same.flatMap(r=>r[2]));
   assert.deepEqual(found.filter(r=>!r.summary).map(r=>r.group).sort(),[...expected].sort());
   assert.equal(found.some(r=>r.summary),same.some(r=>!r[2].length));
   assert.match(url,/^https:\/\/(?:pmc\.ncbi\.nlm\.nih\.gov|www\.mdpi\.com|journals\.plos\.org|www\.frontiersin\.org|sure\.sunderland\.ac\.uk|doi\.org)\//);
   assert(protocols.has(id));
 }
 const atlas=buildAtlas(index,cards);
 const sides=tasks.find(t=>t.id==='eegnetwork');
 for(const [code,figure] of [[1,'#f4'],[11,'#f5']]){
   const side=taskMatches(cards,sides,atlas.byRegion.get(code)).find(r=>r.paper.id==='40018415');
   assert(side?.summary);
   assert.deepEqual(observationsFor(side.paper,sides,side.region).map(r=>new URL(r[3]).hash),[figure]);
 }
 const task=id=>tasks.find(t=>t.id===id);
 const groups=(id,key)=>taskMatches(cards,task(key),rows).filter(r=>r.paper.id===id).map(r=>r.group);
 assert.deepEqual(groups('40551353','object'),['course:dl2025-80hz']);
 assert.deepEqual(groups('38095816','object'),['course:lymph2023-32']);
 assert.deepEqual(groups('37018063','eeg'),['course:covid2023-head']);
 assert.deepEqual(groups('31621498','naming'),['course:naeser2019-a']);
 assert.deepEqual(groups('30826952','suspension'),['course:stroke2019-21']);
 assert.deepEqual(groups('38490587','location'),['course:sanchobalsells2024-cums-both-head','course:sanchobalsells2024-cums-both-abdomen']);
 assert.deepEqual(groups('36777329','memory'),['P1Office']);
 assert.deepEqual(groups('34291201','tissue'),['course:epc2019-delayed']);
 assert.deepEqual(groups('25292167','water'),['course:xuan2014-1','course:xuan2014-3']);
 const lai=taskMatches(cards,task('mood'),rows).filter(r=>r.paper.card==='lai-2025-nursing-home-light-course');
 assert.deepEqual(lai.map(r=>r.group),['course:lai-2025-nursing-home-light-course-head-plan']);
 assert.match(taskFindings(cards.get('lai-2025-nursing-home-light-course'),task('mood'))[0].text,/8.82.*5.04/);
 const sentence=task('sentence');
 assert(taskMatches(cards,sentence,atlas.byRegion.get(1)).some(r=>r.paper.id==='39197357'));
 assert(!taskMatches(cards,sentence,atlas.byRegion.get(11)).some(r=>r.paper.id==='39197357'));
 const maze=taskMatches(cards,tasks.find(t=>t.id==='ymaze'),rows);
 assert(maze.find(r=>r.paper.id==='41291851').summary);
 assert(!maze.some(r=>r.group?.includes('safety')));
});
