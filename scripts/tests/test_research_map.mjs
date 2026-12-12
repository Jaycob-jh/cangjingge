import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {targetSites,methods,hasMethod,studyFlags} from '../../assets/research-map.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../../assets/'+name+'.json',import.meta.url)));
const item=(field,value)=>({field,value,where:'方法 §1'});
const sites=text=>targetSites({entries:[item('Target',text)]});
assert(sites('右额 Fp2/AF8 附近').has('Fp2'));
assert(!sites('右额 Fp2/AF8 附近').has('F8'));
assert(!sites('right DLPFC').has('F4'));
assert(sites('left primary motor cortex M1').has('motor'));
assert(!sites('M1').has('C3'));
assert(!sites('全身光床（非经颅头盔）').has('cap'));
assert(!sites('C34').has('C3'));
assert(!targetSites({entries:[{...item('Target','C3'),pending:true}]}).size);
const optics=[item('Wavelength_nm',810),item('Irradiance_mW_cm2',120),item('Duration_min',5)];
const row={group:'A',entries:[...optics,item('Control_Type','Sham'),item('Temperature_Measured','Yes')]};
assert(hasMethod(row,'sham-optics'));
assert(!hasMethod(row,'measured'));
assert(!hasMethod({...row,group:''},'optics'));
assert(!hasMethod({...row,pending:true},'sham'));
for(const change of [{pending:true},{source_review_required:true},{summary_only:true},{where:''},{value:'Unclear'}]){
  assert(!methods({...row,entries:[{...optics[0],...change},...optics.slice(1)]}).optics);
}
const studies=read('tpbm-studies').studies;
const flags=id=>studyFlags(studies.find(s=>s.id===id)).map(x=>x.kind);
assert.deepEqual(flags('liu-2026-photothermal-fem'),['model']);
assert.deepEqual(flags('van-lankveld-2026'),['temp']);
assert(!flags('saltmarche-2017').includes('sham'));
assert(flags('he-2026-pulse-eeg-microstates').includes('sham'));
for(const s of studies)for(const flag of studyFlags(s))assert.match(s.sources[flag.source].url,/^https:\/\//);
const papers=composeCourseIndex(read('tpbm-parameters'),read('tpbm-course-arms')).papers;
const rows=papers.flatMap(paper=>Object.entries(paper.groups).map(([group,entries])=>({group,entries,paper})));
assert(rows.some(r=>hasMethod(r,'sham-optics')&&r.group==='course:qu2022-active'));
assert(rows.some(r=>hasMethod(r,'measured-optics')));
const catalog=new Map(read('catalog').records.map(r=>[r.id,r]));
const index=read('catalog-abstracts/index');
for(const digit of '0123456789abcdef'){
  const shard=read('catalog-abstracts/'+digit);
  for(const [id,item] of Object.entries(shard)){
    assert.equal(index[id],digit);
    assert.equal(catalog.get(id).doi.toLowerCase(),item.doi);
    assert.match(item.license,/^https:\/\/creativecommons\.org\/(?:licenses\/by\/|publicdomain\/zero\/)/i);
    assert(item.text.length>=100&&item.authors.length);
  }
  for(const [id,meta] of Object.entries(read('catalog-abstracts/info-'+digit))){
    const r=catalog.get(id);
    assert.equal((r.doi||'').trim().toLowerCase(),meta.doi);
    assert.equal(r.pmid||r.url.match(/gov\/(\d+)/)[1],meta.pmid);
    if(meta.pmcid)assert.match(meta.pmcid,/^PMC\d+$/);
    assert(!('text' in meta));
  }
}
console.log('Verified scalp labels, same-arm checks, comparison references and public abstract identity');
