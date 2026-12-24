import {isEnglish,description,studyText} from './parameter-labels.mjs';
import {bibtex,loadCatalog} from './citations.mjs?v=20261222-copy';

const normalizeDoi = value => String(value ?? '').trim().toLowerCase().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/,'');
export {normalizeDoi};

export function downloadFile(name, text, type = 'text/plain') {
  const anchor = document.createElement('a');
  const url = URL.createObjectURL(new Blob([text], {type: type+';charset=utf-8'}));
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ris(records) {
  const types = {book:'BOOK',bookSection:'CHAP','book-chapter':'CHAP',thesis:'THES',dissertation:'THES',report:'RPRT',preprint:'UNPB','posted-content':'UNPB'};
  const line = (tag,value) => tag + '  - ' + String(value ?? '').replace(/[\r\n]+/g,' ').trim();
  return records.map(record => [
    ['TY',types[record.type] || (record.journal ? 'JOUR' : 'GEN')],
    ['ID',record.id],['TI',record.title],...(record.authors || []).map(author=>['AU',author]),
    ['JO',record.journal],['PY',record.year],['VL',record.volume],['IS',record.issue],
    ['SP',record.pages],['DO',record.doi],['UR',record.doi ? 'https://doi.org/'+record.doi : record.url],
  ].filter(([,value]) => value).map(([tag,value])=>line(tag,value)).join('\r\n')+'\r\nER  - \r\n').join('\r\n');
}

const comparisonLabels={population:'Population',design:'Study design',wavelength:'Wavelength',mode:'Continuous or pulsed',target:'Illumination site',irradiance:'Irradiance and power',spot:'Spot size',duration:'Timing and schedule',dose:'Dose',control:'Control conditions',readout:'Outcomes',timing:'Measurement timing',results:'Key findings',interpretation:'Interpretation'};
export function comparisonData(studies, labels) {
  return [
    [isEnglish()?'Comparison item':'比较项目', ...studies.map(study => study.title)],
    ['DOI', ...studies.map(study => study.doi || '')],
    ...Object.entries(labels).map(([key, label]) => [isEnglish()?(comparisonLabels[key]||label):label, ...studies.map(study => {
      if (key === 'interpretation') return studyText(study.id,study.interpretation) || '';
      const items = study.fields[key]?.parts || (key === 'results' ? study.results : study.fields[key] ? [study.fields[key]] : []);
      return items.map(item => {
        const source = study.sources[item.source];
        return [studyText(study.id,item.text || item.value), source && '['+description(source.label)+'] '+source.url].filter(Boolean).join(' · ');
      }).join('\n');
    })]),
  ];
}

const csvCell = value => {
  const text = /^\s*[=+@-]/.test(value) ? "'"+value : value;
  return '"'+text.replaceAll('"','""')+'"';
};
export const comparisonCsv = rows => '\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
export const comparisonTsv = rows => rows.map(row=>row.map(value=>value.replace(/[\t\r\n]+/g,'；').replace(/^\s*[=+@-]/,"'$&")).join('\t')).join('\r\n');
export function comparisonMarkdown([head,...rows]) {
  const row = cells => '| '+cells.map(value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('|','&#124;').replaceAll('\n','<br>')).join(' | ')+' |';
  return [row(head),row(head.map(()=> '---')),...rows.map(row)].join('\n')+'\n';
}
export function comparisonLatex([head,...rows]) {
  const special = {'\\':'\\textbackslash{}','{':'\\{','}':'\\}','%':'\\%','&':'\\&','#':'\\#','$':'\\$','_':'\\_','~':'\\textasciitilde{}','^':'\\textasciicircum{}','\n':'\\newline '};
  const escape = text => text.replace(/[\\{}%&#$_~^\n]/g,char=>special[char]);
  const format = cells => cells.map(escape).join(' & ')+' \\\\';
  return ['% XeLaTeX or LuaLaTeX for Chinese. Requires booktabs, tabularx and array.',
    '\\begin{tabularx}{\\linewidth}{@{}l'+'>{\\raggedright\\arraybackslash}X'.repeat(head.length-1)+'@{}}',
    '\\toprule',format(head),'\\midrule',...rows.map(format),'\\bottomrule','\\end{tabularx}',''].join('\n');
}
const escapeHtml = text => text.replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
function richCell(text) {
  return text.split(/(https?:\/\/[^\s<>"]+)/u).map((token,i) => i%2
    ? '<a href="'+escapeHtml(token)+'">'+escapeHtml(token)+'</a>'
    : escapeHtml(token).replaceAll('\n','<br>')).join('');
}
export function comparisonHtml([head,...rows]) {
  const row = (cells,tag) => '<tr>'+cells.map(value=>'<'+tag+' style="border:1px solid #aaa;padding:6px;vertical-align:top">'+richCell(value)+'</'+tag+'>').join('')+'</tr>';
  return '<table style="border-collapse:collapse"><thead>'+row(head,'th')+'</thead><tbody>'+rows.map(cells=>row(cells,'td')).join('')+'</tbody></table>';
}

export async function copyTable(rows) {
  const html=comparisonHtml(rows), plain=comparisonTsv(rows);
  if (navigator.clipboard?.write && globalThis.ClipboardItem) {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html':new Blob([html],{type:'text/html'}),
        'text/plain':new Blob([plain],{type:'text/plain'}),
      })]);
      return;
    } catch { /* The downloadable HTML also preserves the editable table. */ }
  }
  downloadFile('研究对比表.html','<!doctype html><meta charset="utf-8"><title>研究对比表</title>'+html,'text/html');
}

export function comparisonExports(studies, labels) {
  const details=document.createElement('details');
  details.className='comparison-exports';
  const summary=document.createElement('summary');
  summary.textContent='导出对比表';
  const actions=document.createElement('div');
  const status=document.createElement('p');
  status.setAttribute('role','status');
  const rows=()=>comparisonData(studies,labels);
  const choices=[
    ['复制到 Word / Excel',async()=>{await copyTable(rows());return '可在 Word 或 Excel 粘贴表格。若浏览器限制复制，请打开下载的表格文件。';}],
    ['下载 CSV',()=>downloadFile('研究对比表.csv',comparisonCsv(rows()),'text/csv')],
    ['下载 LaTeX',()=>downloadFile('研究对比表.tex',comparisonLatex(rows()))],
    ['下载 Markdown',()=>downloadFile('研究对比表.md',comparisonMarkdown(rows()))],
    ['下载 BibTeX',async()=>{
      const catalog=await loadCatalog();
      const byDoi=new Map(catalog.records.filter(record=>record.doi).map(record=>[normalizeDoi(record.doi),record]));
      const records=studies.map(study=>byDoi.get(normalizeDoi(study.doi))).filter(Boolean);
      if(!records.length)throw Error('暂时无法在文献库匹配所选论文。');
      downloadFile('研究对比引用.bib',records.map(bibtex).join('\n\n'));
      return '已导出 '+records.length+' / '+studies.length+' 篇引用。';
    }],
  ];
  for (const [title,action] of choices) {
    const button=document.createElement('button');
    button.type='button';button.textContent=title;
    button.onclick=async()=>{
      button.disabled=true;
      try{status.textContent=(await action())||'已生成下载文件。';}
      catch(error){status.textContent=error.message;}
      finally{button.disabled=false;}
    };
    actions.append(button);
  }
  details.append(summary,actions,status);
  return details;
}
