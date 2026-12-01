#!/usr/bin/env python3
"""Check generated /docs HTML, assets and internal relative links (stdlib only)."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote, urlparse
import sys
import json
import re
ROOT=Path(__file__).resolve().parents[1]
DOCS=ROOT/'docs'
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.urls=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('a','link') and a.get('href'): self.urls.append((tag,a['href']))
        if tag in ('img','script','iframe') and a.get('src'): self.urls.append((tag,a['src']))

def check_module_imports(docs):
    """Check literal relative imports in our own browser modules (vendor bundles excluded)."""
    errors=[]
    pattern=re.compile(r'''\b(?:from\s*|import\s*(?:\(\s*)?)['"](\.{1,2}/[^'"]+)['"]''')
    for path in (docs/'assets').glob('*'):
        if path.suffix not in ('.js','.mjs') or not path.is_file(): continue
        for spec in pattern.findall(path.read_text(encoding='utf-8')):
            dest=path.parent/unquote(urlparse(spec).path)
            if not dest.is_file():
                errors.append(f'{path.relative_to(docs)} 缺少导入模块：{spec}')
    return errors

def main():
    errors=check_module_imports(DOCS)
    pages=list(DOCS.rglob('*.html'))
    if not (DOCS/'index.html').is_file(): errors.append('缺少 docs/index.html')
    if not (DOCS/'.nojekyll').is_file(): errors.append('缺少 docs/.nojekyll')
    home = (DOCS/'index.html').read_text(encoding='utf-8') if (DOCS/'index.html').is_file() else ''
    if not re.search(r'<meta name="generator" content="quarto-', home):
        errors.append('docs/ 必须是正式 Quarto 构建产物，不能以静态快照代替')
    search = DOCS/'search.json'
    if not search.is_file():
        errors.append('缺少正式站内搜索索引 search.json')
    elif not json.loads(search.read_text(encoding='utf-8')):
        errors.append('站内搜索索引为空')
    reading = DOCS/'assets/reading-links.json'
    if not reading.is_file():
        errors.append('缺少阅读入口 reading-links.json')
    else:
        reading_index = json.loads(reading.read_text(encoding='utf-8'))
        for links in [*reading_index['records'].values(), *reading_index['studies'].values()]:
            for link in links:
                path = DOCS/unquote(urlparse(link['href']).path)
                if not path.is_file():
                    errors.append('阅读入口链接无效：'+link['href'])
    watch_file = DOCS/'assets/topic-updates.json'
    if not watch_file.is_file():
        errors.append('缺少专题与问题关注索引 topic-updates.json')
    else:
        subscriptions = json.loads(watch_file.read_text(encoding='utf-8'))
        for key, topic in subscriptions.items():
            page = DOCS/'research'/topic.get('path', f'topic-{key}.html')
            markup = page.read_text(encoding='utf-8') if page.is_file() else ''
            if f'data-topic-watch="{key}"' not in markup:
                errors.append(f'缺少关注入口：{key}')
            for paper in topic['papers'].values():
                if 'href' in paper:
                    if not (page.parent/paper['href']).is_file():
                        errors.append(f'研究详情链接失效：{paper["href"]}')
                elif not paper.get('anchor') or f'id="{paper["anchor"]}"' not in markup:
                    errors.append(f'专题论文锚点失效：{key} / {paper["title"]}')
    for path in pages:
        parser=Links()
        text = path.read_text(encoding='utf-8')
        parser.feed(text)
        if path == DOCS/'index.html' or path.parent == DOCS/'people':
            if re.search(r'<pre[^>]*>\s*<code[^>]*>.*?&lt;(?:div|section|article|a)\b', text, re.S):
                errors.append(f'{path.relative_to(ROOT)} 将页面 HTML 错误渲染为代码块')
        for tag,url in parser.urls:
            u=urlparse(url)
            if u.scheme or u.netloc or url.startswith(('#','//','mailto:','data:','javascript:')): continue
            rel=unquote(u.path)
            if not rel: continue
            # GitHub Pages organization site root; absolute paths are checked against docs root
            dest=(DOCS/rel.lstrip('/')) if rel.startswith('/') else (path.parent/rel)
            if dest.is_dir(): dest=dest/'index.html'
            if not dest.exists(): errors.append(f'{path.relative_to(ROOT)} 中的 {tag} 链接无效：{url}')
    if errors:
        print('站点校验失败：\n'+'\n'.join(' - '+e for e in errors[:60]))
        sys.exit(1)
    print(f'站点链接验证通过：{len(pages)} 个 HTML 页面，docs/.nojekyll 已就绪。')
if __name__=='__main__': main()
