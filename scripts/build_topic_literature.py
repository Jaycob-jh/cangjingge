"""Render curated topic bibliographies without rewriting topic prose or catalog fields."""
from pathlib import Path
from html import escape
import hashlib,json,re
from literature_common import normalize_doi
from build_reading_links import primary_doi
ROOT=Path(__file__).resolve().parents[1]

def revision(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:20]

def main():
    topics=json.loads((ROOT/'data/topic-literature.json').read_text(encoding='utf-8'))['topics']
    catalog=json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'))['records']
    studies=json.loads((ROOT/'data/tpbm-studies.json').read_text(encoding='utf-8'))['studies']
    byid={r['id']:r for r in catalog}; bystudy={s['id']:s for s in studies}
    catalog_bydoi={normalize_doi(r['doi']):r for r in catalog if r.get('doi')}
    bydoi={normalize_doi(s['doi']):s for s in studies}; notes={}
    for p in sorted((ROOT/'notes/posts').glob('*.qmd')):
        text=p.read_text(encoding='utf-8-sig')
        doi=primary_doi(text)
        if doi:notes.setdefault(doi,[]).append((p,text))
    assert len({t['id'] for t in topics})==len(topics)
    out=ROOT/'research/_topic-literature';out.mkdir(exist_ok=True)
    arms_by_doi = {}
    for arm in json.loads((ROOT/'data/tpbm-course-arms.json').read_text(encoding='utf-8'))['arms']:
        if arm.get('doi'):
            arms_by_doi.setdefault(normalize_doi(arm['doi']), []).append(arm)
    subscriptions = {}
    for t in topics:
        updates = {}
        subscriptions[t['id']] = {'title': t['title'], 'papers': updates}
        entries=[]; seen=set()
        for e in t['entries']:
            assert set(e)-{'context'} in ({'catalog_id'},{'study_id'}), e
            r=byid[e['catalog_id']] if 'catalog_id' in e else bystudy[e['study_id']]
            doi=normalize_doi(r['doi']) if r.get('doi') else '';key=doi or r['id']
            assert key not in seen, (t['id'],key)
            seen.add(key);s=bydoi.get(doi);entries.append((r,s,doi))
        entries.sort(key=lambda x:(-int(x[0].get('year') or 0),x[0]['title']))
        lines=['## 相关论文','','按题名、作者、年份或 DOI 筛选。已整理全文的论文可直接查看参数、图表或加入对比。','','[修改论文列表](https://github.com/Jaycob-jh/cangjingge/edit/main/data/topic-literature.json)','','```{=html}',f'<div id="topic-updates" data-topic-watch="{escape(t["id"])}"></div>',f'<section class="topic-bibliography" aria-label="{escape(t["title"])}相关论文">','<label class="topic-search">查找本专题论文<input type="search" placeholder="题名、作者、年份或 DOI" data-topic-search></label>',f'<p data-topic-count aria-live="polite">{len(entries)} 篇论文</p>','<div class="topic-papers">']
        for r,s,doi in entries:
            title=r['title'];metadata=catalog_bydoi.get(doi,r);authors='; '.join(metadata.get('authors',[])[:3]);meta=' · '.join(str(x) for x in [metadata.get('year'),authors,metadata.get('journal')] if x)
            source='https://doi.org/'+doi if doi else r.get('url') or r.get('fulltext'); assert source.startswith('https://'), r['id']
            preprint=doi.startswith(('10.1101/','10.21203/','10.48550/'))
            key = doi or r['id']
            anchor = 'paper-' + revision(key)
            updates[key] = {'anchor': anchor, 'title':title}
            context = next((e.get('context','') for e in t['entries'] if r['id'] in (e.get('catalog_id'), e.get('study_id'))), '')
            if context: updates[key]['说明'] = revision(context)
            if s: updates[key]['研究卡与图表'] = revision(s)
            if doi in arms_by_doi: updates[key]['实验组参数'] = revision(arms_by_doi[doi])
            if doi in notes: updates[key]['论文笔记'] = revision([text for _,text in notes[doi]])
            lines += [f'<article id="{anchor}" class="topic-paper">',f'<h3><a href="{escape(source,quote=True)}">{escape(title)}</a></h3>',f'<p>{escape(meta)}'+(' · 预印本' if preprint else '')+'</p>',f'<p class="topic-doi">{escape(doi)}</p>','<p class="topic-paper-links">']
            links=[]
            book=catalog_bydoi.get(doi)
            if book:links.append(f'<a href="../library/record.html?id={book["id"]}">查看文献详情</a>')
            for p,text in notes.get(doi,[]):links.append(f'<a href="../notes/posts/{p.stem}.html">论文笔记</a>')
            if s:
                links += [f'<a href="../library/tpbm/{s["id"]}.html">参数与图表</a>',f'<a href="tpbm-compare.html?selected={s["id"]}">加入对比</a>']

            lines += [' · '.join(links),'</p>']
            if context:lines.append('<p>'+escape(context)+'</p>')
            lines.append('</article>')
        lines+=['</div>','<p data-topic-empty hidden>没有匹配论文，试试更短的词或 DOI。</p>','</section>','<script src="../assets/topic-literature.js"></script><script defer src="../assets/topic-updates.js"></script>','```','']
        (out/(t['id']+'.md')).write_text('\n'.join(lines),encoding='utf-8')
        page=ROOT/('research/topic-'+t['id']+'.qmd');body=page.read_text(encoding='utf-8-sig');include='{{< include _topic-literature/'+t['id']+'.md >}}'
        if include not in body:
            marker='[修改本专题]';pos=body.index(marker) if marker in body else len(body)
            body=body[:pos]+include+'\n\n'+body[pos:];page.write_text(body,encoding='utf-8')
        print(t['id'],len(entries))
    questions = json.loads((ROOT/'data/tpbm-questions.json').read_text(encoding='utf-8'))
    for question in questions:
        updates = {}
        for study_id in question['studies']:
            study = bystudy[study_id]
            doi = normalize_doi(study['doi'])
            blocks = [b for b in question['evidence'] if b['study'] == study_id]
            paper = {
                'title': study['title_zh'],
                'href': '../../library/tpbm/' + study_id + '.html',
                '研究卡与图表': revision(study),
                '问题解读': revision(blocks),
            }
            if doi in arms_by_doi:
                paper['实验组参数'] = revision(arms_by_doi[doi])
            if doi in notes:
                paper['论文笔记'] = revision([text for _, text in notes[doi]])
            updates[doi] = paper
        subscriptions['question-' + question['id']] = {
            'title': question['title'], 'path': 'questions/' + question['id'] + '.html', 'papers': updates,
        }
    (ROOT/'assets/topic-updates.json').write_text(json.dumps(subscriptions, ensure_ascii=False, separators=(',',':'))+'\n', encoding='utf-8')
if __name__=='__main__':main()
