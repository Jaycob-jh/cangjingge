"""Progressive enhancement of the public entry points after Quarto rendering."""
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
    'research/tpbm-compare.html': ('tpbm-studies.json',),
    'research/tpbm-parameters.html': (),
    'research/ask.html': (),
    'notes/daily.html': (),
    'notes/field-updates.html': (),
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


def prepare(docs):
    for route, preloads in PAGES.items():
        path = docs / route
        text = before = path.read_text(encoding='utf-8')
        prefix = '../' * route.count('/')
        if route == 'index.html':
            text = pre_render(text, (docs/'assets/home-feed.json').read_bytes())
        # Never strip the math renderer from a document with expressions.
        if route in ('notes/daily.html', 'notes/field-updates.html') and not re.search(
                r'class="[^"]*\bmath\b|<math\b|\\\(|\\\[|type="math/', text):
            text = re.sub(r'^ *<script [^>\n]*src="https://(?:cdnjs.cloudflare.com/polyfill/v3/polyfill.min.js\?features=es6|cdn.jsdelivr.net/npm/mathjax@4/tex-chtml.js)"[^>]*></script>\n', '', text, flags=re.M)
        hints = [f'<link rel="preload" href="{prefix}assets/{file}" as="fetch" crossorigin="">' for file in preloads]
        hints.append(f'<link rel="modulepreload" href="{prefix}assets/language.mjs?v=20261223-bilingual">')
        if route in ('research/tpbm-parameters.html','research/ask.html'):
            # Fetch the binary before its consumer. A late body preload can
            # otherwise issue another request after the first one was consumed.
            snapshot = '<link rel="preload" href="../assets/search-data.bin" as="fetch" crossorigin="">'
            if snapshot not in text.split('</head>')[0]:
                text = text.replace(snapshot+'\n','')
                text = text.replace('</head>', snapshot+'\n</head>', 1)
            # Discover the exact versioned imports used by this build, avoiding a
            # second module instance or fetching optional features such as Qwen.
            entry = 'tpbm-parameters.js' if 'parameters' in route else 'evidence-search.js'
            pending = [entry]
            seen = set()
            while pending:
                file = pending.pop()
                if file in seen:
                    continue
                seen.add(file)
                code = (docs/'assets'/file.partition('?')[0]).read_text(encoding='utf8')
                for dep in re.findall(r'''(?m)^import [^;\n]+from ['"]\./([\w.-]+\.mjs(?:\?v=[\w.-]+)?)['"]''',code):
                    if dep.split('?')[0] in ('search-data.mjs','tpbm-evidence.mjs','tpbm-course.mjs',
                            'parameter-labels.mjs','parameter-scope.mjs','search-intent.mjs','tpbm-query.mjs',
                            'query-controls.mjs','research-map.mjs','research-ui.mjs'):
                        pending.append(dep)
            if 'search-data.mjs' not in seen:
                raise ValueError('Expected a single shared search index loader')
            hints.extend(f'<link rel="modulepreload" href="../assets/{file}">' for file in sorted(seen-{entry}))
            # Shared promise: start inflating the snapshot while the UI modules load.
            hints.append('''<script type="module" async>import {loadSearchData} from "../assets/search-data.mjs";loadSearchData().catch(()=>{});</script>''')
        for hint in hints:
            if hint not in text:
                text = text.replace('</head>',hint+'\n</head>',1)
        # Core navigation, clipboard, search, tooltips and Bootstrap keep their order.
        text = re.sub(r'<script src="((?:\.\./)?site_libs/(?:quarto-nav|clipboard|quarto-search|quarto-html|bootstrap)/[^"]+\.js)"></script>',
                      r'<script defer src="\1"></script>', text)
        if text != before:
            path.write_bytes(text.encode('utf-8'))
    print(f'Prepared {len(PAGES)} public entry points')


if __name__ == '__main__':
    prepare(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'docs')
