(() => {
  const root = new URL('../', document.currentScript.src);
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
  if (document.querySelector('main.zk-team-page h1')) {
    document.querySelector('#title-block-header')?.remove();
  }
  for (const date of document.querySelectorAll('#listing-notes .listing-date')) {
    date.prepend('笔记于 ');
  }
  if (location.pathname.includes('/library/papers/')) {
    import(new URL('assets/citations.mjs', root)).then(async ({loadCatalog, citationTools, recordStage}) => {
      const record = (await loadCatalog()).records.find(r => r.curated_path && location.pathname.endsWith('/library/' + r.curated_path));
      if (!record) return;
      const actions = citationTools(record);
      document.querySelector('#title-block-header')?.after(actions);
      const {readingIndex} = await import(new URL('assets/reading-links.js', root));
      const links = (await readingIndex).records[record.id] || [];
      const state = document.createElement('small');
      state.textContent = '全库阅读进度 · ' + recordStage(record, links);
      actions.append(state);
      for (const label of document.querySelectorAll('main li strong')) {
        if (label.textContent.trim() === '阅读进度：') label.textContent = '本卡整理范围：';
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
