#!/usr/bin/env python3
"""Publish only the curated catalog schema; source provenance and merge statistics stay outside Git."""
from pathlib import Path
import subprocess
import argparse, hashlib, html, json, re
from literature_common import normalize_doi

ROOT=Path(__file__).resolve().parents[1]
FIELDS={'id','title','authors','year','doi','journal','volume','issue','pages','type',
        'topics','reading_status','summary','abstract','curated_path','url','aliases','pmid'}

def catalog_pmid(record):
    value = record.get('pmid')
    if value is not None and (not isinstance(value, str) or not re.fullmatch(r'[1-9][0-9]{0,8}', value)):
        raise ValueError('Invalid PMID: ' + record['id'])
    pubmed_url = re.fullmatch(r'https?://pubmed\.ncbi\.nlm\.nih\.gov/([1-9][0-9]{0,8})/?(?:[?#].*)?', record.get('url') or '', re.I)
    linked = pubmed_url[1] if pubmed_url else None
    if value and linked and value != linked:
        raise ValueError('Conflicting PubMed URL and PMID: ' + record['id'])
    return value or linked


def validate_catalog(catalog, root=ROOT):
    """Validate public metadata before export without modifying source records."""
    if set(catalog) != {'updated', 'topics', 'records'}:
        raise ValueError('Unexpected public catalog fields')
    definitions=catalog['topics']
    if not isinstance(definitions,list) or not all(
        isinstance(t,dict) and set(t)=={'id','name','parent'} and
        isinstance(t['id'],str) and bool(t['id'].strip()) and
        isinstance(t['name'],str) and bool(t['name'].strip()) and
        (t['parent'] is None or isinstance(t['parent'],str)) for t in definitions):
        raise ValueError('Invalid public topic schema')
    topics={t['id'] for t in definitions}
    if len(topics)!=len(definitions): raise ValueError('Duplicate topic ID')
    parents={t['id']:t['parent'] for t in definitions}
    for topic in topics:
        seen=set(); current=topic
        while current is not None:
            if current not in topics or current in seen: raise ValueError('Unknown or cyclic topic parent')
            seen.add(current); current=parents[current]
    ids=set(); dois=set(); pmids=set()
    for r in catalog['records']:
        if set(r)-FIELDS or r['id'] in ids or not r['title'].strip():
            raise ValueError('Catalog schema/identity error')
        ids.add(r['id'])
        if r.get('doi'):
            doi=normalize_doi(r['doi'])
            if doi in dois: raise ValueError('Duplicate DOI: '+doi)
            dois.add(doi)
        pmid = catalog_pmid(r)
        if pmid:
            if pmid in pmids:
                raise ValueError('Duplicate PMID: ' + pmid)
            pmids.add(pmid)
        if set(r['topics'])-topics: raise ValueError('Unknown topic')
        if r.get('url') and not r['url'].startswith(('https://','http://')):
            raise ValueError('Invalid public reference URL')
        if r.get('curated_path'):
            library=(root/'library').resolve()
            target=(library/r['curated_path']).with_suffix('.qmd').resolve()
            if not target.is_relative_to(library) or not target.is_file():
                raise ValueError('Missing or out-of-library curated card')
    aliases=[a for r in catalog['records'] for a in r.get('aliases',[])]
    if len(set(aliases))!=len(aliases) or set(aliases)&ids: raise ValueError('Conflicting catalog aliases')
    return len(ids),len(topics)


def linked_facts(row, papers):
    """Only direct, located observations from a single matching paper."""
    pmid = catalog_pmid(row)
    doi = normalize_doi(row.get('doi') or '')
    hits = [p for p in papers if (doi and normalize_doi(p.get('doi') or '') == doi)
            or (pmid and str(p.get('id')) == pmid)]
    if len(hits) != 1:
        return []
    paper = hits[0]
    if (doi and paper.get('doi') and normalize_doi(paper['doi']) != doi or
            pmid and paper.get('id') and str(paper['id']) != pmid):
        return []
    return [{'facts': [[x.get('field'), x.get('value'), x.get('where')] for x in group
                       if x.get('kind') == 'Direct' and x.get('pending') is False and x.get('where')]}
            for group in paper.get('groups', {}).values()]


def apply_evidence(catalog, original):
    from new_topics import baseline, enrich
    frozen = baseline()
    papers = json.loads((ROOT/'assets/tpbm-parameters.json').read_text('utf8'))['papers']
    items = [dict(row, pmid=catalog_pmid(row), studyGroups=linked_facts(row, papers))
             for row in catalog['records'] if row['id'] not in frozen
             and not any('.' in k for k in original[row['id']])]
    enrich(items, original, {t['id'] for t in catalog['topics']})
    by_id = {r['id']: r['topics'] for r in items}
    for row in catalog['records']:
        if row['id'] in by_id:
            row['topics'] = by_id[row['id']]
        for field in ('keywords', 'mesh'):
            row.pop(field, None)


def main():
    catalog=json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'))
    original = {r['id']: r['topics'][:] for r in catalog['records']}
    for row in catalog['records']:
        for key in ('keywords', 'mesh'):
            if key in row and (not isinstance(row[key], list) or not all(isinstance(v,str) for v in row[key])):
                raise ValueError('Expected a list of terms')
    validate_catalog({**catalog, 'records': [{k:v for k,v in row.items() if k not in ('keywords','mesh')}
                                             for row in catalog['records']]})
    # Apply title rules only to the published copy. The editorial file remains authoritative.
    rows = catalog['records']
    batch = [{'title':r['title'], 'topics':r['topics']} for r in rows]
    result = subprocess.run(
        ['node', '--input-type=module', '-e',
         "import {fillTopics} from './assets/catalog-topics.mjs';"
         "import {readFileSync} from 'node:fs';"
         "console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(fillTopics)))"],
        cwd=ROOT, input=json.dumps(batch,ensure_ascii=False), encoding='utf-8',
        stdout=subprocess.PIPE, check=True)
    for row, assigned in zip(rows, json.loads(result.stdout), strict=True):
        row['topics'] = assigned
    apply_evidence(catalog, original)
    records,topics=validate_catalog(catalog)
    (ROOT/'assets/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(f'完整目录验证通过：{records} 条，{topics} 类；公开字段及 DOI 唯一性通过。')

def prepare_quarto_search(index_path):
    """Share pending index loads. Preserve document IDs when Quarto highlights results."""
    path = ROOT / 'docs/site_libs/quarto-search/quarto-search.js'
    digest = hashlib.sha256(index_path.read_bytes()).hexdigest()[:16]
    # Start from the rendered bundle each build. The token update also supports an index-only rebuild.
    script = path.read_text('utf-8')
    original = 'async function readSearchData() {'
    if original not in script:
        if 'let pendingCatalogSearch;' in script:
            script = re.sub(r'const catalogRevision = "[0-9a-f]+";', f'const catalogRevision = "{digest}";', script)
            path.write_text(script, encoding='utf-8')
            return
        raise ValueError('Quarto search loader changed. Check index caching before publishing.')
    script = script.replace(original, """let pendingCatalogSearch;
function readSearchData() {
  if (!pendingCatalogSearch) {
    pendingCatalogSearch = loadQuartoSearchData().catch(error => {
      pendingCatalogSearch = undefined;
      throw error;
    });
  }
  return pendingCatalogSearch;
}
async function loadQuartoSearchData() {""")
    script = script.replace("!item.href.includes('?q=')", "!/[?&]q=/.test(item.href)")
    script = script.replace('addParam(result.item.href, kQueryArg, query)', 'addParam(result.item.href, kQueryArg, encodeURIComponent(query))')
    script = script.replace('await fetch(offsetURL("search.json"))', 'await fetchCatalogIndex(offsetURL("search.json"))')
    script = script.replace("""return readSearchData().then(function (fuse) {
                return fuseSearch(query, fuse, fuseSearchOptions);
              });""", """const request = ++catalogSearchRequest;
              return new Promise(resolve => setTimeout(resolve, 100)).then(() => {
                if (request !== catalogSearchRequest) return [];
                return readSearchData().then(fuse => fuseSearch(query, fuse, fuseSearchOptions));
              });""")
    script = script.replace(
        'getSources({ state, setContext, setActiveItemId, refresh }) {\n      return [',
        'getSources({ state, setContext, setActiveItemId, refresh }) {\n      const sources = [', 1)
    script = script.replace('      ];\n    },\n  });', """      ];
      if (quartoSearchOptions.algolia) return sources;
      const [pages] = sources;
      const header = label => ({items, createElement}) => items.length
        ? createElement("div", {class: "search-result-header"}, label)
        : null;
      const noResults = () => null;
      const papers = {
        ...pages,
        sourceId: "catalog",
        async getItems({query}) {
          if (!query?.trim()) return [];
          await readSearchData();
          const {catalogTerms} = await import(new URL(offsetURL("assets/catalog-search.mjs"), document.baseURI).href);
          return matchCatalogPapers(query, catalogTerms);
        },
        templates: {...pages.templates, header: header("文献库匹配"), noResults}
      };
      pages.templates = {...pages.templates, header: header("专题与笔记"), noResults};
      return [papers, pages];
    },
  });""", 1)
    script = script.replace('      lastState = state;', """      lastState = state;
      const form = document.querySelector(".aa-DetachedContainer .aa-Form, #quarto-search .aa-Form");
      if (form) {
        let status = form.parentElement.querySelector(".catalog-search-status");
        if (!status) {
          status = document.createElement("div");
          status.className = "catalog-search-status";
          status.setAttribute("role", "status");
          form.after(status);
        }
        const waiting = state.status === "loading" || state.status === "stalled";
        const found = state.collections?.some(group => group.items.length);
        status.textContent = state.query?.trim() && (waiting || !found)
          ? (waiting ? "正在查找论文、专题与笔记…" : "没找到直接匹配的结果，可换个关键词去文献库查找。")
          : "";
        status.hidden = !status.textContent;
      }""", 1)
    script = script.replace('          fuse.add(searchDoc);', """          if (searchDoc.objectID?.startsWith("catalog:")) catalogRows.push(searchDoc);
          else fuse.add(searchDoc);""", 1)
    if 'async getItems({query})' not in script or 'catalogRows.push(searchDoc)' not in script:
        raise ValueError('Quarto search bundle changed. Check the catalog results integration.')
    script += """
let catalogSearchRequest = 0;
const catalogRows = [];
function matchCatalogPapers(query, catalogTerms) {
  const terms = /10\\.\\d{4,9}\\//.test(query) ? query.normalize("NFKC").toLowerCase().trim().split(/\\s+/) : catalogTerms(query);
  if (!terms.length) return [];
  const matches = [];
  for (const paper of catalogRows) {
    const title = paper.title.normalize("NFKC").toLowerCase();
    const text = paper.text.normalize("NFKC").toLowerCase();
    if (terms.every(term => title.includes(term) || text.includes(term))) {
      matches.push({paper, score: terms.filter(term => title.includes(term)).length});
    }
  }
  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, 6).map(({paper}) => ({
    ...paper,
    href: paper.href + "&q=" + encodeURIComponent(query),
    text: highlightMatch(query, paper.text)
  }));
}
const catalogRevision = "REVISION";
async function fetchCatalogIndex(path) {
  const url = new URL(path, location.href);
  let cache;
  try {
    cache = await caches.open('cangjingge-public-search');
    const cached = await cache.match(url);
    if (cached?.headers.get('X-Catalog-Revision') === catalogRevision) return cached;
  } catch { /* Storage may be disabled. The regular search still works. */ }
  const response = await fetch(url, {cache:'no-cache'});
  if (cache && response.ok) {
    try {
      const data = await response.clone().text();
      await cache.put(url, new Response(data, {headers:{'Content-Type':'application/json','X-Catalog-Revision':catalogRevision}}));
    } catch { /* Quota errors leave the in-memory search available. */ }
  }
  return response;
}
""".replace('REVISION', digest)
    path.write_text(script, encoding='utf-8')


def extend_search():
    catalog=json.loads((ROOT/'assets/catalog.json').read_text(encoding='utf-8'))
    path=ROOT/'docs/search.json'
    index=json.loads(path.read_text(encoding='utf-8'))
    index=[r for r in index if not str(r.get('objectID','')).startswith('catalog:')
           and not str(r.get('href','')).startswith('library/record.html')]
    topics={t['id']:t['name'] for t in catalog['topics']}
    pages = {row['href']: row for row in index}
    count=0
    for r in catalog['records']:
        pmid = catalog_pmid(r)
        label = 'PMID ' + pmid if pmid else ''
        if r.get('curated_path'):
            row = pages.get('library/' + r['curated_path'])
            if row and label and label not in row['text']:
                row['text'] += ' · ' + label
            continue
        index.append({'objectID':'catalog:'+r['id'],'href':'library/record.html?id='+r['id'],
          'title':r['title'],'section':'','text':' · '.join(str(x) for x in
          [*r['authors'],r['journal'],r['year'],r.get('doi'),label,*[topics[t] for t in r['topics']]] if x)})
        count+=1
    for row in index:
        for field in ('title', 'section', 'text'):
            if isinstance(row.get(field), str):
                plain = re.sub(r'</?(?:sup|sub|em|i|strong|b|span)(?:\s[^>]*)?>',
                               '', html.unescape(row[field]), flags=re.I)
                row[field] = html.escape(plain, quote=False) if field == 'text' else plain
    path.write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    prepare_quarto_search(path)
    print(f'全站搜索已加入 {count} 条目录文献；保留原有卡片、札记与专题索引。')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--search-index',action='store_true')
    if parser.parse_args().search_index: extend_search()
    else: main()
