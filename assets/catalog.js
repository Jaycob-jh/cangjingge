// A static bibliography: no account data, PDFs, dependencies or remote service.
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
  const scriptURL = document.currentScript.src;
  try {
    const {readingIndex, renderReadingLinks} = await import(new URL('reading-links.js', scriptURL));
    const {buildSearchIndex, extractPubmedIds, matchesQuery, parseQuery} = await import(new URL('catalog-search.mjs', scriptURL));
    const catalogURL = new URL("catalog.json", scriptURL);
    catalogURL.search = new URL(scriptURL).search;
    const response = await fetch(catalogURL);
    if (!response.ok) throw new Error("目录文件暂时不可用，请刷新重试。");
    const catalog = await response.json();
    const reading = await readingIndex;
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
    const topicLinks = r => {
      const wrap = node("div", undefined, "zk-catalog-tags");
      for (const code of r.topics.filter(t => t.includes(".") || !r.topics.some(s => s.startsWith(t + ".")))) {
        const params = new URLSearchParams({topic: topics.get(code)?.parent || code});
        if (topics.get(code)?.parent) params.set("subtopic", code);
        wrap.append(link(topicName(code), "index.html?" + params));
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
      box.append(node('summary', '看实验组证据（' + count + ' 组或阶段）'));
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
      const record = catalog.records.find(r => r.id === recordId || r.aliases?.includes(recordId));
      detail.replaceChildren();
      if (!record) {
        detail.append(node("p", "未找到这个文献条目，请返回目录检索。"));
        return;
      }
      document.querySelector("h1").textContent = record.title;
      document.title = record.title + " – 藏经阁 Cangjingge";
      detail.append(node("p", record.authors.join("; ") || "作者信息整理中"), node("p", citation(record)));
      if (record.doi) detail.append(link("DOI: " + record.doi, doiUrl(record.doi)));
      const pmid = record.pmid || extractPubmedIds(record.url)[0];
      if (pmid) {
        const pubmed = link('PubMed ' + pmid, 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/');
        if (record.doi) detail.append(' · ');
        detail.append(pubmed);
      }
      if (!record.doi && !pmid && record.url) detail.append(link("查看原始资料", record.url));
      detail.append(node("p", [typeName(record.type), "阅读进度：" + record.reading_status].filter(Boolean).join(" · ")), topicLinks(record));
      appendEvidence(detail, record);
      if (record.summary) detail.append(node("h2", "阅读摘要"), node("p", record.summary));
      if (record.curated_path) detail.append(link("阅读已整理卡片", record.curated_path));
      if (reading.records[record.id]?.length) {
        detail.append(node('h2', '笔记、参数、专题与成员'));
        renderReadingLinks(detail, reading.records[record.id]);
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
    const controls = ["query", "topic", "subtopic", "stage", "sort"];
    const filterLabels = {
      query: value => "检索：" + value.trim(),
      topic: value => "方向：" + topicName(value),
      subtopic: value => "主题：" + topicName(value),
      stage: value => "进度：" + value,
      sort: value => value === "title" ? "排序：题名" : ""
    };
    const hasTopic = (r, id) => !id || r.topics.some(t => t === id || t.startsWith(id + "."));
    const topicCount = id => catalog.records.filter(r => hasTopic(r, id)).length;
    for (const t of catalog.topics.filter(t => !t.parent)) get("topic").add(new Option(t.name + " (" + topicCount(t.id) + ")", t.id));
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
    for (const id of ["topic", "stage", "sort"]) {
      const value = params.get(id);
      if (value && [...get(id).options].some(o => o.value === value)) get(id).value = value;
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
    const searchable = buildSearchIndex(catalog.records);
    const render = ({focusResult = false, focusFilter = false, focusQuery = false} = {}) => {
      updatePublicSearch(get('query').value);
      const selectedTopic = get("subtopic").value || get("topic").value;
      if (viewTitle) viewTitle.textContent = selectedTopic ? topicName(selectedTopic) + "文献" : "完整文献目录";
      const parsedQuery = parseQuery(get("query").value);
      let rows = catalog.records.filter(r =>
        matchesQuery(searchable.get(r.id), parsedQuery) &&
        hasTopic(r, get("topic").value) && hasTopic(r, get("subtopic").value) &&
        (!get("stage").value || r.reading_status === get("stage").value));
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
      const cards = rows.slice((page - 1) * pageSize, page * pageSize).map(r => {
        const card = node("article", undefined, "zk-catalog-card");
        const heading = node("h3");
        heading.append(link(r.title, r.curated_path || "record.html?id=" + encodeURIComponent(r.id)));
        card.append(heading, node("p", r.authors.slice(0, 4).join("; ") + (r.authors.length > 4 ? " et al." : ""), "zk-catalog-authors"), node("p", citation(r), "zk-catalog-meta"));
        const footer = node("div", undefined, "zk-catalog-meta");
        footer.append(node("span", [typeName(r.type), r.reading_status].filter(Boolean).join(' · ')));
        if (r.doi) footer.append(link(r.doi, doiUrl(r.doi)));
        card.append(footer);
        appendEvidence(card, r);
        card.append(topicLinks(r));
        renderReadingLinks(card, reading.records[r.id], true);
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
    for (const id of controls) get(id).addEventListener(id === "query" ? "input" : "change", () => {
      page = 1;
      if (id === "topic") { get("subtopic").value = ""; subtopics(); }
      render();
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
      get("query").value = "";
      get("topic").value = "";
      get("subtopic").value = "";
      get("stage").value = "";
      get("sort").value = "year";
      subtopics();
      page = 1;
      render({focusQuery: true});
    });
    render();
  } catch (error) {
    if (detail) detail.replaceChildren(node("p", "目录载入失败，请刷新页面重试。"));
    else document.getElementById("catalog-count").textContent = "目录载入失败，请刷新页面重试。";
    console.error(error);
  }
})();
