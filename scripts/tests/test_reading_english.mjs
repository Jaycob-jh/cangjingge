import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digests,digestHash,evidenceLabels} from '../../assets/digest-english.mjs';
import {topicEnglish} from '../../assets/topic-english.mjs';
import {normalize,readingQuery} from '../../assets/reading-query.mjs';

test('public English summaries are tied to an existing dispatch and a source fingerprint',()=>{
 const html=readFileSync(new URL('../../docs/notes/daily.html',import.meta.url),'utf8');
 const available=new Set([...html.matchAll(/<details id="([^"]+)"/g)].map(m=>m[1]));
 for(const [id,[hash,text]] of digests){
   assert(available.has(id),id);
   assert(Number.isInteger(hash)&&text.length>40,id);
   assert(!/\p{Script=Han}|<\w+>/u.test(text),id);
 }
 for(const [label,translation] of evidenceLabels){
   assert(!/\p{Script=Han}/u.test(translation),label);
   assert.deepEqual(translation.match(/\d+/g),label.match(/\d+/g),label);
 }
 assert.equal(digestHash(' A  B\n'),digestHash('AB'));
 assert.notEqual(digestHash('12 visits'),digestHash('13 visits'));
});
test('guide translations and origin timeline',()=>{
 assert(topicEnglish.get('该页面内容')==='On this page');
 assert([...topicEnglish.keys()].some(s=>s.startsWith('19世纪：')));
 for(const [zh,en] of topicEnglish)assert(zh&&en&&!/\p{Script=Han}/u.test(en),zh);
});
test('bilingual topics, correctly bounded units and identifiers',()=>{
 const search=(term,text)=>readingQuery(term)(normalize(text));
 assert(search('40 Hz 假刺激','40赫兹 sham'));
 assert(search('睡眠 810nm','sleep 810 nm'));
 assert(!search('10 Hz','110 Hz'));
 assert(!search('10 Hz','1.10 Hz'));
 assert(!search('40 Hz','40 kHz'));
 assert(!search('808 nm sham','808 nm active'));
 assert(!search('rat','respiration rate'));
 assert(search('大鼠','rat'));
 assert(!search('10.1234/alpha','10.1234/alpha2'));
 assert(search('占空比','Duty cycle'));
 assert(search('DOI: 10.001/ABC','https://doi.org/10.001/abc'));
 assert(search('PMID: 43227409','43227409'));
});