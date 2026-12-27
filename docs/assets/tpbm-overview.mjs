import {bindPlan,closestPapers} from './experiment-plan.mjs';
const axes = {
  irradiance: ['Irradiance_mW_cm2', '辐照度', 'mW/cm²', 'irradiancePlane'],
  dose: ['Fluence_J_cm2', '能量密度', 'J/cm²', 'dosePlane'],
};
const subjects = {Human:'人体', Animal:'动物', Cell:'细胞', Ex_Vivo:'离体组织', Mixed:'混合对象'};
const planes = {surface:'表面',brain:'脑内',brain_measured:'脑内实测',brain_estimated:'脑内估算',ex_vivo_skull:'离体颅骨内侧'};
const temperatures = {Measured:'有实测',Simulated:'有模拟',pending:'测温待核',unknown:'未记录测温'};
const checked = entry => !entry.pending && !entry.source_review_required;

function scalar(entries, field) {
  const values = entries.filter(entry => entry.field === field);
  if (values.length !== 1) return null;
  const item = values[0];
  const value = String(item.value).trim();
  if (!checked(item) || item.summary_only || !['Direct','Converted'].includes(item.kind) ||
      !/^(?:\d+\.?\d*|\.\d+)$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0 || !item.where) return null;
  return {value:Number(value), item};
}

export function overviewPoints(rows, mode, sourceURL) {
  const [field,,,planeKey] = axes[mode];
  const points = [];
  for (const row of rows) {
    if (!row.group || row.pending) continue;
    const entries = row.paper.groups[row.group] || row.entries;
    const wave = scalar(entries, 'Wavelength_nm');
    const amount = scalar(entries, field);
    if (!wave || !amount) continue;
    const location = sourceURL(wave.item,row.paper).split('#')[0];
    if (location !== sourceURL(amount.item,row.paper).split('#')[0]) continue;
    const subject = entries.find(e => e.field === 'Subject_Type' && checked(e))?.value;
    const thermal = entries.filter(e => e.field === 'Temperature_Measured');
    const confirmedTemperature = thermal.find(e => checked(e) && ['Measured','Simulated'].includes(e.value));
    const temperature = confirmedTemperature?.value || (thermal.length ? 'pending' : 'unknown');
    const plane = planes[amount.item[planeKey]] || '位置未标';
    points.push({row,wave,amount,subject:subjects[subject] || '对象未标',temperature,temperatureEntry:confirmedTemperature,plane});
  }
  return points;
}

function element(name, text, className) {
  const el = document.createElement(name);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function option(select, label, value) {
  select.append(new Option(label, value));
}
function labelled(parent, text, control) {
  const label = element('label',text);
  control.setAttribute('aria-label', text);
  label.append(control);
  if (parent.classList.contains('overview-range')) parent.insertBefore(label,parent.querySelector('button'));
  else parent.append(label);
}
function anchor(item, point, url, label) {
  const el = element('a', label + ' · ' + item.where);
  el.href = url(item, point.row.paper);
  el.target = '_blank';
  el.rel = 'noopener';
  return el;
}
function scale(values, logarithmic) {
  const f = logarithmic ? Math.log10 : x => x;
  const inverse = logarithmic ? x => 10 ** x : x => x;
  const numbers = values.map(f);
  const lo = Math.min(...numbers), hi = Math.max(...numbers);
  const padding = hi > lo ? (hi-lo)*.06 : Math.max(Math.abs(lo)*.04,.08);
  const min = lo-padding, span = hi-lo+2*padding;
  return {position:value=>(f(value)-min)/span, at:fraction=>inverse(min+fraction*span)};
}
function selectedByBounds(point, bounds) {
  return point.wave.value >= bounds[0] && point.wave.value <= bounds[1] &&
    point.amount.value >= bounds[2] && point.amount.value <= bounds[3];
}
function button(text, action) {
  const control=element('button',text);
  control.type='button';
  control.onclick=action;
  return control;
}

export function mountParameterOverview(root, {refresh, sourceURL, rowTitle, comparisonActions}) {
  const controls = root.querySelector('.overview-controls');
  const scope = root.querySelector('.overview-range');
  const chart = root.querySelector('.overview-chart');
  const description = root.querySelector('.overview-count');
  const detail = root.querySelector('.overview-evidence');
  const axis=element('select'), temperature=element('select'), plane=element('select');
  for (const [value,[,label,unit]] of Object.entries(axes)) option(axis,label+'（'+unit+'）',value);
  option(temperature,'全部测温状态','');
  for (const [value,label] of Object.entries(temperatures)) option(temperature,label,value);
  for (const value of ['',...Object.values(planes),'位置未标']) option(plane,value||'全部测量位置',value);
  labelled(controls,'纵轴',axis);labelled(controls,'测温记录',temperature);labelled(controls,'测量位置',plane);
  const limits=['波长下限','波长上限','纵轴下限','纵轴上限'].map(text => {
    const input=element('input');
    input.type='number';input.min='0';input.step='any';input.placeholder='不限';
    labelled(scope,text,input);
    return input;
  });
  const status=root.querySelector('.overview-feedback');
  const choices=root.querySelector('.overview-choice');
  let bounds=null, activeKey='', onlyKey='', focusedPoint=null, overlap=[];
  const near=root.querySelector('.plan-near');
  let plan=null, strict=false;
  function recommendations(points){
    near.replaceChildren();
    if(!plan)return;
    const [,label,unit]=axes[axis.value];
    const toggle=element('input');toggle.type='checkbox';toggle.checked=strict;
    toggle.onchange=()=>{strict=toggle.checked;recommendations(points);near.querySelector('input').focus();};
    const filter=element('label');filter.append(toggle,' 仅看明确为表面平均值或表面连续光的记录');
    near.append(element('h3','与方案数值相近的研究'),element('p','按图中波长和'+label+'的相对差距等权排序，每篇取最近的一组。排除已标明的峰值、脑内值和离体颅骨内侧值。距离不代表效果或安全性。'),filter);
    const matches=closestPapers(points,plan,axis.value,strict);
    if(!matches.length)near.append(element('p','当前范围内没有可比较的实验组。'));
    for(const {point:p,clear} of matches){
      const line=element('article');
      const title=button([p.row.paper.author,p.row.paper.year,rowTitle(p.row)].filter(Boolean).join(' · '),()=>{
        activeKey=p.row.key;overlap=[];choices.value=activeKey;showPoint(p);detail.scrollIntoView({block:'center'});
      });
      const facts=[p.subject,p.wave.value+' nm',p.amount.value+' '+unit,temperatures[p.temperature],clear?'表面 · 平均或连续光':p.plane+' · 需核对口径'];
      const rise=p.row.entries.filter(e=>checked(e)&&/^(Mean|Max)_Delta_T_C$/.test(e.field));
      facts.push(rise.length?'温升记录 '+rise.map(e=>e.value+' °C').join(' / '):'本组未核实温升数值');
      for(const entry of rise)line.append(anchor(entry,p,sourceURL,'温升出处'));
      line.append(title,element('p',facts.join(' · ')),anchor(p.amount.item,p,sourceURL,label));
      const result=p.row.entries.find(e=>e.field==='Behavioral_Outcome'&&checked(e)&&e.where&&!e.summary_only);
      if(result)line.append(element('p',String(result.value)),anchor(result,p,sourceURL,'结果'));
      near.append(line);
    }
  }
  bindPlan(root,value=>{plan=value;refresh();});
  function reset(all=false) {
    if(all){temperature.value='';plane.value='';}
    bounds=null;onlyKey='';activeKey='';overlap=[];status.textContent='';
    for (const input of limits) input.value='';
  }
  for (const select of [axis,temperature,plane]) select.onchange=()=>{reset();refresh();};
  scope.onsubmit=event=>{
    event.preventDefault();
    const values=limits.map((input,i)=>input.value==='' ? (i%2 ? Infinity : 0) : Number(input.value));
    if (values[0]>values[1] || values[2]>values[3]) {
      status.textContent='下限须小于或等于上限。';
      return;
    }
    bounds=limits.some(input=>input.value!=='') ? values : null;
    onlyKey='';refresh();
  };
  root.querySelector('.overview-clear').onclick=()=>{reset();refresh();};
  function showPoint(point) {
    detail.replaceChildren();
    focusedPoint=point;
    if (!point) return;
    if (overlap.length>1 && overlap.some(candidate=>candidate.row.key===point.row.key)) {
      const list=element('select');
      for(const candidate of overlap) option(list,rowTitle(candidate.row)+' · '+candidate.row.paper.title,candidate.row.key);
      list.value=point.row.key;
      list.onchange=()=>{activeKey=list.value;choices.value=activeKey;showPoint(pointsByKey.get(activeKey));detail.querySelector('select')?.focus();};
      labelled(detail,'此点重叠的实验组',list);
    }
    const [,label,unit]=axes[axis.value];
    const {row,wave,amount}=point;
    detail.append(element('h3',rowTitle(row)),element('p',row.paper.title),
      element('p',wave.value+' nm · '+label+' '+amount.value+' '+unit+' · '+point.plane+' · '+temperatures[point.temperature]));
    const sources=element('div',null,'overview-sources');
    sources.append(anchor(wave.item,point,sourceURL,'波长出处'),anchor(amount.item,point,sourceURL,label+'出处'));
    if (point.temperatureEntry) {
      const temperatureLocation=row.entries.find(e=>e.field==='Temperature_Location' && checked(e));
      sources.append(anchor(point.temperatureEntry,point,sourceURL,'测温出处'+(temperatureLocation?'（'+({Scalp:'头皮',Cortex:'皮层',Skull:'颅骨',Skin:'皮肤',Other:'其他位置'}[temperatureLocation.value]||temperatureLocation.value)+'）':'')));
    }
    detail.append(sources);
    if (point.temperatureEntry?.source_note) detail.append(element('p',point.temperatureEntry.source_note));
    const actions=comparisonActions(row);
    actions.append(button('只看这个实验组',()=>{onlyKey=row.key;bounds=null;for(const input of limits)input.value='';refresh();}));
    detail.append(actions);
  }
  choices.onchange=()=>{
    activeKey=choices.value;
    showPoint(pointsByKey.get(activeKey));
  };
  let pointsByKey=new Map();
  function draw(points) {
    chart.replaceChildren();
    if (!points.length&&!plan) return;
    const xs=points.map(p=>p.wave.value),ys=points.map(p=>p.amount.value);
    if(plan){xs.push(plan.wave);ys.push(plan[axis.value]);}
    const x=scale(xs,false),y=scale(ys,true);
    const plot=element('div',null,'overview-plot');
    const positions=new Map();
    const compact = value=>Number(value.toPrecision(3)).toString();
    for (const fraction of [.1,.3,.5,.7,.9]) {
      const xTick=element('span',compact(x.at(fraction)),'overview-x-tick');
      xTick.style.left=fraction*100+'%';
      plot.append(xTick);
    }
    const low=Math.log10(y.at(0)), high=Math.log10(y.at(1));
    const step=Math.max(1,Math.ceil((high-low)/6));
    let tickCount=0;
    for(let power=Math.floor(low);power<=Math.ceil(high);power+=step){
      for(const multiple of high-low<1?[1,2,5]:[1]){
        const value=multiple*10**power, position=y.position(value);
        if(position<0||position>1)continue;
        const tick=element('span',compact(value),'overview-y-tick');
        tick.style.bottom=position*100+'%';
        plot.append(tick);
        tickCount++;
      }
    }
    if(!tickCount){
      const value=ys[0];
      const tick=element('span',compact(value),'overview-y-tick');
      tick.style.bottom=y.position(value)*100+'%';
      plot.append(tick);
    }
    for (const point of points) {
      const key=point.wave.value+':'+point.amount.value;
      if (!positions.has(key)) positions.set(key,[]);
      positions.get(key).push(point);
    }
    for (const bucket of positions.values()) {
      const first=bucket[0];
      const marker=button(bucket.length>1?String(bucket.length):'',()=>{
        overlap=bucket;
        activeKey=bucket[0].row.key;choices.value=activeKey;showPoint(bucket[0]);
        if(bucket.length>1) status.textContent='此处有 '+bucket.length+' 个实验组，可用下方列表查看各组。';
      });
      marker.className='overview-dot';
      marker.style.setProperty('--arrival',Math.round(x.position(first.wave.value)*220)+'ms');
      const locate=()=>{
        plot.style.setProperty('--x-guide',marker.style.left);
        plot.style.setProperty('--y-guide',marker.style.bottom);
      };
      marker.addEventListener('pointerenter',locate);
      marker.addEventListener('focus',locate);
      marker.tabIndex=-1;
      marker.dataset.subject=first.subject;
      marker.dataset.thermal=first.temperature;
      marker.dataset.multiple=String(bucket.length>1);
      marker.classList.toggle('is-outside', Boolean(bounds && !bucket.some(p=>selectedByBounds(p,bounds))));
      marker.style.left=x.position(first.wave.value)*100+'%';
      marker.style.bottom=y.position(first.amount.value)*100+'%';
      marker.title=first.wave.value+' nm · '+first.amount.value+' '+axes[axis.value][2]+' · '+bucket.length+' 组';
      marker.setAttribute('aria-label',marker.title);
      plot.append(marker);
    }
    if(plan){
      const star=element('span','★','plan-star');
      star.style.left=x.position(plan.wave)*100+'%';
      star.style.bottom=y.position(plan[axis.value])*100+'%';
      plot.append(star);
    }
    const selection=element('span',null,'overview-brush');selection.hidden=true;plot.append(selection);
    let start=null;
    function position(event) {
      const rect=plot.getBoundingClientRect();
      const limits=x=>Math.min(1,Math.max(0,x));
      return [limits((event.clientX-rect.left)/rect.width),limits((event.clientY-rect.top)/rect.height)];
    }
    plot.onpointerdown=event=>{
      if(event.pointerType==='touch'||event.target.closest('button')||event.button!==0)return;
      start=position(event);plot.setPointerCapture(event.pointerId);
    };
    plot.onpointermove=event=>{
      if(!start)return;
      const [a,b]=position(event);
      selection.hidden=false;
      Object.assign(selection.style,{left:Math.min(a,start[0])*100+'%',top:Math.min(b,start[1])*100+'%',
        width:Math.abs(a-start[0])*100+'%',height:Math.abs(b-start[1])*100+'%'});
    };
    plot.onpointercancel=()=>{start=null;selection.hidden=true;};
    plot.onpointerup=event=>{
      if(!start)return;
      const [a,b]=position(event);const previous=start;start=null;selection.hidden=true;
      if(Math.abs(a-previous[0])<.015 || Math.abs(b-previous[1])<.015)return;
      bounds=[x.at(Math.min(a,previous[0])),x.at(Math.max(a,previous[0])),y.at(1-Math.max(b,previous[1])),y.at(1-Math.min(b,previous[1]))]
        .map((value,i)=> Math.max(0,(i%2?Math.ceil(value*1000):Math.floor(value*1000))/1000));
      for (const [i,input] of limits.entries()) input.value=String(bounds[i]);
      onlyKey='';refresh();
    };
    chart.append(element('div',axes[axis.value][1]+'（'+axes[axis.value][2]+'，对数轴）','overview-y-title'),plot,
      element('div','波长（nm）','overview-x-title'));
  }

  return {
    reset,
    get hasPoints(){return pointsByKey.size>0;},
    get hasPlan(){return Boolean(plan);},
    render(rows) {
      const eligible=overviewPoints(rows,axis.value,sourceURL);
      const points=eligible.filter(p=>(!temperature.value||temperature.value===p.temperature)&&(!plane.value||plane.value===p.plane));
      const selected=bounds ? points.filter(p=>selectedByBounds(p,bounds)) : points;
      const omitted=rows.length-eligible.length;
      description.textContent='图中 '+points.length+' 个实验组 · '+new Set(points.map(p=>p.row.paper.id)).size+' 篇文献。'+(omitted ? '另有 '+omitted.toLocaleString('zh-CN')+' 条记录缺少同组、可核对的参数组合。' : '');
      pointsByKey=new Map(points.map(p=>[p.row.key,p]));
      const previous=choices.value;
      choices.replaceChildren(new Option('选择一个实验组',''));
      for (const point of points) {
        const {row,wave,amount}=point;
        option(choices,wave.value+' nm · '+amount.value+' · '+(row.paper.author||row.paper.year||'')+' · '+rowTitle(row)+' · PMID '+row.paper.id,row.key);
      }
      choices.disabled=!points.length;
      choices.value=pointsByKey.has(activeKey)?activeKey:'';
      if(previous!==choices.value || (focusedPoint && !choices.value)) showPoint(pointsByKey.get(choices.value));
      draw(points);
      recommendations(onlyKey?selected.filter(p=>p.row.key===onlyKey):selected);
      for(const el of root.querySelectorAll('.overview-range,.overview-choice-label,.overview-legend'))el.hidden=!points.length&&!bounds&&!onlyKey;
      if (bounds || onlyKey) status.textContent='已联动下方结果 · '+(onlyKey ? Number(pointsByKey.has(onlyKey)) : selected.length)+' 组';
      if (onlyKey) return rows.filter(row=>row.key===onlyKey && pointsByKey.has(row.key));
      if (!bounds) return rows;
      const chosen=new Set(selected.map(p=>p.row.key));
      return rows.filter(row=>chosen.has(row.key));
    }
  };
}
