// Filter existing static entries: full bibliography remains readable without JS.
(() => {
 const entries=[...document.querySelectorAll('.publication-entry')];
 const query=document.getElementById('publication-query'),member=document.getElementById('publication-member'),status=document.getElementById('publication-status'),count=document.getElementById('publication-count');
 if(!query||!member||!status||!count)return;
 const normalize=s=>s.normalize('NFKC').toLocaleLowerCase().replace(/https?:\/\/(?:dx\.)?doi\.org\/|\bdoi:\s*/g,'').trim();
 const index=entries.map(el=>({el,text:normalize(el.textContent)}));
 const update=()=>{
  const terms=normalize(query.value).split(/\s+/).filter(Boolean);let visible=0,published=0,preprints=0;
  for(const {el,text} of index){const match=terms.every(t=>text.includes(t))&&(!member.value||el.dataset.members.split(' ').includes(member.value))&&(!status.value||el.dataset.status===status.value);el.hidden=!match;if(match){visible++;el.dataset.status==='published'?published++:preprints++;}}
  count.textContent=visible?`${visible} 项成果 · 已发表 ${published} · 预印本 ${preprints}`:'没有匹配成果，请更换关键词或筛选条件。';
 };
 query.addEventListener('input',update);member.addEventListener('change',update);status.addEventListener('change',update);update();
})();