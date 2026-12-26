import {tasks,taskSource,taskMatches,regionGuides} from './brain-tasks.mjs';
import {composeCourseIndex,sourceURL,courseValue} from './tpbm-course.mjs';
import {loadEnglish,studyText,groupLabel,fieldLabel,formattedValue,locationText,isEnglish} from './parameter-labels.mjs';

// Desikan-Killiany labels on fsaverage5. These are broad browsing regions,
// not anatomical assignments for individual electrodes or field models.
const regions=[
  ['前额叶','prefrontal cortex',[3,12,14,18,19,20,27,28,32],/前额叶|前额极|额极|前额皮层|(?:dl|vm|dm)?pfc\b|prefrontal cortex|frontal pole/i,/前额|额部|[左右]额|forehead|prefrontal scalp/i,['Fp1','F3','F5','F7','AF7'],['Fp2','F4','F6','F8','AF8']],
  ['中央区','sensorimotor cortex',[17,22,24],/运动皮层|中央前回|中央后回|motor cortex|somatosensory cortex|\bM1\b/i,/中央区/,['C3'],['C4']],
  ['顶叶','parietal cortex',[8,25,29,31],/顶叶|角回|楔前叶|parietal cortex|precuneus/i,/顶骨|顶区|顶枕部|parietal/i,['P3'],['P4']],
  ['颞叶','temporal cortex',[1,6,7,9,15,16,30,33,34],/颞叶|听觉皮层|temporal cortex|auditory cortex/i,/颞部|颞顶|太阳穴|temporal scalp/i,['T3','T5','T7'],['T4','T6','T8']],
  ['枕叶','occipital cortex',[5,11,13,21],/枕叶|视觉皮层|occipital cortex|visual cortex/i,/枕部|occipital scalp/i,['O1'],['O2']],
  ['扣带回','cingulate cortex',[2,10,23,26],/扣带|cingulate/i],
  ['岛叶','insula',[35],/岛叶|insula\b/i],
];
export function labelRegion(label,right){
  const i=regions.findIndex(r=>r[2].includes(label));
  return i<0?0:(right?10:0)+i+1;
}
const tr=(zh,en)=>isEnglish()?en:zh;
function name(code,en=isEnglish()){
  const region=regions[code%10-1];
  return en?(code>10?'Right ':'Left ')+region[1]:(code>10?'右侧':'左侧')+region[0];
}
// Only explicit, lateralized targets qualify. Mixed sites have their own list.
export function matchTarget(code,text){
  const region=regions[code%10-1];
  if(!region||!text)return null;
  const [, , ,cortex,scalp,left=[],right=[]]=region;
  const sites=text.toLowerCase().match(/[a-z]+\d+/g)||[];
  const at=points=>points.some(p=>sites.includes(p.toLowerCase()));
  const bilateral=/双侧|左右|两侧|\bbilateral\b/i.test(text);
  const L=bilateral||/左|\bleft\b/i.test(text)||at(left);
  const R=bilateral||/右|\bright\b/i.test(text)||at(right);
  if(!(code>10?R:L))return null;
  const direct=cortex.test(text);
  if(!direct&&!scalp?.test(text)&&!at(left)&&!at(right))return null;
  if((L&&R)||/intranasal|鼻内|顶枕|颞顶|颈部|C7\b|midline/i.test(text))return 'mixed';
  return direct?'direct':'scalp';
}
export function findRows(index,code){
  const results=[];
  for(const paper of index.papers){
    for(const [group,records] of Object.entries(paper.groups)){
      const entries=records.filter(e=>!e.pending&&!e.source_review_required&&!e.summary_only&&e.where);
      const targets=entries.filter(e=>e.field==='Target');
      const kinds=targets.map(t=>matchTarget(code,t.value));
      if(!kinds.some(Boolean))continue;
      const kind=new Set(kinds).size>1?'mixed':kinds[0];
      results.push({paper,group,entries,kind,key:paper.id+':'+group});
    }
  }
  return results;
}

// Intersect the projected triangles at the cursor. Higher camera-space z
// wins, so the back hemisphere cannot be selected through the surface.
export function pickRegion(x,y,points,indices,labels){
  let front=-Infinity,hit=0;
  for(let f=0;f<indices.length;f+=3){
    const i=indices[f]*3,j=indices[f+1]*3,k=indices[f+2]*3;
    const u=points[i]-points[k],v=points[i+1]-points[k+1];
    const s=points[j]-points[k],t=points[j+1]-points[k+1];
    const dx=x-points[k],dy=y-points[k+1],det=u*t-v*s;
    if(Math.abs(det)<1e-10)continue;
    const a=(dx*t-dy*s)/det,b=(u*dy-v*dx)/det,c=1-a-b;
    if(a<0||b<0||c<0)continue;
    const depth=a*points[i+2]+b*points[j+2]+c*points[k+2];
    if(depth>front){
      front=depth;
      hit=labels[(a>=b&&a>=c?i:b>=c?j:k)/3];
    }
  }
  return hit;
}

const node=(tag,text,cls)=>{
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
};
function link(text,url){
  const a=node('a',text);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}
function button(text,fn,cls){
  const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;
}
let library;
async function read(file){
  const r=await fetch(new URL('tpbm-'+file+'.json',import.meta.url));
  if(!r.ok)throw Error(file);
  return r.json();
}
async function getIndex(){
  const [base,arms,cards]=await Promise.all(['parameters','course-arms','studies'].map(read));
  return {index:composeCourseIndex(base,arms),cards:new Map(cards.studies.map(s=>[s.id,s]))};
}
const units={Wavelength_nm:'nm',Light_Mode:'',Power_mW:'mW',Irradiance_mW_cm2:'mW/cm²',Fluence_J_cm2:'J/cm²',Duration_min:'',Pulse_Frequency_Hz:'Hz',Duty_Cycle_percent:'%'};
function evidence(row,item){
  const {field,where}=item;
  const text=formattedValue(item,courseValue(item));
  const a=link(text+(units[field]?' '+units[field]:''),sourceURL(item,row.paper));
  a.title=fieldLabel(field)+' · '+locationText(where);
  a.setAttribute('aria-label',a.textContent+' · '+a.title);
  return a;
}
function titleOf(paper){return paper.author+' · '+paper.year}
export function connectSearch(onSelect){
  const panel=document.querySelector('#brain-results'),select=document.querySelector('#brain-region');
  const hint=document.querySelector('#brain-hint'),stage=document.querySelector('.brain-stage');
  let current=0,hovered=0,tab='',limit=5,request=0,rows=[],cards;
  const picked=new Map();
  let selectedTask=null,byRegion,regionRows=[];
  const codes=regions.flatMap((r,i)=>[i+1,i+11]);
  const taskName=t=>tr(...t.label);
  function selectedValue(){
    return selectedTask?'task:'+selectedTask.id:current?String(current):'';
  }
  function heading(){
    return selectedTask?taskName(selectedTask):name(current);
  }
  function hover(code){
    hovered=code;
    const text=code?name(code):stage.classList.contains('ready')?
      tr('拖动旋转，点选脑区查研究','Drag to rotate · Click a region'):tr('按脑区查研究','Explore by region');
    if(hint.textContent!==text)hint.textContent=text;
  }
  function options(){
    const label=tr('选脑区或任务','Region or task');
    select.setAttribute('aria-label',label);
    select.replaceChildren(new Option(label,''));
    const experiments=node('optgroup');
    experiments.label=tr('按实验任务查','Find by task');
    for(const t of tasks)experiments.append(new Option(taskName(t),'task:'+t.id));
    select.append(experiments);
    for(const side of [10,0]){
      const group=node('optgroup');
      group.label=side?tr('右半球','Right hemisphere'):tr('左半球','Left hemisphere');
      regions.forEach((r,i)=>{
        const code=side+i+1;
        group.append(new Option(name(code),String(code)));
      });
      select.append(group);
    }
    select.value=selectedValue();
    hover(hovered);
  }
  function back(){
    document.querySelector('#atlas-map').scrollIntoView({block:'center'});
    select.focus({preventScroll:true});
  }
  function updatePicked(){
    const tray=panel.querySelector('.brain-tray');
    if(!tray)return;
    tray.replaceChildren();
    for(const row of picked.values()){
      const text=titleOf(row.paper)+' · '+groupLabel(row);
      const remove=button(text+' ×',()=>{picked.delete(row.key);updatePicked()});
      remove.setAttribute('aria-label',tr('移除 ','Remove ')+text);
      tray.append(remove);
    }
    if(picked.size){
      const url=new URL('research/tpbm-parameters.html',document.baseURI);
      url.searchParams.set('compare','groups');
      for(const key of picked.keys())url.searchParams.append('picked',key);
      url.hash='parameter-picked';
      tray.append(link(tr('对比所选记录','Compare selected')+' ('+picked.size+'/5)',url));
    }
    for(const b of panel.querySelectorAll('[data-brain-key]')){
      const selected=picked.has(b.dataset.brainKey);
      b.disabled=!selected&&picked.size>=5;
      b.setAttribute('aria-pressed',String(selected));
      b.textContent=selected?tr('移除对比','Remove'):tr('加入对比','Add to compare');
      const next=b.parentElement.querySelector('a');
      if(selected){
        const open=tray.querySelector('a').cloneNode(true);
        open.textContent=tr('查看对比','Compare')+' ('+picked.size+')';
        if(next)next.replaceWith(open);else b.after(open);
      }else next?.remove();
    }
  }
  function renderPaper(list){
    const {paper}=list[0],study=cards.get(paper.card);
    const article=node('article'),header=node('div',null,'brain-cite');
    header.append(node('strong',titleOf(paper)));
    if(study)header.append(link(tr('参数卡','Study details'),'library/tpbm/'+study.id+'.html'));
    if(paper.doi)header.append(link(tr('原文','Article'),'https://doi.org/'+paper.doi));
    else if(/^\d+$/.test(paper.id))header.append(link('PubMed','https://pubmed.ncbi.nlm.nih.gov/'+paper.id+'/'));
    article.append(header,node('h3',paper.title));
    const source=taskSource(cards,selectedTask,paper);
    if(source){
      const line=node('div',null,'brain-readout');
      line.append(node('strong',tr('任务指标','Task measures')+'　'),
        studyText(study.id,study.fields.readout.value),' ',link(studyText(study.id,source.label),source.url));
      article.append(line);
    }
    const result=study?.results?.find(r=>r.text&&study.sources[r.source]?.url);
    if(result){
      const line=node('p'),src=study.sources[result.source];
      const text=studyText(study.id,result.text);
      line.append(node('strong',tr('论文结果节选','Study finding')+'　'),text,' ',link(studyText(study.id,src.label),src.url));
      article.append(line);
    }else article.append(node('p',tr('暂未整理研究结果，请查原文。','Findings not yet indexed. See the article.')));
    for(const row of list){
      const item=node('div',null,'brain-arm');
      const content=node('div',null,'brain-arm-main');
      const params=node('div',null,'brain-values');
      const group=node('strong',groupLabel(row));
      const note=row.entries.find(e=>e.field==='Protocol_Note');
      if(note){
        const more=node('details');
        more.append(node('summary',tr('方案说明','Protocol')),link(studyText(study?.id,note.value),sourceURL(note,paper)));

        content.append(more);
      }
      const targets=row.entries.filter(e=>e.field==='Target');
      params.append(group,...targets.map(e=>evidence(row,e)));
      for(const key of Object.keys(units)){
        for(const e of row.entries.filter(e=>e.field===key))params.append(evidence(row,e));
      }
      const add=button('',()=>{
        if(picked.has(row.key))picked.delete(row.key);
        else if(picked.size<5)picked.set(row.key,row);
        updatePicked();
      });
      add.dataset.brainKey=row.key;
      content.prepend(params);
      const actions=node('div',null,'brain-actions');
      actions.append(add);item.append(content,actions);article.append(item);
    }
    return article;
  }
  function explore(){
    const extra=node('details',null,'brain-learn');
    extra.append(node('summary',tr('解剖定位与自测','Anatomy and practice')));
    const links=node('div',null,'brain-learn-links');
    for(const guide of regionGuides(current)){
      const area=guide.slug==='precentral-gyrus'?tr('中央前回','precentral gyrus'):
        guide.slug==='postcentral-gyrus'?tr('中央后回','postcentral gyrus'):null;
      const target=area?tr(current>10?'右侧':'左侧',current>10?'Right ':'Left ')+area:name(current);
      links.append(link(tr('在三维图中定位','Locate in 3D')+' · '+target+' · Inner Anatomy',guide.url));
    }
    links.append(link(tr('查结构与功能','Structure and function')+' · BrainFacts','https://www.brainfacts.org/3d-brain'),
      link(tr('练习辨认脑区','Practice locating regions')+' · Brain Quiz','https://brainquiz.study/quiz/label-the-brain'));
    if(current%10>=6){
      extra.open=true;
      extra.append(node('p',tr('这个区域在外侧脑表面不易看清，可打开分层模型查看。','This area is difficult to see from the outer surface. Open the layered model to locate it.')));
    }
    extra.append(links,node('small',tr('在新标签页打开英文学习网站。解剖图用于识别结构，研究结果请看下方论文。','English learning sites open in a new tab. Use the atlas for anatomy and the papers below for study findings.')));
    return extra;
  }
  function related(){
    const box=node('div',null,'brain-related');
    if(selectedTask){
      box.append(node('strong',tr('研究涉及的位置','Sites in these studies')));
      for(const code of codes){
        if(!taskMatches(cards,selectedTask,byRegion.get(code)).length)continue;
        const jump=button(name(code),()=>choose(code,false,selectedTask,true));
        jump.setAttribute('aria-pressed',String(code===current));box.append(jump);
      }
      if(current){
        box.append(button(tr('看该区全部研究','All studies here'),()=>choose(current)));
      }
    }else{
      const relatedTasks=tasks.filter(t=>taskMatches(cards,t,regionRows).length);
      if(relatedTasks.length){
        box.append(node('strong',tr('按实验任务看','Studies by task')));
        for(const t of relatedTasks)box.append(button(taskName(t),()=>choose(current,false,t)));
      }
    }
    return box;
  }
  function render(){
    const nav=node('div',null,'brain-tabs');
    const top=node('div',null,'brain-cite');
    const url='library/index.html?query='+encodeURIComponent(selectedTask?.query||name(current,true));
    top.append(node('h2',heading()),link(tr('在文献库扩展检索','Search full library'),url),
      button(tr('换脑区或任务','Change selection'),()=>{choose(0);back()}),button(tr('收起','Close'),()=>{choose(0);document.querySelector('#home-search input').focus()}));
    if(current&&current%10<6&&stage.classList.contains('ready')){
      const locate=button(tr('在脑图上看','Show on brain'),()=>{
        onSelect(current,true);
        document.querySelector('.atlas-toggle[aria-expanded=false]')?.click();
        stage.scrollIntoView({block:'center'});stage.focus({preventScroll:true});
      },'brain-locate');
      top.append(locate);
    }
    const types={direct:tr('明确报告脑区','Reported region'),scalp:tr('相关头皮位置','Related scalp sites'),mixed:tr('双侧或多部位','Mixed sites')};
    const grouped=new Map();
    for(const [kind,title] of Object.entries(types)){
      const matches=rows.filter(r=>r.kind===kind);
      if(!matches.length)continue;
      if(!tab)tab=kind;
      const b=button(title+' · '+new Set(matches.map(r=>r.paper.id)).size,()=>{
        tab=kind;limit=5;render();navFocus();
      });
      b.setAttribute('aria-pressed',String(tab===kind));nav.append(b);
      if(tab===kind)for(const r of matches){
        if(!grouped.has(r.paper))grouped.set(r.paper,[]);
        grouped.get(r.paper).push(r);
      }
    }
    const navFocus=()=>panel.querySelector('.brain-tabs [aria-pressed=true]')?.focus({preventScroll:true});
    const n=new Set(rows.map(r=>r.paper.id)).size;
    const note=tr('共 '+n+' 篇光刺激论文，分类可重叠。头皮位置不能确定实际受照脑区。点击参数看出处。',
      n+' tPBM papers. Categories may overlap. Scalp sites do not establish cortical exposure. Select a value for its source.');
    panel.replaceChildren(top,node('p',rows.length?note:tr('暂无侧别和位置匹配的光刺激参数记录，可在文献库继续查找。','No indexed tPBM targets match this side and region. Try the library.')),nav,node('div',null,'brain-tray'));
    const tools=related();
    if(tools.childElementCount)nav.before(tools);
    if(selectedTask){
      top.after(node('p',tr(...selectedTask.cue)+' '+tr('任务按论文标注，不能据此认定某脑区负责这项任务。','Tasks are indexed by paper. Stimulation sites do not establish functional localization.'),'brain-cue'));
    }
    nav.before(explore());
    const papers=[...grouped.values()].sort((a,b)=>Number(cards.has(b[0].paper.card))-Number(cards.has(a[0].paper.card))||b[0].paper.year-a[0].paper.year);
    for(const list of papers.slice(0,limit))panel.append(renderPaper(list));
    if(papers.length>limit)panel.append(button(tr('查看更多论文','More papers'),()=>{limit+=5;render()}));
    updatePicked();
  }
  async function choose(code,keep=false,task=null,orient=false){
    const ticket=++request;
    current=code;selectedTask=task;select.value=selectedValue();
    onSelect(code,orient);panel.hidden=!code&&!task;
    if(panel.hidden){panel.replaceChildren();return}
    if(!keep){
      tab='';limit=5;
      panel.replaceChildren(node('h2',heading()),node('p',tr('正在查找相关研究…','Finding studies…')));
    }
    try{
      const data=await (library??=getIndex());
      if(isEnglish())await loadEnglish();
      if(ticket!==request)return;
      cards=data.cards;
      byRegion??=new Map();
      function at(n){
        if(!byRegion.has(n))byRegion.set(n,findRows(data.index,n));
        return byRegion.get(n);
      }
      if(task){
        const matched=codes.filter(n=>taskMatches(cards,task,at(n)).length);
        if(!current&&matched.length===1){current=matched[0];onSelect(current,true)}
        regionRows=current?at(current):[...new Map(matched.flatMap(at).map(r=>[r.key,r])).values()];
        rows=taskMatches(cards,task,regionRows);
      }else rows=regionRows=at(current);
      render();
    }catch(error){
      library=null;
      if(ticket!==request)return;
      panel.replaceChildren(node('p',tr('研究数据暂时无法加载。','Research data unavailable.')),button(tr('重试','Retry'),()=>choose(code,false,task)));
    }
    if(!keep){
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  options();
  select.onchange=()=>{
    const id=select.value.split(':')[1];
    if(id)choose(0,false,tasks.find(t=>t.id===id));
    else choose(Number(select.value),false,null,true);
  };
  stage.addEventListener('atlas:ready',()=>hover(0));
  document.addEventListener('cangjingge:language',()=>{options();if(current||selectedTask)choose(current,true,selectedTask)});
  return {choose,hover};
}
