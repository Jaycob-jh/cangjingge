import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bibtex, textCitation, recordStage} from '../../assets/citations.mjs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {retrieveEvidence} from '../../assets/tpbm-evidence.mjs';

const read = path => readFileSync(new URL('../../'+path, import.meta.url), 'utf8');
const record = {id:'paper-demo', title:'A & B: fMRI', authors:['Li A','Ma B'],
  journal:'Research',year:2020,volume:'3',pages:'5–7',doi:'10.1234/test',type:'journalArticle'};
assert.match(bibtex(record), /^@article\{paper-demo,/);
assert.ok(bibtex(record).includes('title = {{A \\& B: fMRI}}'));
assert.ok(bibtex(record).includes('Li A and Ma B'));
assert.ok(textCitation(record).includes('3: 5–7'));
assert.equal(textCitation(record).endsWith('https://doi.org/10.1234/test'),true);
assert.ok(!textCitation({title:'Only title'}).includes('undefined'));

assert.equal(recordStage({reading_status:'已编目'}, [{kind:'study'}]), '全文已读');
assert.equal(recordStage({reading_status:'已编目'}, [{kind:'note'}]), '已编目');
assert.equal(recordStage({reading_status:'方法参考'}), '已编目');
assert.equal(recordStage({reading_status:'方法参考'},[{kind:'study'}]), '全文已读');
assert.equal(recordStage({reading_status:'精读已整理'}, [{kind:'study'}]), '精读已整理');
assert.equal(recordStage({reading_status:'已编目'}, [{kind:'parameters'}]), '已编目');

const groups = composeCourseIndex(JSON.parse(read('assets/tpbm-parameters.json')),
  JSON.parse(read('data/tpbm-course-arms.json')));
const studies = JSON.parse(read('data/tpbm-studies.json'));
const examples = [...read('research/ask.qmd').matchAll(/data-question="([^"]+)"/g)];
assert.ok(examples.length >= 3);
for (const [,question] of examples) {
  const result = retrieveEvidence(groups, studies, question);
  assert.ok(result.groups.length > 0, question+' should return verified parameter records');
}
console.log('Citation exports and '+examples.length+' evidence examples passed.');

