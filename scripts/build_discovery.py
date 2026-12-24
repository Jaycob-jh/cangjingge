"""Public, static discovery resources. Use the archive's original permalinks."""
from pathlib import Path
import json
import html
import re
from xml.etree import ElementTree as ET
from datetime import date

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://jaycob-jh.github.io/cangjingge/'


def build():
    archive = (ROOT/'notes/_daily-recommendations.md').read_text('utf8')
    rows = json.loads((ROOT/'data/daily-recommendations.json').read_text('utf8'))
    rss = ET.Element('rss', version='2.0')
    channel = ET.SubElement(rss, 'channel')
    ET.SubElement(channel, 'title').text = '藏经阁 · 每日推荐'
    ET.SubElement(channel, 'link').text = BASE+'notes/daily.html'
    ET.SubElement(channel, 'description').text = '神经调控文献日报与按问题读，按北京时间归档。'
    ET.SubElement(channel, 'language').text = 'zh-CN'
    entries = []
    for card in re.findall(r'<article class="recommendation-card .*?</article>', archive, re.S):
        anchor = re.search(r'<details id="([^"]+)"', card)[1]
        day = date.fromisoformat(anchor[:10]).isoformat()
        title = html.unescape(re.search(r'<summary><span[^>]*>(.*?)</span>', card)[1])
        original = re.search(r'class="recommendation-original-title"[^>]*>([^<]+)', card)
        en = html.unescape(original[1]) if original else title
        keys = html.unescape(re.search(r'data-search="([^"]*)"', card)[1])
        href = 'notes/daily.html?date='+day+'#'+anchor
        entries.append([title, en, href, keys])
        item = ET.SubElement(channel,'item')
        ET.SubElement(item,'title').text = title
        ET.SubElement(item,'link').text = BASE+href
        ET.SubElement(item,'guid',isPermaLink='true').text = BASE+href
        # The archive provides a calendar date, not an exact timestamp.
        excerpts = re.findall(r'<div translate="no">(.*?)</div>',card,re.S)
        ET.SubElement(item,'description').text = day+' · '+html.escape(en)+'<br/>'+'<br/>'.join(excerpts)
    if len(entries)!=len(rows) or len({r[2] for r in entries})!=len(rows):
        raise ValueError('Daily archive / RSS identity mismatch')
    topics = []
    for page in sorted((ROOT/'research').glob('*.qmd')):
        title = re.search(r'(?m)^title: *(.+)$',page.read_text('utf8'))
        if title:
            topics.append([title[1].strip('"\' '), 'research/'+page.stem+'.html'])
    (ROOT/'assets/discovery.json').write_text(json.dumps(dict(entries=entries,topics=topics),ensure_ascii=False),encoding='utf8')
    ET.ElementTree(rss).write(ROOT/'rss.xml',encoding='utf-8',xml_declaration=True)
    print('RSS:',len(entries),'Research pages:',len(topics))


if __name__ == '__main__':
    build()
