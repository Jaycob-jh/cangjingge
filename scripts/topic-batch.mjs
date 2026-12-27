import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {evidenceTopics,topicLookup} from './evidence-topics.mjs';

const input=JSON.parse(readFileSync(0,'utf8'));
const cache=new URL('./.topic-cache/',import.meta.url);
const files=new Map(),todo=[];
const digest=s=>createHash('sha256').update(s).digest('hex');
const version=digest(readFileSync(new URL('./evidence-topics.mjs',import.meta.url)));
for(const p of input){
  const file=new URL(digest(version+JSON.stringify(p))+'.json',cache);
  files.set(p,file);
  try{
    const codes=JSON.parse(readFileSync(file,'utf8'));
    if(Array.isArray(codes)&&codes.every(code=>/^\d\d(?:\.\d\d)?$|^cuilab$/.test(code)))p.result=codes;
  }catch{}
  if(!p.result&&(!p.abstract||!p.keywords?.length)&&process.env.TOPIC_OFFLINE!=='1')todo.push(p);
}
const found=await topicLookup(todo);
for(const p of input){
  if(p.result)continue;
  p.result=evidenceTopics(p,found.get(p),p.titleCodes);
  if(found.has(p)){
    try{
      mkdirSync(cache,{recursive:true});
      writeFileSync(files.get(p),JSON.stringify(p.result));
    }catch{/* Read-only builds still work. */}
  }
}
console.log(JSON.stringify(input.map(p=>p.result)));
