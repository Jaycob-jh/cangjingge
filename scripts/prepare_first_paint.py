"""Progressive enhancement of the public entry points after Quarto rendering."""
from html.parser import HTMLParser
import hashlib
import gzip
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = {
    'index.html': (),
    'library/index.html': ('reading-links.json',),
    'library/record.html': ('catalog.json', 'reading-links.json'),
    'research/tpbm-compare.html': (),
    'research/tpbm-parameters.html': (),
    'research/ask.html': (),
    'notes/daily.html': (),
    'notes/field-updates.html': (),
    'notes/index.html': ('reading-links.json',),
    'notes/questions.html': (),
    'research/reading-intake.html': ('catalog.json', 'reading-links.json', 'tpbm-studies.json'),
    'research/index.html': (),
    'research/tpbm.html': (),
    'research/tpbm-questions.html': (),
    'library/wechat.html': (),
    'people/index.html': (),
    'publications/index.html': (),
    'join/index.html': (),
}


def pre_render(text, feed):
    # Use the same escaping, copy, routes and fallback titles as standalone previews.
    result = subprocess.run(
        ['node', '--input-type=module', '-e',
         "import {homeSections} from './assets/home-search.mjs';"
         "import fs from 'node:fs';"
         "process.stdout.write(JSON.stringify(homeSections(JSON.parse(fs.readFileSync(0,'utf8')))))"],
        cwd=ROOT, input=feed, capture_output=True, check=True)
    for element, markup in json.loads(result.stdout).items():
        pattern = rf'(<(div|section) id="{element}"[^>]*?)(?: data-built="1")?>.*?</\2>'
        text, n = re.subn(pattern, lambda m: m[1]+' data-built="1">'+markup+'</'+m[2]+'>', text, flags=re.S)
        if n != 1:
            raise ValueError(f'Expected one #{element}')
    return text


# Keep original UMD files intact. Group only adjacent, stable dependencies.
# Quarto's generated search adapter changes independently of these libraries.
GROUPS = (
    ('quarto-nav/headroom.min.js', 'clipboard/clipboard.min.js',
     'quarto-search/autocomplete.umd.js', 'quarto-search/fuse.min.js'),
    ('quarto-html/popper.min.js', 'quarto-html/tippy.umd.min.js', 'quarto-html/anchor.min.js'),
)


def bundles(docs):
    lib = docs/'site_libs'
    for group in GROUPS:
        parts = []
        for file in group:
            js = (lib/file).read_text(encoding='utf8')
            if 'document.currentScript' in js:
                raise ValueError(f'Cannot safely combine {file}')
            parts.append(f'/* {file} */\n'+re.sub(r'(?m)^//# sourceMappingURL=.*$', '', js))
        payload = '\n;\n'.join(parts).encode('utf8')
        name = 'entry-'+hashlib.sha256(payload).hexdigest()[:16]+'.js'
        (lib/name).write_bytes(payload)
        yield group, name


def local_themes(docs):
    # Only substitute an already built theme when the remote font import
    # is literally the only difference. Preserve all custom page styling.
    files = {p.name:p.read_text(encoding='utf8')
             for p in (docs/'site_libs/bootstrap').glob('bootstrap-*.min.css')}
    targets = {css:name for name,css in files.items()}
    for name,css in files.items():
        local = re.sub(r'@import"https://fonts\.googleapis\.com/[^"]+";', '', css)
        if local != css and local in targets:
            yield name,targets[local]


def early_modules(route, prefix):
    if route == 'notes/daily.html':
        names = ['digest-english.mjs']
    elif route in ('notes/questions.html','research/index.html','research/tpbm.html',
                   'research/tpbm-questions.html') or route.startswith('research/topic-'):
        names = ['topic-english.mjs']
    elif route in ('research/ask.html','research/tpbm-parameters.html',
                   'research/tpbm-compare.html'):
        names = ['parameter-english.mjs','study-english.mjs']
    else:
        return ''
    # No translated payload on a Chinese-only visit. modulepreload fetches but
    # never executes modules. Restricted storage must not prevent startup.
    urls = json.dumps([prefix+'assets/'+name for name in names])
    return ('<script>try{if(localStorage.getItem("cangjingge-ui-language")==="en")'
            'for(const href of '+urls+'){const l=document.createElement("link");'
            'l.rel="modulepreload";l.href=href;document.head.append(l)}}catch{}</script>')





class StudyStrings(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = set()

    def handle_data(self, text):
        value = text.strip()
        self.values.update((value, value.removesuffix('（')))

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if value and name in ('aria-label', 'placeholder', 'title', 'alt', 'label'):
                self.handle_data(value)


def study_packets(docs):
    """Use only exact matches in the existing dictionaries and public data."""
    folder = docs/'assets'
    def data(name):
        return json.loads((folder/name).read_text(encoding='utf8'))
    def doi(value):
        return re.sub(r'^(?:doi:\s*|https?://doi.org/)', '', (value or '').strip().lower())
    records = {}
    for record in data('catalog.json')['records']:
        if key := doi(record.get('doi')):
            records.setdefault(key, {k:record[k] for k in ('title','authors','year','doi','pmid','url') if k in record})
    output = subprocess.run(['node','--input-type=module','-e',
        "import {studyEnglish,sourceEnglish} from './study-english.mjs';"
        "import {descriptions} from './parameter-english.mjs';"
        "process.stdout.write(JSON.stringify([studyEnglish,Object.fromEntries([...descriptions,...sourceEnglish])]));"],
        cwd=folder, capture_output=True, check=True)
    translations, labels = json.loads(output.stdout)
    for study in data('tpbm-studies.json')['studies']:
        key = study['id']
        path = docs/'library/tpbm'/f'{key}.html'
        html = path.read_text(encoding='utf8')
        if f'id="study-reading-links" data-study="{key}"' not in html:
            raise ValueError(f'Study ID mismatch: {key}')
        parser = StudyStrings()
        parser.feed(html)
        parser.close()
        # The meeting-notes button also quotes these fields and source labels.
        fields = {k:v for k,v in study['fields'].items() if k in (
            'population','design','target','wavelength','mode','irradiance','duration','dose','control')}
        for text in [study['reading'], study['interpretation'], *(f['value'] for f in fields.values()),
                     *(r['text'] for r in study['results']), *(s['label'] for s in study['sources'].values())]:
            parser.handle_data(text)
        values = {re.sub('[\u00a0\u202f]', ' ', v) for v in parser.values} | parser.values
        packet = {
            'study': {**{k:study.get(k) for k in ('id','short','title','doi','fulltext','results','interpretation','reading')},
                      'fields':fields, 'sources':{k:{'url':s['url'],'label':s['label']} for k,s in study['sources'].items()}},
            'record': records.get(doi(study.get('doi')), {}),
            'english': translations.get(key),
            'labels': [[v,labels[v]] for v in sorted(values) if v in labels],
        }
        encoded = json.dumps(packet,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
        yield path.relative_to(docs).as_posix(), '<script type="application/json" id="card-data">'+encoded+'</script>'


def normalize_anchors(docs):
    # Quarto embeds a private font glyph. Keep heading permalinks legible without that font.
    marker = 'const icon = "\ue9cb";'.encode('utf-8')
    for path in docs.rglob('*.html'):
        raw = path.read_bytes()
        if marker in raw:
            path.write_bytes(raw.replace(marker, b'const icon = "#";'))


def prepare_indexes(docs):
    """One deterministic rescue copy per public index, shared by all readers."""
    versions = {}
    for name in ('catalog', 'reading-links'):
        raw = (docs/'assets'/f'{name}.json').read_bytes()
        packed = gzip.compress(raw, compresslevel=6, mtime=0)
        (docs/'assets'/f'{name}.bin').write_bytes(packed)
        versions[name+'.json'] = hashlib.sha256(raw).hexdigest()[:16]
    return json.dumps(versions, separators=(',', ':'))


def archive_start(text, docs, versions, route):
    # Start data before any blocking CSS or JS. Don't also preload those URLs:
    # a stalled preload can hold the page load event even after a successful retry.
    text = re.sub(r'<link rel="preload" href="\.\./assets/(catalog|reading-links)\.json" as="fetch" crossorigin="">\n?', '', text)
    text = re.sub(r'<!-- archive-start -->.*?<!-- archive-end -->\n?', '', text, flags=re.S)
    def inline(name):
        return (ROOT/'assets'/name).read_text(encoding='utf8').replace('</script', r'<\/script')
    boot = ['<!-- archive-start -->', f"<script data-indexes='{versions}'>", inline('archive-start.js'), '</script>']
    if route.startswith('library/'):
        deps = ['catalog-search.mjs', 'reading-query.mjs', 'search-intent.mjs', 'reading-links.js',
                'citations.mjs?v=20261222-copy', 'reading-basket.mjs', 'workspace.mjs', 'research-exports.mjs']
        boot.extend(f'<link rel="modulepreload" href="../assets/{name}">' for name in deps)
        # Keep the original asset URL as the base for imports and generated links.
        pattern = r'<script (?:data-)?src="(\.\./assets/catalog\.js[^"]*)">.*?</script>'
        text, count = re.subn(pattern, lambda m: f'<script data-src="{m[1]}">\n'+inline('catalog.js')+'</script>', text, flags=re.S)
        if count != 1:
            raise ValueError('Missing catalog script on '+route)
    boot.append('<!-- archive-end -->')
    marker = '<meta charset="utf-8">\n'
    if marker not in text:
        raise ValueError('Missing charset on '+route)
    return text.replace(marker, marker+'\n'.join(boot)+'\n', 1)


def prepare(docs):
    versions = prepare_indexes(docs)
    normalize_anchors(docs)
    groups = list(bundles(docs))
    themes = list(local_themes(docs))
    packets = dict(study_packets(docs))
    pages = dict(PAGES)
    pages.update(dict.fromkeys(packets, ("reading-links.json",)))
    for topic in (docs/'research').glob('topic-*.html'):
        pages['research/'+topic.name] = ()
    for route, preloads in pages.items():
        path = docs / route
        text = before = path.read_text(encoding='utf-8')
        prefix = '../' * route.count('/')
        for old, new in themes:
            text = text.replace('site_libs/bootstrap/'+old,'site_libs/bootstrap/'+new)
        if route in packets:
            text = re.sub(r'<script type="application/json" id="card-data">.*?</script>\n?', '', text, flags=re.S)
            text = text.replace('</head>', packets[route]+'\n</head>',1)
        if route == 'index.html':
            text = pre_render(text, (docs/'assets/home-feed.json').read_bytes())
        # Never strip the math renderer from a document with expressions.
        if route.startswith('notes/') and not re.search(
                r'class="[^"]*\bmath\b|<math\b|\\\(|\\\[|type="math/', text):
            text = re.sub(r'^ *<script [^>\n]*src="https://(?:cdnjs.cloudflare.com/polyfill/v3/polyfill.min.js\?features=es6|cdn.jsdelivr.net/npm/mathjax@4/tex-chtml.js)"[^>]*></script>\n', '', text, flags=re.M)
        hints = [f'<link rel="preload" href="{prefix}assets/{file}" as="fetch" crossorigin="">' for file in preloads]
        hints.append(f'<link rel="modulepreload" href="{prefix}assets/language.mjs?v=20261223-bilingual">')
        hints.append(f'<link rel="modulepreload" href="{prefix}assets/parameter-labels.mjs">')
        hints.append(f'<link rel="preload" href="{prefix}assets/site-dark.css" as="style">')
        hints.append(f'<link rel="preload" href="{prefix}assets/site-tools.js?v=20261224-discovery" as="script">')
        hints.append(early_modules(route,prefix))
        if route == 'research/tpbm-compare.html':
            text = text.replace('<link rel="preload" href="../assets/tpbm-studies.json" as="fetch" crossorigin="">\n','')
            hints.append('<script>{const l=document.createElement("link");l.rel="preload";l.as="fetch";'
                         'l.crossOrigin="anonymous";l.href="../assets/"+(new URLSearchParams(location.search).has("arm")'
                         '?"search-data.bin":"tpbm-studies.json");document.head.append(l)}</script>')
            text = text.replace('tpbm-compare.js?v=20261223-bilingual" defer=""',
                                'tpbm-compare.js?v=20261227-parallel" async=""')
        if route in ('research/tpbm-parameters.html','research/ask.html'):
            # Prioritize the one snapshot and both entry points over optional UI.
            snapshot = '<link rel="preload" href="../assets/search-data.bin" as="fetch" crossorigin="">'
            text = text.replace(snapshot+'\n', '')
            priority = snapshot.replace(' as=', ' fetchpriority="high" as=')
            if priority not in text:
                text = text.replace('<head>', '<head>\n'+priority, 1)
            if priority not in text.partition('</head>')[0]:
                raise ValueError('Missing early search preload')
            # Discover the exact versioned imports used by this build, avoiding a
            # second module instance or fetching optional features such as Qwen.
            entry = 'tpbm-parameters.js' if 'parameters' in route else 'evidence-search.js'
            loader = 'search-data.mjs?v=20261227-latency'
            pending = [entry]
            seen = set()
            while pending:
                file = pending.pop()
                if file in seen:
                    continue
                seen.add(file)
                code = (docs/'assets'/file.partition('?')[0]).read_text(encoding='utf8')
                for dep in re.findall(r'''(?m)^import [^;\n]+from ['"]\./([\w.-]+\.mjs(?:\?v=[\w.-]+)?)['"]''',code):
                    # Static imports only. Include the export and workspace dependencies
                    # that otherwise add three serial round trips on mobile.
                    pending.append(dep)
            if [f for f in seen if f.startswith('search-data.mjs')] != [loader]:
                raise ValueError('Expected a single shared search index loader')
            hints.extend(f'<link rel="modulepreload" href="../assets/{file}">' for file in sorted(seen-{entry}))
            hints.append(f'<script type="module" async>import {{loadSearchData}} from "../assets/{loader}";loadSearchData().catch(()=>{{}});</script>')
            # Preserve the relative order of Quarto's dependencies. A slow one must
            # not gate the independent async research app at the end of its form.
            text = re.sub(r'<script (?:defer )?src="(\.\./site_libs/[^"]+\.js)"></script>',
                          r'<script defer fetchpriority="low" src="\1"></script>', text)
        for hint in hints:
            if hint not in text:
                text = text.replace('</head>',hint+'\n</head>',1)
        # Core navigation, clipboard, search, tooltips and Bootstrap keep their order.
        text = re.sub(r'<script src="((?:\.\./)?site_libs/(?:quarto-nav|clipboard|quarto-search|quarto-html|bootstrap)/[^"]+\.js)"></script>',
                      r'<script defer src="\1"></script>', text)
        for group,name in groups:
            files = [re.escape(prefix+'site_libs/'+file) for file in group]
            pattern = r'\s*'.join(r'<script defer(?: fetchpriority="low")? src="'+file+'"></script>' for file in files)
            text = re.sub(pattern, lambda m:m[0].split('src="')[0]+'src="'+prefix+'site_libs/'+name+'"></script>', text)
        if route in ('library/index.html', 'library/record.html', 'research/reading-intake.html'):
            text = archive_start(text, docs, versions, route)
        if route in ('library/index.html', 'notes/index.html', 'publications/index.html'):
            text = text.replace('<script src="../site_libs/quarto-listing/', '<script defer src="../site_libs/quarto-listing/')
        if text != before:
            path.write_bytes(text.encode('utf-8'))
    print(f'Prepared {len(pages)} public entry points')


if __name__ == '__main__':
    prepare(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'docs')
