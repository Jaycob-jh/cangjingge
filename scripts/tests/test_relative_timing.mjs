import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {common, queryWarnings} from '../../assets/tpbm-query.mjs';
import {parseEvidenceQuestion, retrieveEvidence} from '../../assets/tpbm-evidence.mjs';
import {collectProtocolReport} from '../../assets/tpbm-protocol.mjs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';

const json = file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const index = composeCourseIndex(json('assets/tpbm-parameters.json'), json('assets/tpbm-course-arms.json'));

test('测量时点、随访和脉宽不填进照射时长或疗程', () => {
  const examples = [
    ['睡前半小时，850 nm，照射5分钟', {wave:'850',duration:'5'}, '睡前半小时'],
    ['睡前半小时到一小时，照射十分钟', {duration:'10'}, '睡前半小时到一小时'],
    ['睡前照射三十分钟', {duration:'30'}, '睡前'],
    ['照射五分钟，停光后30分钟测脑电', {duration:'5'}, '停光后30分钟'],
    ['照光前记录8分钟基线脑电', {}, '照光前记录8分钟基线'],
    ['刺激后30分钟测脑电', {}, '刺激后30分钟'],
    ['伤后34周开始，每周5次，持续6周', {perWeek:'5',courseWeeks:'6'}, '伤后34周开始'],
    ['每周3次，持续4周，2周后随访', {perWeek:'3',courseWeeks:'4'}, '2周后随访'],
    ['动物810 nm，脉宽88毫秒，照射5秒', {subject:'Animal',wave:'810',duration:'0.0833333333333'}, '脉宽88毫秒'],
    ['8周龄小鼠，每周5次，持续6周', {subject:'Animal',perWeek:'5',courseWeeks:'6'}, '8周龄'],
    ['照射后等待十分钟，再记录脑电，照光5分钟', {duration:'5'}, '照射后等待十分钟'],
    ['刺激前10分钟采集基线，照射5分钟', {duration:'5'}, '刺激前10分钟'],
    ['休息10分钟后开始照射5分钟', {duration:'5'}, '休息10分钟'],
    ['连续光5分钟，洗脱期7天', {mode:'CW',duration:'5'}, '洗脱期7天'],
  ];
  for (const [question, expected, phrase] of examples) {
    assert.deepEqual(common(question), expected, question);
    const parsed = parseEvidenceQuestion(question);
    assert.deepEqual(parsed.filters, expected, question);
    assert.equal(parsed.ambiguous, false, question);
    assert.ok(parsed.unknown.includes(phrase), question);
    assert.ok(queryWarnings(question).some(line => line.includes(phrase)), question);
    const report = collectProtocolReport(index, question);
    assert.deepEqual(report.filters, expected, question);
    assert.ok(report.unparsed.includes(phrase), question);
    assert.equal(report.exact.length, 0, question);
  }
});

test('真实实验组覆盖参数时仍须单独核对测量条件', () => {
  const input = 'PMID 42258987 850 nm';
  const base = collectProtocolReport(index, input);
  assert.ok(base.exact.length > 0);
  for (const suffix of ['睡前30分钟','fMRI','ｆＭＲＩ','脑电']) {
    const report = collectProtocolReport(index, input + ' ' + suffix);
    assert.equal(report.exact.length, 0);
    assert.ok(report.unparsed.includes(suffix.normalize('NFKC')));
    assert.ok(report.rows.every(row => row.paper.id === '42258987'));
  }
  const result = retrieveEvidence(index, json('assets/tpbm-studies.json'), input + ' 睡前30分钟');
  assert.equal(result.recognized, false);
  assert.equal(result.canCarryFilters, true);
  const ambiguous = retrieveEvidence(index, json('assets/tpbm-studies.json'), '850 nm，不要脉冲光，睡前30分钟');
  assert.equal(ambiguous.canCarryFilters, false);
  assert.deepEqual(result.groups, []);
});

test('小时范围及跨单位的两个端点换算为分钟', () => {
  for (const [query, interval] of [
    ['照射0.5至1小时','30–60'], ['照射一至两小时','60–120'],
    ['照射半小时到一小时','30–60'], ['照射45秒至1分钟','0.75–1'],
    ['照射0.5 hours至45 min','30–45'], ['照射1分钟30秒','1.5'],
  ]) {
    assert.equal(common(query).duration, interval, query);
    const parsed = parseEvidenceQuestion(query);
    assert.equal(parsed.filters.duration, interval);
    assert.equal(parsed.ambiguous, false);
  }
});

test('老龄小鼠论文：六个十天疗程组共享已核的程序时长', () => {
  const query = 'PMID 41258554 1050 nm，运行时间17分钟';
  const report = collectProtocolReport(index, query);
  const arms = report.exact.filter(row=>row.group.startsWith('course:sleep2025-csd-'));
  assert.equal(arms.length, 6);
  for(const arm of arms) {
    const duration = arm.checks.find(item=>item.key==='duration');
    assert.equal(duration.source, 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12630529/#Sec9');
  }
  for(const suffix of ['实际完成10次', '累计点亮17分钟']) {
    const other=collectProtocolReport(index, 'PMID 41258554 '+suffix);
    assert.equal(other.exact.filter(row=>row.group.startsWith('course:sleep2025-csd-')).length, 0);
  }
});

test('已核实属于其他方法的研究留在原始表，三个入口均不用于经颅参数比较', () => {
  const raw=json('assets/tpbm-parameters.json');
  for(const review of json('data/tpbm-parameter-exclusions.json')) {
    assert(raw.papers.find(p=>p.id===review.pmid)?.doi);
    assert(!index.papers.some(p=>p.id===review.pmid));
    const q='PMID '+review.pmid;
    const answer=retrieveEvidence(index,json('assets/tpbm-studies.json'),q);
    const protocol=collectProtocolReport(index,q);
    assert.equal(answer.outsideScope.pmid,review.pmid);
    assert.equal(protocol.outsideScope.reason,review.reason);
    assert.equal(protocol.rows.length,0);
  }
});
