import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {composeCourseIndex} from '../../assets/tpbm-course.mjs';
import {collectProtocolReport,protocolReportMarkdown} from '../../assets/tpbm-protocol.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url),'utf8'));
const index=composeCourseIndex(read('assets/tpbm-parameters.json'),read('data/tpbm-course-arms.json'));

// Real records: one frequency arm is exact, the sibling arms differ only in
// frequency. This catches accidental cross-arm parameter assembly.
const exactQuery='动物 808 nm 30 Hz 每周3次 持续12周 2 J/cm2';
const exactReport=collectProtocolReport(index,exactQuery);
assert.deepEqual(exactReport.unparsed,[],'the protocol query is fully parsed');
assert.equal(exactReport.exact.length,1,'one same-arm exact match is returned');
const exact=exactReport.exact[0];
assert.equal(exact.paper.id,'40551353');
assert.equal(exact.group,'course:dl2025-30hz');
assert(exact.checks.every(check=>check.state==='match'),'all requested values match the 30-Hz arm');
const sibling=exactReport.near.find(row=>row.paper.id==='40551353'&&row.group==='course:dl2025-40hz');
assert(sibling,'the 40-Hz sibling remains a near hit, not an exact cross-arm match');
assert.equal(sibling.checks.find(check=>check.key==='frequency').state,'different');

// DOI/PMID conditions are hard limits, not soft ranking hints.
const paperOnly=collectProtocolReport(index,'PMID 40551353 808 nm');
assert(paperOnly.rows.length>0,'the PMID query returns the cited paper');
assert(paperOnly.rows.every(row=>row.paper.id==='40551353'),'no other paper leaks into a PMID-constrained report');

const ungrouped=collectProtocolReport(index,'健康成人 右前额 1064 nm 8分钟');
assert(ungrouped.exact.every(row=>!row.ungrouped),'an ungrouped bibliographic record is not a full protocol match');
assert(ungrouped.exact.some(row=>row.paper.id==='36317341'&&row.group==='course:shahdadian2022-active-visit'),'the newly verified same-arm protocol remains an exact match');
assert(ungrouped.rows.some(row=>row.ungrouped&&row.matched===ungrouped.keys.length),'the ungrouped candidate remains visible as a near hit');

// A real pending record must stay pending and retain its field-level source.
const pendingReport=collectProtocolReport(index,'健康成人 右前额 1064 nm 8分钟');
const pending=pendingReport.pending.find(row=>row.paper.id==='41584102');
assert(pending,'the pending full-text record is included');
assert.equal(pending.checks.find(check=>check.key==='wave').state,'pending');
assert.match(pending.checks.find(check=>check.key==='wave').source,/https?:\/\//);

// Unsupported wording is surfaced instead of being silently ignored.
const unsupported=collectProtocolReport(index,'健康成人 右额 810 nm 睡前30分钟 每周3次');
assert(unsupported.unparsed.includes('睡前30分钟'),'unparsed condition is reported');
assert.equal(unsupported.exact.length,0);
assert(!Object.hasOwn(unsupported.filters,'duration'));
assert.match(protocolReportMarkdown(unsupported),/未解析条件：.*睡前/);
assert.match(protocolReportMarkdown(unsupported),/查询输入：健康成人 右额 810 nm 睡前30分钟 每周3次/);
assert.match(protocolReportMarkdown(exactReport),/实验组：30Hz、20%占空比组/);
assert.match(protocolReportMarkdown(exactReport),/原文/);
assert.match(protocolReportMarkdown(exactReport),/缺项：/);
assert.match(protocolReportMarkdown(exactReport),/\[方法｜Experimental Design；图1C、补充表S1\]/);

// A surface value and an estimated brain value from different records cannot
// be merged into an exact match.
const scopeConflict=collectProtocolReport(index,'PMID 42888961 估算脑内剂量 23.75 J/cm²');
assert.equal(scopeConflict.exact.length,0,'scope and numeric value are bound to the same source row');
const kazmiConflict=scopeConflict.rows.find(row=>row.paper.id==='42888961'&&row.group==='course:kazmi-2026-migraine-light');
assert(kazmiConflict&&kazmiConflict.checks.filter(check=>check.key!=='paper').every(check=>check.state==='different'),'Kazmi surface dose is not misreported as estimated brain dose');
assert(kazmiConflict.checks.filter(check=>check.key!=='paper').every(check=>/PMC13675831/.test(check.source)),'scope-conflict links retain the matching article source');
console.log(JSON.stringify({
  exact:{count:exactReport.exact.length,group:exact.group},
  sibling:{group:sibling.group,frequency:sibling.checks.find(check=>check.key==='frequency').state},
  pending:{paper:pending.paper.id,source:pending.checks.find(check=>check.key==='wave').source},
  hardLimit:{papers:[...new Set(paperOnly.rows.map(row=>row.paper.id))]},
  ungrouped:{exact:ungrouped.exact.length},
  scopeConflict:{exact:scopeConflict.exact.length},
  unsupported:unsupported.unparsed,
  export:'markdown',
}));
