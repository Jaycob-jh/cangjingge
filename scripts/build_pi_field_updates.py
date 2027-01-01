#!/usr/bin/env python3
"""Generate the Quarto include for the PI updates archive."""
from datetime import date
import hashlib
from html import escape
import json
from pathlib import Path
from urllib.parse import urlparse
from itertools import groupby

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/pi-field-updates.json"
OUTPUT = ROOT / "notes/_pi-field-updates.md"

def related_links():
    def load(name):
        return json.loads((ROOT / "data" / (name + ".json")).read_text(encoding="utf8"))
    links = {}
    def add(key, href, label, en):
        if key:
            links.setdefault(key.lower(), {})[href] = (label, en)
    for row in load("catalog")["records"]:
        href = "../library/record.html?id=" + row["id"]
        add(row.get("doi"), href, "文献记录", "Library record")
        if row.get("pmid"):
            add("pmid:" + str(row["pmid"]), href, "文献记录", "Library record")
    for row in load("daily-recommendations"):
        day, identity = row["date"], row["identity"]
        href = f"daily.html#{day}-{hashlib.sha256(identity.encode()).hexdigest()[:16]}"
        for key in (identity.removeprefix("doi:"), row["url"]):
            add(key, href, f"每日解读 · {day}", f"Daily reading · {day}")
    return links

def generate(data):
    links = related_links()
    topics = {row["id"]: row["label"] for row in data["categories"]}
    if len(topics) != len(data["categories"]):
        raise ValueError("Duplicate topic ID")
    esc = escape
    filters = ['<button type="button" aria-pressed="true" data-topic="">全部方向</button>']
    for key, label in topics.items():
        filters.append(f'<button type="button" aria-pressed="false" data-topic="{esc(key)}">{esc(label)}</button>')
    out = ['```{=html}', '<div class="field-filters" hidden>',
           '<div class="field-chips" role="group" aria-label="研究方向">', *filters, '</div>',
           '<div class="field-controls"><label>检索 <input id="field-query" type="search" placeholder="中英文题名、PI、DOI"></label>',
           '<label>动态日期 <select id="field-date"></select></label>',
           '<label>动态类型 <select id="field-kind"></select></label>',
           '<button id="field-reset" type="button">清空筛选</button></div>',
           '<p id="field-status" role="status"></p></div>',
           '<div id="field-results">']
    seen = set()
    for day, entries in groupby(sorted(data["entries"], key=lambda r:r["date"], reverse=True), lambda r:r["date"]):
        if date.fromisoformat(day).isoformat() != day:
            raise ValueError("Noncanonical date")
        out.append(f'<section data-field-day="{esc(day)}"><h2><time datetime="{esc(day)}">{esc(day)}</time></h2>')
        for row in entries:
            key = row["id"].strip().casefold()
            if not key or key in seen:
                raise ValueError(f"Missing or duplicate entry ID: {key}")
            seen.add(key)
            tags = row["topics"]
            if not tags or len(tags) != len(set(tags)) or any(t not in topics for t in tags):
                raise ValueError(f"Invalid categories: {key}")
            parsed = urlparse(row["url"])
            if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
                raise ValueError(f"Invalid source URL: {key}")
            if not all(row[f].strip() for f in ("title", "titleOriginal", "kind", "summary")):
                raise ValueError(f"Missing public metadata: {key}")
            rid = hashlib.sha256(key.encode()).hexdigest()[:16]
            topic_labels = " · ".join(topics[t] for t in tags)
            pi = "、".join(row["pis"])
            indicator = f'<p class="field-person">关联 PI：{esc(pi)}</p>' if pi else ""
            related = links.get(key, {}) | links.get(row["url"].lower(), {})
            more = " ".join(f'<a class="no-external" href="{esc(url)}" data-en="{esc(en)}">{esc(label)}</a>'
                            for url, (label, en) in related.items())
            out.extend([f'<article class="field-card" id="field-{rid}" data-topics="{esc(" ".join(tags))}" data-kind="{esc(row["kind"])}" data-identity="{esc(key)}">',
                        f'<p class="field-meta">{esc(row["kind"])} · {esc(topic_labels)}</p>',
                        f'<h3>{esc(row["title"])}</h3>',
                        f'<p class="field-original">{esc(row["titleOriginal"])}</p>',
                        indicator, f'<p class="field-summary" lang="zh">{esc(row["summary"])}</p>',
                        f'<div class="field-links"><a data-en="Source" href="{esc(row["url"])}" target="_blank" rel="noopener noreferrer">查看原始来源</a> {more}</div>', '</article>'])
        out.append('</section>')
    return "\n".join([*out, '</div>', '```', ''])

def main():
    OUTPUT.write_text(generate(json.loads(SOURCE.read_text(encoding="utf-8"))), encoding="utf-8")

if __name__ == "__main__":
    main()
