import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mergePapers} from '../../assets/citations.mjs';
test('public additions are validated; static records take precedence',()=>{
 const p={id:'paper-0123456789abcdef',doi:'10.1234/example',title:'Example',topics:['02','02.02']};
 const base={records:[{...p,authors:['A']}],topics:p.topics.map(id=>({id}))};
 const next={...p,id:'paper-1111111111111111',doi:'10.1234/next',title:'Another',html:'unexpected'};
 const merged=mergePapers(base,[null,p,{...next,doi:p.doi},{...next,title:'EXAMPLE!'},
   {...next,topics:['02','02.99']},{...next,title:'<img>'},next,next]);
 assert.equal(merged.records.length,2);
 assert.equal(merged.records[1],base.records[0]);
 assert.equal(merged.records[0].html,undefined);
 assert.equal(base.records.length,1);
 assert.equal(mergePapers(base,[]),base);
});
