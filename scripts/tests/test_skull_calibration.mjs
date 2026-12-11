import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {common} from '../../assets/tpbm-query.mjs';
import {collectProtocolReport} from '../../assets/tpbm-protocol.mjs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';

const read = file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const index = composeCourseIndex(read('assets/tpbm-parameters.json'), read('data/tpbm-course-arms.json'));

test('离体标定可用于活体动物组，另行指定的照射靶点仍要匹配', () => {
  const question = 'PMID 40060762 大鼠 离体颅骨内侧平均辐照度 20 mW/cm²';
  const report = collectProtocolReport(index, question);
  assert.equal(report.filters.subject, 'Animal');
  assert.equal(report.filters.target, undefined);
  assert.equal(report.filters.irradiancePlane, 'ex_vivo_skull');
  assert.deepEqual(new Set(report.exact.map(row => row.group)), new Set([
    'course:mtbi2025-660', 'course:mtbi2025-810',
    'course:mtbi2025-combined-660', 'course:mtbi2025-combined-810'
  ]));
  assert.equal(common(question + ' 前额叶').target, '前额叶');
  assert.equal(common('离体组织').subject, 'Ex_Vivo');
});

test('离体测温条件在离体组织查询中分开呈现', () => {
  const result = collectProtocolReport(index, 'PMID 40060762 离体组织 810 nm 离体颅骨内侧平均辐照度 20 mW/cm²');
  assert.equal(result.filters.subject, 'Ex_Vivo');
  assert.deepEqual(result.exact.map(row=>row.group), ['skull-thermal-810']);
});

test('同篇大鼠实验的离体读数不能用作脑内实测或头皮入射值', () => {
  for (const plane of ['实测脑内', '头皮表面']) {
    const report = collectProtocolReport(index, 'PMID 40060762 ' + plane + '平均辐照度 20 mW/cm²');
    assert.equal(report.exact.length, 0, plane);
  }
});

test('四波长的单次方案只返回对应的主动组', () => {
  for (const wavelength of [665, 730, 810, 980]) {
    const report = collectProtocolReport(index, 'PMID 22275301 ' + wavelength + ' nm 36 J/cm² 照射4分钟');
    assert.deepEqual(report.exact.map(r => r.group), ['course:wu2012-tbi-' + wavelength]);
  }
});
