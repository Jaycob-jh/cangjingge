import assert from 'node:assert/strict';
import {comparisonData,comparisonCsv,comparisonTsv,comparisonHtml,comparisonLatex,comparisonMarkdown,ris} from '../../assets/research-exports.mjs';

const study={
  title:'A&B | thermal study',
  doi:'10.1234/example',
  fields:{wavelength:{value:'810 nm',source:'methods'}},
  results:[{text:'Change < 1%',source:'figureA'},{text:'No difference',source:'figureB'}],
  interpretation:'Compare like-for-like.',
  sources:{
    methods:{label:'方法',url:'https://example.org/#methods'},
    figureA:{label:'图 1',url:'https://example.org/#figure1'},
    figureB:{label:'图 2',url:'https://example.org/#figure2'},
  },
};
const rows=comparisonData([study],{wavelength:'波长',results:'结果',interpretation:'解释'});
assert.deepEqual(rows[1],['DOI','10.1234/example']);
assert.match(rows[3][1],/图 1.*#figure1\nNo difference.*#figure2/);
assert.match(comparisonCsv([['x','=1+2'],['y','foo "bar"']]),/"'=1\+2"\r\n"y","foo ""bar"""/);
assert.equal(comparisonTsv([['a','b\nc']]),'a\tb；c');
assert.match(comparisonHtml(rows),/A&amp;B.*<a href="https:\/\/example.org\/#figure1"/);
assert.match(comparisonHtml(rows),/Change &lt; 1%/);
assert.match(comparisonLatex(rows),/A\\&B.*\\\\/);
assert.match(comparisonLatex(rows),/\\begin\{tabularx\}.*\n\\toprule/);
assert.match(comparisonMarkdown(rows),/A&amp;B &#124; thermal study/);
const entry=ris([{id:'paper-example',title:'A title\nER  - ',authors:['Example, A','Example, B'],journal:'Journal',year:2024,doi:'10.1234/example'}]);
assert.equal((entry.match(/^ER  - /gm)||[]).length,1);
assert.match(entry,/^TY  - JOUR\r\n/);
assert.match(entry,/AU  - Example, A\r\nAU  - Example, B/);
console.log('Research exports retain figure-level sources, escape formatting and produce valid citation rows.');
