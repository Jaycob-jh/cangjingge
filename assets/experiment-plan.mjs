// Incident, spatially averaged optical quantities for one spot and one exposure.
export function waveConflict(basis,wave){
  if(!wave)return basis==='peak';
  return basis==='peak'?wave!=='rect':basis==='average'?wave!=='cw':wave==='cw';
}
export function incidentPlan({wave,power,basis,duty,geometry,size,minutes}) {
  const positive=n=>Number.isFinite(n)&&n>0;
  const area=geometry==='diameter'?Math.PI*(size/2)**2:size;
  const factor=basis==='peak'?duty/100:1;
  if(![wave,power,size,area,minutes,factor].every(positive)||factor>1)return null;
  const irradiance=power*factor/area;
  const dose=irradiance*minutes*60/1000;
  return [irradiance,dose].every(positive)?{wave,area,irradiance,dose}:null;
}

// Rank two plotted coordinates, not outcomes. Missing reporting is shown separately.
export function closestPapers(points,plan,axis,strict=false) {
  const byPaper=new Map();
  for(const p of points){
    const basis=p.amount.item[axis+'Basis'];
    if(!['表面','位置未标'].includes(p.plane)||basis==='peak')continue;
    const cw=p.row.entries.some(e=>e.field==='Light_Mode'&&e.value==='CW'&&!e.pending&&!e.source_review_required);
    const clear=p.plane==='表面'&&(basis==='average'||cw);
    if(strict&&!clear)continue;
    const distance=Math.hypot(Math.log(p.wave.value/plan.wave),Math.log(p.amount.value/plan[axis]));
    const paper=p.row.paper;
    const id=paper.doi?.toLowerCase().trim()||paper.id;
    if(!byPaper.has(id)||byPaper.get(id).distance>distance)byPaper.set(id,{point:p,distance,clear});
  }
  return [...byPaper.values()].sort((a,b)=>a.distance-b.distance).slice(0,5);
}
export function reportingGaps(values){
 const gaps=[];
 for(const k of ['wave','power','size','minutes'])if(!(Number(values[k])>0))gaps.push(k);
 if(!values.waveform)gaps.push('waveform');
 if(values.waveform==='rect'||values.basis==='peak'){
   if(!(Number(values.hz)>0))gaps.push('hz');
   const duty=Number(values.basis==='peak'?values.duty:values.dutyAverage);
   if(!(duty>0&&duty<=100))gaps.push('duty');
 }
 for(const k of ['scalp','temperatureText','shamText'])if(!String(values[k]||'').trim())gaps.push(k);
 return gaps;
}
export function bindPlan(root,update) {
  const form=root.querySelector('.plan-form'), output=root.querySelector('.plan-output');
  const controls=form.elements;
  const checklist=document.createElement('p');
  checklist.className='plan-checklist';checklist.translate=false;output.after(checklist);
  const names={wave:['波长','wavelength'],power:['功率','power'],size:['光斑尺寸','spot size'],minutes:['时长','duration'],waveform:['波形','waveform'],hz:['频率','frequency'],duty:['占空比','duty cycle'],scalp:['靶点','target'],temperatureText:['测温安排','temperature monitoring'],shamText:['对照和盲法','control and blinding']};
  function review(){
    const en=document.documentElement.dataset.ui==='en';
    const missing=reportingGaps(Object.fromEntries(new FormData(form)));
    checklist.textContent=missing.length?(en?'Check or mark as not applicable: ':'请补充或确认不适用　')+
      missing.map(k=>names[k][+en]).join(en?', ':'、'):(en?'Reporting fields filled. Verify against the protocol.':'报告项已填写，请与原方案核对。');
  }
  form.addEventListener('change',review);
  document.addEventListener('cangjingge:language',review);review();
  function calculate(){
    const basis=controls.basis.value, geometry=controls.geometry.value;
    controls.duty.disabled=basis!=='peak';
    controls.duty.parentElement.hidden=controls.duty.disabled;
    controls.size.parentElement.querySelector('span').textContent=geometry==='area'?'面积（cm²）':'圆形直径（cm）';
    const read=name=>controls[name].valueAsNumber;
    const plan=waveConflict(basis,controls.waveform?.value)?null:incidentPlan({basis,geometry,wave:read('wave'),power:read('power'),minutes:read('minutes'),size:read('size'),duty:read('duty')});
    const fmt=n=>Number(n.toPrecision(5));
    output.textContent=plan?'★ 我的方案　平均辐照度 '+fmt(plan.irradiance)+' mW/cm² · 单次能量密度 '+fmt(plan.dose)+' J/cm² · 面积 '+fmt(plan.area)+' cm²':
      '请填入正数。平均功率已计入占空比，峰值模式需填写 0 到 100% 之间的占空比（不含 0）。';
    review();update(plan);
  }
  form.oninput=calculate;
  form.onsubmit=e=>{e.preventDefault();calculate();};
  form.onreset=()=>setTimeout(calculate);
}

export function exposureSentence(planned, irradiance, dose) {
  const tense = planned ? 'will be' : 'was';
  return 'Assuming a uniform beam, the estimated time-averaged incident irradiance ' +
    tense + ' ' + irradiance + ' mW/cm² and the radiant exposure per site per session ' +
    tense + ' ' + dose + ' J/cm².';
}

export function pulseHints(wave,basis,duty,hz){
  const rect=wave==='rect';
  const conflict=wave==='other'&&basis!=='pulsed-average';
  const incomplete=!(duty>0&&duty<=100&&hz>0);
  return {formula:rect,peak:rect&&basis==='average',
          average:conflict||(rect&&(basis==='average'||incomplete))};
}
