#!/usr/bin/env python3
"""Publish only the curated catalog schema; source provenance and merge statistics stay outside Git."""
from pathlib import Path
import argparse, json, re
from literature_common import normalize_doi

ROOT=Path(__file__).resolve().parents[1]
FIELDS={'id','title','authors','year','doi','journal','volume','issue','pages','type',
        'topics','reading_status','summary','curated_path','url','aliases','pmid'}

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


def main():
    catalog=json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'))
    records,topics=validate_catalog(catalog)
    (ROOT/'assets/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(f'完整目录验证通过：{records} 条，{topics} 类；公开字段及 DOI 唯一性通过。')

def extend_search():
    catalog=json.loads((ROOT/'assets/catalog.json').read_text(encoding='utf-8'))
    path=ROOT/'docs/search.json'
    index=json.loads(path.read_text(encoding='utf-8'))
    index=[r for r in index if not str(r.get('objectID','')).startswith('catalog:')
           and str(r.get('href','')).split('#')[0]!='library/record.html']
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
        # Quarto appends ?q= to its results; keep our identifier in the fragment.
        index.append({'objectID':'catalog:'+r['id'],'href':'library/record.html#'+r['id'],
          'title':r['title'],'section':'','text':' · '.join(str(x) for x in
          [*r['authors'],r['journal'],r['year'],r.get('doi'),label,*[topics[t] for t in r['topics']]] if x)})
        count+=1
    path.write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'全站搜索已加入 {count} 条目录文献；保留原有卡片、札记与专题索引。')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--search-index',action='store_true')
    if parser.parse_args().search_index: extend_search()
    else: main()
