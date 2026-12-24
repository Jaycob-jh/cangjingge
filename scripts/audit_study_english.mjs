import {readFileSync} from 'node:fs';
import {studyEnglish,sourceEnglish} from '../assets/study-english.mjs';
import {descriptions} from '../assets/parameter-english.mjs';
const {studies}=JSON.parse(readFileSync(new URL('../assets/tpbm-studies.json',import.meta.url)));
const fields=['population','design','control','readout','timing'];
let warnings=0, checked=0;
for(const s of studies){
  const warn=msg=>{console.warn('[translation]',s.id,msg);warnings++};
  for(const {label} of Object.values(s.sources)){
    if(!/\p{Script=Han}/u.test(label))continue;
    const en=sourceEnglish.get(label)||descriptions.get(label);
    const refs=t=>JSON.stringify(t.match(/\d+(?:\.\d+)?/g));
    if(!en||/\p{Script=Han}/u.test(en)||refs(label)!==refs(en.replace(/Table (\d+) on p\. (\d+)/g,'p. $2 Table $1')))warn('source: '+label);
  }
  const pair=studyEnglish[s.id];
  if(!pair){warn('missing study');continue}
  const [zh,en]=pair;
  const rows=[...fields.map(k=>s.fields[k]),...s.results,{value:s.interpretation}];
  if(rows.length!==zh.length||en.length!==zh.length)warn('row count changed');
  const numbers=t=>JSON.stringify(t.match(/\d+(?:\.\d+)?/g)?.sort()||[]);
  for(const [i,r] of rows.entries()){
    const v=r.value??r.text;
    if(v!==zh[i]||!en[i]||/\p{Script=Han}/u.test(en[i])||numbers(v)!==numbers(en[i]))warn(fields[i]||'result or interpretation '+i);
    if(r.source&&!s.sources[r.source]?.url)warn('missing source '+i);
    checked++;
  }
  for(const [k,r] of Object.entries(s.fields))if(!fields.includes(k)&&/\p{Script=Han}/u.test(r.value)&&!descriptions.has(r.value))warn(k);
}
console.log('Study translations:',studies.length,'studies,',checked,'fields,',warnings,'warnings');
if(warnings&&process.argv.includes('--strict'))process.exitCode=1;
