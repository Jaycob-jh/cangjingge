import {test} from 'node:test';
import assert from 'node:assert/strict';
import {queries,matches} from '../../assets/abstracts.mjs';
const ids={pmid:42926088,pmcid:'PMC123',doi:' HTTPS://doi.org/10.1001/X '};
test('Prefer the PubMed record and normalize the DOI',()=>{
 assert.deepEqual(queries(ids),['SRC:MED AND EXT_ID:42926088','PMCID:PMC123','DOI:"10.1001/x"']);
 assert.deepEqual(queries({doi:'DOI:10.1001/x'}),['DOI:"10.1001/x"']);
 assert.deepEqual(queries({doi:'10.1234/x" OR all',pmid:'-3',pmcid:'PMC'}),[]);
});
test('Never display an abstract with conflicting identifiers',()=>{
 assert.ok(matches(ids,{pmid:'42926088'}));
 assert.ok(matches(ids,{doi:'10.1001/x'}));
 assert.ok(!matches(ids,{}));
 assert.ok(!matches(ids,{pmid:'42926088',doi:'10.1001/y'}));
 assert.ok(!matches(ids,{pmid:'42926089',pmcid:'PMC123'}));
});
test('Retry the PMCID then DOI, ignore mismatched records and cache only a validated response',async t=>{
 const {lookupAbstract}=await import('../../assets/abstracts.mjs');
 const cache=new Map(), seen=[];
 const previous=['sessionStorage','document','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 t.after(()=>{
   for(const [key,d] of previous)if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key];
 });
 const define=(k,value)=>Object.defineProperty(globalThis,k,{value,configurable:true});
 define('sessionStorage',{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)});
 define('document',{createElement:()=>({set innerHTML(s){this.value=s}})});
 define('fetch',async url=>{
   const key=url.searchParams.get('query');
   seen.push(key);
   const result=key.startsWith('DOI:')?[{doi:'10.1001/x',abstractText:'<h4>Result</h4><p>O<sub>2</sub></p>'}]:
     [{pmid:1,abstractText:'Other paper'}];
   return {ok:true,json:async()=>({resultList:{result}})};
 });
 assert.equal((await lookupAbstract(ids)).text,'Result\n\nO2');
 assert.equal((await lookupAbstract(ids)).text,'Result\n\nO2');
 assert.deepEqual(seen,queries(ids));
 assert.equal(await lookupAbstract({pmid:'555'}),null);
 assert.equal(cache.size,1);
});

test('Each home highlight points to the latest real entry and to its rendered anchor',async()=>{
 const {readFileSync}=await import('node:fs');
 const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
 const {picks}=JSON.parse(read('assets/home-feed.json'));
 assert.equal(picks.length,2);
 for(const [i,rows] of [JSON.parse(read('data/daily-recommendations.json')),JSON.parse(read('data/pi-field-updates.json')).entries].entries()){
   const {date,source,href,finding}=picks[i];
   assert.ok(finding.trim());
   assert.equal(date,rows.map(x=>x.date).sort().at(-1));
   assert.ok(rows.some(x=>x.date===date&&x.url===source));
   const [page,id]=href.split('#');
   assert.ok(read('docs/'+page.split('?')[0]).includes('id="'+id+'"'));
 }
});
