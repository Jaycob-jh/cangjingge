import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = file => readFileSync(new URL('../../'+file, import.meta.url), 'utf8');
const page = read('research/tpbm-parameters.qmd');
const script = read('assets/tpbm-parameters.js');
const protocol = read('assets/tpbm-protocol.mjs');

assert.match(page, /id="protocol-check"/);
assert.match(page, /id="protocol-check-form"/);
assert.match(page, /id="protocol-check-results"/);
assert.match(page, /id="protocol-check-export"/);
assert.match(page, /<script type="module" async src="\.\.\/assets\/tpbm-parameters\.js\?v=[^"]+"/);
assert.match(script, /function protocolCheck\(query\)/);
assert.match(protocol, /export function protocolReportMarkdown\(report\)/);
assert.match(script, /downloadProtocolReport\(report\)/);
assert.match(script, /无法解析/);
assert.match(script, /未解析条件/);
assert.match(script, /本组尚无记录/);
assert.match(protocol, /rowMatches\(paper,checked,one\)/);
assert.match(protocol, /sourceURL\(sourceItem,paper\)/);
assert.match(protocol, /sourceLabel:sourceItem\?\.where\|\|'原文出处'/);
assert.match(protocol, /courseValue\(e\)/);
assert.match(protocol, /represented=checks\.filter/);
assert.match(script, /文献记载/);
assert.match(protocol, /state:match\?'match':pending\?'pending':same\?'different':'missing'/);
assert.match(script, /同一实验组逐项核对/);
console.log(JSON.stringify({panel:true,groupScoped:true,states:['match','different','missing','pending'],sourceLinks:true}));
