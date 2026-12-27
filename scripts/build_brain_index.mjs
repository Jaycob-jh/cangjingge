// Use the same reviewed eligibility and lateralization rules as the full index.
// Each scope lists ordered rows. Only visible papers need their evidence payload.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {buildAtlas} from '../assets/brain-search.mjs';
import {tasks,taskMatches} from '../assets/brain-tasks.mjs';
import {composeCourseIndex,courseValue,sourceURL} from '../assets/tpbm-course.mjs';
import {groupLabel,studyText,formattedValue,locationText} from '../assets/parameter-labels.mjs';

const dir=new URL('../assets/atlas/',import.meta.url);
mkdirSync(dir,{recursive:true});
const read=k=>JSON.parse(readFileSync(new URL('../assets/tpbm-'+k+'.json',import.meta.url)));
const studies=read('studies');
const cards=new Map(studies.studies.map(s=>[s.id,s]));
const index=composeCourseIndex(read('parameters'),read('course-arms'));
// Serve a lossless snapshot of the same validated rows to both search pages.
// The original exports remain available to older browsers and other consumers.
const packetBytes=gzipSync(JSON.stringify({schema:1,index,studies}),{level:9});
writeFileSync(new URL('../search-data.bin',dir),packetBytes);
console.log('Search data:',packetBytes.length,'bytes');
const atlas=buildAtlas(index,cards);
const papers=[],packets=new Map(),rows=[],seen=new Map(),scopes={};
const fields=new Set('Target Session_Count_Basis Protocol_Note Wavelength_nm Light_Mode Power_mW Irradiance_mW_cm2 Fluence_J_cm2 Duration_min Pulse_Frequency_Hz Duty_Cycle_pct Total_Sessions Sessions_Per_Week Sessions_Per_Day Course_Weeks'.split(' '));
function packet(paper){
  if(packets.has(paper))return packets.get(paper);
  const {id,author,title,doi,card,year}=paper;
  const study=cards.get(card);
  const words=study?[...Object.values(study.fields).map(f=>f.value),...study.results.map(r=>r.text),...Object.values(study.sources).map(s=>s.label)]:[];
  const translations=Object.fromEntries([...new Set(words.filter(Boolean))].map(v=>[v,studyText(card,v,true)]).filter(([k,v])=>k!==v));
  const data={paper:{id,author,title,doi,card,year},study,translations,arms:[]};
  const result={data,index:papers.length,groups:new Map()};
  packets.set(paper,result);
  papers.push([id,year,card]);
  return result;
}
function encode(row){
  const {data,index,groups}=packet(row.paper);
  if(!row.summary&&!groups.has(row.group)){
    const entries=row.entries.filter(e=>fields.has(e.field)).map(e=>{
      const zh=courseValue(e);
      const en=e.field==='Protocol_Note'?studyText(row.paper.card,e.value,true):formattedValue(e,zh,true);
      const where=locationText(e.where,true);
      return [e.field,e.value,sourceURL(e,row.paper),e.where,zh===e.value?null:zh,en===e.value?null:en,where===e.where?null:where];
    });
    groups.set(row.group,data.arms.length);
    data.arms.push([row.group,groupLabel(row,false),groupLabel(row,true),entries]);
  }
  const key=JSON.stringify([index,row.summary?-1:groups.get(row.group),row.kind,row.region||0,row.summary?row.key:null]);
  if(!seen.has(key)){seen.set(key,rows.length);rows.push(JSON.parse(key))}
  return seen.get(key);
}
for(const [code,all] of [[0,atlas.rows],...atlas.byRegion]){
  const scope=scopes[code]={};
  if(code)scope.region=all.map(encode);
  for(const task of tasks){
    const matches=taskMatches(cards,task,all);
    if(matches.length)scope[task.id]=matches.map(encode);
  }
}
const hash=text=>createHash('sha256').update(text).digest('hex').slice(0,16);
for(const {index,data} of packets.values()){
  const file=hash(data.paper.id);
  const version=hash(JSON.stringify(data));
  papers[index].push(file,version);
  writeFileSync(new URL(file+'.json',dir),JSON.stringify({version,...data})+'\n');
}
const catalog=[...cards.values()].map(({id,doi})=>[id,doi]);
const json=JSON.stringify({schema:1,papers,rows,scopes,catalog});
writeFileSync(new URL('index.json',dir),json+'\n');
console.log('Brain index:',papers.length,'papers,',rows.length,'rows,',tasks.length,'tasks,',Buffer.byteLength(json),'bytes');
