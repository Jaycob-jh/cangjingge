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
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit, quote
from urllib.request import Request, urlopen

from literature_common import normalize_doi

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/daily-recommendations.json'
METADATA = ROOT / 'data/recommendation-metadata.json'
READING = ROOT / 'data/recommendation-reading.json'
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


def merge(existing, incoming, *, aliases=None):
    aliases = aliases or {}
    rows = {(r['date'], r['identity']): r for r in map(clean, existing)}
    if len(rows) != len(existing):
        raise ValueError('Duplicate recommendation in stored archive')
    stored = {(day, aliases.get(identity, identity)): row for (day, identity), row in rows.items()}
    for row in map(clean, incoming):
        key = row['date'], aliases.get(row['identity'], row['identity'])
        if key in stored:
            previous = stored[key]
            if not set(row['texts']).issubset(previous['texts']):
                raise ValueError(f'Conflicting delivery text for {key}. Review locally; keep the original.')
            continue
        rows[row['date'], row['identity']] = row
        stored[key] = row
    return sorted(rows.values(), key=lambda r: r['date'], reverse=True)


def plain_title(value):
    return ' '.join(re.sub(r'<[^>]+>', '', html.unescape(value or '')).split())


def equivalent_url(url):
    parts = urlsplit(url)
    # Preserve meaningful PDF pages, text fragments, and article query parameters.
    query = tuple(sorted((k, v) for k, v in parse_qsl(parts.query) if not k.startswith('utm_')))
    return parts.hostname, unquote(parts.path).rstrip('/'), query, unquote(parts.fragment)


LINK = re.compile(r'\[([^\]\n]+)\]\((https://(?:[^()\s]|\([^()\s]*\))+)\)')
INLINE = re.compile(LINK.pattern + r'|\*\*([^*\n]+)\*\*|(?<!\*)\*([^*\n]+)\*(?!\*)')


def public_link(url, label):
    return f'<a href="{html.escape(url, quote=True)}" target="_blank" rel="noopener noreferrer">{html.escape(label)}</a>'


def message_markup(text, source_url='', *, inline_sources=None, seen=None):
    """Render stored delivery text, consolidating standalone copies of the primary link."""
    source = equivalent_url(source_url) if source_url else None
    seen = set() if seen is None else seen
    inline_sources = set() if inline_sources is None else inline_sources
    output = []
    for block in re.split(r'\n[ \t]*\n', text):
        lines = []
        for line in block.splitlines():
            match = LINK.fullmatch(re.sub(r'^\s*(?:原文|原刊|期刊原文|来源)\s*[:：]\s*', '', line).strip())
            if match:
                key = equivalent_url(match[2])
                if key == source and key not in inline_sources:
                    continue
                if key in seen:
                    continue
            rendered = []
            start = 0
            for match in INLINE.finditer(line):
                rendered.append(html.escape(line[start:match.start()]))
                label, url, strong, emphasis = match.groups()
                if url:
                    key = equivalent_url(url)
                    if public_url(url) and key not in seen:
                        rendered.append(public_link(url, label))
                        seen.add(key)
                    else:
                        rendered.append(html.escape(label))
                elif strong:
                    rendered.append(f'<strong>{html.escape(strong)}</strong>')
                else:
                    rendered.append(f'<em>{html.escape(emphasis)}</em>')
                start = match.end()
            rendered.append(html.escape(line[start:]))
            lines.append(''.join(rendered))
        if any(line.strip() for line in lines):
            output.append('<p>' + '<br>'.join(lines) + '</p>')
    return ''.join(output)


def text_metadata(text, label):
    x = re.search(r'(?m)^[ \t]*(?:\*\*)?'+label+r'(?:\*\*)?(?:[ \u3000]*[:：][ \u3000]*|[ \u3000]+)([^\n]+?)\s*$', text)
    if x:
        return x[1].rstrip('。').strip('* ')
    return ''


# Reading status belongs to the dated review. A later catalog update is not a receipt.
def reading_scope(text):
    text = re.split(r'(?:补充待核查|待核查线索)[:：]', text, maxsplit=1)[0]
    if re.search(r'(?:原推送|本次|目前|当前)?仅核(?:对|实)[^。；\n]{0,10}(?:书目信息|题录)', text):
        return '仅核对书目信息'
    # Prioritize explicit scope over an abstract or PDF link elsewhere in the message.
    scope = re.search(r'阅读范围(?:\*\*)?[\s:：]*([^。\n]{1,100})', text)
    if scope:
        stated = scope[1]
        if re.match(r'公开预印本正文图\s*\d', stated):
            return '部分图表'
        if re.match(r'(?:期刊接收稿)?摘要(?:与|及|和)公开图表', stated):
            return '摘要与公开图表'
        if re.match(r'(?:期刊接收稿)?摘要(?:与|及|和)样本筛选方法', stated):
            return '摘要与部分正文'
    evidence = []
    for line in text.splitlines():
        narrowed = re.sub(r'^\s*\*\*[^*]+\*\*\s*[:：]?\s*', '', line)
        if re.match(r'^\s*(?:\*\*|英文标题)', line) and '阅读范围' in line[:22]:
            evidence.append(narrowed)
        elif any(word in line for word in ('证据边界', '阅读范围', '阅读层级', '可读范围', '核读', '只读', '仅读', '仅核', '只依据', '仅依据', '依据正式摘要', '全文', '摘要')):
            evidence.append(line)
    s=' '.join(evidence)
    s=re.sub(r'\[[^\]\n]*全文[^\]\n]*\]\(https://[^)]+\)', '', s)
    if re.search(r'摘要(?:不足以|未提供|未显示|只|报告)|(?:公开|出版社|期刊)摘要|限[^。；]{0,9}摘要', s) and not re.search(r'(?:已读|读到|核读|核对)[^。；]{0,10}全文',s):
        return '摘要阅读'
    if re.search(r'(?:仅|只|仅读|依据|基于|来自|核读|查阅)[^。；\n]{0,18}摘要|摘要(?:\s*[）)｜。]|\s*\*\*|\s*[，,])|(?:摘要级|摘要阅读|会议摘要|正式摘要|摘要可见)', s):
        return '摘要与公开图表' if re.search(r'摘要[^。；]{0,12}(?:与|及|和|加|\+)\s*(?:公开)?图',s) else '摘要阅读'
    if re.search(r'(?:仅|只)(?:核对|看到|核读|读到|可见|能访问)?\s*(?:部分|公开)?图表|只有[^。；]{0,10}(?:图表|图注)',s):
        return '部分图表'
    s=re.sub(r'全文(?:待补|待核|待确认|未确认|不可得)|(?:值得|优先|需|待|进一步|建议)阅读(?:电子|期刊|公开)?全文', '', s)
    s=re.sub(r'(?:未|缺乏|待|需等|需|没有|还没)(?:能|取得|核实|阅读|看到|公布|获取|开放|拿到|读到|核对|查阅|核读)*\s*(?:正式|公开)?全文','',s)
    if re.search(r'全文|核读[^。；]{0,22}(?:期刊|正式)[^。；]{0,5}PDF|读[^。；]{0,12}正文',s):
        return '作者稿或校样全文' if re.search(r'(?:作者稿|接收稿|校样)',s) else '预印本全文' if '预印本全文' in s else '全文阅读'
    return ''


def dated_issues(issues):
    result={}
    for slug,raw in issues:
        date_match = re.match(r'\d{4}-\d{2}-\d{2}', slug)
        if date_match:
            for note in re.findall(r'\.\./posts/([a-z0-9-]+)\.qmd', raw):
                result[date_match[0],note]=slug
    return result


FIGURE = re.compile(r'(?<![插绘配])(?:补图|补表|附图|附表|图|表)\s*[SＡA]?[0-9０-９]+[A-Za-z]?(?:\s*[–—-]\s*[A-Za-z]?[0-9０-９]+[A-Za-z]?)?|\b(?:Figures?|Tables?)\s+[Ss]?\d+[A-Za-z]?', re.I)


def results_locations(text, note, study, source_url):
    links = {}
    labels = []
    def add(url, name):
        if public_url(url) and name:
            if name not in labels:
                labels.append(name)
            links.setdefault(equivalent_url(url), public_link(url, name))
    result = re.search(r'(?ms)^#{2,3}\s*(?:结果怎么读|主要结果|研究结果|关键结果|主要发现)\s*\n(.*?)(?=^#{1,3}\s|\Z)', note)
    result_text = result[1].split('\n\n[', 1)[0] if result else ''
    refs = list(dict.fromkeys(v[0].replace('　', ' ') for v in FIGURE.finditer(text + '\n' + result_text)))[:7]
    for finding in study.get('results', []):
        source = study.get('sources', {}).get(finding.get('source'), {})
        source_ref = FIGURE.search(finding.get('text', ''))
        if source.get('url') and source.get('label') and (source_ref or refs or FIGURE.search(source['label']) or '结果' in source['label']):
            add(source['url'], source['label'])
    for m in LINK.finditer(text+'\n'+(note if refs else result_text)):
        if (re.search(r'图表与结果|结果|^图|^表|Figures?|Tables?', m[1], re.I)
                or (urlsplit(m[2]).fragment and FIGURE.search(text) and equivalent_url(m[2]) != equivalent_url(source_url))):
            add(m[2], m[1])
    if refs and not links:
        joined = '、'.join(refs)
        if equivalent_url(source_url)[-1]:
            add(source_url, joined)
        return joined, list(links.values())
    return '、'.join(refs or labels[:3]), list(links.values())[:4]


def fill_bibliography(rows, metadata_path, catalog_path):
    """Best-effort exact-identifier lookup at import time, independent of rendering."""
    metadata = load_rows(metadata_path) if metadata_path.exists() else {}
    catalog = load_rows(catalog_path)['records']
    known = {f'{key}:{str(r[key]).lower()}' for r in catalog for key in ('doi', 'pmid') if r.get(key)}
    ids = sorted({r['identity'] for r in rows if r['identity'].startswith(('doi:', 'pmid:'))
                  and r['identity'] not in known and r['identity'] not in metadata})
    if not ids:
        return
    def fetch(url):
        req = Request(url, headers={'User-Agent': 'Cangjingge bibliography (https://jaycob-jh.github.io/cangjingge/)'})
        try:
            with urlopen(req, timeout=6) as response:
                return json.load(response)
        except (OSError, ValueError):
            return {}
    for i in range(0,len(ids),12):
        keys = set(ids[i:i+12])
        terms = [f'DOI:"{k[4:]}"' if k.startswith('doi:') else f'(EXT_ID:{k[5:]} AND SRC:MED)' for k in sorted(keys)]
        url = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + urlencode(dict(query=' OR '.join(terms), format='json', pageSize=100))
        for record in fetch(url).get('resultList', {}).get('result', []):
            doi, pmid = record.get('doi','').lower(), record.get('pmid','')
            title = plain_title(record.get('title'))
            if title:
                for key in keys & {'doi:'+doi,'pmid:'+pmid}:
                    if key not in metadata or pmid:
                        metadata[key] = {k:v for k,v in dict(title_en=title,doi=doi,pmid=pmid).items() if v}
    def fallback(key):
        doc = fetch('https://api.crossref.org/works/' + quote(key[4:], safe='/')).get('message', {})
        titles = doc.get('title') or []
        return key, plain_title(titles[0]) if titles and doc.get('DOI','').lower()==key[4:] else ''
    with ThreadPoolExecutor(max_workers=3) as pool:
        for key,title in pool.map(fallback, (k for k in ids if k.startswith('doi:') and k not in metadata)):
            if title:
                metadata[key] = dict(title_en=title)
    if metadata:
        tmp = metadata_path.with_suffix('.tmp')
        tmp.write_text(json.dumps(metadata, ensure_ascii=False, indent=2, sort_keys=True)+'\n', encoding='utf-8')
        tmp.replace(metadata_path)


LINK_HTML = re.compile(r'href="([^"]+)"')


def recheck_markup(item, existing_urls):
    '''Keep later verification separate from the dated dispatch and its reading scope.'''
    if not item:
        return ''
    scopes = {
        'article': ('全文文字与图注', 'Article text and captions'),
        'results': ('正文结果段', 'Results in the article'),
        'preprint': ('预印本正文', 'Preprint text'),
        'abstract': ('仅摘要', 'Abstract only'),
    }
    zh, en = scopes[item['scope']]
    day = date.fromisoformat(item['date']).isoformat()
    url = item['url']
    if not public_url(url) or not item['locator'].strip():
        raise ValueError('补读记录需要公开来源和原文位置')
    locator = (html.escape(item['locator']) if equivalent_url(url) in existing_urls
               else public_link(url, item['locator']))
    return (
        f'<p class="recommendation-evidence recheck" translate="no">'
        f'<strong><span class="daily-zh-title">补读核对 · {zh}</span>'
        f'<span class="daily-en-title" lang="en">Source check · {en}</span></strong>'
        f' · <time datetime="{day}">{day}</time><br>'
        f'<span class="daily-zh-title">{html.escape(item["zh"])}</span>'
        f'<span class="daily-en-title" lang="en">{html.escape(item["en"])}</span>'
        f'<br><small>{locator}</small></p>'
    )


def render_archive(records, notes, studies, primary_doi, catalog_pmid, *, publications=(), issues=(), field_updates=(), record_links=None, missing_since=None):
    field_ids = {entry['id'].strip().casefold() for entry in field_updates}
    rows = merge(load_rows(DATA), [])
    metadata = load_rows(METADATA) if METADATA.exists() else {}
    reading = load_rows(READING) if READING.exists() else {}
    by_id = {'doi:' + normalize_doi(r['doi']): r for r in records if r.get('doi')}
    by_id.update({'pmid:' + catalog_pmid(r): r for r in records if catalog_pmid(r)})
    by_note = {}
    for slug, raw in notes:
        if doi := primary_doi(raw):
            by_note.setdefault('doi:' + doi, []).append((slug, raw))
    by_study = {'doi:' + normalize_doi(r['doi']): r for r in studies if r.get('doi')}
    issue_by_note = dated_issues(issues)
    version_to_article = {
        'doi:' + normalize_doi(version['doi']): 'doi:' + normalize_doi(article['doi'])
        for article in publications if article.get('doi')
        for version in article.get('versions', []) if version.get('doi')
    }
    days = {}
    for row in rows:
        days.setdefault(row['date'], []).append(row)
    output = ['~~~{=html}', '<div id="recommendation-results" data-grouped="true">']
    audit = []
    for day, items in days.items():
        output.append(f'<section class="recommendation-day" data-day="{day}">')
        output.append(f'<h2 class="no-anchor"><a class="no-external" href="?date={day}"><time datetime="{day}">{day}</time></a></h2>')
        lanes = {'digest': [], 'question': []}
        for row in items:
            identity = row['identity']
            supplied = metadata.get(identity, {})
            review = reading.get(day+'|'+identity, {})
            # Keep the original identity and fragment ID, even when a table permalink
            # or publisher URL is the archived identity rather than the article DOI.
            parent = re.sub(r'^((?:doi:)10\.1371/journal\.[a-z]+\.\d+)\.[tg]\d+$', r'\1', identity)
            bibliographic_key = 'doi:' + supplied['doi'] if supplied.get('doi') else parent
            record = by_id.get(bibliographic_key) or by_id.get(identity, {})
            canonical = 'doi:' + normalize_doi(record['doi']) if record.get('doi') and not supplied.get('doi') else bibliographic_key
            article = version_to_article.get(canonical, canonical)
            current_record = record or by_id.get(article, {})
            study = by_study.get(canonical) or by_study.get(article, {})
            text = '\n\n'.join(row['texts'])
            options = by_note.get(canonical) or by_note.get(article) or []
            note, note_raw = next(((slug, raw) for slug,raw in options if (day,slug) in issue_by_note), options[0] if options else ('',''))
            issue = issue_by_note.get((day,note),'')
            note_same_date = re.search(r'(?m)^date:\s*["\']?'+day+r'["\']?\s*$', note_raw)
            from_question = bool(issue) or bool(re.match(r'\s*\*\*(?:经典|早期研究|代表研究|近期补位|脑网络|fMRI 方法)\s*[·：｜]',text))
            lane = review.get('section') or ('question' if from_question else 'digest')
            # Some older issues link a note on a different edition. The delivery's
            # declared reading scope always takes precedence over other versions.
            scope = review.get('scope') or reading_scope(row['title']+'\n'+text)
            if not scope and re.search(r'\[[^\]\n]*(?:摘要|Abstract)[^\]\n]*\]\(https://',text,re.I):
                scope = '摘要阅读'
            if not scope and lane == 'question' and note_same_date:
                scope_text=text_metadata(note_raw, '阅读范围')
                scope = reading_scope('阅读范围：'+scope_text) if scope_text else ''
            label = scope or '原推送未注明'
            doi = (normalize_doi(supplied['doi']) if supplied.get('doi') else
                   canonical[4:] if canonical.startswith('doi:') else '')
            pmid = supplied.get('pmid') or (catalog_pmid(record) if record else '') or (identity[5:] if identity.startswith('pmid:') else '')
            sent_title = plain_title(text_metadata(text,'英文标题'))
            title_en = plain_title(supplied.get('title_en') or (record.get('title') if record else '') or sent_title or study.get('title'))
            source_lang = (supplied.get('title_language') or 'en')
            if source_lang not in {'en', 'fr', 'de', 'zh', 'ja', 'es', 'it', 'pt'}:
                source_lang = 'en'
            title = html.escape(row['title'])
            topic = html.escape(row['topic'])
            topics = html.escape(json.dumps([row['topic']], ensure_ascii=False))
            terms = ' '.join([day, row['title'], row['topic'], identity, row['url'], title_en,
                              doi, pmid, *(current_record.get('authors') or [])])
            primary = equivalent_url(row['url'])
            inline_sources = {equivalent_url(m[2]) for line in text.splitlines() for m in LINK.finditer(line)
                              if not LINK.fullmatch(re.sub(r'^\s*(?:原文|原刊|期刊原文|来源)\s*[:：]\s*', '', line).strip())}
            links = [] if primary in inline_sources else [public_link(row['url'],'原文')]
            if current_record:
                links.append(f'<a class="no-external" href="../library/record.html?id={html.escape(current_record["id"])}">文献记录</a>')
            # Match the same DOI, PMID or source URL used by the field archive's return link.
            for field_key in (identity.removeprefix('doi:'), row['url'].casefold()):
                if field_key in field_ids:
                    field_anchor = sha256(field_key.encode()).hexdigest()[:16]
                    links.append(f'<a class="no-external" data-ui-en="Field updates" href="field-updates.html#field-{field_anchor}">领域动态</a>')
                    break
            if issue:
                links.append(f'<a class="no-external" href="issues/{html.escape(issue)}.html">查看导读</a>')
            if note:
                links.append(f'<a class="no-external" href="posts/{html.escape(note)}.html">论文笔记</a>')
            if study:
                links.append(f'<a class="no-external" href="../library/tpbm/{html.escape(study["id"])}.html">参数卡</a>')
            loc, evidence = '',[]
            if ('全文' in scope or scope in ('部分图表','摘要与公开图表') or review.get('evidence') or review.get('locator')
                    or (not scope and FIGURE.search(text))):
                loc, evidence = results_locations(text,note_raw if note_same_date and lane=='question' else '',study if '全文' in scope else {},row['url'])
                if review.get('evidence'):
                    evidence = [public_link(item['url'],item['label']) for item in review['evidence'] if public_url(item['url'])]
                loc = review.get('locator') or loc
            target = f'{day}-{sha256(identity.encode()).hexdigest()[:16]}'
            if record_links is not None and current_record:
                record_links.setdefault(current_record['id'], []).append({
                    'kind': 'daily', 'title': f'每日推荐 · {day}',
                    'href': f'notes/daily.html?date={day}#{target}'})
            elif missing_since and day >= missing_since and not current_record:
                print(f'待补文献记录 {day} {identity}')
            english = (f'<p class="recommendation-original-title" lang="{source_lang}" translate="no">{html.escape(title_en)}</p>'
                       if title_en else '<p class="recommendation-original-title">英文题名待核</p>')
            fields = '<div><dt>阅读范围</dt><dd>'+html.escape(label)+'</dd></div>'
            if doi:
                fields += f'<div><dt>DOI</dt><dd translate="no">{html.escape(doi)}</dd></div>'
            if supplied.get('version_doi'):
                fields += f'<div><dt>预印本 DOI</dt><dd translate="no">{html.escape(supplied["version_doi"])}</dd></div>'
            if pmid:
                fields += f'<div><dt>PMID</dt><dd translate="no">{html.escape(pmid)}</dd></div>'
            if not (doi or pmid):
                fields += '<div><dt>文献编号</dt><dd>DOI／PMID 待核</dd></div>'
            # Show the target once. The link may already appear in the original text.
            text_urls={equivalent_url(m[2]) for m in LINK.finditer(text)}
            clean_evidence=[item for item in evidence if equivalent_url(html.unescape(LINK_HTML.search(item)[1])) not in text_urls|{primary}]
            location = (f'<p class="recommendation-evidence"><strong>结果出处</strong> {html.escape(loc)} {" · ".join(clean_evidence)}</p>'
                        if loc or clean_evidence else '')
            seen=set()
            body = ''.join(f'<div translate="no">{message_markup(part,row["url"],inline_sources=inline_sources,seen=seen)}</div>' for part in row['texts'])
            recheck = recheck_markup(review.get('recheck'), text_urls | {primary})
            lanes[lane].append(
                f'<article class="recommendation-card recommendation-entry" data-date="{day}" data-source="{lane}" '
                f'data-topics="{topics}" data-search="{html.escape(terms)}"><details id="{target}">'
                f'<summary><span translate="no">{title}</span> <small>{topic}</small></summary>'
                f'<div class="recommendation-text">{english}<dl class="recommendation-meta">{fields}</dl>{body}{location}{recheck}'
                f'<nav aria-label="论文链接">{"".join(links)}'
                f'<a class="no-external" href="?date={day}#{target}">分享这条推荐</a>'
                '</nav></div></details></article>'
            )
            audit.append((lane,bool(title_en),bool(doi or pmid),scope or None,bool(location)))
        for key, name in [('digest','文献日报'),('question','按问题读')]:
            if lanes[key]:
                output.append(f'<section class="recommendation-source" data-source="{key}"><h3 class="no-anchor">{name}</h3>')
                output.extend(lanes[key])
                output.append('</section>')
        output.append('</section>')
    output.extend(['</div>', '~~~', ''])
    (ROOT/'notes/_daily-recommendations.md').write_text('\n'.join(output), encoding='utf-8')
    print(f'Confirmed recommendations: {len(rows)} entries on {len(days)} dates; '
          f'{sum(a[1] for a in audit)} titled, {sum(a[2] for a in audit)} identified, '
          f'{sum(a[3] is not None for a in audit)} with documented reading scope.')
    return audit


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('batch', type=Path)
    args = parser.parse_args()
    previous = load_rows(DATA) if DATA.is_file() else []
    incoming = load_rows(args.batch)
    catalog_path = ROOT / 'data/catalog.json'
    aliases = {'pmid:' + str(r['pmid']): 'doi:' + normalize_doi(r['doi'])
               for r in load_rows(catalog_path)['records'] if r.get('pmid') and r.get('doi')}
    merged = merge(previous, incoming, aliases=aliases)
    fill_bibliography(incoming, METADATA, ROOT / 'data/catalog.json')
    DATA.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(previous)} → {len(merged)} dated recommendations')
