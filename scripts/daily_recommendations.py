"""Build the archive of confirmed recommendation messages.

Normal builds read the curated public data only. For an incremental update:
  python scripts/daily_recommendations.py PATH_TO_REVIEWED_PUBLIC_BATCH.json
The batch is a JSON array of rows with date (Beijing), identity, title, topic,
url and texts. Confirm delivery and review privacy before preparing the batch.
"""
import argparse
from datetime import date
from hashlib import sha256
import html
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from literature_common import normalize_doi

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/daily-recommendations.json'
FIELDS = {'date', 'identity', 'title', 'topic', 'url', 'texts'}


def public_url(value):
    parts = urlsplit(value)
    return (parts.scheme == 'https' and parts.hostname and '.' in parts.hostname
            and not parts.username and not parts.password
            and not parts.hostname.endswith(('.local', '.internal', '.test'))
            and parts.hostname not in {'github.com', 'drive.google.com', 'chatgpt.com'})


def clean(row):
    if set(row) != FIELDS:
        raise ValueError('Use only public recommendation fields')
    row = dict(row)
    row['date'] = date.fromisoformat(row['date']).isoformat()
    key = row['identity']
    if key.startswith('doi:'):
        row['identity'] = 'doi:' + normalize_doi(key[4:])
    elif key.startswith('pmid:') and re.fullmatch(r'pmid:[1-9]\d{0,8}', key):
        pass
    elif key.startswith('url:') and public_url(key[4:]):
        pass
    else:
        raise ValueError('Missing verified paper identity')
    if not public_url(row['url']) or not all(row[field].strip() for field in ('title', 'topic')):
        raise ValueError('Missing public original, title or topic')
    if not isinstance(row['texts'], list) or not row['texts'] or any(not text.strip() for text in row['texts']):
        raise ValueError('Missing delivered article text')
    if re.search(r'(?i)(?:\b(?:file|codex)://|\b[a-z]:[/\\]|(?:api[_ -]?key|token)\s*[:=])',
                 '\n'.join([row['title'], *row['texts']])):
        raise ValueError('Review private paths or credentials before importing')
    row['texts'] = list(dict.fromkeys(row['texts']))
    return row


def load_rows(path):
    return json.loads(path.read_text('utf-8-sig'))


def merge(existing, incoming):
    rows = {(r['date'], r['identity']): r for r in map(clean, existing)}
    if len(rows) != len(existing):
        raise ValueError('Duplicate recommendation in stored archive')
    for row in map(clean, incoming):
        key = row['date'], row['identity']
        if key in rows:
            previous = rows[key]
            previous['texts'] = list(dict.fromkeys([*previous['texts'], *row['texts']]))
        else:
            rows[key] = row
    return sorted(rows.values(), key=lambda r: r['date'], reverse=True)


def message_markup(text):
    def paragraph(block):
        plain = html.escape(block)

        def link(match):
            label, target = match.groups()
            if not public_url(html.unescape(target)):
                return label
            return f'<a href="{target}" target="_blank" rel="noopener noreferrer">{label}</a>'

        plain = re.sub(r'\[([^\]\n]+)\]\((https://[^)\s]+)\)', link, plain)
        plain = re.sub(r'\*\*([^*\n]+)\*\*', r'<strong>\1</strong>', plain)
        return '<p>' + plain.replace('\n', '<br>') + '</p>'

    return ''.join(paragraph(block) for block in re.split(r'\n[ \t]*\n', text) if block.strip())


def render_archive(records, notes, studies, primary_doi, catalog_pmid, *, publications=()):
    rows = merge(load_rows(DATA), [])
    by_id = {'doi:' + normalize_doi(r['doi']): r for r in records if r.get('doi')}
    by_id.update({'pmid:' + catalog_pmid(r): r for r in records if catalog_pmid(r)})
    by_note = {}
    for slug, raw in notes:
        if doi := primary_doi(raw):
            by_note.setdefault('doi:' + doi, slug)
    by_study = {'doi:' + normalize_doi(r['doi']): r['id'] for r in studies if r.get('doi')}
    version_to_article = {
        'doi:' + normalize_doi(version['doi']): 'doi:' + normalize_doi(article['doi'])
        for article in publications if article.get('doi')
        for version in article.get('versions', []) if version.get('doi')
    }
    days = {}
    for row in rows:
        days.setdefault(row['date'], []).append(row)
    output = ['~~~{=html}', '<div id="recommendation-results" data-grouped="true">']
    for day, items in days.items():
        output.append(f'<section class="recommendation-day" data-day="{day}">')
        output.append(f'<h2 class="no-anchor"><a class="no-external" href="?date={day}"><time datetime="{day}">{day}</time></a></h2>')
        for row in items:
            identity = row['identity']
            # Retain delivered DOI and permalink when a PLOS table or figure was the original link.
            parent = re.sub(r'^((?:doi:)10\.1371/journal\.[a-z]+\.\d+)\.[tg]\d+$', r'\1', identity)
            record = by_id.get(identity) or by_id.get(parent, {})
            canonical = 'doi:' + normalize_doi(record['doi']) if record.get('doi') else parent
            article = version_to_article.get(canonical, canonical)
            record = record or by_id.get(article, {})
            hash_id = sha256(identity.encode()).hexdigest()[:16]
            title = html.escape(row['title'])
            topic = html.escape(row['topic'])
            topics = html.escape(json.dumps([row['topic']], ensure_ascii=False))
            terms = ' '.join([day, row['title'], row['topic'], identity, row['url'],
                              record.get('title') or '',
                              *(record.get('authors') or [])])
            href = html.escape(row['url'])
            links = [f'<a href="{href}" target="_blank" rel="noopener noreferrer">原文</a>']
            if record:
                links.append(f'<a class="no-external" href="../library/record.html?id={html.escape(record["id"])}">文献记录</a>')
            if note := by_note.get(canonical) or by_note.get(article):
                links.append(f'<a class="no-external" href="posts/{html.escape(note)}.html">论文笔记</a>')
            if study := by_study.get(canonical) or by_study.get(article):
                links.append(f'<a class="no-external" href="../library/tpbm/{html.escape(study)}.html">参数卡</a>')
            target = f'{day}-{hash_id}'
            body = ''.join(f'<div translate="no">{message_markup(text)}</div>' for text in row['texts'])
            output.append(
                f'<article class="recommendation-card recommendation-entry" data-date="{day}" '
                f'data-topics="{topics}" data-search="{html.escape(terms)}">'
                f'<details id="{target}"><summary><span translate="no">{title}</span> <small>{topic}</small></summary>'
                f'<div class="recommendation-text">{body}<nav aria-label="论文链接">{"".join(links)}'
                f'<a class="no-external" href="?date={day}#{target}">本次解读链接</a>'
                '</nav></div></details></article>'
            )
        output.append('</section>')
    output.extend(['</div>', '~~~', ''])
    (ROOT/'notes/_daily-recommendations.md').write_text('\n'.join(output), encoding='utf-8')
    print(f'Confirmed recommendations: {len(rows)} entries on {len(days)} dates')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch', type=Path)
    args = parser.parse_args()
    previous = load_rows(DATA) if DATA.is_file() else []
    merged = merge(previous, load_rows(args.batch))
    DATA.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(previous)} → {len(merged)} dated recommendations')
