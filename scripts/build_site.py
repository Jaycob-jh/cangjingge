#!/usr/bin/env python3
"""Build a Pages-ready /docs directory locally, without GitHub Actions.

Requires Quarto installed on the development machine. No paid services.
Usage: python scripts/build_site.py
"""
from pathlib import Path
import shutil
import subprocess
import sys
ROOT = Path(__file__).resolve().parents[1]

def run(*cmd):
    print('> ' + ' '.join(cmd),flush=True)
    subprocess.run(cmd,cwd=ROOT,check=True)

def main():
    run(sys.executable, 'scripts/build_literature.py')
    run(sys.executable, 'scripts/build_publications.py')
    run(sys.executable, 'scripts/build_tpbm.py')
    run(sys.executable, 'scripts/build_catalog.py')
    run('node', 'scripts/audit_study_english.mjs')
    run(sys.executable, 'scripts/build_tpbm_courses.py')
    run('node', 'scripts/build_brain_index.mjs')
    run(sys.executable, 'scripts/build_topic_literature.py')
    run(sys.executable, 'scripts/build_reading_links.py')
    run(sys.executable, 'scripts/build_discovery.py')
    run(sys.executable, 'scripts/build_pi_field_updates.py')
    run('node', 'scripts/count_targets.mjs')
    run(sys.executable, 'scripts/build_people.py')
    run(sys.executable, 'scripts/validate.py')
    quarto = shutil.which('quarto')
    portable = ROOT / '.tools' / 'quarto' / 'bin' / ('quarto.exe' if sys.platform == 'win32' else 'quarto')
    if quarto is None and portable.is_file():
        quarto = str(portable)
    if quarto is None:
        sys.exit('错误：当前系统找不到 Quarto。请先安装 https://quarto.org/docs/download/ ，再重试。'
                 ' 压缩包中已附带 docs/ 初始静态快照，可以先用它发布演示。')
    run(quarto,'render')
    run(sys.executable, 'scripts/build_reading_links.py', '--html-links')
    run(sys.executable, 'scripts/build_catalog.py', '--search-index')
    docs=ROOT/'docs'
    if not (docs/'index.html').is_file():
        sys.exit('错误：Quarto 未生成 docs/index.html，请检查 _quarto.yml。')
    for page in docs.rglob('*.html'):
        if 'my-research' in page.parts:
            continue
        text=page.read_text(encoding='utf8')
        if 'application/rss+xml' not in text and '</head>' in text:
            feed='../'*(len(page.relative_to(docs).parts)-1)+'rss.xml'
            link=f'<link rel="alternate" type="application/rss+xml" title="藏经阁 · RSS" href="{feed}">'
            page.write_text(text.replace('</head>',link+'\n</head>',1),encoding='utf8')
    (docs/'.nojekyll').touch()
    run(sys.executable,'scripts/build_guide_search.py')
    run(sys.executable,'scripts/prepare_first_paint.py')
    run(sys.executable,'scripts/verify_pages.py')
    print('成功：docs/ 可以提交到 GitHub；Pages 源选择 main /docs。')
if __name__ == '__main__':
    main()
