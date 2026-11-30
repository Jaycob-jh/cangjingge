"""Private Markdown pages for the owner's append-only material ledger."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import html
import json
from pathlib import Path
import re
from urllib.parse import quote, urlsplit

SITE = 'https://jaycob-jh.github.io/cangjingge/'
KINDS = ('原文证据', '学习笔记', '个人想法', '待核问题')
INDEX = '知识索引.md'
PAGE = '材料.md'


def label(value):
    text = ' '.join(str(value).split())
    return re.sub(r'([\\\[\]*_\x60])', r'\\\1', html.escape(text, quote=False))


def append_block(root, path, heading, marker, body):
    # Only append. Titles, annotations and links already edited by Hai stay intact.
    if not path.resolve().is_relative_to(root):
        raise ValueError('知识页路径超出私有目录。')
    path.parent.mkdir(parents=True, exist_ok=True)
    token = f'<!-- wiki:{marker} -->'
    with path.open('a+', encoding='utf-8', newline='') as out:
        out.seek(0)
        before = out.read()
        if token in before.splitlines():
            return
        block = ('' if before else heading + '\n') + '\n' + body + '\n' + token + '\n'
        out.write(block)


def topic_link(root, topic, mid, title):
    topic = topic.strip() or '未分专题'
    key = sha256(topic.encode()).hexdigest()
    name = f'topics/{key}.md'
    append_block(root, root / name, '# ' + label(topic), mid,
                 f'- [{label(title)}](../materials/{mid}/{PAGE})')
    append_block(root, root / INDEX, '# 我的知识索引', key,
                 f'- [{label(topic)}]({name})')


def add_source_page(root, row):
    mid, revision = row['material_id'], row['revision']
    if not re.fullmatch(r'm-[0-9a-f]{20}', mid) or not re.fullmatch(r'[0-9a-f]{64}', revision):
        raise ValueError('材料或版本标识无效。')
    title, identity = row['title'], row['identity']
    links = [f'[来源记录](revisions/{revision}.json)']
    if identity.get('doi'):
        links.append('[论文原文](https://doi.org/' + quote(identity['doi'], safe='/') + ')')
    elif identity.get('pmid'):
        links.append('[PubMed](https://pubmed.ncbi.nlm.nih.gov/' + quote(identity['pmid'], safe='') + '/)')
    if identity.get('source_url'):
        links.append('[原页面](<' + quote(identity['source_url'], safe=':/?#=%&;,+@') + '>)')
    snapshot = row['source'].get('sha256')
    if snapshot and re.fullmatch(r'[0-9a-f]{64}', snapshot):
        links.append(f'[原件快照](../../sources/{snapshot}/source.bin)')
    for context in row.get('context_urls', []):
        host = urlsplit(context).hostname
        name = '在 ReadCube 打开' if host in ('readcube.com', 'www.readcube.com') else '相关讨论'
        links.append(f'[{name}](<' + quote(context, safe=':/?#=%&;,+@') + '>)')
    for note in row['existing_links'].get('notes', []):
        if re.fullmatch(r'notes/posts/[\w.-]+\.qmd', note):
            links.append('[藏经阁笔记](' + SITE + quote(note[:-4]) + '.html)')
    for card in row['existing_links'].get('study_ids', []):
        if re.fullmatch(r'[\w-]+', card):
            links.append(f'[实验参数与出处]({SITE}library/tpbm/{quote(card)}.html)')
    fragment = f'**{label(title)}**　' + ' · '.join(links)
    append_block(root, root / 'materials' / mid / PAGE, '# ' + label(title), revision, fragment)
    for topic in row['topics'] or ['未分专题']:
        topic_link(root, topic, mid, title)


def point_page(root, row, point):
    mid = row['material_id']
    body = (f"**{label(point['kind'])}**　{label(point['text'])}\n\n"
            f"出处　{label(point['locator'])} · [对应材料版本](revisions/{row['revision']}.json)")
    if point.get('url'):
        body += ' · [打开出处](<' + quote(point['url'], safe=':/?#=%&;,+@') + '>)'
    key = sha256(json.dumps([point[k] for k in ('revision','kind','text','locator','url')], ensure_ascii=False).encode()).hexdigest()
    append_block(root, root / 'materials' / mid / PAGE, '# ' + label(row['title']), key, body)
    for topic in point['topics']:
        topic_link(root, topic, mid, row['title'])


def update_wiki(root, *, revision=None, kind=None, text=None, locator=None, url='', topics=()):
    from register_knowledge_material import checked_root, intake_lock, packed, source_url
    root = checked_root(root)
    root.mkdir(parents=True, exist_ok=True)
    with intake_lock(root):
        files = (root / 'materials').glob('m-*/revisions/*.json')
        rows = sorted((json.loads(f.read_text('utf-8')) for f in files), key=lambda r:r['recorded_at'])
        if revision is None:
            for row in rows:
                add_source_page(root, row)
                points = root / 'materials' / row['material_id'] / 'points' / row['revision']
                for p in sorted(points.glob('*.json')):
                    point_page(root, row, json.loads(p.read_text('utf-8')))
            return dict(materials=len({r['material_id'] for r in rows}), revisions=len(rows), index=str(root / INDEX))
        matches = [r for r in rows if r['revision'] == revision]
        if len(matches) != 1 or kind not in KINDS or not text.strip() or not locator.strip():
            raise ValueError('请指定已有的材料版本、记录类型、要点和出处。')
        row = matches[0]
        point = dict(revision=revision, kind=kind, text=text.strip(), locator=locator.strip(),
                     url=source_url(url), topics=sorted({s.strip() for s in topics if s.strip()}))
        key = sha256(packed(point)).hexdigest()
        folder = root / 'materials' / row['material_id']
        target = folder / 'points' / revision / (key + '.json')
        if not target.resolve().is_relative_to(root):
            raise ValueError('要点路径超出私有目录。')
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists():
            point = json.loads(target.read_text('utf-8'))
            status = 'already_recorded'
        else:
            point.update(id=key, recorded_at=datetime.now(timezone.utc).isoformat())
            temporary = target.with_suffix('.tmp')
            temporary.write_text(json.dumps(point, ensure_ascii=False, indent=2) + '\n', 'utf-8')
            temporary.replace(target)
            status = 'added'
        add_source_page(root, row)
        point_page(root, row, point)
        return dict(status=status, material=row['material_id'], page=str(folder / PAGE), index=str(root / INDEX))


def main():
    from register_knowledge_material import DEFAULT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=DEFAULT)
    cmd = parser.add_subparsers(dest='command', required=True)
    cmd.add_parser('refresh', help='让所有既有来源出现在私有主题索引')
    note = cmd.add_parser('note', help='给指定来源版本追加一条心得或证据')
    note.add_argument('--revision', required=True)
    note.add_argument('--kind', choices=KINDS, required=True)
    note.add_argument('--text', required=True)
    note.add_argument('--locator', required=True)
    note.add_argument('--url', default='')
    note.add_argument('--topic', dest='topics', action='append', default=[])
    args = vars(parser.parse_args())
    args.pop('command')
    try:
        print(json.dumps(update_wiki(**args), ensure_ascii=False))
    except (ValueError, OSError) as error:
        parser.exit(1, str(error) + '\n')


if __name__ == '__main__':
    main()
