import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studyEnglish,sourceEnglish} from '../../assets/study-english.mjs';
import {descriptions} from '../../assets/parameter-english.mjs';

const docs=new URL('../../docs/',import.meta.url);
const read=path=>readFileSync(new URL(path,docs),'utf8');
const labels=new Map([...descriptions,...sourceEnglish]);
const doi=value=>String(value||'').trim().toLowerCase().replace(/^(?:doi:\s*|https?:\/\/doi.org\/)/,'');

test('study pages contain only their own matching public facts and exact translations',()=>{
  const {studies}=JSON.parse(read('assets/tpbm-studies.json'));
  assert(studies.length>0);
  for(const study of studies){
    const html=read('library/tpbm/'+study.id+'.html');
    const packets=[...html.matchAll(/<script type="application\/json" id="card-data">([^<]+)<\/script>/g)];
    assert.equal(packets.length,1,study.id);
    const card=JSON.parse(packets[0][1]);
    assert.equal(card.study.id,study.id);
    if(card.record.doi)assert.equal(doi(card.record.doi),doi(study.doi));
    assert.deepEqual(card.english,studyEnglish[study.id]??null);
    assert.deepEqual(card.study.results,study.results);
    assert.equal(card.study.interpretation,study.interpretation);
    const i=card.english?.[0].indexOf(study.reading)??-1;
    const scope=card.english?.[1][i]||new Map(card.labels).get(study.reading);
    assert.ok(scope&&!/\p{Script=Han}/u.test(scope),study.id+' scope');
    for(const field of ['population','design','target','wavelength','mode','irradiance','duration','dose','control']){
      assert.deepEqual(card.study.fields[field],study.fields[field],study.id+' '+field);
    }
    for(const [key,source] of Object.entries(study.sources)){
      assert.equal(card.study.sources[key].url,source.url);
      assert.equal(card.study.sources[key].label,source.label);
    }
    for(const [text,translation] of card.labels)assert.equal(translation,labels.get(text));
  }
});
