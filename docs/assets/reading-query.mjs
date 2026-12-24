// Use the same public vocabulary on both sides of the language switch.
const concepts = [
 ['tpbm','经颅光刺激','经颅光生物调节','transcranial photobiomodulation'],
 ['tms','经颅磁刺激','transcranial magnetic stimulation'],
 ['tacs','经颅交流电刺激','transcranial alternating current stimulation'],
 ['tdcs','经颅直流电刺激','transcranial direct current stimulation'],
 ['fmri','功能磁共振','functional mri'],
 ['eeg','脑电','electroencephalography'],
 ['sleep','睡眠'],['sham','假刺激','假照射'],['duty cycle','占空比'],
 ['working memory','工作记忆'],['temperature','温度','测温','温升','warming','thermometry'],
 ['prefrontal','前额叶'],['stroke','卒中'],['hippocampus','hippocampal','海马'],
 ['mice','mouse','小鼠'],['大鼠','rats','rat','rat model'],
 ['ultrasound','超声'],['wavelength','波长'],['irradiance','辐照度']
];
export function normalize(value){
 return String(value).normalize('NFKC').toLowerCase().trim()
  .replace(/(?:https?:\/\/(?:dx\.)?doi\.org\/|doi\s*[:：]\s*|pmid\s*[:：]?\s*(?=\d))/g,'')
  .replace(/[‐‑–—]/g,'-').replace(/(\d)\s*(纳米|赫兹|nm|hz|mw|j\/cm|khz)/g,
   (_,n,u)=>n+({纳米:'nm',赫兹:'hz'}[u]||u));
}
const phrases=concepts.flat().filter(s=>s.includes(' ')).sort((a,b)=>b.length-a.length);
export function readingQuery(value){
 let query=normalize(value);
 const groups=[];
 for(const phrase of phrases)if(query.includes(phrase)){
   groups.push(concepts.find(c=>c.includes(phrase)));
   query=query.replaceAll(phrase,' ');
 }
 for(const word of query.split(/\s+/).filter(Boolean))groups.push(concepts.find(c=>c.includes(word))||[word]);
 const tests=groups.map(group=>group.map(term=>{
   if(/^\d+(?:\.\d+)?(?:nm|k?hz|mw(?:\/cm2)?|j\/cm2)$/.test(term)){
     const number=new RegExp('(?:^|[^0-9.])'+term.replace('.','\\.')+'(?![a-z0-9])');
     return s=>number.test(s);
   }
   if(term==='rat'||term==='rats')return s=>/(?:^|[^a-z])rats?(?![a-z])/.test(s);
   if(/^\d{7,9}$/.test(term)||/^10\.\d{4,9}\//.test(term)){
     const id=term.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&');
     const exact=new RegExp('(?:^|[^a-z0-9])'+id+'(?![a-z0-9])');
     return s=>exact.test(s);
   }
   return s=>s.includes(term);
 }));
 return corpus=>tests.every(options=>options.some(match=>match(corpus)));
}
