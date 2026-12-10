#!/usr/bin/env python3
"""Build member publication links without overwriting hand-edited entries."""
from pathlib import Path
import html,json,re
from literature_common import normalize_doi
ROOT=Path(__file__).resolve().parents[1]
def esc(s): return html.escape(str(s),quote=True)
def main():
 rows=json.loads((ROOT/'data/publications.json').read_text(encoding='utf-8'))['records']
 people={r['id']:r for r in json.loads((ROOT/'data/people.json').read_text(encoding='utf-8'))['members']}
 catalog={normalize_doi(r.get('doi')):r for r in json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'))['records'] if r.get('doi')}
 manual=json.loads((ROOT/'publications/manual-entries.json').read_text(encoding='utf-8'))
 seen=set();ids=set();parts=[]
 for row in sorted(rows,key=lambda r:(-r['year'],r['title'].casefold())):
  doi=normalize_doi(row['doi']);ident=row['id']
  if doi in seen or ident in ids:raise ValueError('Duplicate publication '+doi)
  seen.add(doi);ids.add(ident)
  if row['status'] not in ('published','preprint'):raise ValueError('Unknown publication status')
  if not row['members'] or any(m not in people for m in row['members']):raise ValueError('Unknown member')
  if doi not in catalog:raise ValueError('Missing catalog entry '+doi)
  for m in row['members']:
   if people[m]['name_en'] not in row['authors']:raise ValueError('Member absent from author list '+m)
  versions=row.get('versions',[])
  for v in versions:
   if not v['url'].startswith('https://'):raise ValueError('Nonpublic version link')
  label='已发表' if row['status']=='published' else '预印本'
  parts.append('::: {.publication-entry #'+ident+' data-status="'+row['status']+'" data-members="'+' '.join(row['members'])+'"}\n\n')
  parts.append('<p class="publication-meta"><span class="publication-badge">'+label+'</span> '+str(row['year'])+'</p>\n\n')
  if row.get('manual'):
   block=manual[ident]
   if doi not in block.lower():raise ValueError('Hand-edited DOI mismatch')
   parts.append(block.split('\n',1)[1].rsplit('\n:::',1)[0]+'\n\n')
  else:
   parts.append('### '+esc(row['title'])+'\n\n'+esc('; '.join(row['authors']))+'  \n*'+esc(row['journal'])+'*'+(', '+esc(row['citation']) if row['citation'] else '')+' ('+str(row['year'])+').\n\n')
   parts.append('[原文 · DOI: '+doi+'](https://doi.org/'+doi+')\n\n')
  record=catalog[doi]
  href='../library/'+record['curated_path'] if record.get('curated_path') else '../library/record.html?id='+record['id']
  links=['[文献与相关笔记]('+href+')']+['['+people[m]['name']+'](../people/'+m+'.qmd)' for m in row['members']]
  parts.append(' · '.join(links)+'\n\n')
  if versions:parts.append('其他版本：'+' · '.join('['+v['label']+']('+v['url']+')' for v in versions)+'\n\n')
  parts.append(':::\n\n')
 if set(manual)!={r['id'] for r in rows if r.get('manual')}:raise ValueError('Orphan manual entry')
 (ROOT/'publications/_entries.md').write_text(''.join(parts),encoding='utf-8')
 print(f'Publications: {len(rows)} unique works; manual entries preserved: {len(manual)}')
if __name__=='__main__':main()