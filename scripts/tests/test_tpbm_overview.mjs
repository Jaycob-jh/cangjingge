import assert from 'node:assert/strict';
import {overviewPoints} from '../../assets/tpbm-overview.mjs';
const item=(field,value,overrides={})=>({field,value,where:'Table 1',kind:'Direct',...overrides});
const wave=item('Wavelength_nm','810');
const dose=item('Irradiance_mW_cm2','50');
const point=(key,entries)=>({key,group:key,paper:{id:'1',groups:{[key]:entries}},entries});
const sourceURL=(item)=>item.source_url||'https://doi.org/test';
const rows=[
  point('valid',[wave,dose,item('Temperature_Measured','Measured'),item('Subject_Type','Human')]),
  point('range',[wave,item('Irradiance_mW_cm2','20–50')]),
  point('pending',[wave,{...dose,pending:true}]),
  point('summary',[wave,{...dose,summary_only:true}]),
  point('multivalue',[wave,dose,item('Irradiance_mW_cm2','20')]),
  point('calc',[wave,{...dose,kind:'Calculated'}]),
  point('second-source',[wave,{...dose,source_url:'https://pubmed.ncbi.nlm.nih.gov/2/'}]),
  point('no-wave',[dose]),
  point('no-dose',[wave]),
  point('',[wave,dose]),
  point('converted-dose',[wave,item('Fluence_J_cm2','10',{kind:'Converted',dosePlane:'brain_estimated'})])
];
const before=structuredClone(rows);
const points=overviewPoints(rows,'irradiance',sourceURL);
assert.deepEqual(points.map(p=>p.row.key),['valid']);
assert.equal(points[0].subject,'人体');
assert.equal(points[0].temperature,'Measured');
const energy=overviewPoints(rows,'dose',sourceURL);
assert.deepEqual(energy.map(p=>[p.row.key,p.plane]),[['converted-dose','脑内估算']]);
assert.deepEqual(rows,before);
console.log('Overview uses same-group source-linked scalar pairs and leaves evidence unchanged.');
