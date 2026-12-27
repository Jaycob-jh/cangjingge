let shared;
async function get(path,signal){
 const response=await fetch(new URL(path,import.meta.url),{signal});
 if(!response.ok)throw Error(path);
 return response;
}

// Watch for a gap in delivery, not the total time on a slow connection.
// Only a stalled transfer gets a second chance, on a distinct cache key.
// Keep the first request alive until a complete valid snapshot wins.
async function snapshot(){
 const controller=new AbortController();
 let idle,limit,retry;
 const backup=new Promise(resolve=>{retry=resolve});
 function resetLimit(){
  clearTimeout(limit);
  limit=setTimeout(()=>controller.abort(),12000);
 }
 function progress(){
  clearTimeout(idle);
  idle=setTimeout(()=>{
   idle=null;
   retry(read('search-data.bin?retry=1',false));
  },3500);
 }
 async function read(path,primary){
  const res=await get(path,controller.signal);
  const stream=res.body.pipeThrough(new TransformStream({
   transform(chunk,out){
    resetLimit();
    if(primary&&idle!==null)progress();
    out.enqueue(chunk);
   }
  })).pipeThrough(new DecompressionStream('gzip'));
  const data=await new Response(stream).json();
  if(data.schema!==1||!Array.isArray(data.index?.papers)||!Array.isArray(data.studies?.studies))throw Error('Invalid snapshot');
  return data;
 }
 try{
  progress();
  resetLimit();
  const first=read('search-data.bin',true).catch(error=>{
   // On a fast error, fall through to the original JSON exports immediately.
   if(idle!==null)retry(Promise.reject(error));
   throw error;
  });
  return await Promise.any([first,backup]);
 }finally{
  clearTimeout(idle);
  clearTimeout(limit);
  controller.abort();
 }
}

async function load(){
 if(typeof DecompressionStream==='function'&&typeof TransformStream==='function'&&Promise.any){
  try{return await snapshot()}catch{
   // A stale, interrupted or unsupported snapshot must not disable search.
  }
 }
 const {composeCourseIndex}=await import('./tpbm-course.mjs?v=20261202-field-links');
 const [base,studies,course]=await Promise.all(['parameters','studies','course-arms'].map(
   async name=>(await get('tpbm-'+name+'.json')).json()));
 return {schema:1,index:composeCourseIndex(base,course),studies};
}
export function loadSearchData(){
 return shared??=load().catch(error=>{shared=null;throw error});
}
