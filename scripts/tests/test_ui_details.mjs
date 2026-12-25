import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {exposureSentence} from '../../assets/experiment-plan.mjs';
import {stripHtml} from '../../assets/catalog-search.mjs';
import {parseEvidenceQuestion,retrieveEvidence} from '../../assets/tpbm-evidence.mjs';
import {temperatureLabel} from '../../assets/parameter-labels.mjs';

test('Methods uses one tense for both estimates',()=>{
  const text=exposureSentence(true,250,120);
  assert.match(text,/will be 250 mW\/cm² .*will be 120 J\/cm²/);
  assert.doesNotMatch(text,/\bwas\b/);
  assert.equal(exposureSentence(false,250,120).match(/\bwas\b/g).length,2);
});
test('shortcut title keeps F3 and F4 as plain text',()=>{
  const title=stripHtml('<span style="font-variant:small-caps;">F3</span> / <span>F4</span>');
  assert.equal(title,'F3 / F4');
});
test('unknown phrases preserve boundaries and known filters',()=>{
  const parsed=parseEvidenceQuestion('1064 nm 未知自定义词');
  assert.equal(parsed.filters.wave,'1064');
  assert.deepEqual(parsed.unknown,['未知自定义词']);
  assert.deepEqual(parseEvidenceQuestion('1064 nm 未知词，另一组词').unknown,['未知词','另一组词']);
});
test('temperature labels preserve the sample and simulated values',()=>{
  for(const [group,label] of [['Thermo','实测温度'],['ExVivo','离体实测'],['Cell','细胞实测']]){
    assert.equal(temperatureLabel('Measured · '+group,'',false),label);
    assert.equal(temperatureLabel('Measured',group,false),label);
  }
  assert.equal(temperatureLabel('Simulated','Cell',false),'Simulated');
});

test('808 nm temperature evidence shows human-readable group names',()=>{
  const read=path=>JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8'));
  const result=retrieveEvidence(read('assets/tpbm-parameters.json'),read('data/tpbm-studies.json'),'808 nm 测温');
  assert.ok(result.groups.length);
  const clues=result.documentCandidates.flatMap(row=>row.matches.flatMap(m=>m.clues));
  assert.ok(clues.some(c=>c.field==='temperature'));
  assert.doesNotMatch(JSON.stringify(clues),/Measured · (Thermo|Cell|ExVivo)/);
});
