import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {nearbyPoints} from '../../assets/tpbm-overview.mjs';

const bytes=file=>readFileSync(new URL('../../assets/'+file,import.meta.url));
const raw=name=>JSON.parse(bytes('tpbm-'+name+'.json'));
test('mobile plot uses screen distance and keeps overlapping arms distinct',()=>{
 const dots=[{x:21,y:0,bucket:['C']},{x:3,y:4,bucket:['A','B']},{x:24,y:0},{x:19,y:19}];
 const hits=nearbyPoints(dots,0,0);
 assert.deepEqual(hits.map(r=>r.distance),[5,21,24]);
 assert.deepEqual(hits[0].bucket,['A','B']);
 assert.deepEqual(nearbyPoints(dots,100,50),[]);
 assert.equal(dots[0].distance,undefined);
});
test('search snapshot matches every original field, stage, exclusion and source',()=>{
 const actual=JSON.parse(gunzipSync(bytes('search-data.bin')));
 const base=raw('parameters'),arms=raw('course-arms'),studies=raw('studies');
 const expected=JSON.parse(JSON.stringify({schema:1,index:composeCourseIndex(base,arms),studies}));
 assert.deepEqual(actual,expected);
 assert(bytes('search-data.bin').length < JSON.stringify(expected).length/4);
});
test('shared search loader retries failed requests and falls back to the original exports',async t=>{
 const fetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=fetch});
 let requests=[];
 globalThis.fetch=async url=>{
  const file=url.pathname.split('/').pop();
  requests.push(file);
  return new Response(bytes(file));
 };
 const {loadSearchData}=await import('../../assets/search-data.mjs?test=packed');
 const [a,b]=await Promise.all([loadSearchData(),loadSearchData()]);
 assert.equal(a,b);
 assert.deepEqual(requests,['search-data.bin']);
 const retry=(await import('../../assets/search-data.mjs?test=fallback')).loadSearchData;
 globalThis.fetch=async()=>new Response('',{status:503});
 await assert.rejects(retry());
 globalThis.fetch=async url=>{
  const file=url.pathname.split('/').pop();
  return new Response(file.endsWith('.bin')?'partial':bytes(file));
 };
 assert.deepEqual(await retry(),a);
});
test('stalled snapshot gets one backup, a progressing download gets none',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const orig=globalThis.fetch;
 t.after(()=>{globalThis.fetch=orig});
 const payload=bytes('search-data.bin');
 for(const scenario of ['headers','body','slow','backup-fails']){
  const requests=[];
  let stream,first;
  globalThis.fetch=async (url,{signal})=>{
   requests.push(url.search);
   if(url.search){
    if(scenario==='backup-fails')return new Response('',{status:503});
    return new Response(payload);
   }
   first=signal;
   if(scenario==='headers')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
   return new Response(new ReadableStream({start(ctrl){stream=ctrl}}));
  };
  const {loadSearchData}=await import('../../assets/search-data.mjs?test='+scenario);
  const result=loadSearchData();
  const turn=()=>new Promise(resolve=>setImmediate(resolve));
  if(stream)stream.enqueue(payload.subarray(0,128));
  await turn();
  t.mock.timers.tick(3000);
  assert.deepEqual(requests,['']);
  if(scenario==='slow')stream.enqueue(payload.subarray(128,256));
  await turn();
  t.mock.timers.tick(600);
  await turn();
  if(scenario==='slow'||scenario==='backup-fails'){
   stream.enqueue(payload.subarray(scenario==='slow'?256:128));
   stream.close();
  }
  const data=await result;
  assert(data.index.papers.length&&data.studies.studies.length);
  assert(first.aborted);
  assert.deepEqual(requests,scenario==='slow'?['']:['','?retry=1']);
  t.mock.timers.tick(15000);
 }
});
