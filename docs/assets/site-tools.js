(() => {
  const root = new URL('../', document.currentScript.src);
  // Older generated pages keep their existing HTML and share this navigation upgrade.
  const dailyUrl = new URL('notes/daily.html', root);
  const fieldUrl = new URL('notes/field-updates.html', root);
  const nav = document.querySelector('#quarto-header .navbar-nav.me-auto');
  if (nav && !Array.from(nav.querySelectorAll('a[href]')).some(a => new URL(a.href).pathname === fieldUrl.pathname)) {
    const daily = Array.from(nav.querySelectorAll('a[href]')).find(a => new URL(a.href).pathname === dailyUrl.pathname);
    const sibling = daily?.closest('li.nav-item');
    if (sibling) {
      const li = document.createElement('li');
      li.className = 'nav-item';
      const a = document.createElement('a');
      a.className = 'nav-link';
      a.href = fieldUrl.href;
      const label = document.createElement('span');
      label.className = 'menu-text';
      label.textContent = '领域动态';
      a.append(label);
      li.append(a);
      sibling.after(li);
    }
  }
  // Our header stays visible even when Quarto unpins it during scrolling.
  const header=document.getElementById('quarto-header');
  const side=document.getElementById('quarto-margin-sidebar');
  if(header&&side&&'ResizeObserver' in window){
    new ResizeObserver(()=>side.style.setProperty('--visible-header',header.offsetHeight+'px')).observe(header);
  }
  import(new URL('assets/discovery.mjs',root));
  if(location.pathname.includes('/library/tpbm/'))import(new URL('assets/meeting.mjs',root));
  import(new URL('assets/language.mjs?v=20261223-bilingual',root)).catch(()=>console.warn('Language switch unavailable'));
  import(new URL('assets/reading-basket.mjs',root)).then(({mountBasket,basketButton})=>{
    mountBasket();
    function addButton(target, scope) {
      const href = [...scope.querySelectorAll('a[href]')].map(a=>new URL(a.href))
        .find(url=>url.origin===root.origin && url.pathname===new URL('library/record.html',root).pathname && url.searchParams.has('id'));
      const doi=scope.querySelector('.topic-doi')?.textContent.trim();
      if(href||doi)target.append(basketButton({id:href?.searchParams.get('id'),doi}));
    }
    for(const article of document.querySelectorAll('.topic-paper')){
      const target=article.querySelector('.topic-paper-links');
      if(target)addButton(target,article);
    }
    const noteListing=document.querySelector('#listing-notes');
    if(noteListing){
      import(new URL('assets/reading-links.js',root)).then(async ({readingIndex})=>{
        const index=await readingIndex;
        for(const anchor of noteListing.querySelectorAll('a[href*="/posts/"],a[href^="posts/"]')){
          const url=new URL(anchor.href);
          if(!url.pathname.endsWith('.html')||!url.pathname.startsWith(root.pathname))continue;
          const path=url.pathname.slice(root.pathname.length);
          const match=index.pages[path]?.find(link=>link.kind==='catalog');
          const card=anchor.closest('[data-index]');
          if(!match||!card||card.querySelector('.basket-add'))continue;
          const id=new URL(match.href,root).searchParams.get('id');
          if(id){
            const title=anchor.querySelector('.listing-title')?.textContent.trim();
            const heading=anchor.querySelector('.listing-title');
            if(heading&&index.noteTitles?.[id]){
              heading.dataset.uiEn=index.noteTitles[id];
              if(document.documentElement.dataset.ui==='en')document.dispatchEvent(new CustomEvent('cangjingge:note-title',{detail:heading}));
            }
            const footer=anchor.querySelector('.card-attribution');
            if(!footer)continue;
            const button=basketButton({id,title});
            // Keep the footer action out of the link's interactive subtree.
            const body=anchor.querySelector('.card');
            if(body&&anchor.parentElement===card){
              const hit=anchor.cloneNode(false);
              hit.replaceChildren(...body.childNodes);body.append(hit,button);
              anchor.replaceWith(body);body.classList.add('basket-note-card');
            }else {card.append(button);card.classList.add('basket-note-card');}
          }
        }
      }).catch(error=>console.warn('笔记的收藏按钮未能加载',error));
    }
    if(/\/(?:notes\/posts|library\/tpbm)\//.test(location.pathname)){
      const related=document.querySelector('.zk-related-reading');
      if(related)addButton(related.querySelector('nav')||related,related);
    }
  }).catch(error=>console.warn('收藏文献暂不可用',error));
  function showLibraryLink(input) {
    if (!input?.matches('.aa-Input')) return;
    const panel = input.closest('.aa-DetachedFormContainer') || input.closest('form');
    if (!panel) return;
    let link = panel.parentElement.querySelector('.catalog-search-jump');
    if (!link) {
      link = document.createElement('a');
      link.className = 'catalog-search-jump';
      panel.after(link);
    }
    const query = input.value.trim();
    link.hidden = !query;
    const url = new URL('library/', root);
    url.searchParams.set('query', query);
    link.href = url.href;
    link.textContent = '在完整文献库中查「' + query + '」';
  }
  for (const event of ['input','focusin']) {
    document.addEventListener(event, e => showLibraryLink(e.target));
  }
  // A reader can type before this deferred enhancement finishes downloading.
  showLibraryLink(document.querySelector('.aa-DetachedContainer .aa-Input') || document.activeElement);
  for (const option of document.querySelectorAll('.quarto-listing-sort option[data-direction]')) {
    if (option.value === 'listing-date-sort') option.textContent = option.dataset.direction === 'asc' ? '日期从早到晚' : '日期从晚到早';
  }
  if (document.querySelector('.zk-team-page h1')) {
    document.querySelector('#title-block-header')?.remove();
  }
  for (const date of document.querySelectorAll('#listing-notes .listing-date')) {
    date.prepend('笔记于 ');
  }
  if (location.pathname.includes('/library/papers/')) {
    import(new URL('assets/citations.mjs?v=20261222-copy', root)).then(async ({loadCatalog, citationTools, recordStage, recordStageLabel}) => {
      const record = (await loadCatalog()).records.find(r => r.curated_path && location.pathname.endsWith('/library/' + r.curated_path));
      if (!record) return;
      const actions = citationTools(record);
      const {basketButton}=await import(new URL('assets/reading-basket.mjs',root));
      actions.append(basketButton(record));
      document.querySelector('#title-block-header')?.after(actions);
      const {readingIndex} = await import(new URL('assets/reading-links.js', root));
      const links = (await readingIndex).records[record.id] || [];
      const state = document.createElement('small');
      state.textContent = '阅读进度 · ' + recordStageLabel(recordStage(record, links));
      actions.append(state);
      for (const label of document.querySelectorAll('main li strong')) {
        if (label.textContent.trim() === '阅读进度：') label.textContent = '这篇论文的整理范围：';
      }
      for (const chip of document.querySelectorAll('#title-block-header .quarto-category')) {
        const label = chip.textContent.trim();
        const url = new URL('library/', root);
        url.searchParams.set('query', label);
        const a = document.createElement('a');
        a.className = 'library-category';
        a.textContent = label;
        a.href = url;
        (chip.closest('a') || chip).replaceWith(a);
      }
    }).catch(error => console.warn('论文引用暂未载入', error));
  }
})();
