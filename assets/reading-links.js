const siteRoot = new URL('../', import.meta.url);
export const readingIndex = globalThis[Symbol.for('cangjingge.indexes')]?.get(new URL('reading-links.json', import.meta.url).href) ??
  fetch(new URL('reading-links.json', import.meta.url)).then(response => {
  if (!response.ok) throw Error('阅读入口暂未载入');
  return response.json();
});

export function renderReadingLinks(target, links = [], compact = false, noteTitle = '') {
  const visible = links.filter(link => !compact || link.kind !== 'question');
  if (!visible.length) return;
  const nav = document.createElement('nav');
  nav.className = 'zk-reading-links';
  nav.setAttribute('aria-label', '阅读入口');
  for (const link of visible) {
    const anchor = document.createElement('a');
    anchor.className = 'no-external';
    anchor.href = new URL(link.href, siteRoot);
    anchor.textContent = compact && link.kind === 'note' ? '论文解读' : link.title;
    anchor.title = link.title;
    if (compact && link.kind === 'note') anchor.setAttribute('aria-label', '论文解读：' + link.title);
    if (link.kind === 'daily' || link.kind === 'field') {
      const label = link.kind === 'daily' ? 'Daily reading' : 'Field updates';
      anchor.dataset.uiEn = anchor.dataset.uiEnTitle = label + ' · ' + link.title.slice(-10);
    }
    if(link.kind==='note'){
      const en=noteTitle&&!/\p{Script=Han}/u.test(noteTitle)?'Paper notes: '+noteTitle:'CN note';
      anchor.dataset.uiEnTitle=en;
      if(compact)anchor.dataset.uiEnLabel=en;
      anchor.dataset.uiEn=compact&&en!=='CN note'?'Paper notes':en;
    }
    nav.append(anchor);
  }
  target.append(nav);
}

const study = document.getElementById('study-reading-links');
if (study) {
  try {
    const related = (await readingIndex).studies[study.dataset.study] || [];
    const links = related.filter(link => link.kind !== 'question');
    if (links.length) {
      renderReadingLinks(study, links);
    }
  } catch {
    study.textContent = '阅读入口暂未载入，请刷新重试。';
  }
}
