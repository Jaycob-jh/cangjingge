import html
import re
import unittest
from pathlib import Path
import xml.etree.ElementTree as ET

class RenderedContent(unittest.TestCase):
    def test_no_private_use_characters(self):
        bad = []
        for file in Path('docs').rglob('*'):
            if file.suffix.lower() not in {'.json', '.html'}:
                continue
            raw = file.read_text(encoding='utf-8')
            if re.search(r'[\ue000-\uf8ff]|\\u(?:e[0-9a-f]{3}|f[0-8][0-9a-f]{2})', raw, re.I) or ('&#' in raw and re.search(r'[\ue000-\uf8ff]', html.unescape(raw))):
                bad.append(str(file))
        self.assertFalse(bad, bad[:10])
    def test_history_and_feed(self):
        self.assertIn('He–Ne', Path('docs/research/history-tpbm-cell.html').read_text(encoding='utf-8'))
        self.assertGreaterEqual(len(ET.parse('docs/rss.xml').findall('.//item')),434)
