import {incidentPlan,waveConflict} from './experiment-plan.mjs';
const panel=document.querySelector('#experiment-plan');
const form=panel.querySelector('.plan-form'), c=form.elements;
const editor=panel.querySelector('.methods-editor'),result=editor.querySelector('output');
const deviceLabel=document.createElement('label');
deviceLabel.append('设备与校准');
const deviceInput=document.createElement('input');
deviceInput.name='apparatus';
deviceLabel.append(deviceInput);
form.querySelector('[type=reset]').before(deviceLabel);
let language='en';
const check=document.createElement('p');check.role='status';check.className='method-check';editor.append(check);
function validate(){
 const problems=[];
 const mark=(k,bad,zh,en)=>{c[k].setAttribute('aria-invalid',String(!!bad));if(bad)problems.push(language==='en'?en:zh)};
 for(const [k,zh,en] of [['wave','波长','wavelength'],['minutes','时长','duration'],['size','光斑','spot size'],['power','功率','power']])mark(k,!(c[k].valueAsNumber>0),zh,en);
 const conflict=waveConflict(c.basis.value,c.waveform.value);
 mark('waveform',!c.waveform.value||conflict,conflict?'波形与功率类型冲突':'波形',conflict?'waveform and power basis conflict':'waveform');
 const pulsed=c.basis.value!=='average';
 mark('hz',pulsed&&!(c.hz.valueAsNumber>0),'频率','frequency');
 for(const [k,basis] of [['duty','peak'],['dutyAverage','pulsed-average']])mark(k,c.basis.value===basis&&!(c[k].valueAsNumber>0&&c[k].valueAsNumber<=100),'占空比','duty cycle');
 for(const [k,zh,en] of [['temperature','测温','temperature monitoring'],['sham','假刺激','sham control']]){
  mark(k,!c[k].checked||!c[k+'Text'].value.trim(),zh,en);
 }
 check.textContent=problems.length?(language==='en'?'Check before copying · ':'复制前请核对 · ')+problems.join(' / '):'';
 return !conflict&&!problems.length;
}
function compose(){
 const english=language==='en';
 const tr=(zh,en)=>english?en:zh;
 const missing=(zh,en)=>'[TODO: '+tr(zh,en)+']';
 const n=k=>c[k].valueAsNumber;
 const fmt=x=>Number(x.toPrecision(5));
 const value=(k,zh,en)=>n(k)>0?fmt(n(k)):missing(zh,en);
 const peak=c.basis.value==='peak',pulsed=peak||c.basis.value==='pulsed-average';
 const duty=peak?n('duty'):n('dutyAverage');
 const valid=duty>0&&duty<=100;
 const plan=waveConflict(c.basis.value,c.waveform.value)?null:incidentPlan({basis:c.basis.value,geometry:c.geometry.value,wave:n('wave'),power:n('power'),minutes:n('minutes'),size:n('size'),duty});
 const target=c.scalp.value.trim()||missing('头皮靶区和定位方法','scalp target and localization');
 const wave=value('wave','波长','wavelength'),power=value('power','功率','power'),duration=value('minutes','时长','duration');
 const waveform=({rect:tr('矩形脉冲','rectangular pulses'),other:tr('正弦或其他波形','sinusoidal or other waveform'),cw:tr('连续光','continuous wave')})[c.waveform.value]||missing('波形','waveform');
 const planned=c.stage.value==='planned';
 const mode=pulsed?waveform+' ('+value('hz','脉冲频率','pulse frequency')+' Hz, '+(valid?fmt(duty):missing('有效占空比','valid duty cycle'))+'% '+tr('占空比','duty cycle')+')':waveform;
 const area=plan?fmt(plan.area):missing('核对计算输入','check calculator inputs');
 const geometry=c.geometry.value==='diameter'?tr('圆形直径','circular diameter')+' '+value('size','直径','diameter')+' cm, ':'';
 const irradiance=plan?fmt(plan.irradiance):missing('平均辐照度','average irradiance');
 const dose=plan?fmt(plan.dose):missing('单次能量密度','radiant exposure');
 const basis=peak?tr('峰值','peak'):tr('平均','time-averaged');
 const control=(key,zh,en)=>c[key].checked&&c[key+'Text'].value.trim()||missing(zh,en);
 const sham=control('sham','假刺激和盲法','specify sham and blinding');
 const temp=control('temperature','测温方法、位置和时间','specify temperature monitoring');
 const device=deviceInput.value.trim()||missing('设备与校准','device and calibration');
 return tr((planned?'拟采用':'本研究采用')+'经颅光刺激（'+device+'）定位于'+target+'。波长 '+wave+' nm，采用'+mode+'，入射'+basis+'功率为 '+power+' mW。单点照射 '+duration+' min（'+geometry+'面积 '+area+' cm²）。按均匀光斑估算，入射面平均辐照度为 '+irradiance+' mW/cm²，单次单点能量密度为 '+dose+' J/cm²。假刺激与盲法为 '+sham+'。温度监测采用 '+temp+'。',
 'Transcranial photobiomodulation ('+device+') '+(planned?'will be delivered':'was delivered')+' over '+target+' at '+wave+' nm using '+mode+' with a '+basis+' incident power of '+power+' mW. Exposure '+(planned?'will last':'lasted')+' '+duration+' min per site ('+geometry+'spot area '+area+' cm²). Assuming a uniform beam, the estimated time-averaged incident irradiance was '+irradiance+' mW/cm² and the radiant exposure per site per session was '+dose+' J/cm². Sham and blinding procedures: '+sham+'. Temperature monitoring: '+temp+'.');
}
function render(){
 const pulsed=c.basis.value!=='average';
 c.hz.parentElement.hidden=!pulsed;
 c.dutyAverage.parentElement.hidden=c.basis.value!=='pulsed-average';
 for(const name of ['sham','temperature'])c[name+'Text'].disabled=!c[name].checked;
 if(!result.hidden){
  validate();
  result.replaceChildren();result.lang=language;
  for(const piece of compose().split(/(\[TODO: [^\]]+\])/g)){
    const node=document.createElement(piece.startsWith('[TODO:')?'mark':'span');
    node.textContent=piece;result.append(node);
  }
 }
}
for(const button of editor.querySelectorAll('[data-methods]'))button.onclick=()=>{
 language=button.dataset.methods;result.hidden=false;
 editor.querySelector('[data-copy]').hidden=false;
 render();
};
editor.querySelector('[data-copy]').onclick=async e=>{
 const b=e.currentTarget;
 if(!validate()){check.scrollIntoView({block:'nearest'});return;}
 try{await navigator.clipboard.writeText(result.textContent);b.textContent='已复制';setTimeout(()=>b.textContent='复制段落',1400);}
 catch{const range=document.createRange();range.selectNodeContents(result);getSelection().removeAllRanges();getSelection().addRange(range);}
};
form.addEventListener('input',render);
form.addEventListener('reset',()=>setTimeout(render));
function reveal(){
 if(location.hash!=='#experiment-plan')return;
 panel.open=true;document.querySelector('#plot-panel').open=true;panel.scrollIntoView({block:'center'});
}
panel.addEventListener('activate',reveal);
window.addEventListener('hashchange',reveal);
window.addEventListener('load',reveal);
reveal();
render();
