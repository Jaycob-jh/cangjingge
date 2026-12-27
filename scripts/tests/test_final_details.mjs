import {test} from 'node:test';
import assert from 'node:assert/strict';
import {abstractParts} from '../../assets/abstracts.mjs';
import {pulseHints} from '../../assets/experiment-plan.mjs';
import {readFileSync} from 'node:fs';
import {loadEnglish,studyText,description} from '../../assets/parameter-labels.mjs';

test('summary keeps structured headings with prose, preserves full text and skips short folds',()=>{
 const body='Participants were randomly assigned to treatment or control. '.repeat(12).trim();
 for(const title of ['Background','Rationale and objectives','Methods:']){
   const {visible,more}=abstractParts(title+'\n\n'+body+'\n\nResults\n\nNo difference.');
   assert.equal(visible[0].title,title.replace(/:$/,''));
   assert.ok(visible[0].text.length>100&&visible[0].text.length<380);
   assert.equal(visible[0].text+' '+more[0].text,body);
   assert.equal(more.at(-1).text,'No difference.');
 }
 assert.deepEqual(abstractParts('Methods\n\nA small study.').more,[]);
 assert.equal(abstractParts(body).visible[0].title,'');
});
test('pulse corrections respect waveform, declared power, duty and frequency',()=>{
 for(const wave of ['','unspecified','cw'])
   for(const mode of ['average','peak','pulsed-average'])assert.deepEqual(Object.values(pulseHints(wave,mode)),[false,false,false]);
 for(const [wave,mode,duty,hz,...expected] of [
   ['rect','average',0,0,true,true,true],['rect','peak',0,0,true,false,true],
   ['rect','peak',50,10,true,false,false],['rect','pulsed-average',50,0,true,false,true],
   ['other','peak',50,10,false,false,true],['other','pulsed-average',50,10,false,false,false]
 ])assert.deepEqual(Object.values(pulseHints(wave,mode,duty,hz)),expected);
});
test('translated scope keeps limitations and Chinese originals',async()=>{
 await loadEnglish();
 const {studies}=JSON.parse(readFileSync(new URL('../../assets/tpbm-studies.json',import.meta.url)));
 assert.ok(studies.length>=153);
 for(const s of studies){
   const label=studyText(s.id,s.reading,true);
   assert.ok(label&&!/[\p{Script=Han}。、\u3000]/u.test(label),s.id+' '+label);
   assert.equal(studyText(s.id,s.reading,false),s.reading);
 }
 const text='PMC 作者稿全文，方法、图 1–2；补图 S1 未取得';
 assert.match(description(text,true),/Fig\. S1 unavailable/);
 assert.equal(description(text,false),text);
});
