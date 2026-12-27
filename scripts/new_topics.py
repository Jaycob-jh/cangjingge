"""Classify new titles during the normal catalogue build.

topic-baseline.txt pins previously reviewed or automatically labelled titles
whose source does not contain a child code. Existing curated children bypass
the classifier independently. Supply keywords and mesh as lists of terms.
Set TOPIC_OFFLINE=1 for local-only builds. Only derived codes are cached.
"""
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent


def baseline():
    return set((HERE / 'topic-baseline.txt').read_text('utf8').splitlines())


def enrich(rows, original, valid):
    batch, selected = [], []
    frozen = baseline()
    for row in rows:
        key = row['id']
        old = original.get(key, [])
        if key in frozen or any('.' in t for t in old):
            continue
        data = {k: row[k] for k in ('title', 'doi', 'pmid', 'abstract', 'keywords',
                                      'abstractTags', 'mesh', 'studyGroups') if row.get(k)}
        batch.append(dict(data, topics=old, titleCodes=row.get('topics', [])))
        selected.append(row)
    if not batch:
        return
    proc = subprocess.run(['node', str(HERE / 'topic-batch.mjs')],
                          input=json.dumps(batch, ensure_ascii=False),
                          encoding='utf8', stdout=subprocess.PIPE, check=True)
    for row, codes in zip(selected, json.loads(proc.stdout), strict=True):
        if set(codes) - valid or not set(original.get(row['id'], [])) <= set(codes):
            raise ValueError('Invalid topics for ' + row['id'])
        row['topics'] = codes
