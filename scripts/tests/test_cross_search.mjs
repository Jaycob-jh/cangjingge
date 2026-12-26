import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildSearchIndex,parseQuery,matchesQuery} from '../../assets/catalog-search.mjs';
import {destination} from '../../assets/home-search.mjs';
import {publicArticles,findArticles} from '../../assets/wechat.mjs';
import {readingQuery,normalize} from '../../assets/reading-query.mjs';

const catalog=JSON.parse(readFileSync(new URL('../../assets/catalog.json',import.meta.url)));
const index=buildSearchIndex(catalog.records);
function ids(query){
  const parsed=parseQuery(query);
  return [...index.values()].filter(row=>matchesQuery(row,parsed)).map(row=>row.id);
}

test('topic queries use the same papers across languages',()=>{
  for(const [zh,en] of [['经颅光刺激睡眠','tPBM sleep'],['经颅磁刺激 抑郁','TMS depression'],
                       ['脑电 睡眠','EEG sleep'],['工作记忆','working memory'],['40赫兹','40 Hz']]){
    assert.ok(ids(zh).length,zh);
    assert.deepEqual(ids(zh),ids(en));
  }
  assert.ok(ids('光刺激 睡眠').length);
  assert.equal(ids('光刺激 睡眠 不存在的名词').length,0);
  assert.equal(destination('经颅光刺激睡眠'),'library');
  assert.equal(destination('光刺激改善睡眠吗？'),'ask');
  assert.equal(destination('1064 nm'),'params');
});

test('combined topic labels cannot turn a tACS study into a tDCS study',()=>{
  const item=buildSearchIndex([{id:'test',title:'40-Hz tACS during sleep',topics:['02.03']}]).get('test');
  assert.ok(matchesQuery(item,'tES 睡眠'));
  assert.ok(matchesQuery(item,'40Hz tACS'));
  assert.ok(!matchesQuery(item,'tDCS'));
  assert.ok(!matchesQuery(item,'4Hz'));
  assert.ok(!readingQuery('tes')(normalize('tests in healthy volunteers')));
});

test('public directory keeps only safe article links and searchable metadata',()=>{
  const url='https://mp.weixin.qq.com/s/test_1';
  const row={title:'810 nm stimulation',topic:'经颅光刺激',url};
  const long='https://mp.weixin.qq.com/s?__biz=xyz&mid=1&idx=1&sn=abc';
  const rows=publicArticles([{...row,body:'private'},{...row,url:url+'?from=share'},
    {...row,url:'https://mp.weixin.qq.com.example/s/test'},null,{...row,url:'bad'},
    {...row,url:long+'&chksm=1'},{...row,url:long+'#anchor'},
    {title:'Brain rhythms',topic:'光刺激与光遗传',url:url+'b'}]);
  assert.deepEqual(rows[0],row);
  assert.equal(rows.length,3);
  assert.equal(findArticles(rows,'光刺激','').length,3);
  assert.equal(findArticles(rows,'tPBM 810纳米','').length,2);
  assert.equal(findArticles(rows,'810 nm','光刺激与光遗传').length,0);
  assert.equal(findArticles(rows,'optogenetics','').length,1);
});
