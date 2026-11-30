"""Append source snapshots to the owner's local knowledge inbox; never publish or replace notes."""
from pathlib import Path
from contextlib import contextmanager
from knowledge_wiki import add_source_page
import argparse, datetime, hashlib, json, os, re, warnings
from urllib.parse import unquote, urlsplit, urlunsplit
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

def _readcube_registry_doi(root, readcube_id):
    """Return the DOI from a local ReadCube registry record, if available.

    ReadCube's item DOI field can contain adapter artefacts (for example a
    license suffix).  The paired local registry record is the authoritative
    identity for an imported item.  We only use it when the ReadCube id is
    explicit; otherwise a legal DOI suffix must remain untouched.
    """
    if not readcube_id:
        return ''
    found = set()
    imports = root / 'imports'
    if not imports.is_dir():
        return ''
    for path in sorted(imports.glob('readcube-*/*.json')):
        try:
            record = json.loads(path.read_text('utf-8'))
        except json.JSONDecodeError as error:
            warnings.warn('发现不可解析的ReadCube本地索引条目，已跳过；需另行核查。', RuntimeWarning,
                          stacklevel=2)
            continue
        if not isinstance(record, dict):
            warnings.warn('发现异构ReadCube本地索引条目，已跳过；需另行核查。', RuntimeWarning,
                          stacklevel=2)
            continue
        item = record.get('readcube_h', {})
        if not isinstance(item, dict):
            warnings.warn('当前ReadCube条目格式异构，已跳过；需另行核查。', RuntimeWarning,
                          stacklevel=2)
            continue
        if item.get('id') != readcube_id:
            continue
        registry = record.get('registry', {})
        if not isinstance(registry, dict):
            warnings.warn('当前ReadCube条目缺少可核对的registry记录，未采信其DOI。', RuntimeWarning,
                          stacklevel=2)
            continue
        candidate = registry.get('doi', '')
        if candidate:
            try:
                candidate = normalize_doi(candidate)
            except ValueError as error:
                raise ValueError('ReadCube本地权威DOI无效，未登记材料。') from error
            source = registry.get('source', '')
            source_url_value = urlsplit(source) if isinstance(source, str) else None
            source_doi = unquote(source_url_value.path).removeprefix('/works/') if source_url_value else ''
            try:
                source_matches = bool(source_doi) and normalize_doi(source_doi) == candidate
            except ValueError:
                source_matches = False
            if (source_url_value is None or source_url_value.scheme != 'https' or
                    source_url_value.netloc != 'api.crossref.org' or not source_matches):
                warnings.warn('当前ReadCube registry DOI缺少可核对的Crossref来源，未采信。', RuntimeWarning,
                              stacklevel=2)
                continue
            found.add(candidate)
    if len(found) > 1:
        raise ValueError('同一ReadCube身份对应多个权威DOI，未自动合并。')
    return next(iter(found), '')

def _pmid_registry_doi(pmid):
    """Return a single DOI already attached to a PMID in the public index."""
    if not pmid:
        return ''
    path = REPO / 'assets' / 'tpbm-parameters.json'
    if not path.is_file():
        return ''
    try:
        records = json.loads(path.read_bytes()).get('papers', [])
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError('PMID权威索引无法读取，未登记材料。') from error
    found = set()
    for record in records:
        if str(record.get('id', '')) != pmid or not record.get('doi'):
            continue
        try:
            found.add(normalize_doi(record['doi']))
        except ValueError as error:
            raise ValueError('PMID权威索引中的DOI无效，未登记材料。') from error
    if len(found) > 1:
        raise ValueError('同一PMID对应多个权威DOI，未自动合并。')
    return next(iter(found), '')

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
    normalized_url = source_url(url)
    craft_id, readcube_id = craft_id.strip(), readcube_id.strip()
    raw = Path(file).resolve().read_bytes() if file else None
    sha = digest(raw) if raw is not None else ''
    if material_id and not re.fullmatch(r'm-[0-9a-f]{20}', material_id):
        raise ValueError('材料 ID 格式无效。')
    root.mkdir(parents=True, exist_ok=True)
    with intake_lock(root):
        current = []
        for p in sorted((root / 'materials').glob('m-*/revisions/*.json')):
            record = json.loads(p.read_text('utf-8'))
            current.append(record)
        raw_identity = dict(doi=doi, pmid=pmid, source_url=normalized_url,
                            craft_id=craft_id, readcube_id=readcube_id)
        raw_incoming = aliases(raw_identity, sha)
        authorities = set(filter(None, [_readcube_registry_doi(root, readcube_id),
                                        _pmid_registry_doi(pmid)]))
        if len(authorities) > 1:
            raise ValueError('同一材料的ReadCube/PMID权威索引不一致，未自动合并。')
        authority = next(iter(authorities), '')
        if authority and doi and authority != doi:
            raise ValueError('提供的DOI与本地权威索引冲突，未覆盖。')
        pre_matches = [r for r in current if raw_incoming & set(r['aliases'])]
        existing_dois = {r['identity'].get('doi') for r in pre_matches
                         if r['identity'].get('doi')}
        if authority and existing_dois and authority not in existing_dois:
            raise ValueError('权威索引与既有材料DOI冲突，未覆盖。')
        if authority and not doi and (not pre_matches or existing_dois):
            doi = authority
        identity = dict(doi=doi, pmid=pmid, source_url=normalized_url,
                        craft_id=craft_id, readcube_id=readcube_id)
        incoming = aliases(identity, sha)
        if not incoming:
            raise ValueError('至少提供原文件、DOI、PMID 或稳定来源链接/ID。')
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
