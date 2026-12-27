import {courseFieldLabels, courseValue, sourceURL} from './tpbm-course.mjs?v=20261202-field-links';

let armIndex;
function loadArms() {
  if (!armIndex) {
    armIndex = fetch(new URL('tpbm-course-arms.json', import.meta.url)).then(async response => {
      if (!response.ok) throw Error('实验组未载入');
      const {arms} = await response.json();
      const byPmid = new Map();
      for (const arm of arms) {
        if (!byPmid.has(arm.paper_id)) byPmid.set(arm.paper_id, []);
        byPmid.get(arm.paper_id).push(arm);
      }
      return byPmid;
    }).catch(error => { armIndex = undefined; throw error; });
  }
  return armIndex;
}
function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
import {loadEnglish,fieldWithUnit,groupLabel,formattedValue,locationText,isEnglish,description} from './parameter-labels.mjs';
const evidenceType = {Direct:'直接报告', Converted:'单位换算', Calculated:'计算值'};
function status(item) {
  return item.pending || item.source_review_required ? '待核' : evidenceType[item.kind];
}
const firstFields = ['Target', 'Light_Source', 'Wavelength_nm', 'Light_Mode', 'Pulse_Frequency_Hz',
  'Duty_Cycle_pct', 'Irradiance_mW_cm2', 'Fluence_J_cm2', 'Duration_min', 'Behavioral_Outcome'];

export async function showArms(container, record, pmid, fieldNames) {
  const normalize = doi => String(doi || '').trim().toLowerCase().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/, '');
  const translate=()=>loadEnglish().catch(()=>console.warn('English labels unavailable'));
  const english=isEnglish();
  const [index]=await Promise.all([loadArms(),english?translate():null]);
  if(!english&&isEnglish())await translate();
  const arms = (index.get(pmid) || []).filter(arm => normalize(arm.doi) === normalize(record.doi));
  if (!arms.length) throw Error('没有同篇实验组');
  const labels = {...courseFieldLabels(fieldNames), Duration_min:'照射时长'};
  const switcher = element('label', '实验组或治疗阶段');
  const select = element('select');
  for (const arm of arms) {
    const option=new Option(arm.label,arm.id);
    option.dataset.uiEn=description(arm.label,true);
    select.add(option);
  }
  switcher.append(select);
  const panel = element('div');
  container.replaceChildren(switcher, panel);

  function render() {
    const arm = arms.find(item => item.id === select.value);
    const paper = {doi: record.doi, id: pmid};
    const lines = [record.title, ['PMID ' + pmid, record.doi && 'DOI ' + record.doi].filter(Boolean).join(' · '), ()=>groupLabel({paper,group:arm.label})];
    const entries = arm.entries;
    function list(items) {
      const dl = element('dl');
      for (const item of items) {
        const label = labels[item.field] || item.field;
        const value = courseValue(item);
        const dd = element('dd');
        const a = element('a', item.where || '打开原文');
        if(item.where)a.dataset.uiEn=locationText(item.where,true);
        a.href = sourceURL(item, paper);
        a.target = '_blank';
        a.rel = 'noopener';
        const kind = element('small', status(item));
        const shown=element('strong', value);
        shown.dataset.uiEn=formattedValue(item,value,true);
        dd.append(shown, kind, a);
        if (item.source_note) {
          const note=element('p',item.source_note);
          note.dataset.uiEn=description(item.source_note,true);
          dd.append(note);
        }
        const name=element('dt',label);name.dataset.uiEn=fieldWithUnit(item.field,true);
        dl.append(name, dd);
        lines.push(()=>isEnglish()?name.dataset.uiEn+': '+shown.dataset.uiEn+' ('+kind.textContent+')':label + '：' + value + '（' + kind.textContent + '）',()=>locationText(a.textContent) + ' ' + a.href);
        if (item.source_note) lines.push(()=>description(item.source_note));
      }
      return dl;
    }
    const verified = entries.filter(item => status(item) !== '待核');
    const quick = firstFields.flatMap(field => verified.filter(item => item.field === field));
    const rest = verified.filter(item => !firstFields.includes(item.field));
    panel.replaceChildren();
    if (quick.length) panel.append(list(quick));
    if (rest.length) {
      const more = element('details');
      more.append(element('summary', '对象、疗程与其他记录（' + rest.length + '）'), list(rest));
      more.open = !quick.length;
      panel.append(more);
    }
    const pending = entries.filter(item => status(item) === '待核');
    if (pending.length) {
      const box = element('details');
      box.append(element('summary', '待核字段（' + pending.length + '）'), list(pending));
      panel.append(box);
    }
    const copy = element('button', '复制本组参数和出处');
    copy.type = 'button';
    const feedback = element('span');
    feedback.setAttribute('role','status');
    copy.onclick = async () => {
      const text = lines.map(line=>typeof line==='function'?line():line).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent = '已复制';
      } catch {
        let area = panel.querySelector('textarea');
        if (!area) {
          area = element('textarea');
          area.readOnly = true;
          area.setAttribute('aria-label', '本组参数和出处');
          panel.append(area);
        }
        area.value = text;
        area.focus();
        area.select();
        feedback.textContent = '已选中，可手动复制';
      }
    };
    const compare = element('a', '用这组开始对比');
    const destination = new URL('../research/tpbm-parameters.html', import.meta.url);
    destination.search = new URLSearchParams({filters:'1', f_paper:pmid, picked:pmid + ':course:' + arm.id});
    compare.href = destination.href;
    panel.append(copy, feedback, compare);
  }
  // The group may have first been opened in Chinese, before labels were needed.
  document.addEventListener('cangjingge:language',()=>{
    if(!isEnglish())return;
    const open=[...panel.querySelectorAll('details')].map(d=>d.open);
    const selected=select.value;
    select.replaceChildren(...arms.map(arm=>{
      const option=new Option(arm.label,arm.id);
      option.dataset.uiEn=description(arm.label,true);
      return option;
    }));
    select.value=selected;
    render();
    panel.querySelectorAll('details').forEach((d,i)=>{d.open=!!open[i]});
  });
  select.addEventListener('change', render);
  render();
}
