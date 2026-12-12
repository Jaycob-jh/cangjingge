"""Static member publication sections, joined by explicit member ID and normalized DOI."""
from pathlib import Path
import html,json
from literature_common import normalize_doi

def esc(value): return html.escape(str(value),quote=True)

def load_publication_context(root):
    records=json.loads((root/'data/publications.json').read_text(encoding='utf-8'))['records']
    catalog={normalize_doi(r['doi']):r for r in json.loads((root/'data/catalog.json').read_text(encoding='utf-8'))['records'] if r.get('doi')}
    reading=json.loads((root/'assets/reading-links.json').read_text(encoding='utf-8'))['records']
    return records,catalog,reading

def member_works(member, records):
    return sorted((r for r in records if member['id'] in r['members']),key=lambda r:(-r['year'],r['title'].casefold()))

def profile_publications(member, records, catalog, reading):
    works=member_works(member,records)
    if not works:return ''
    parts=['<section class="zk-member-publications" aria-labelledby="member-publications-heading"><header class="zk-member-publications-heading"><h2 id="member-publications-heading">论文与预印本</h2><a class="no-external" href="../publications/index.html">全部成员成果 →</a></header>']
    groups=[('published','已发表论文'),('preprint','预印本')]
    nav=[]
    for status,label in groups:
        count=sum(r['status']==status for r in works)
        if count:nav.append(f'<a class="no-external" href="#member-{status}">{label} <span>{count}</span></a>')
    parts.append('<nav class="zk-publication-jump" aria-label="成果分类">'+''.join(nav)+'</nav>')
    for status,label in groups:
        rows=[r for r in works if r['status']==status]
        if not rows:continue
        parts.append(f'<section class="zk-member-publication-group" id="member-{status}" aria-labelledby="heading-{status}"><h3 id="heading-{status}">{label}</h3><div class="zk-member-publication-grid">')
        for row in rows:
            doi=normalize_doi(row['doi']);record=catalog[doi]
            url='https://doi.org/'+doi
            citation=' · '.join(str(v) for v in [row['year'],row['journal'],row.get('citation')] if v)
            authors='; '.join(row['authors'][:3])+(' et al.' if len(row['authors'])>3 else '')
            parts.append(f'<article class="zk-member-publication" data-doi="{esc(doi)}" data-status="{status}"><h4><a href="{esc(url)}">{esc(row["title"])}</a></h4><p class="zk-member-publication-citation">{esc(citation)}</p><p class="zk-member-publication-authors" title="{esc("; ".join(row["authors"]))}">{esc(authors)}</p>')
            href='../library/'+record['curated_path'] if record.get('curated_path') else '../library/record.html?id='+record['id']
            links=[f'<a href="{esc(url)}">原文</a>',f'<a class="no-external" href="{esc(href)}">文献</a>']
            notes=[link for link in reading.get(record['id'],[]) if link['kind']=='note']
            links.extend(f'<a class="no-external" href="../{esc(note["href"])}" aria-label="论文笔记：{esc(note["title"])}">'+('论文笔记' if len(notes)==1 else f'笔记 {i+1}')+'</a>' for i,note in enumerate(notes))
            parts.append('<nav class="zk-member-publication-links" aria-label="原文与阅读入口">'+''.join(links)+'</nav>')
            if row.get('versions'):
                parts.append('<details class="zk-publication-versions"><summary>发表版本</summary><ul>'+''.join(f'<li><a href="{esc(v["url"])}">{esc(v["label"])}</a></li>' for v in row['versions'])+'</ul></details>')
            parts.append('</article>')
        parts.append('</div></section>')
    if member.get('publications'):
        parts.append('<details class="zk-publication-introduction"><summary>成果介绍</summary><ul class="zk-profile-list">'+''.join(f'<li>{esc(text)}</li>' for text in member['publications'])+'</ul></details>')
    return ''.join(parts)+'</section>'