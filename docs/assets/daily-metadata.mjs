// Publication year must come from a citation, never the digest date.
export function dailyMetadata(record={},meta={},text=''){
 const doi=String(meta.doi||record.doi||'').trim().toLowerCase().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/,'');
 // La Lettre, vol. 71, no. 1 (2026). No verified DOI.
 const verified=references[doi]||(!doi&&meta.url==='https://www.neurosciences.asso.fr/lalettre/index.php/revue/article/view/137/137'
   ? {author:'Corrado Calì',year:'2026'} : null);
 const source=text.match(/(?:来源与日期|来源和日期|来源|期刊与日期)[：:\s]+([^\n。]{1,240})/)?.[1]||'';
 const lead=(source||text.trim().split('\n')[0]).replace(/^[\s*#\d.、]+/,'');
 const byline=lead.match(/(?:^|[；;｜|]\s*|[，,]\s*)([\p{Lu}][\p{L}.'’\-]*(?:[ \u00a0]+[\p{L}.'’\-]+){0,6}(?:、[\p{L}.'’\-]+(?: +[\p{L}.'’\-]+){0,4}){0,6})\s*(?:等|et\s+al\.?)/u)?.[1];
 const year=source.match(/(?:^|[（(，,；;\s·])((?:19|20)\d{2})(?=[年.\s/）);；,-]|$)/)?.[1]||
 lead.match(/(?:等|et\s+al\.?)\s*[,，(（· ]*((?:19|20)\d{2})\b/i)?.[1];
 return {author:record.authors?.filter(Boolean).join(', ')||record.author||meta.author||verified?.author||byline||'',
 year:String(record.year||meta.year||verified?.year||year||'')};
}


// DOI and normalized title checked against Crossref, or Europe PMC for
// entries with a PMID here. Use electronic publication year before print.
// Supplement only missing citation fields. Original dispatches stay intact.
const references={
 // Publication years checked on the journal pages.
 "10.1038/s41598-026-85095-6":{"author":"Gore et al.","year":"2026"},
 "10.1038/s41531-026-01687-z":{"author":"Z. Lin","year":"2026"},
 "10.1038/s41467-026-80539-z":{"author":"Seohyun Park","year":"2026"},
 "10.1038/s41562-026-02581-7":{"author":"Lianglong Sun","year":"2026"},
 "10.1186/s12984-026-02257-3":{"author":"Hanieh Ghaempanah","year":"2026"},
 "10.1186/s12984-026-02258-2":{"author":"Dilinuer Maimaitiali","year":"2026"},
 "10.1001/jamanetworkopen.2026.39400":{"author": "Dechantsreiter E", "year": "2026", "pmid": "42895746"},
 "10.1002/gps3.70049":{"author": "Zhenxiang Zang", "year": "2026"},
 "10.1007/s00415-026-14262-6":{"author": "Chen Liu", "year": "2026"},
 "10.1007/s10103-026-05128-4":{"author": "Wei Xu", "year": "2026"},
 "10.1016/j.isci.2026.116316":{"author": "Hamidreza Ramezanpour", "year": "2026"},
 "10.1016/j.neucli.2026.103225":{"author": "He Y", "year": "2026", "pmid": "43211214"},
 "10.1016/j.neuroscience.2026.12.022":{"author": "García-Castro P", "year": "2026", "pmid": "43192836"},
 "10.1037/adb0001197":{"author": "Maarten Belgers", "year": "2026"},
 "10.1038/s41380-026-03835-6":{"author": "Xingxing Li", "year": "2026"},
 "10.1038/s41380-026-03837-4":{"author": "Davide Momi", "year": "2026"},
 "10.1038/s41380-026-03846-3":{"author": "Lei Guo", "year": "2026"},
 "10.1038/s41386-026-02516-w":{"author": "Britt Lou Brehm", "year": "2026"},
 "10.1038/s41386-026-02537-5":{"author": "Lison Bossus", "year": "2026"},
 "10.1038/s41393-026-01274-2":{"author": "Duk Youn Cho", "year": "2026"},
 "10.1038/s41398-026-04449-w":{"author": "Gizem Vural", "year": "2026"},
 "10.1038/s41398-026-04451-2":{"author": "Corinne N. Carlton", "year": "2026"},
 "10.1038/s41398-026-04471-y":{"author": "Weiqian Xu", "year": "2026"},
 "10.1038/s41398-026-04539-9":{"author": "Anxing Huang", "year": "2026"},
 "10.1038/s41467-026-78345-8":{"author": "Kai Zhang", "year": "2026"},
 "10.1038/s41467-026-80657-8":{"author": "Jia Cheng", "year": "2026"},
 "10.1038/s41562-026-02627-w":{"author": "Deng Pan", "year": "2026"},
 "10.1038/s41586-026-11174-3":{"author": "Qiyu Chen", "year": "2026"},
 "10.1038/s41586-026-11175-2":{"author": "Julian Quabs", "year": "2026"},
 "10.1038/s41586-026-11203-1":{"author": "Maurizio Sicorello", "year": "2026"},
 "10.1038/s41593-026-02477-9":{"author": "Ioana A. Marin", "year": "2026"},
 "10.1038/s41598-026-70785-y":{"author": "Milad Kadkhoda", "year": "2026"},
 "10.1038/s41598-026-71658-0":{"author": "J. Laugesen", "year": "2026"},
 "10.1038/s41598-026-72271-x":{"author": "Feiyu Chen", "year": "2026"},
 "10.1038/s41598-026-73986-7":{"author": "Matilda Makkonen", "year": "2026"},
 "10.1038/s41598-026-74820-w":{"author": "Jae-Wook Heo", "year": "2026"},
 "10.1038/s41598-026-74936-z":{"author": "Philipp Moser", "year": "2026"},
 "10.1038/s41598-026-76156-x":{"author": "Maria Drakaki", "year": "2026"},
 "10.1038/s41746-026-03417-4":{"author": "Jason B. Gibbons", "year": "2026"},
 "10.1038/s42003-026-10637-7":{"author": "Amber R. Hopkins", "year": "2026"},
 "10.1038/s42003-026-10817-5":{"author": "Xavier Corominas-Teruel", "year": "2026"},
 "10.1038/s42003-026-10899-1":{"author": "Jiahui Xia", "year": "2026"},
 "10.1038/s42003-026-11142-7":{"author": "Ida Granö", "year": "2026"},
 "10.1038/s43856-026-01967-y":{"author": "Yu Du", "year": "2026"},
 "10.1038/s44384-026-00076-3":{"author": "Wei Qi", "year": "2026"},
 "10.1073/pnas.2601066123":{"author": "Dylan Curtin", "year": "2026"},
 "10.1109/jbhi.2026.3761424":{"author": "Tianyi Yan", "year": "2026"},
 "10.1111/ejn.70783":{"author": "Siddhartha Raj Pande", "year": "2026"},
 "10.1177/10538135261510282":{"author": "Jie Hu", "year": "2026"},
 "10.1186/s12871-026-04476-6":{"author": "Liwei Wu", "year": "2026"},
 "10.1186/s12877-026-08425-3":{"author": "Daniel K.Y. Zheng", "year": "2026"},
 "10.1186/s12984-026-02227-9":{"author": "Yan Wang", "year": "2026"},
 "10.1186/s12984-026-02260-8":{"author": "Tsai-Yu Shih", "year": "2026"},
 "10.1186/s12993-026-00383-5":{"author": "Yishu Chen", "year": "2026"},
 "10.1186/s41983-026-01313-y":{"author": "Samuel Izaias dos Santos Pereira", "year": "2026"},
 "10.3389/fnagi.2026.1917437":{"author": "Lihua Gu", "year": "2026"},
 "10.3389/fnbeh.2026.1978382":{"author": "Nuria Jerez-Garrido", "year": "2026"},
 "10.3389/fneur.2026.1887127":{"author": "Yueqiu Chen", "year": "2026"},
 "10.3389/fneur.2026.1923726":{"author": "Xiuchun Ye", "year": "2026"},
 "10.3389/fneur.2026.1928977":{"author": "Chenna Li", "year": "2026"},
 "10.3389/fneur.2026.1996796":{"author": "Runjia He", "year": "2026"},
 "10.3389/fneur.2026.2055985":{"author": "Ziyuan Li", "year": "2026"},
 "10.3389/fnhum.2026.1925178":{"author": "Fransina Christina King", "year": "2026"},
 "10.3389/fnhum.2026.1966062":{"author": "Lingling Wu", "year": "2026"},
 "10.3389/fnins.2026.1978224":{"author": "Lily Kons", "year": "2026"},
 "10.3389/fpsyg.2026.1870615":{"author": "Peizhang Huang", "year": "2026"},
 "10.3389/fpsyt.2026.1925476":{"author": "Shusheng Jiao", "year": "2026"},
 "10.3390/bioengineering13091050":{"author": "Yaser Fathi", "year": "2026"},
 "10.3390/bioengineering13121455":{"author": "Yuqian Zhan", "year": "2026"},
 "10.3390/brainsci16121318":{"author": "Marianna Christodoulou Devledian", "year": "2026"},
 "10.4102/sajpsychiatry.v32i0.2650":{"author": "Candice Hoomoedt", "year": "2026"},
 "10.51224/sportrxiv.815":{"author": "Ata Farajzadeh", "year": "2026"},
 "10.64898/2026.08.23.26361115":{"author": "Zhimin Huang", "year": "2026"},
 "10.64898/2026.09.01.26361884":{"author": "Xuye Yuan", "year": "2026"},
 "10.64898/2026.09.02.748628":{"author": "Prince Okyere", "year": "2026"},
 "10.64898/2026.09.09.26362322":{"author": "Abdulhameed Tomeh", "year": "2026"},
 "10.64898/2026.09.10.26362783":{"author": "Jordan Morrison-Ham", "year": "2026"},
};
