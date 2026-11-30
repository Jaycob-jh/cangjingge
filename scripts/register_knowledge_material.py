"""Append source snapshots to the owner's local knowledge inbox; never publish or replace notes."""
from pathlib import Path
from contextlib import contextmanager
from knowledge_wiki import add_source_page
import argparse, datetime, hashlib, json, os, re
from urllib.parse import urlsplit, urlunsplit
from literature_common import normalize_doi
from create_reading_draft import make_draft

REPO = Path(__file__).resolve().parents[1]
DEFAULT = Path('I:/Agents-workspace/Outputs/cangjingge/knowledge-wiki')
KINDS = {'paper', 'learning', 'method', 'idea', 'note'}

def digest(data):
    return hashlib.sha256(data).hexdigest()

def packed(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode('utf-8')

def checked_root(root):
    root = Path(root).resolve()
    if root.drive.upper() != 'I:' or not Path('I:/').exists():
        raise ValueError('知识材料只保存到可用的 I 盘。')
    if root == REPO or REPO in root.parents:
        raise ValueError('私人来源登记不能写入公开仓库。')
    return root

def source_url(value):
    if not value:
        return ''
    u = urlsplit(value.strip())
    if u.scheme not in {'https', 'http', 'craftdocs', 'codex'} or not u.netloc or u.username or u.password:
        raise ValueError('来源链接须为网页、Craft 或 Codex 链接。')
    # A document fragment can identify a specific source block.
    return urlunsplit((u.scheme.lower(), u.netloc.lower(), u.path, u.query, u.fragment))

def aliases(identity, sha):
    return set(filter(None, [
        'doi:' + identity['doi'] if identity.get('doi') else None,
        'pmid:' + identity['pmid'] if identity.get('pmid') else None,
        'craft:' + identity['craft_id'] if identity.get('craft_id') else None,
        'readcube:' + identity['readcube_id'] if identity.get('readcube_id') else None,
        'url:' + identity['source_url'] if identity.get('source_url') else None,
        'sha256:' + sha if sha else None,
    ]))

@contextmanager
def intake_lock(root):
    lock = root / '.intake.lock'
    try:
        fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        raise ValueError('另一登记正在进行，或上次中断留下锁；先核对，勿覆盖。')
    try:
        os.close(fd)
        yield
    finally:
        lock.unlink()

def register(*, title, kind='learning', file=None, doi='', pmid='', url='',
             craft_id='', readcube_id='', topics=(), context_urls=(), material_id=None, root=DEFAULT):
    root = checked_root(root)
    if not title.strip() or kind not in KINDS:
        raise ValueError('需要题名和有效的材料类型。')
    doi = normalize_doi(doi) if doi else ''
    if pmid and not re.fullmatch(r'\d{7,9}', pmid):
        raise ValueError('PMID 格式不正确。')
    identity = dict(doi=doi, pmid=pmid, source_url=source_url(url),
                    craft_id=craft_id.strip(), readcube_id=readcube_id.strip())
    raw = Path(file).resolve().read_bytes() if file else None
    sha = digest(raw) if raw is not None else ''
    incoming = aliases(identity, sha)
    if not incoming:
        raise ValueError('至少提供原文件、DOI、PMID 或稳定来源链接/ID。')
    if material_id and not re.fullmatch(r'm-[0-9a-f]{20}', material_id):
        raise ValueError('材料 ID 格式无效。')
    root.mkdir(parents=True, exist_ok=True)
    with intake_lock(root):
        current = []
        for p in sorted((root / 'materials').glob('m-*/revisions/*.json')):
            record = json.loads(p.read_text('utf-8'))
            current.append(record)
        matches = {r['material_id'] for r in current
                   if incoming & set(r['aliases'])}
        if material_id:
            if not any(r['material_id'] == material_id for r in current):
                raise ValueError('指定材料 ID 不存在。')
            if matches - {material_id}:
                raise ValueError('来源关联多个既有材料，先核查，未自动合并。')
            matches.add(material_id)
        if len(matches) > 1:
            raise ValueError('来源关联多个既有材料，先核查，未自动合并。')
        mid = next(iter(matches)) if matches else 'm-' + digest(packed(sorted(incoming)))[:20]
        previous = [r for r in current if r['material_id'] == mid]
        for r in previous:
            for key in ('doi', 'pmid'):
                old = r['identity'].get(key)
                if old and identity.get(key) and old != identity[key]:
                    raise ValueError('DOI/PMID 与既有材料冲突，未覆盖。')
        # Link to existing Cangjingge records through its canonical paper intake.
        # Source links, raw bytes and owner notes stay outside the public repository.
        links = {}
        if doi or pmid:
            draft, _ = make_draft(doi=doi or None, pmid=pmid or None)
            links = draft['duplicates']
        payload = dict(schema_version=1, material_id=mid, title=title.strip(), kind=kind,
                       visibility='private', reading_scope='unassessed', identity=identity,
                       aliases=sorted(incoming), topics=list(dict.fromkeys(topics)),
                       source={'sha256':sha, 'original_name':Path(file).name if file else '',
                               'snapshot':'sources/' + sha + '/source.bin' if raw is not None else None},
                       existing_links=links)
        contexts = sorted({source_url(url) for url in context_urls if url.strip()})
        if contexts:
            payload['context_urls'] = contexts  # The same discussion can cover several different works.
        revision = digest(packed(payload))
        folder = root / 'materials' / mid
        target = folder / 'revisions' / (revision + '.json')
        folder.joinpath('revisions').mkdir(parents=True, exist_ok=True)
        if raw is not None:
            blob = root / 'sources' / sha / 'source.bin'
            blob.parent.mkdir(parents=True, exist_ok=True)
            if blob.exists():
                if digest(blob.read_bytes()) != sha:
                    raise ValueError('来源快照哈希冲突，停止登记。')
            else:
                with blob.open('xb') as f:
                    f.write(raw)
        if target.exists():
            add_source_page(root, json.loads(target.read_text('utf-8')))
            return dict(material_id=mid, revision=revision, status='already_recorded', path=str(target))
        payload.update(revision=revision, recorded_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
        with target.open('x', encoding='utf-8', newline='\n') as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write('\n')
        # Only the source ledger grows; no existing hand-written file is touched.
        with (root / 'events.jsonl').open('a', encoding='utf-8', newline='\n') as f:
            f.write(json.dumps(dict(at=payload['recorded_at'], material_id=mid, revision=revision,
                                   action='source_registered'), ensure_ascii=False) + '\n')
        add_source_page(root, payload)
        return dict(material_id=mid, revision=revision, status='new_revision' if previous else 'new_material',
                    path=str(target), existing_links=links)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--title', required=True)
    p.add_argument('--kind', choices=sorted(KINDS), default='learning')
    for name in ['file','doi','pmid','url','craft-id','readcube-id','material-id']:
        p.add_argument('--'+name)
    p.add_argument('--topic', action='append', default=[])
    p.add_argument('--context-url', action='append', default=[], help='讨论或课程的入口，可用于多份材料')
    p.add_argument('--root', type=Path, default=DEFAULT)
    a=p.parse_args()
    try:
        result=register(title=a.title, kind=a.kind, file=a.file, doi=a.doi or '', pmid=a.pmid or '',
                        url=a.url or '', craft_id=a.craft_id or '', readcube_id=a.readcube_id or '',
                        material_id=a.material_id, topics=a.topic, context_urls=a.context_url, root=a.root)
    except (ValueError, OSError) as e:
        p.exit(1, str(e)+'\n')
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__=='__main__':
    main()
