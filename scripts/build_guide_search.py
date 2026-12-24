"""Build section links and text from rendered public guides only."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1] / 'docs'
GUIDE = re.compile(r'(?:topic-.+|history.*|personalized-networks|tpbm|eeg-cognition|tpbm-questions)\.html')


class Outline(HTMLParser):
    def __init__(self):
        super().__init__()
        self.main = self.skip = False
        self.sections = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'main':
            self.main = True
        if not self.main:
            return
        if a.get('id'):
            self.ids.add(a['id'])
        if tag in ('script','style'):
            self.skip = True
        if 'topic-bibliography' in a.get('class','').split():
            self.main = False
        if tag == 'h1' or (tag in ('h2','h3') and a.get('data-anchor-id')):
            self.sections.append([a.get('data-anchor-id',''), []])

    def handle_endtag(self, tag):
        if tag == 'main':
            self.main = False
        if tag in ('script','style'):
            self.skip = False

    def handle_data(self, data):
        if self.main and not self.skip and self.sections and data.strip():
            self.sections[-1][1].append(data.strip())


def main():
    pages = {}
    for path in sorted((ROOT/'research').glob('*.html')):
        if not GUIDE.fullmatch(path.name):
            continue
        doc = Outline()
        doc.feed(path.read_text(encoding='utf8'))
        rows = []
        for anchor, parts in doc.sections:
            if not parts:
                continue
            if anchor and anchor not in doc.ids:
                raise ValueError((path.name,anchor))
            rows.append([anchor,parts])
        if rows:
            pages[path.name] = rows
    (ROOT/'assets/guide-sections.json').write_text(
        json.dumps(pages,ensure_ascii=False,separators=(',',':'))+'\n', encoding='utf8')
    print(len(pages),'guides,',sum(map(len,pages.values())),'sections')


if __name__ == '__main__':
    main()
