import {test} from 'node:test';
import assert from 'node:assert/strict';
test('metadata requires unique agreeing identifiers and title, public ID queries only',async()=>{
 const {topicLookup,evidenceTopics}=await import('../evidence-topics.mjs');
 const p={doi:'10.1000/test',pmid:'12345',title:'Sleep in a cohort',notes:'private'};
 const exact={doi:p.doi.toUpperCase(),pmid:'12345',title:p.title+'.',
   abstractText:'We recorded EEG during sleep deprivation.',
   keywordList:{keyword:['Transcranial magnetic stimulation']},
   meshHeadingList:{meshHeading:[{majorTopic_YN:'Y',descriptorName:'Memory consolidation'}]}};
 const query=async rows=>topicLookup([p],async url=>{
   assert.equal(new URL(url).searchParams.get('query'),'DOI:"10.1000/test"');
   return Response.json({resultList:{result:rows}});
 });
 const hit=(await query([exact])).get(p);
 assert.deepEqual(evidenceTopics(p,hit),['02','02.02','03','03.01','04','04.01','07','07.03']);
 for(const mismatch of [{pmid:'444'},{doi:'10.1000/other'},{title:'Other'},{isRetracted:'Y'}])
   assert.equal((await query([{...exact,...mismatch}])).size,0);
 assert.equal((await query([exact,exact])).size,0);
 assert.equal((await topicLookup([p],async()=>{throw Error('offline')})).size,0);
});
