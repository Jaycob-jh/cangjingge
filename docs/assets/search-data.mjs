import {composeCourseIndex} from './tpbm-course.mjs?v=20261202-field-links';

let shared;
async function get(path){
 const response=await fetch(new URL(path,import.meta.url));
 if(!response.ok)throw Error(path);
 return response;
}
async function load(){
 if(typeof DecompressionStream==='function'){
  try{
   const res=await get('search-data.bin');
   const stream=res.body.pipeThrough(new DecompressionStream('gzip'));
   const data=await new Response(stream).json();
   if(data.schema===1&&Array.isArray(data.index?.papers)&&Array.isArray(data.studies?.studies))return data;
  }catch{
   // A stale, interrupted or unsupported snapshot must not disable search.
  }
 }
 const [base,studies,course]=await Promise.all(['parameters','studies','course-arms'].map(
   async name=>(await get('tpbm-'+name+'.json')).json()));
 return {schema:1,index:composeCourseIndex(base,course),studies};
}
export function loadSearchData(){
 return shared??=load().catch(error=>{shared=null;throw error});
}
