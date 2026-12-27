"""Run from project root. --checkpoint must be outside the site.
Example: python scripts/enrich_abstracts_europepmc.py --checkpoint ../epmc.json --limit 50
Only English CC BY 4.0 / CC0 abstracts with explicit license URLs are published.
A non-PMC article with unclear rights stays available via the on-demand button.
"""
import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import time
from urllib.parse import urlencode
from urllib.request import urlopen

class Plain(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
    def handle_data(self, data):
        self.parts.append(data)
    def handle_starttag(self, tag, attrs):
        if tag in ('p','h2','h3','h4','br'):
            self.parts.append('\n\n')
    def handle_endtag(self, tag):
        if tag in ('h2','h3','h4'):
            self.parts.append('\n')

def load(p):
    return json.loads(p.read_text('utf8')) if p.exists() else {}

def save(p, x):
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp=p.with_suffix('.tmp')
    tmp.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    tmp.replace(p)

def doi(v):
    return re.sub(r'^(doi:\s*|https?://(?:dx\.)?doi\.org/)', '', str(v or '').strip().lower())

def candidate(record, row):
    if row.get('language') not in ('eng','en') or not row.get('abstractText'):
        return
    if not doi(record.get('doi')) or doi(record['doi'])!=doi(row.get('doi')):
        return
    if record.get('pmid') and str(record['pmid'])!=str(row.get('pmid')):
        return
    license_url=row.get('license','').replace('http://','https://')
    if not re.fullmatch(r'https://creativecommons\.org/(licenses/by/4\.0|publicdomain/zero/1\.0)/?',license_url):
        return
    plain=Plain()
    plain.feed(row['abstractText'])
    text=''.join(plain.parts).strip()
    if not text or not record.get('authors'):
        return
    return dict(doi=doi(record['doi']),pmcid=row.get('pmcid',''),license=license_url,authors=record['authors'],text=text)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--checkpoint',type=Path,required=True)
    parser.add_argument('--limit',type=int,default=0)
    args=parser.parse_args()
    if args.checkpoint.resolve().is_relative_to(Path.cwd().resolve()):
        parser.error('Save the checkpoint outside the repository')
    root=Path('assets/catalog-abstracts')
    done=load(args.checkpoint)
    idx=load(root/'index.json')
    calls=added=0
    for r in load(Path('data/catalog.json'))['records']:
        rid=r['id']
        token=rid+'|'+doi(r.get('doi'))+'|'+str(r.get('pmid',''))
        if (r.get('reading_status') not in ('已编目','仅收录') or rid in idx or r.get('abstract')
            or not doi(r.get('doi')) or not re.fullmatch('paper-[0-9a-f]+',rid)
            or done.get(token)=='no eligible abstract'):
            continue
        if args.limit and calls>=args.limit:
            break
        query='DOI:"'+doi(r['doi'])+'"'
        if r.get('pmid'):
            query='SRC:MED AND EXT_ID:'+str(r['pmid'])
        url='https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+urlencode(dict(query=query,format='json',resultType='core'))
        time.sleep(.36)
        calls+=1
        with urlopen(url,timeout=25) as response:
            rows=json.load(response)['resultList']['result']
        ok=[v for row in rows if (v:=candidate(r,row))]
        if len(ok)==1:
            digit=rid[6]
            path=root/(digit+'.json')
            shard=load(path)
            if rid in shard and shard[rid]!=ok[0]:
                raise ValueError('Existing shard mismatch: '+rid)
            shard[rid]=ok[0]
            save(path,shard)
            idx[rid]=digit
            save(root/'index.json',idx)
            added+=1
            done[token]='added'
        else:
            done[token]='no eligible abstract'
        save(args.checkpoint,done)
    print('Requests:',calls,'Added:',added)
if __name__=='__main__':
    main()
