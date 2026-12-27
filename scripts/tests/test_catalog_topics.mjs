import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fillTopics,inferTopics,subjectNames} from '../../assets/catalog-topics.mjs';
import {publicArticles,findArticles} from '../../assets/wechat.mjs';

const load=dir=>JSON.parse(readFileSync(new URL('../../'+dir+'/catalog.json',import.meta.url)));
test('all public records retain identities and editorial tags; repeat builds are stable',()=>{
  const source=load('data'), output=load('assets');
  assert.equal(output.records.length,source.records.length);
  for(const {id,name} of source.topics)if(id!=='cuilab')assert.equal(subjectNames[id][0],name);
  const baseline=new Set(readFileSync(new URL('../topic-baseline.txt',import.meta.url),'utf8').trim().split(/\r?\n/));
  source.records.forEach((row,i)=>{
    const next=output.records[i];
    const {keywords,mesh,...clean}=row;
    assert.deepEqual(next,{...clean,topics:next.topics});
    if(baseline.has(row.id))assert.deepEqual(next.topics,fillTopics(row));
    for(const k of row.topics)assert.ok(next.topics.includes(k));
    if(row.topics.some(k=>k.includes('.')))assert.deepEqual(row.topics,next.topics);
    for(const id of next.topics.filter(k=>!row.topics.includes(k))){
      assert.ok(subjectNames[id]);
      if(id.includes('.'))assert.ok(next.topics.includes(id.split('.')[0]));
    }
  });
});
test('titles distinguish stimulation modalities and require specific evidence',()=>{
  assert.ok(inferTopics('Transcranial photobiomodulation during sleep').includes('02.04'));
  assert.ok(inferTopics('810 nm经颅近红外刺激双侧角回').includes('02.04'));
  for(const title of ['Optogenetic stimulation','Photobiomodulation of neurons in vitro','Visual stimulation at 40 Hz','Stimulation of peripheral nerves','Photobiomodulation for breast cancer'])
    assert.ok(!inferTopics(title).includes('02.04'));
  assert.deepEqual(inferTopics('Channel attention in a CNN for MI-BCI classification'),['06','06.03']);
  assert.deepEqual(inferTopics('Wireless sensor networks'),[]);
  assert.deepEqual(fillTopics({topics:['07'],title:'rTMS during sleep'}),['07','07.03']);
  assert.deepEqual(fillTopics({topics:['01','01.03'],title:'rTMS during sleep'}),['01','01.03']);
});
test('filter new public articles across disciplines without extra metadata',()=>{
  const row={title:'精准TMS与脑电跨频耦合',topic:'经颅磁刺激',url:'https://mp.weixin.qq.com/s/article'};
  const rows=publicArticles([{...row,body:'ignore'},row]);
  assert.deepEqual(rows,[row]);
  assert.deepEqual(findArticles(rows,'TMS','','03','03.03'),rows);
  assert.deepEqual(findArticles(rows,'','经颅磁刺激','02','02.02'),rows);
  assert.deepEqual(findArticles(rows,'','','02','02.04'),[]);
});

test('optical measurements, stimulation and peripheral light applications stay separate',()=>{
  for(const title of ['Transcranial near-infrared spectroscopy in the adult brain',
    'Monte Carlo study of light propagation in a head model','近红外光谱评估脑血氧']){
    const codes=inferTopics(title);
    assert.ok(codes.includes('06.06'),title);
    assert.ok(!codes.includes('02.04'),title);
  }
  assert.ok(!inferTopics('Optical properties of human skin').includes('06.06'));
  assert.ok(inferTopics('Transcranial near-infrared stimulation of the brain').includes('02.04'));
  const topics=id=>load('assets').records.find(row=>row.id===id).topics;
  const recording=topics('paper-8b9971c382cdb066');
  assert.ok(recording.includes('06.06')&&!recording.includes('02.04'));
  const healthy=topics('paper-c90fb10938962543');
  assert.ok(healthy.includes('03.01')&&healthy.includes('02.04')&&!healthy.includes('05.04'));
  const resonance=topics('paper-ee99b7dfac504707');
  assert.ok(resonance.includes('07.06')&&resonance.includes('02.06'));
});
