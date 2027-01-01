"""Connect existing public content by primary DOI, without rewriting its fields."""
from pathlib import Path
from collections import Counter
import json
import re
import html
import argparse
import posixpath
from urllib.parse import urlsplit
from build_catalog import catalog_pmid
from daily_recommendations import render_archive
from literature_common import normalize_doi

ROOT = Path(__file__).resolve().parents[1]


def primary_doi(text):
    parts = text.split('---', 2)
    front, body = (parts[1], parts[2]) if text.startswith('---') and len(parts) == 3 else ('', text)
    explicit = re.search(r'^doi:\s*[\"\']?([^\s\"\'#]+)', front, re.M)
    if explicit:
        return normalize_doi(explicit[1])
    lead = re.split(r'^##\s', body, maxsplit=1, flags=re.M)[0][:2000]
    matches = set()
    for value in re.findall(r'https?://(?:dx\.)?doi\.org/(10\.[^\s<>]+)', lead):
        while value.endswith(')') and value.count(')') > value.count('('):
            value = value[:-1]
        matches.add(normalize_doi(value))
    return next(iter(matches)) if len(matches) == 1 else None


def note_title(text, fallback):
    match = re.search(r'^title:\s*(.+)$', text, re.M)
    return match[1].strip().strip('\"\'') if match else fallback


def compile_links(catalog, studies, questions, topics, notes, publications=None, members=None, parameter_identities=()):
    bydoi = {normalize_doi(r['doi']): r for r in catalog if r.get('doi')}
    byid = {r['id']: r for r in catalog}
    study_bydoi = {normalize_doi(s['doi']): s for s in studies}
    study_byid = {s['id']: s for s in studies}
    publications = publications or []
    members = {m['id']: m for m in (members or [])}
    publication_bydoi = {}
    for publication in publications:
        keys = [publication['doi'], *[v['doi'] for v in publication.get('versions', []) if v.get('doi')]]
        for key in keys:
            key = normalize_doi(key)
            if key in publication_bydoi and publication_bydoi[key]['id'] != publication['id']:
                raise ValueError('Conflicting publication version DOI: ' + key)
            publication_bydoi[key] = publication
    notes_bydoi = {}
    for name, text in notes:
        doi = primary_doi(text)
        if doi:
            notes_bydoi.setdefault(doi, []).append({'kind': 'note', 'title': note_title(text, name), 'href': f'notes/posts/{name}.html'})
    topics_bydoi = {}
    for topic in topics:
        for entry in topic['entries']:
            record = byid[entry['catalog_id']] if 'catalog_id' in entry else study_byid[entry['study_id']]
            if record.get('doi'):
                topics_bydoi.setdefault(normalize_doi(record['doi']), []).append({'kind': 'topic', 'title': topic['title'], 'href': f'research/topic-{topic["id"]}.html'})
    def parameter_link(pmid):
        return {'kind': 'parameters', 'title': '查看实验参数',
                'href': 'research/tpbm-parameters.html?filters=1&f_paper=' + pmid}

    pmid_only = set()
    parameter_ids = {}
    for doi, pmid in parameter_identities:
        if not doi:
            pmid_only.add(pmid)
            continue
        key = normalize_doi(doi)
        record = bydoi.get(key)
        if record and catalog_pmid(record) == pmid:
            parameter_ids[key] = pmid
    qtitles = {q['id']: q['title'] for q in questions}

    def related(doi):
        links = []
        study = study_bydoi.get(doi)
        if study:
            links.extend([
                {'kind': 'study', 'title': '参数与图表', 'href': f'library/tpbm/{study["id"]}.html'},
                {'kind': 'compare', 'title': '加入对比', 'href': f'research/tpbm-compare.html?selected={study["id"]}'},
            ])
        if doi in parameter_ids:
            links.append(parameter_link(parameter_ids[doi]))
        publication = publication_bydoi.get(doi)
        if publication:
            links.append({'kind': 'publication', 'title': '论文发表信息', 'href': 'publications/index.html#' + publication['id']})
            for member_id in publication['members']:
                if member_id not in members:
                    raise ValueError('Unknown publication member: ' + member_id)
                links.append({'kind': 'member', 'title': members[member_id]['name'], 'href': 'people/' + member_id + '.html'})
        links.extend(notes_bydoi.get(doi, []))
        links.extend(topics_bydoi.get(doi, []))
        if study:
            links.extend({'kind': 'question', 'title': qtitles[qid], 'href': f'research/questions/{qid}.html'} for qid in study['questions'])
        return list({link['href']: link for link in links}.values())

    records = {r['id']: related(normalize_doi(r['doi'])) for r in catalog if r.get('doi')}
    for record in catalog:
        if not record.get('doi') and (pmid := catalog_pmid(record)) in pmid_only:
            records[record['id']] = [parameter_link(pmid)]
    records = {key: links for key, links in records.items() if links}
    study_links = {}
    for study in studies:
        doi = normalize_doi(study['doi'])
        record = bydoi.get(doi)
        links = ([{'kind': 'catalog', 'title': '文献信息', 'href': f'library/record.html?id={record["id"]}'}] if record else [])
        links.extend(link for link in related(doi) if link['kind'] not in {'study', 'compare'})
        study_links[study['id']] = links
    pages = {}
    for name, text in notes:
        doi = primary_doi(text)
        if not doi:
            continue
        publication = publication_bydoi.get(doi)
        record = bydoi.get(doi) or (bydoi.get(normalize_doi(publication['doi'])) if publication else None)
        links = ([{'kind': 'catalog', 'title': '查看文献记录', 'href': 'library/record.html?id=' + record['id']}] if record else [])
        links.extend(link for link in related(doi) if link['href'] != 'notes/posts/' + name + '.html')
        if links:
            pages['notes/posts/' + name + '.html'] = list({link['href']: link for link in links}.values())
    for record in catalog:
        if record.get('curated_path') and record.get('doi'):
            links = related(normalize_doi(record['doi']))
            if links:
                pages['library/' + record['curated_path']] = links
    return {'records': records, 'studies': study_links, 'pages': pages}


def uncatalogued_public_dois(catalog, studies, notes):
    known = {normalize_doi(record['doi']) for record in catalog if record.get('doi')}
    candidates = [(normalize_doi(study['doi']), 'library/tpbm/' + study['id']) for study in studies]
    candidates.extend((primary_doi(text), 'notes/posts/' + slug) for slug, text in notes)
    return sorted((doi, source) for doi, source in candidates if doi and doi not in known)


def main():
    catalog = json.loads((ROOT/'data/catalog.json').read_text('utf-8'))['records']
    studies = json.loads((ROOT/'data/tpbm-studies.json').read_text('utf-8'))['studies']
    questions = json.loads((ROOT/'data/tpbm-questions.json').read_text('utf-8'))
    topics = json.loads((ROOT/'data/topic-literature.json').read_text('utf-8'))['topics']
    notes = [(p.stem, p.read_text('utf-8-sig')) for p in sorted((ROOT/'notes/posts').glob('*.qmd'))]
    publications = json.loads((ROOT/'data/publications.json').read_text('utf-8'))['records']
    members = json.loads((ROOT/'data/people.json').read_text('utf-8'))['members']
    parameters = json.loads((ROOT/'assets/tpbm-parameters.json').read_text('utf-8'))
    excluded = {r['pmid'] for r in parameters.get('exclusions', [])}
    ledger = json.loads((ROOT/'data/tpbm-course-arms.json').read_text('utf-8'))
    arms = ledger['arms']
    identities = {(p['doi'], p['id']) for p in parameters['papers'] if p['id'] not in excluded and p.get('doi') and any(p['groups'].values())}
    identities.update((a['doi'], a['paper_id']) for a in arms if a.get('doi') and a['entries'])
    for arm in arms:
        if not arm.get('doi'):
            pmid = arm['paper_id']
            doc = ledger['documents'][pmid]
            if doc.get('identity_source') == 'original_pmc_article' and doc.get('pmid') == pmid:
                identities.add(('', pmid))
    for doi, source in uncatalogued_public_dois(catalog, studies, notes):
        print(f'公开目录待补：{doi}（{source}）')
    # The bibliography label can describe a narrower collection than the linked page.
    for topic in topics:
        page = ROOT / 'research' / f"topic-{topic['id']}.qmd"
        topic['title'] = note_title(page.read_text('utf-8-sig'), topic['title'])
    index = compile_links(catalog, studies, questions, topics, notes, publications, members, identities)
    public_issues = []
    # Only public, rendered issues. Do not read external drafts or private notes.
    issues = []
    for page in sorted((ROOT / 'notes/issues').glob('*.qmd'), reverse=True):
        raw = page.read_text('utf-8-sig')
        front = raw.split('---', 2)[1] if raw.startswith('---') else ''
        if not re.match(r'^\d{4}-\d{2}-\d{2}-', page.stem) or re.search(r'(?mi)^draft:\s*true', front):
            continue
        public_issues.append((page.stem, raw))
        if len(issues) < 2:
            issues.append(dict(title=note_title(raw, page.stem), date=page.stem[:10], slug=page.stem))
    from datetime import date, timedelta
    daily = json.loads((ROOT/'data/daily-recommendations.json').read_text('utf8'))
    latest = max((date.fromisoformat(row['date']) for row in daily), default=date.today())
    cutoff = (latest - timedelta(days=6)).isoformat()
    field = json.loads((ROOT/'data/pi-field-updates.json').read_text('utf8'))
    render_archive(catalog, notes, studies, primary_doi, catalog_pmid, publications=publications,
                   issues=public_issues, field_updates=field['entries'],
                   record_links=index['records'], missing_since=cutoff)
    def checked(entries):
        return any(not e.get('pending') and not e.get('source_review_required') for e in entries)
    param_ids = {p['id'] for p in parameters['papers'] if p['id'] not in excluded
                 and any(checked(g) for g in p['groups'].values())}
    param_ids.update(a['paper_id'] for a in arms if checked(a['entries']))
    feed = dict(issues=issues, papers=len(catalog), studies=len(studies), parameters=len(param_ids))
    from hashlib import sha256
    by_key = {normalize_doi(r['doi']): r['id'] for r in catalog if r.get('doi')}
    by_key.update({'pmid:' + catalog_pmid(r): r['id'] for r in catalog if catalog_pmid(r)})
    for update in field['entries']:
        key = update['id'].strip().casefold()
        if key in by_key:
            anchor = sha256(key.encode()).hexdigest()[:16]
            index['records'].setdefault(by_key[key], []).append({
                'kind': 'field', 'title': '领域动态 · ' + update['date'],
                'href': f'notes/field-updates.html#field-{anchor}'})
        elif update['date'] >= cutoff:
            print(f"待补领域动态文献记录 {update['date']} {key}")
    feed['picks'] = []
    daily_key = ''
    if daily:
        r = max(daily, key=lambda x:x['date'])
        daily_key = r['identity'].removeprefix('doi:')
        rid = sha256(r['identity'].encode()).hexdigest()[:16]
        body = re.sub(r'^.*?\n', '', r['texts'][0], count=1)
        finding = next((x for x in re.split(r'(?<=。)', body) if re.search(r'关键结果|相比|高于|低于|显著|增加|减少|下降|升高', x)), body.split('。')[0])
        result = re.search(r'\*\*(?:研究设计与关键结果|关键结果|研究发现)\*\*\s*([^\n]+)', body)
        if result:
            sentences = re.split(r'(?<=。)', result[1])
            finding = next((x for x in sentences if re.search(r'优于|更好|高于|低于|显著|增加|减少|下降|升高', x)), sentences[0])
        feed['picks'].append(dict(date=r['date'], title=r['title'], topic=r['topic'], source=r['url'],
            finding=finding.replace('**','').strip(), href=f"notes/daily.html?date={r['date']}#{r['date']}-{rid}"))
    alternatives = [x for x in field['entries'] if x['id'].strip().casefold() != daily_key]
    if alternatives:
        r = max(alternatives, key=lambda x:x['date'])
        rid = sha256(r['id'].strip().casefold().encode()).hexdigest()[:16]
        topic = next(t['label'] for t in field['categories'] if t['id']==r['topics'][0])
        feed['picks'].append(dict(date=r['date'],title=r['title'],original=r['titleOriginal'],topic=topic,
            finding=r['summary'],source=r['url'],href=f"notes/field-updates.html#field-{rid}"))
    (ROOT/'assets/home-feed.json').write_text(json.dumps(feed,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    index['noteTitles'] = {rec['id']:rec['title'] for rec in catalog
        if any(item['kind']=='note' for item in index['records'].get(rec['id'],[]))}
    index['cardCategories'] = {}
    for record in catalog:
        path = record.get('curated_path', '')
        if not path.startswith('papers/'):
            continue
        card = (ROOT/'library'/path).with_suffix('.qmd').read_text('utf-8')
        categories = re.search(r'^categories: (\[.*\])$', card, re.M)
        if categories:
            index['cardCategories'][record['id']] = json.loads(categories[1])
    index['armCounts'] = dict(Counter(arm['paper_id'] for arm in arms))
    index['parameterFields'] = parameters['fields']
    for links in [*index['records'].values(), *index['studies'].values(), *index['pages'].values()]:
        for link in links:
            path = urlsplit(link['href'])
            assert not path.scheme and not path.netloc
            assert (ROOT/path.path).with_suffix('.qmd').is_file(), link
    (ROOT/'assets/reading-links.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
    print(f'Reading links: {len(index["records"])} catalog records, {len(index["studies"])} study cards')


def note_previews(listing, posts):
    """Use a complete result paragraph only for Quarto's metadata fallback."""
    def replace(match):
        name = match['name']
        source = ROOT / 'notes' / 'posts' / (name + '.qmd')
        page = posts / (name + '.html')
        if not source.is_file() or not page.is_file():
            return match[0]
        front = source.read_text('utf8').split('---', 2)
        if len(front) < 3 or re.search(r'(?m)^description\s*:', front[1]):
            return match[0]
        para = re.search(r'<section id="(?:结果怎么读|关键结果|主要结果)"[^>]*>\s*<h2[^>]*>[^<]*</h2>\s*<p>([^<>]+?)(?:\s*(?:·\s*)?<a href="https?://[^"]+">[^<>]*</a>)*</p>',
                         page.read_text('utf8'))
        if not para or len(para[1]) > 240:
            return match[0]
        # Keep the title/reading scope for listing search and English display.
        return (match['start'] + '<span class="note-result" lang="zh">' + para[1] +
                '</span><span class="note-meta-preview">' + match['meta'] + '</span></div>')

    return re.sub(r'(?P<start><a href="(?:\.\./notes/)?posts/(?P<name>[\w-]+)\.html" class="quarto-grid-link">'
                  r'(?:(?!</a>).)*?<div class="card-text listing-description delink">\s*)'
                  r'(?P<meta><strong>(?:英文题名|阅读范围)</strong>[^<]*)</div>', replace, listing, flags=re.S)


def render_page_links():
    """Append generated navigation to rendered pages; never edit authored note text."""
    index = json.loads((ROOT/'assets/reading-links.json').read_text('utf-8'))
    start, end = '<!-- cangjingge-related:start -->', '<!-- cangjingge-related:end -->'
    count = 0
    for name, links in index.get('pages', {}).items():
        path = (ROOT/'docs'/name).resolve()
        if not path.is_relative_to((ROOT/'docs').resolve()) or not path.is_file():
            raise ValueError('Missing related reading page: ' + name)
        text = path.read_text('utf-8')
        text = re.sub(re.escape(start) + '.*?' + re.escape(end), '', text, flags=re.S)
        heading = '相关文献与成员' if any(link['kind'] == 'member' for link in links) else '相关文献与阅读'
        anchors = []
        for link in links:
            target = ROOT/'docs'/urlsplit(link['href']).path
            if not target.is_file():
                raise ValueError('Missing related reading target: ' + link['href'])
            relative = posixpath.relpath(link['href'].split('#')[0].split('?')[0], posixpath.dirname(name))
            suffix = link['href'][len(link['href'].split('#')[0].split('?')[0]):]
            anchors.append('<a class="no-external" href="' + html.escape(relative + suffix, quote=True) + '">' + html.escape(link['title']) + '</a>')
        block = start + '<section class="zk-related-reading" aria-labelledby="related-reading-title"><h2 id="related-reading-title">' + heading + '</h2><nav class="zk-reading-links" aria-label="相关阅读">' + ''.join(anchors) + '</nav></section>' + end
        if '</main>' not in text:
            raise ValueError('Missing main content: ' + name)
        path.write_text(text.replace('</main>', block + '</main>', 1), encoding='utf-8')
        count += 1
    # Quarto title-cases this metadata heading in its default HTML template.
    for path in (ROOT / 'docs').rglob('*.html'):
        text = path.read_text('utf8')
        corrected = text.replace('class="quarto-title-meta-heading">Doi</div>', 'class="quarto-title-meta-heading">DOI</div>')
        if path == ROOT / 'docs' / 'notes' / 'index.html':
            corrected = note_previews(corrected, path.parent / 'posts')
        if corrected != text:
            path.write_text(corrected, encoding='utf8')
    print(f'Static related-reading navigation: {count} pages')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html-links', action='store_true')
    args = parser.parse_args()
    render_page_links() if args.html_links else main()
