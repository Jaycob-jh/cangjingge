import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {homeSections} from '../../assets/home-search.mjs';

const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const feed=JSON.parse(read('assets/home-feed.json'));

test('homepage includes current reading links before JavaScript',()=>{
  const html=read('docs/index.html');
  for(const [id,value] of Object.entries(homeSections(feed))){
    assert(html.includes(value),id);
  }
});
test('a paper title cannot introduce markup or change a highlight link',()=>{
  const pick={...feed.picks[0],source:'https://example.org/?s=1&n=2',title:'<img src=x> "example"',finding:'<script>alert(1)</script>'};
  const render=props=>homeSections({...feed,picks:[{...pick,...props}]})['latest-picks'];
  const html=render({});
  assert(!html.includes('<img'));
  assert(!html.includes('<script'));
  assert(html.includes('&lt;img src=x&gt;'));
  assert(html.includes('?s=1&amp;n=2'));
  assert.throws(()=>render({href:'https://example.com/'}));
  assert.throws(()=>render({source:'javascript:void(0)'}));
});
