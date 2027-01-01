(() => {
  document.querySelectorAll('.topic-bibliography').forEach(root => {
    const input=root.querySelector('[data-topic-search]');
    const papers=Array.from(root.querySelectorAll('.topic-paper'));
    const text=papers.map(p=>p.textContent);
    let tools,corpus;
    const update=async()=>{
      tools??=Promise.all([import('./reading-query.mjs'),import('./topic-english.mjs')]);
      let matches;
      try{
        const [{normalize,readingQuery},{topicEnglish}]=await tools;
        const test=readingQuery(input.value);
        corpus??=papers.map((p,i)=>{
          const pieces=[text[i],p.textContent];
          for(const el of p.querySelectorAll('*')){
            for(const n of el.childNodes)if(n.nodeType===3){
              const s=n.textContent.trim();
              if(topicEnglish.has(s))pieces.push(topicEnglish.get(s));
            }
          }
          return normalize(pieces.join(' '));
        });
        matches=corpus.map(test);
      }catch{
        tools=null;
        matches=papers.map(p=>p.textContent.toLowerCase().includes(input.value.trim().toLowerCase()));
      }
      let count=0;
      papers.forEach((p,i)=>{p.hidden=!matches[i];if(!p.hidden)count++});
      root.querySelector('[data-topic-count]').textContent=(input.value.trim()?count+' / ':'')+papers.length+' 篇论文';
      root.querySelector('[data-topic-empty]').hidden=count>0;
    };
    input.addEventListener('input',update);
    // A slow script can arrive after the reader has already pasted a DOI.
    if(input.value.trim()) update();
  });
})();
