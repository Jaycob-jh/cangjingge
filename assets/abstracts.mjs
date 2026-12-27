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
