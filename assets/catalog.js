// Static catalogue with an optional public bibliography feed.
(async () => {
  const browser = document.getElementById("catalog-browser");
  const detail = document.getElementById("catalog-record");
  if (!browser && !detail) return;
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  // Remember only this history entry. No search history or account storage.
  const resume=browser && performance.getEntriesByType('navigation')[0]?.type==='back_forward'
    ? history.state?.catalogAnchor : null;
  if(browser){
    history.scrollRestoration='manual';
    browser.addEventListener('click',event=>{
      const card=event.target.closest('.zk-catalog-card[data-record]');
      if(!card||!event.target.closest('a')||event.metaKey||event.ctrlKey)return;
      history.replaceState({...history.state,catalogAnchor:{
        id:card.dataset.record,y:card.getBoundingClientRect().top,search:location.search
      }},'');
    },true);
  }
  const scriptURL = document.currentScript.src ||
    new URL(document.currentScript.dataset.src, document.baseURI).href;
  try {
    const catalogModule = import(new URL('citations.mjs?v=20261222-copy', scriptURL));
    const readingModule = import(new URL('reading-links.js', scriptURL));
    const basketModule = import(new URL('reading-basket.mjs', scriptURL));
    const searchModule = import(new URL('catalog-search.mjs', scriptURL));
    const [initialCatalog, reading, {citationTools, recordStage, recordStageLabel}, {renderReadingLinks},
      {buildSearchIndex, extractPubmedIds, matchesQuery, parseQuery, structured}, {basketButton}] = await Promise.all([
      catalogModule.then(module => module.loadCatalog({archiveFirst:true})), readingModule.then(module => module.readingIndex),
      catalogModule, readingModule, searchModule, basketModule
    ]);
    let catalog=initialCatalog;
    const hasNote = r => reading.records[r.id]?.some(item => item.kind === 'note');
    const stage = r => recordStage(r, reading.records[r.id]);
    const methodReference = r => r.reading_status === '方法参考';
    const matchUsage = (r, usage) => !usage || (usage === 'method' ? methodReference(r) : hasNote(r));
    const progress = r => [recordStageLabel(stage(r)), methodReference(r) && '方法参考', hasNote(r) && '有论文笔记'].filter(Boolean).join(' · ');
    const topics = new Map(catalog.topics.map(t => [t.id, t]));
    const topicName = id => topics.get(id)?.name || id;
    const typeName = type => ({
      article: "期刊论文", journalArticle: "期刊论文", "journal-article": "期刊论文",
      correction: "勘误", preprint: "预印本", "posted-content": "预印本", book: "图书", "edited-book": "图书", bookSection: "书籍章节",
      "book-chapter": "书籍章节", thesis: "学位论文", dissertation: "学位论文",
      report: "报告", presentation: "课程讲义", manual: "软件手册"
    })[type] || "";
    const doiUrl = doi => "https://doi.org/" + doi.split("/").map(encodeURIComponent).join("/");
    const citation = r => [r.journal, r.volume && r.volume + (r.issue ? "(" + r.issue + ")" : ""), r.pages, r.year].filter(Boolean).join(" · ");
    const link = (title, href) => {
      const a = node("a", title);
      a.href = href;
      return a;
    };
    const topicLinks = (r, compact = false) => {
      const wrap = node("div", undefined, "zk-catalog-tags");
      for (const code of r.topics.filter(t => t.includes(".") || !r.topics.some(s => s.startsWith(t + ".")))) {
        const params = new URLSearchParams({topic: topics.get(code)?.parent || code});
        if (topics.get(code)?.parent) params.set("subtopic", code);
        wrap.append(link(topicName(code), "index.html?" + params));
      }
      if (compact && wrap.childElementCount > 4) {
        const extras = [...wrap.children].slice(4);
        const details = node('details', undefined, 'extra-topics');
        details.append(node('summary', '+' + extras.length + ' 个主题'), ...extras);
        wrap.append(details);
      }
      return wrap;
    };
    const appendEvidence = (target, record) => {
      const parameters = reading.records[record.id]?.find(item => item.kind === 'parameters');
      if (!parameters) return;
      const pmid = new URL(parameters.href, scriptURL).searchParams.get('f_paper');
      const count = reading.armCounts?.[pmid];
      if (!count) return;
      const box = node('details', undefined, 'catalog-evidence');
      box.append(node('summary', '查看实验组参数（' + count + ' 组或阶段）'));
      const body = node('div');
      box.append(body);
      let loading = false;
      box.addEventListener('toggle', async () => {
        if (!box.open || loading) return;
        loading = true;
        body.textContent = '正在读取实验组…';
        try {
          const {showArms} = await import(new URL('catalog-evidence.mjs', scriptURL));
          await showArms(body, record, pmid, reading.parameterFields);
        } catch {
          body.textContent = '证据暂未载入，可收起后重试，或打开「查看实验参数」。';
          loading = false;
        }
      });
      target.append(box);
    };
    if (detail) {
      const recordId = new URLSearchParams(location.search).get("id") || location.hash.slice(1);
      const findRecord = r => r.id === recordId || r.aliases?.includes(recordId);
      let record = catalog.records.find(findRecord);
      // Only a record missing from the static archive needs the live feed.
      if (!record) {
        catalog = await (await catalogModule).loadCatalog();
        record = catalog.records.find(findRecord);
      }
      detail.replaceChildren();
      if (!record) {
        detail.append(node("p", "找不到这篇文献，请返回文献库搜索。"));
        return;
      }
      (await basketModule).rememberPaper(record.id);
      detail.dataset.paperTitle = record.title;
      document.querySelector("h1").textContent = record.title;
      document.title = record.title + (document.documentElement.dataset.ui === "en" ? " · Cangjingge" : " – 藏经阁 Cangjingge");
      if(!record.onlineOnly)detail.append(node("p", record.authors.join("; ") || "作者信息整理中"), node("p", citation(record)));
      const entries=reading.records[record.id]||[];
      const paths=node('nav',undefined,'record-paths');
      paths.setAttribute('aria-label','这篇论文的研究资料');
      for(const [kind,label] of [['parameters','实验组与参数'],['study','查看参数与图表'],['compare','研究对比'],['note','论文笔记']]){
        const item=entries.find(x=>x.kind===kind);
        if(item)paths.append(link(label,new URL('../'+item.href,scriptURL).href));
      }
      if(paths.childElementCount)detail.append(paths);
      const citations=citationTools(record);
      citations.append(basketButton(record));
      import(new URL('meeting.mjs',scriptURL))
        .then(({paperButton}) => citations.append(paperButton(record)))
        .catch(() => console.warn('Meeting notes unavailable'));
      detail.append(citations);
      if (record.doi) detail.append(link("DOI: " + record.doi, doiUrl(record.doi)));
      const pmid = record.pmid || extractPubmedIds(record.url)[0];
      if (pmid) {
        const pubmed = link('PubMed 页面 · ' + pmid, 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/');
        if (record.doi) detail.append(' · ');
        detail.append(pubmed);
      }
      if (!record.doi && !pmid && record.url) detail.append(link("查看原始资料", record.url));
      if (record.title?.trim()) {
        const exactTitle = new URL('https://scholar.google.com/scholar');
        exactTitle.searchParams.set('q', '"' + record.title.trim().replaceAll('"', '') + '"');
        const byTitle = link('按原题搜索', exactTitle.href);
        byTitle.dataset.uiEn='Search by original title';
        byTitle.target = '_blank';
        byTitle.rel = 'noopener noreferrer';
        detail.append(' · ', byTitle);
      }
      detail.append(node("p", [typeName(record.type), "阅读进度：" + progress(record)].filter(Boolean).join(" · ")), topicLinks(record));
      appendEvidence(detail, record);
      const intake = new URLSearchParams({id:record.id});
      if (record.doi) intake.set('doi',record.doi);
      detail.append(link('整理这篇论文 · 补充实验参数', '../research/reading-intake.html?' + intake));
      const abstract=node('section',undefined,'record-abstract');
      detail.append(abstract);
      async function renderAbstract(text,credit){
        const {abstractParts}=await import(new URL('abstracts.mjs',scriptURL));
        const {visible,more}=abstractParts(text);
        const paragraph=part=>{
          const p=node('p');p.translate=false;p.lang='en';
          if(part.title)p.append(node('strong',part.title+':'),' ');
          p.append(part.text);
          return p;
        };
        abstract.replaceChildren(node('h2','论文摘要（Abstract）'),...visible.map(paragraph));
        if(more.length){
          const fold=node('details');
          fold.append(node('summary','展开完整摘要'),...more.map(paragraph));
          abstract.append(fold);
        }
        if(credit)abstract.append(credit);
      }
      if(record.abstract)renderAbstract(record.abstract);
      else {
        const directory=async path=>{
          const response=await fetch(new URL('catalog-abstracts/'+path,scriptURL));
          if(!response.ok)throw Error('摘要暂未载入');
          return response.json();
        };
        const digit=record.id.match(/^paper-([0-9a-f])/i)?.[1];
        const sources=node('div',undefined,'record-public-index');
        detail.append(sources);
        // An editorial summary must not depend on availability of the
        // PubMed info shard. A licensed or explicitly loaded original wins.
        if(pmid)directory('summaries.json').then(rows=>{
          const entry=rows[record.id];
          if(!entry?.zh||!entry.en||abstract.childElementCount||
              String(entry.pmid)!==String(pmid)||entry.doi!==(record.doi||'').trim().toLowerCase())return;
          const summary=node('p',entry.zh);
          summary.dataset.uiEn=entry.en;
          abstract.append(node('h2','论文摘要（Abstract）'),summary,node('small','本站整理 · 据原文摘要'));
        }).catch(()=>{ /* Preserve the original publication link. */ });
        let pmcid=record.pmcid;
        const info=digit && pmid && directory('info-'+digit+'.json').then(shard=>{
          const item=shard[record.id];
          if(!item || String(pmid)!==item.pmid || (record.doi||'').trim().toLowerCase()!==item.doi)return;
          const labels={'Book Chapter':'书籍章节','Randomized Controlled Trial':'随机对照试验','Clinical Trial':'临床试验',
            'Meta-Analysis':'荟萃分析','Review':'综述','Systematic Review':'系统综述',
            'Comparative Study':'比较研究','Case Reports':'病例报告','Multicenter Study':'多中心研究',
            'Controlled Clinical Trial':'对照临床试验','Clinical Trial, Phase II':'Ⅱ 期临床试验',
            'Clinical Trial, Phase III':'Ⅲ 期临床试验','Preprint':'预印本','Retracted Publication':'已撤稿',
            'Published Erratum':'勘误','Editorial':'社论','Comment':'评论','Letter':'来信'};
          if(item.types?.length)sources.append(node('p','PubMed 类型 · '+item.types.map(k=>Object.hasOwn(labels,k)?labels[k]:k).join(' / ')));
          if(/^PMC[0-9]+$/.test(item.pmcid||''))sources.append(link('PMC 原文 · '+item.pmcid,'https://pmc.ncbi.nlm.nih.gov/articles/'+item.pmcid+'/'));
          pmcid=item.pmcid||pmcid;
        }).catch(()=>{});
        const local=directory('index.json').then(index=>{
          const shard=index[record.id];
          if(!/^[0-9a-f]$/.test(shard||''))return;
          return directory(shard+'.json').then(rows=>{
            const item=rows[record.id];
            if(!item?.text||item.doi!==(record.doi||'').trim().toLowerCase())return;
            sources.querySelector('button')?.remove();
            const by=node('small',item.authors.join(', ')+' · ');
            by.append(item.pmcid?link('开放全文','https://pmc.ncbi.nlm.nih.gov/articles/'+item.pmcid+'/'):link('原文','https://doi.org/'+item.doi),' · ',link('转载许可',item.license));
            return renderAbstract(item.text,by);
          });
        }).catch(()=>{});
        Promise.all([info,local]).then(async()=>{
          if(abstract.querySelector('p[translate=no]'))return;
          const ids={pmid,pmcid,doi:record.doi};
          const api=await import(new URL('abstracts.mjs',scriptURL));
          if(!api.queries(ids).length)return;
          const lookup=node('button','在本页读取英文摘要','btn btn-outline-secondary');
          lookup.type='button';
          const message=node('p'); message.role='status';
          sources.append(lookup,message);
          if(pmid)sources.append(link('在 PubMed 读摘要','https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/#abstract'));
          else sources.append(link('原文',record.doi?'https://doi.org/'+record.doi:'https://pmc.ncbi.nlm.nih.gov/articles/'+pmcid+'/'));
          lookup.onclick=async()=>{
            lookup.disabled=true;
            try{
              const result=await api.lookupAbstract(ids);
              if(result){
                const url='https://europepmc.org/'+(result.pmid?'article/MED/'+result.pmid:'search?query='+encodeURIComponent(api.queries(ids)[0]));
                await renderAbstract(result.text,link('Europe PMC',url));
              }else{
                message.dataset.uiEn='No public abstract is available from PubMed or Europe PMC. Follow the link below.';
                message.textContent='PubMed / Europe PMC 暂未提供该文献的公开摘要，请点击下方链接查看原文。';
              }
              lookup.remove();
            }catch{lookup.disabled=false;lookup.textContent='读取失败，请重试或前往 PubMed'}
          };
        });
      }
      if (record.summary) detail.append(node("h2", "阅读摘要"), node("p", record.summary));
      if (record.curated_path) detail.append(link("阅读已整理卡片", record.curated_path));
      const related=entries.filter(item=>!Array.from(paths.children).some(a=>a.href===new URL('../'+item.href,scriptURL).href));
      if (related.length) {
        detail.append(node('h2', '相关问题与延伸阅读'));
        renderReadingLinks(detail, related, false, reading.noteTitles?.[record.id]);
      }
      return;
    }
    const publicSearch = [...document.querySelectorAll('[data-public-search]')];
    const updatePublicSearch = query => {
      const term = query.trim();
      const urls = {pubmed:new URL('https://pubmed.ncbi.nlm.nih.gov/'),scholar:new URL('https://scholar.google.com/scholar'),europepmc:new URL('https://europepmc.org/search')};
      if(term){urls.pubmed.searchParams.set('term',term);urls.scholar.searchParams.set('q',term);urls.europepmc.searchParams.set('query',term);}
      for(const a of publicSearch)a.href=urls[a.dataset.publicSearch].href;
    };
    const get = id => document.getElementById("catalog-" + id);
    const params = new URLSearchParams(location.search);
    const controls = ["query", "pubyear", "topic", "subtopic", "stage", "usage", "collection", "sort"];
    const filterLabels = {
      pubyear: value => "发表年份：" + value,
      query: value => "检索：" + value.trim(),
      topic: value => "方向：" + topicName(value),
      subtopic: value => "主题：" + topicName(value),
      stage: value => "进度：" + recordStageLabel(value),
      usage: value => value === "method" ? "方法参考" : "有论文笔记",
      collection: value => "合集：" + topicName(value),
      sort: value => value === "title" ? "排序：题名" : ""
    };
    const hasTopic = (r, id) => !id || r.topics.some(t => t === id || t.startsWith(id + "."));
    const onlineCount=node('small',undefined,'catalog-coverage');
    onlineCount.hidden=true;
    get('count').after(onlineCount);
    function describeCatalog(){
      const extra=catalog.records.filter(r=>r.onlineOnly).length;
      onlineCount.hidden=!extra;
      if(extra){
        const n=(catalog.records.length-extra).toLocaleString();
        onlineCount.textContent=n+' 篇已归档 + '+extra+' 篇在线补充';
        onlineCount.dataset.uiEn=n+' archived + '+extra+(extra===1?' online addition':' online additions');
      }
    }
    describeCatalog();
    // Count once per catalogue, including implied ancestors, even for multi-tagged records.
    const counts = new Map();
    function addCounts(records) {
      for (const row of records) {
        const keys = new Set();
        for (const topic of row.topics) {
          let key = topic;
          while (key) {
            keys.add(key);
            if (!key.includes('.')) break;
            key = key.slice(0, key.lastIndexOf('.'));
          }
        }
        for (const key of keys) counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    addCounts(catalog.records);
    const topicCount = id => counts.get(id) || 0;
    const collectionTopics = new Set(["cuilab"]);
    for (const t of catalog.topics.filter(t => !t.parent)) {
      const target = collectionTopics.has(t.id) ? "collection" : "topic";
      get(target).add(new Option(t.name + " (" + topicCount(t.id) + ")", t.id));
    }
    const subtopics = () => {
      const old = get("subtopic").value;
      get("subtopic").replaceChildren(new Option("全部细分主题", ""));
      for (const t of catalog.topics.filter(t => t.parent && (!get("topic").value || t.parent === get("topic").value))) {
        const count = topicCount(t.id);
        if (count) get("subtopic").add(new Option(t.id + " " + t.name + " (" + count + ")", t.id));
      }
      if ([...get("subtopic").options].some(o => o.value === old)) get("subtopic").value = old;
    };
    // Quarto consumes ?q= in the document head. Keep old shared URLs readable.
    const arrival = new URL(performance.getEntriesByType('navigation')[0]?.name || location.href);
    get("query").value = get("query").value || params.get("query") || params.get("q") || arrival.searchParams.get("q") || "";
    for (const id of ["topic", "stage", "usage", "collection", "sort"]) {
      const value = params.get(id);
      if (value && [...get(id).options].some(o => o.value === value)) get(id).value = value;
    }
    if (!get("collection").value && collectionTopics.has(params.get("topic"))) {
      get("collection").value = params.get("topic");
    }
    if (!get("usage").value) {
      if (params.get("stage") === "方法参考") get("usage").value = "method";
      if (params.get("stage") === "has-note") get("usage").value = "has-note";
    }
    subtopics();
    if (params.get("subtopic")) get("subtopic").value = params.get("subtopic");
    const requestedPage = Number(params.get("page"));
    let page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const pageSize = 20;
    const previousButtons = [...document.querySelectorAll('[data-catalog-page="prev"]')];
    const nextButtons = [...document.querySelectorAll('[data-catalog-page="next"]')];
    const pageNumbers = [...document.querySelectorAll("[data-catalog-page-number]")];
    const topPagination = document.querySelector('[data-catalog-pagination="top"]');
    const viewTitle = document.querySelector("#catalog-view-title > h2");
    const {saveControl,savedSearchList}=await import(new URL('workspace.mjs',scriptURL));
    const actions=document.createElement('div');
    actions.className='catalog-saved-actions';
    actions.append(saveControl('library',()=>get('query').value),...savedSearchList());
    get('count').after(actions);
    const parameterIds=new Map();
    for(const [id,items] of Object.entries(reading.records)){
      const item=items.find(it=>it.kind==='parameters');
      if(item)parameterIds.set(id,new URL(item.href,scriptURL).searchParams.get('f_paper'));
    }
    let requestNo=0, typing;
    const grid=browser.querySelector('.zk-catalog-controls');
    const shortcuts=browser.querySelector('.zk-shortcuts');
    const help=browser.querySelector('.catalog-help');
    help.append(shortcuts);
    if(location.hash===encodeURI('#经颅光刺激'))help.open=true;
    const toggle=node('button',undefined,'catalog-filter-toggle');
    toggle.type='button';
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls',[...grid.querySelectorAll('select')].map(select=>select.id).join(' '));
    const queryLabel=grid.querySelector('label');
    queryLabel.after(toggle);
    const list=browser.querySelector('.catalog-list');
    const wide=matchMedia('(min-width: 961px)');
    const placeSearch=()=>{
      if(wide.matches && list) list.prepend(queryLabel);
      else grid.prepend(queryLabel);
    };
    placeSearch();
    wide.addEventListener('change',placeSearch);
    const updateToggle=()=>{
      const open=toggle.getAttribute('aria-expanded')==='true';
      const english=document.documentElement.dataset.ui==='en';
      const count=Number(Boolean(get('pubyear')?.value))+[...grid.querySelectorAll('select')].filter(select=>select.value && select.value!=='year').length;
      const label=open?(english?'Hide filters':'收起筛选'):(english?'Filters and sort':'筛选与排序');
      toggle.textContent=count?label+' ('+count+')':label;
    };
    toggle.translate=false;
    toggle.onclick=()=>{
      toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
      updateToggle();
    };
    document.addEventListener('cangjingge:language',updateToggle);
    // Count matches before applying the year selection, across all result pages.
    const yearField=node('input');
    yearField.type='hidden';
    yearField.id='catalog-pubyear';
    const yearOf=r=>/^\d{4}$/.test(String(r.year))?Number(r.year):0;
    const requestedYear=params.get('pubyear');
    if(requestedYear&&catalog.records.some(r=>yearOf(r)&&String(r.year)===requestedYear))yearField.value=requestedYear;
    const trend=node('div',undefined,'year-trend');
    trend.translate=false;
    const caption=node('div'),title=node('strong'),hint=node('span');
    const bars=node('div',undefined,'year-bars');
    const axis=node('div',undefined,'year-axis');
    caption.append(title,hint);
    trend.append(yearField,caption,bars,axis);
    toggle.after(trend);
    const en=()=>document.documentElement.dataset.ui==='en';
    function describeBar(bar){
      hint.textContent=bar?bar.title:(en()?'Pick a year':'点选年份');
    }
    function translateTrend(){
      title.textContent=en()?'Publication year':'收录文献年份';
      for(const bar of bars.children){
        const {year,count}=bar.dataset;
        bar.title=year+' · '+count+(en()?(count==='1'?' paper':' papers'):' 篇');
        bar.setAttribute('aria-label',bar.title);
      }
      describeBar(bars.querySelector('[aria-pressed=true]'));
      const chip=browser.querySelector('[data-filter=pubyear]');
      if(chip){
        chip.translate=false;
        chip.textContent=(en()?'Year: ':'年份：')+yearField.value+' ×';
        chip.setAttribute('aria-label',(en()?'Remove year ':'移除年份 ')+yearField.value);
      }
    }
    document.addEventListener('cangjingge:language',translateTrend);
    function drawYears(rows){
      const counts=new Map();
      let end=0;
      for(const row of rows){
        const year=yearOf(row);
        if(!year)continue;
        counts.set(year,(counts.get(year)||0)+1);
        end=Math.max(year,end);
      }
      trend.hidden=!end;
      if(!end)return;
      const start=end-11;
      const peak=Math.max(...Array.from({length:12},(_,i)=>counts.get(start+i)||0));
      if(!bars.childElementCount){
        for(let i=0;i<12;i++){
          const bar=node('button');
          bar.type='button';
          bar.append(node('span'));
          bar.onmouseenter=bar.onfocus=()=>describeBar(bar);
          bar.onmouseleave=bar.onblur=()=>describeBar(bars.querySelector('[aria-pressed=true]'));
          bar.onclick=()=>{
            yearField.value=bar.dataset.year===yearField.value?'':bar.dataset.year;
            yearField.dispatchEvent(new Event('change',{bubbles:true}));
          };
          bars.append(bar);
        }
      }
      [...bars.children].forEach((bar,i)=>{
        const year=String(start+i),count=counts.get(start+i)||0;
        bar.dataset.year=year;
        bar.dataset.count=String(count);
        bar.disabled=!count&&yearField.value!==year;
        bar.setAttribute('aria-pressed',String(year===yearField.value));
        bar.firstChild.style.height=(100*count/peak)+'%';
      });
      axis.replaceChildren(node('span',String(start)),node('span',String(end)));
    }
    const searchable = buildSearchIndex(catalog.records);
    for (const r of catalog.records) {
      const entry = searchable.get(r.id);
      const labels = reading.cardCategories?.[r.id] || [];
      entry.text += ' ' + labels.join(' ').normalize('NFKC').toLowerCase();
    }
    const render = async ({focusResult = false, focusFilter = false, focusQuery = false} = {}) => {
      clearTimeout(typing);
      updateToggle();
      updatePublicSearch(get('query').value);
      const keywords=get('query').value.trim();
      for(const link of browser.querySelectorAll('[data-search-in]')){
        link.classList.add('no-external');
        const path=link.getAttribute('href').split('?')[0];
        const search=new URLSearchParams({[link.dataset.searchIn]:keywords});
        link.setAttribute('href',keywords?path+'?'+search:path);
      }
      const selectedTopic = get("subtopic").value || get("topic").value;
      if (viewTitle) {
        const collection = get("collection").value;
        viewTitle.textContent = selectedTopic ? topicName(selectedTopic) + "文献"
          : collection ? topicName(collection) : "完整文献目录";
      }
      const parsedQuery = parseQuery(get("query").value);
      const bridge=document.getElementById('catalog-parameter-search');
      if(bridge){
        const query=get('query').value.trim();
        bridge.hidden=!structured(get('query').value)&&!/前额|背外侧|运动皮层|枕叶|波长|纳米|\d\s*nm|照射|占空比|测温/i.test(query);
        bridge.href='../research/tpbm-parameters.html?'+new URLSearchParams({query});
      }
      const current=++requestNo;
      const raw=get('query').value.trim();
      const parameterQuery=structured(raw) && import(new URL('query-controls.mjs',scriptURL))
        .then(({parameterMatches}) => parameterMatches(raw));
      let matched;
      if(parameterQuery){
        const english=document.documentElement.dataset.ui==='en';
        get('count').textContent=english?'Filtering experimental groups…':'正在筛选实验组…';
        try{matched=await parameterQuery}
        catch{
          if(current===requestNo){
            trend.hidden=true;
            get('results').replaceChildren();
            get('count').textContent=english?'Parameter data unavailable. Retry.':'参数数据未载入，请重试。';
          }
          return;
        }
        if(current!==requestNo)return;
      }
      const {topic,subtopic,collection,stage:progressFilter,usage}=Object.fromEntries(
        ['topic','subtopic','collection','stage','usage'].map(id=>[id,get(id).value]));
      let rows = catalog.records.filter(r =>
        (matched ? matched.has(parameterIds.get(r.id)||String(r.pmid)) : matchesQuery(searchable.get(r.id), parsedQuery)) &&
        hasTopic(r, topic) && hasTopic(r, subtopic) && hasTopic(r, collection) &&
        (!progressFilter || stage(r) === progressFilter) && matchUsage(r, usage));
      drawYears(rows);
      if(yearField.value)rows=rows.filter(r=>String(r.year)===yearField.value);
      if (get("sort").value === "title") {
        rows.sort((a, b) => a.title.localeCompare(b.title));
      } else {
        rows.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
      }
      const pages = Math.max(1, Math.ceil(rows.length / pageSize));
      page = Math.min(page, pages);
      const activeFilters = controls.filter(id => {
        const value = get(id).value;
        return (id === "query" ? value.trim() : value) && !(id === "sort" && value === "year");
      });
      const filtered = activeFilters.length > 0;
      get("count").textContent = filtered
        ? "匹配 " + rows.length.toLocaleString() + " 条，共 " + catalog.records.length.toLocaleString() + " 条"
        : "共 " + catalog.records.length.toLocaleString() + " 条文献";
      get("count").hidden = false;
      const active = get("active-filters");
      active.replaceChildren(...activeFilters.map(id => {
        const label = filterLabels[id](get(id).value);
        const chip = node("button", label + " ×", "zk-catalog-filter-chip");
        chip.type = "button";
        chip.dataset.filter = id;
        chip.setAttribute("aria-label", "移除" + label);
        return chip;
      }));
      active.hidden = activeFilters.length === 0;
      get("clear").hidden = activeFilters.length === 0;
      translateTrend();
      const cards = rows.slice((page - 1) * pageSize, page * pageSize).map(r => {
        const card = node("article", undefined, "zk-catalog-card");
        card.dataset.record=r.id;
        const heading = node("h3");
        heading.append(link(r.title, r.curated_path || "record.html?id=" + encodeURIComponent(r.id)));
        if(r.onlineOnly)card.append(heading);
        else card.append(heading, node("p", r.authors.slice(0, 4).join("; ") + (r.authors.length > 4 ? " et al." : ""), "zk-catalog-authors"), node("p", citation(r), "zk-catalog-meta"));
        const footer = node("div", undefined, "zk-catalog-meta");
        footer.append(node("span", [typeName(r.type), progress(r)].filter(Boolean).join(' · ')));
        if (r.doi) footer.append(link(r.doi, doiUrl(r.doi)));
        const tools = node('details', undefined, 'list-citation-tools');
        tools.append(node('summary','引用这篇文献'));
        tools.addEventListener('toggle', () => {
          if (tools.open && !tools.querySelector('.record-citations')) tools.append(citationTools(r));
        });
        footer.append(tools, basketButton(r));
        card.append(footer);
        appendEvidence(card, r);
        card.append(topicLinks(r, true));
        renderReadingLinks(card, reading.records[r.id], true, reading.noteTitles?.[r.id]);
        return card;
      });
      get("results").replaceChildren(...(cards.length ? cards : [node("p", "没有匹配文献，可更换检索词或分类。")]));
      pageNumbers.forEach(status => { status.textContent = page + " / " + pages; });
      previousButtons.forEach(button => { button.disabled = page === 1; });
      nextButtons.forEach(button => { button.disabled = page === pages; });
      if (topPagination) topPagination.hidden = pages <= 1;
      const query = new URLSearchParams();
      for (const id of controls) if (get(id).value && !(id === "sort" && get(id).value === "year")) query.set(id, get(id).value);
      if (page > 1) query.set("page", String(page));
      history.replaceState(null, "", location.pathname + (query.size ? "?" + query : ""));
      if (focusResult) get("results").querySelector(".zk-catalog-card h3 a")?.focus();
      if (focusFilter) {
        const target = get("active-filters").querySelector("[data-filter]") ||
          (!get("clear").hidden ? get("clear") : get("query"));
        target.focus();
      }
      if (focusQuery) get("query").focus();
    };
    for (const id of controls) get(id).addEventListener(id === "query" ? "input" : "change", event => {
      if (id === 'query') {
        ++requestNo;
        clearTimeout(typing);
        if (event.isComposing) return;
        page = 1;
        typing = setTimeout(render, 90);
        return;
      }
      page = 1;
      if (id === "topic") { get("subtopic").value = ""; subtopics(); }
      render();
    });
    // IMEs may commit without a final non-composing input event.
    get("query").addEventListener("compositionend", () => {
      page = 1;
      clearTimeout(typing);
      typing = setTimeout(render, 90);
    });
    previousButtons.forEach(button => button.addEventListener("click", () => { page--; render({focusResult: true}); }));
    nextButtons.forEach(button => button.addEventListener("click", () => { page++; render({focusResult: true}); }));
    get("active-filters").addEventListener("click", event => {
      const chip = event.target.closest("[data-filter]");
      if (!chip) return;
      const id = chip.dataset.filter;
      get(id).value = id === "sort" ? "year" : "";
      if (id === "topic") {
        get("subtopic").value = "";
        subtopics();
      }
      page = 1;
      render({focusFilter: true});
    });
    get("clear").addEventListener("click", () => {
      for (const id of controls) get(id).value = id === "sort" ? "year" : "";
      subtopics();
      page = 1;
      render({focusQuery: true});
    });
    // Never wait for the optional feed before showing searchable archive records.
    const complete=(await catalogModule).loadCatalog();
    const incorporate=full=>{
      if(full.records.length===catalog.records.length)return false;
      const extras=full.records.filter(r=>r.onlineOnly);
      for(const [id,entry] of buildSearchIndex(extras))searchable.set(id,entry);
      addCounts(extras);
      catalog=full;
      describeCatalog();
      for(const id of ['topic','collection'])for(const option of get(id).options){
        if(option.value)option.textContent=topicName(option.value)+' ('+topicCount(option.value)+')';
      }
      subtopics();
      return true;
    };
    complete.then(full=>{
      if(!incorporate(full))return;
      render();
    });
    await render();
    if(resume && resume.search===location.search){
      const target=[...get('results').children].find(card=>card.dataset.record===resume.id);
      if(target){
        let cancelled=false;
        for(const type of ['pointerdown','keydown','wheel','touchstart'])
          window.addEventListener(type,()=>{cancelled=true},{once:true,passive:true});
        const locate=()=>{
          if(cancelled||!target.isConnected)return;
          window.scrollBy({top:target.getBoundingClientRect().top-resume.y,behavior:'instant'});
        };
        requestAnimationFrame(locate);
        Promise.all([document.fonts.ready,document.readyState==='complete'?null:
          new Promise(done=>window.addEventListener('load',done,{once:true}))])
          .then(()=>requestAnimationFrame(locate));
      }
    }
  } catch (error) {
    if (detail) detail.replaceChildren(node("p", "文献库未能加载，请刷新重试。"));
    else document.getElementById("catalog-count").textContent = "文献库未能加载，请刷新重试。";
    console.error(error);
  }
})();
