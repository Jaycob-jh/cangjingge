const doi=x=>String(x||'').trim().replace(/^(doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,'').toLowerCase();
export function queries({pmid,pmcid,doi:id}){
 const keys=[];
 if(/^[1-9]\d*$/.test(pmid))keys.push('SRC:MED AND EXT_ID:'+pmid);
 if(/^PMC\d+$/.test(pmcid))keys.push('PMCID:'+pmcid);
 if(/^10\.\d{4,9}\/[^\s"]+$/.test(doi(id)))keys.push('DOI:"'+doi(id)+'"');
 return keys;
}
export function matches(a,b){
 let same=false;
 for(const key of ['pmid','pmcid','doi']){
   const clean=key==='doi'?doi:String;
   if(!a[key]||!b[key])continue;
   if(clean(a[key])!==clean(b[key]))return false;
   same=true;
 }
 return same;
}
// Never insert remote markup into the live document.
export function clean(text){
 const t=document.createElement('textarea');
 t.innerHTML=text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'')
   .replace(/<\/?(?:p|br|h[1-6]|div|li)\b[^>]*>/gi,'\n\n').replace(/<[^>]*>/g,'');
 return t.value.replace(/<[^>]*>/g,'').replace(/\n\s*\n/g,'\n\n').trim();
}
export async function lookupAbstract(ids){
 const key='cjg:abstract:v1:'+queries(ids).join('|');
 try{const cached=JSON.parse(sessionStorage.getItem(key));if(cached?.text&&matches(ids,cached))return cached}catch{}
 let error;
 for(const query of queries(ids)){
   try{
     const url=new URL('https://www.ebi.ac.uk/europepmc/webservices/rest/search');
     url.search=new URLSearchParams({query,resultType:'core',format:'json'});
     const res=await fetch(url,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
     if(!res.ok)throw Error(String(res.status));
     const rows=(await res.json()).resultList.result;
     for(const row of rows){
       if(!matches(ids,row)||!row.abstractText)continue;
       const text=clean(row.abstractText);
       if(!text)continue;
       const result={text,doi:row.doi,pmid:row.pmid,pmcid:row.pmcid};
       try{sessionStorage.setItem(key,JSON.stringify(result))}catch{}
       return result;
     }
   }catch(e){error=e}
 }
 if(error)throw error;
 return null;
}

// Preserve every paragraph. Never use a section heading as the whole preview.
export function abstractParts(value){
 const lines=value.trim().split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
 const heading=t=>t.length<45&&!/[.!?。？！]$/.test(t);
 const blocks=[];
 for(let i=0;i<lines.length;i++){
   const title=i+1<lines.length&&heading(lines[i])?lines[i++].replace(/[：:]$/,''):'';
   blocks.push({title,text:lines[i]});
 }
 if(value.trim().length<450||!blocks.length)return {visible:blocks,more:[]};
 const visible=[];
 let size=0;
 while(blocks.length&&size<240){
   const part=blocks.shift(),s=part.text;
   const limit=Math.max(100,375-size-part.title.length);
   let cut=s.length;
   if(s.length>limit){
     const start=Math.min(limit,Math.max(100,260-size));
     const stop=s.slice(start,limit).search(/[.!?。！？](?=\s)/);
     cut=stop<0?s.lastIndexOf(' ',limit):start+stop+1;
     if(cut<100)cut=s.indexOf(' ',limit);
     if(cut<0||s.length-cut<36)cut=s.length;
   }
   visible.push({...part,text:s.slice(0,cut)});
   if(cut<s.length){blocks.unshift({title:'',text:s.slice(cut).trimStart()});break}
   size+=s.length;
 }
 return {visible,more:blocks};
}
