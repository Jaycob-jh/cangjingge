import {recordLink,protocols,observationsFor} from './parameter-reading.mjs?v=3';
import {tasks,taskPaperCount,categories,titlePatterns,relatedTitles,taskFindings,cardSites,notes,readingLinks,taskSource,regionGuides} from './brain-tasks.mjs?v=7';
import {fieldLabel,isEnglish} from './parameter-labels.mjs';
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


// No cross-arm completion. Cards without a verified arm stay at paper level.
const usable=e=>!e.pending&&!e.source_review_required&&!e.summary_only&&e.where;
const doiKey=d=>String(d||'').trim().replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,'').toLowerCase();
const protocol=/^(Target|Wavelength_nm|Total_Sessions|Course_Weeks|Duration_min|Irradiance_mW_cm2|Fluence_J_cm2|Power_mW|Protocol_Note|Light_Mode|Pulse_Frequency_Hz|Duty_Cycle_pct|Sessions_Per_Week|Sessions_Per_Day)$/;
export function buildAtlas(index,cards){
  const codes=regions.flatMap((_,i)=>[i+1,i+11]);
  const summaries=new Map();
  const rows=[],byRegion=new Map(),byKey=new Map(),byCard=new Map();
  for(const paper of index.papers){
    const study=cards.get(paper.card);
    if(!study&&observationsFor(paper).length){
      const evidence=observationsFor(paper);
      const groups=new Set(evidence.flatMap(item=>item[2]));
      for(const group of groups){
        const entries=paper.groups[group].filter(usable);
        if(!entries.length)continue;
        const row={paper,group,entries,key:paper.id+':'+group,kind:'other'};
        rows.push(row);
        byKey.set(row.key,row);
      }
      if(evidence.some(item=>!item[2].length)){
        const row={paper,summary:true,entries:[],key:'summary/'+paper.id,kind:'summary'};
        summaries.set(paper.id,row);
        rows.push(row);
      }
      continue;
    }
    if(!study||!doiKey(study.doi)||doiKey(study.doi)!==doiKey(paper.doi))continue;
    byCard.set(study.id,paper);
    for(const [group,records] of Object.entries(paper.groups)){
      const entries=records.filter(usable);
      if(!entries.some(e=>protocol.test(e.field)))continue;
      const row={paper,group,entries,key:paper.id+':'+group,kind:'other'};
      byKey.set(row.key,row);rows.push(row);
    }
  }
  for(const study of cards.values()){
    const paper=byCard.get(study.id)||{id:'study/'+study.id,card:study.id,title:study.title,year:study.year,doi:study.doi};
    const row={paper,summary:true,entries:[],key:'summary/'+study.id,kind:'summary'};
    summaries.set(study.id,row);
    if(!rows.some(r=>r.paper===paper))rows.push(row);
  }
  for(const code of codes){
    const matches=findRows(index,code).filter(row=>!observationsFor(row.paper).length||byKey.has(row.key));
    for(const row of summaries.values()){
      if(observationsFor(row.paper,null,code).some(item=>item[6]?.sites.includes(code))){
        matches.push({...row,region:code});
      }
    }
    for(const row of matches){
      const kind=cards.get(row.paper.card)?.kind;
      if((kind&&/动物|离体|计算/.test(kind))||row.paper.id==="40330544"||
        row.entries.some(e=>e.field==='Subject_Type'&&/animal|model|exvivo/i.test(e.value)))row.kind='model';
    }
    for(const r of matches){
      const row=byKey.get(r.key);
      if(row)row.kind=r.kind;
    }
    for(const [id,sites] of [['41458461',[11]],['38817913',[11]],['30474306',[1,11]],['31647775',[1,11]]]){
      const row=summaries.get(id);
      if(row&&sites.includes(code)&&!matches.some(m=>m.paper.id===id))matches.push(row);
    }
    for(const [id,sites] of cardSites){
      const s=cards.get(id);
      if(!sites.includes(code)||!s?.sources[s.fields.target.source]?.url||matches.some(r=>r.paper.card===id))continue;
      matches.push(summaries.get(id));
    }
    byRegion.set(code,matches);
  }
  return {rows,byRegion};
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
// The small manifest is a snapshot of the reviewed joins, not a second database.
// Keep paper identity shared across tabs and reject mixed publication versions.
export function openAtlas(data,readPacket){
  if(data.schema!==1)throw Error('Unsupported atlas manifest');
  const cards=new Map(data.catalog.map(([id,doi])=>[id,{id,doi}]));
  const papers=data.papers.map(([id,year,card,file,version])=>({id,year,card,file,version}));
  const rows=data.rows.map(([i,arm,kind,region,key])=>({
    paper:papers[i],arm,kind,region:region||undefined,summary:arm<0,key
  }));
  const cache=new Map();
  function matches(code,task){
    return (data.scopes[code]?.[task?.id||'region']||[]).map(i=>rows[i]);
  }
  async function load(list){
    const paper=list[0].paper;
    let request=cache.get(paper);
    if(!request){
      request=readPacket(paper.file,paper.version).then(packet=>{
        if(packet.version!==paper.version||packet.paper.id!==paper.id||packet.paper.card!==paper.card)
          throw Error('Atlas update in progress');
        if(packet.study){
          if(packet.study.id!==paper.card)throw Error('Card mismatch');
          cards.set(paper.card,{...packet.study,translations:new Map(Object.entries(packet.translations))});
        }
        Object.assign(paper,packet.paper);
        return packet.arms;
      }).catch(error=>{cache.delete(paper);throw error});
      cache.set(paper,request);
    }
    const arms=await request;
    for(const row of list){
      if(row.entries)continue;
      if(row.summary){row.entries=[];continue}
      const [group,zh,en,entries]=arms[row.arm];
      row.group=group;
      row.key=paper.id+':'+group;
      row.labels=[zh,en];
      row.entries=entries.map(([field,value,source_url,where,cn,english,location])=>
        ({field,value,source_url,where,cn:cn??value,english:english??value,location:location??where}));
    }
  }
  return {cards,matches,load};
}

let library;
async function read(file){
  const r=await fetch(new URL('atlas/'+file,import.meta.url),{signal:AbortSignal.timeout(14000)});
  if(!r.ok)throw Error(file);
  return r.json();
}
function getIndex(){
  return library??=read('index.json')
    .then(data=>openAtlas(data,(id,version)=>read(id+'.json?v='+version)))
    .catch(error=>{library=null;throw error});
}
const armTitle=row=>tr(...row.labels);
const units={Wavelength_nm:'nm',Light_Mode:'',Power_mW:'mW',Irradiance_mW_cm2:'mW/cm²',Fluence_J_cm2:'J/cm²',Duration_min:'',Pulse_Frequency_Hz:'Hz',Duty_Cycle_pct:'%',Total_Sessions:'',Sessions_Per_Week:'',Sessions_Per_Day:'',Course_Weeks:''};
function evidence(item){
  const {field}=item;
  const basis={Planned:tr('计划','Planned'),Completed:tr('实际完成','Completed')};
  const text=(field==='Session_Count_Basis'&&basis[item.value])||tr(item.cn,item.english);
  const label=/^(Total_Sessions|Sessions_Per_|Course_Weeks|Duty_Cycle|Power_|Irradiance_|Fluence_)/.test(field)?fieldLabel(field)+' ':'';
  const a=link(label+text+(units[field]?' '+units[field]:''),item.source_url);
  a.title=fieldLabel(field)+' · '+tr(item.where,item.location);
  a.setAttribute('aria-label',a.textContent+' · '+a.title);
  return a;
}
function titleOf(paper){return paper.author+' · '+paper.year}
export function connectSearch(onSelect){
  const panel=document.querySelector('#brain-results'),select=document.querySelector('#brain-region');
  const hint=document.querySelector('#brain-hint'),stage=document.querySelector('.brain-stage');
  let current=0,hovered=0,tab='',limit=5,request=0,rows=[],cards;
  const picked=new Map();
  let selectedTask=null,atlas;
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
    for(const [key,title] of categories){
      const group=node('optgroup');group.label=tr(...title);
      for(const t of tasks.filter(t=>t.category===key))group.append(new Option(taskName(t)+' · '+taskPaperCount(t),'task:'+t.id));
      select.append(group);
    }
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
    document.querySelector('.atlas-toggle[aria-expanded=false]')?.click();
    document.querySelector('#atlas-map').scrollIntoView({block:'center'});
    select.focus({preventScroll:true});
  }
  function updatePicked(){
    const tray=panel.querySelector('.brain-tray');
    if(!tray)return;
    tray.replaceChildren();
    for(const row of picked.values()){
      const text=titleOf(row.paper)+' · '+armTitle(row);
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
    header.append(node('strong',paper.author?titleOf(paper):study.short));
    article.dataset.study=paper.card||paper.id;
    if(study)header.append(link(tr('参数卡','Study details'),'library/tpbm/'+study.id+'.html'));
    if(!study&&recordLink(paper))header.append(link(tr('文献记录','Library record'),recordLink(paper)));
    if(paper.doi)header.append(link(tr('原文','Article'),'https://doi.org/'+paper.doi));
    else if(/^\d+$/.test(paper.id))header.append(link('PubMed','https://pubmed.ncbi.nlm.nih.gov/'+paper.id+'/'));
    article.append(header,node('h3',paper.title));
    const source=taskSource(cards,selectedTask,paper);
    if(study){
      const translate=v=>isEnglish()?(study.translations.get(v)??v):v;
      const value=k=>translate(study.fields[k].value);
      function detail(k,label){
        const f=study.fields[k],src=study.sources[f?.source];
        if(!src?.url||!f.value)return;
        const line=node('div',null,'brain-field');
        const a=link(value(k),src.url);
        a.title=translate(src.label);
        line.append(node('strong',label+'　'),a);return line;
      }
      if(source){
        const line=node('div',null,'brain-readout');
        line.append(node('strong',tr('测量指标','Measures')+'　'),value('readout'),' ',link(translate(source.label),source.url));
        article.append(line);
      }
      const info=node('details',null,'brain-protocol');
      info.append(node('summary',tr('研究对象、照射方案与对照','Sample, exposure and controls')));
      for(const [k,zh,en] of [['population','对象','Sample'],['design','设计','Design'],['mode','模式','Mode'],['irradiance','辐照度','Irradiance'],['spot','光斑','Spot'],['duration','时间','Duration'],['dose','剂量','Dose'],['control','对照','Control'],['timing','测量时间','Timing']]){
        const line=detail(k,tr(zh,en));if(line)info.append(line);
      }
      const target=detail('target',tr('论文照射位置','Study sites'));if(target)article.append(target);
      const wave=detail('wavelength',tr('论文波长','Study wavelengths'));
      if(wave)article.append(wave);
      article.append(info);
      const findings=taskFindings(study,selectedTask);
      const more=node('details',null,'brain-more');
      more.append(node('summary',tr('其余结果与出处','More results and sources')));
      for(const [i,result] of findings.entries()){
        const src=study.sources[result.source];
        const line=node('p',null,'brain-finding');
        line.append(node('strong',tr('论文结果','Study finding')+'　'),translate(result.text),' ',link(translate(src.label),src.url));
        (i?more:article).append(line);
      }
      if(findings.length>1)article.append(more);
      if(!findings.length)article.append(node('p',tr('已记录这项测量，尚未单独提取对应结果。','Measure recorded. A separate finding has not been indexed.')));
      if(list[0].summary){
        article.append(node('p',tr('此处仅列论文信息，未将论文参数分配给实验组。','Study-level information only. No arm values inferred.')),
          link(tr('在研究对比中查看论文','View in study comparison'),'research/tpbm-compare.html?selected='+encodeURIComponent(study.id)));
        return article;
      }
    }else{
      const evidence=observationsFor(paper,selectedTask,list[0].region).filter(([, ,groups])=>
        list.some(row=>row.summary?!groups.length:groups.includes(row.group)));
      const protocol=protocols.get(paper.id);
      if(evidence.length&&protocol){
        const shown=new Set();
        for(const [,key,,url,result,translation,detail] of evidence){
          const [method,zh,en]=detail?.protocol||protocol;
          if(!shown.has(zh)){
            const line=node('div',null,'brain-readout');
            line.append(node('strong',tr('照射方案　','Exposure　')),link(tr(zh,en),method));
            article.append(line);
            shown.add(zh);
          }
          const task=tasks.find(t=>t.id===key);
          const finding=node('p',null,'brain-finding');
          finding.append(node('strong',taskName(task)+'　'),tr(result,translation),' ',link(detail?tr(...detail.label):tr('图 ','Fig. ')+url.split('#').pop().replace(/^fig|^f/i,''),url));
          article.append(finding);
        }
        if(list[0].summary)return article;
      }else article.append(node('p',tr('暂未整理研究结果，请查原文。','Findings not yet indexed. See the article.')));
    }
    let rest;
    if(list.length>4){
      rest=node('details',null,'brain-more');
      rest.append(node('summary',tr('其余实验组与阶段','Other groups and phases')+' · '+(list.length-3)));
    }
    for(const [idx,row] of list.entries()){
      const item=node('div',null,'brain-arm');
      const content=node('div',null,'brain-arm-main');
      const params=node('div',null,'brain-values');
      const group=node('strong',armTitle(row));
      const note=row.entries.find(e=>e.field==='Protocol_Note');
      if(note){
        const more=node('details');
        more.append(node('summary',tr('方案说明','Protocol')),link(tr(note.value,note.english),note.source_url));

        content.append(more);
      }
      const targets=row.entries.filter(e=>e.field==='Target');
      params.append(group,...targets.map(e=>evidence(e)));
      const basis=row.entries.find(e=>e.field==='Session_Count_Basis');
      if(basis)params.append(evidence(basis));
      for(const key of Object.keys(units)){
        for(const e of row.entries.filter(e=>e.field===key))params.append(evidence(e));
      }
      const add=button('',()=>{
        if(picked.has(row.key))picked.delete(row.key);
        else if(picked.size<5)picked.set(row.key,row);
        updatePicked();
      });
      add.dataset.brainKey=row.key;
      content.prepend(params);
      const actions=node('div',null,'brain-actions');
      actions.append(add);item.append(content,actions);
      (idx>=3&&rest?rest:article).append(item);
    }
    if(rest)article.append(rest);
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
      if(!codes.some(code=>atlas.matches(code,selectedTask).length))return box;
      box.append(node('strong',tr('论文涉及的位置','Sites in these studies')));
      if(current&&rows.length<atlas.matches(0,selectedTask).length)box.append(button(tr('所有位置','All sites'),()=>choose(0,false,selectedTask)));
      for(const code of codes){
        const here=atlas.matches(code,selectedTask);
        if(!here.length)continue;
        const jump=button(name(code),()=>choose(code,false,selectedTask,true));
        jump.setAttribute('aria-pressed',String(code===current));box.append(jump);
      }
      if(current){
        box.append(button(tr('看该区全部研究','All studies here'),()=>choose(current)));
      }
    }else{
      const relatedTasks=tasks.filter(t=>atlas.matches(current,t).length);
      if(relatedTasks.length){
        box.append(node('strong',tr('按实验任务看','Studies by task')));
        const pick=node('select');
        pick.setAttribute('aria-label',tr('按任务或测量筛选','Filter by task or measure'));
        pick.append(new Option(tr('按任务或测量筛选','Filter by task or measure'),''));
        for(const [key,title] of categories){
          const group=node('optgroup');group.label=tr(...title);
          for(const t of relatedTasks.filter(t=>t.category===key))group.append(new Option(taskName(t),t.id));
          if(group.children.length)pick.append(group);
        }
        pick.onchange=()=>{if(pick.value)choose(current,false,relatedTasks.find(t=>t.id===pick.value))};
        box.append(pick);
      }
    }
    return box;
  }
  function additional(task){
    const more=node('details',null,'brain-more');
    more.append(node('summary',tr('同名任务的其他文献','Other papers with this task in the title')));
    more.ontoggle=async()=>{
      if(!more.open||more.dataset.loaded)return;
      more.dataset.loaded='1';
      const content=node('div',tr('正在检索…','Searching…'));more.append(content);
      try{
        const {loadCatalog}=await import('./citations.mjs');
        const records=relatedTitles(task,(await loadCatalog()).records,cards);
        content.textContent=tr('按题名匹配，可能包含其他研究方法。未计入上方光刺激研究。','Title matches may use other methods. Excluded from the tPBM count.');
        for(const record of records){
          const p=node('p');p.append(link(record.year+' · '+record.title.replace(/<[^>]+>/g,''),'library/record.html?id='+encodeURIComponent(record.id)));
          content.append(p);
        }
        if(!records.length)content.textContent=tr('没有更多同名题名。','No further title matches.');
      }catch{
        content.textContent=tr('文献库加载失败，请重新展开。','Reopen to retry.');delete more.dataset.loaded;
        more.addEventListener('toggle',()=>content.remove(),{once:true});
      }
    };
    return more;
  }
  function render(){
    const nav=node('div',null,'brain-tabs');
    const top=node('div',null,'brain-cite brain-heading');
    const compact=matchMedia('(max-width:760px)').matches;
    const url='library/index.html?query='+encodeURIComponent(selectedTask?.query||name(current,true));
    top.append(node('h2',heading()),link(compact?tr('查文献库','Library'):tr('在文献库扩展检索','Search full library'),url),
      button(compact?tr('换脑区或任务','Change'):tr('换脑区或任务','Change selection'),()=>{choose(0);back()}),button(tr('收起','Close'),()=>{choose(0);document.querySelector('#home-search input').focus()}));
    if(current&&current%10<6&&stage.classList.contains('ready')){
      const locate=button(compact?tr('看脑图','Map'):tr('在脑图上看','Show on brain'),()=>{
        onSelect(current,true);
        document.querySelector('.atlas-toggle[aria-expanded=false]')?.click();
        stage.scrollIntoView({block:'center'});stage.focus({preventScroll:true});
      },'brain-locate');
      top.append(locate);
    }
    const types={...(selectedTask?{all:tr('全部','All')}:{}),direct:tr('明确报告脑区','Reported region'),scalp:tr('相关头皮位置','Related scalp sites'),mixed:tr('双侧或多部位','Mixed sites'),model:tr('动物、离体或模型','Animal, ex vivo or model'),other:tr('其他位置或侧别未定','Other or unsided'),summary:tr('仅论文信息','Study-level only')};
    const grouped=new Map();
    for(const [kind,title] of Object.entries(types)){
      if(selectedTask&&kind!=='all'&&new Set(rows.map(r=>r.kind)).size===1)continue;
      const matches=kind==='all'?rows:rows.filter(r=>r.kind===kind);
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
    const note=compact?tr(n+' 篇光刺激论文 · 分类可重叠。头皮位置不能确定受照脑区。',
      n+' tPBM papers. Categories overlap. Scalp sites do not establish cortical exposure.'):tr('共 '+n+' 篇光刺激论文，分类可重叠。头皮位置不能确定实际受照脑区。点击参数看出处。',
      n+' tPBM papers. Categories may overlap. Scalp sites do not establish cortical exposure. Select a value for its source.');
    panel.replaceChildren(top,node('p',rows.length?note:tr('暂无侧别和位置匹配的光刺激参数记录，可在文献库继续查找。','No indexed tPBM targets match this side and region. Try the library.')),nav,node('div',null,'brain-tray'));
    const tools=related();
    if(tools.childElementCount)nav.before(tools);
    if(selectedTask){
      const category=tr(...categories.get(selectedTask.category));
      const cue=node('p',category+' · '+tr('结果按论文展示，不能归因于某一照射部位或组件。','Results refer to studies, not individual sites or components.'),'brain-cue');
      top.after(cue);
      const jump=new URL(location.href);jump.hash='task='+selectedTask.id;
      top.append(link(tr('任务链接','Task link'),jump.href));
      const refs=notes.filter(([keys])=>keys.split(' ').includes(selectedTask.id));
      if(refs.length){
        const group=node('details',null,'brain-more');
        group.append(node('summary',tr('延伸阅读 · 论文笔记','Related reading · Paper notes')+' ('+refs.length+')'));
        for(const [,slug,zh,en] of refs){
          const p=node('p');p.append(link(tr(zh,en),'notes/posts/'+slug+'.html'));group.append(p);
        }
        cue.after(group);
      }
      const relatedRead=readingLinks[selectedTask.id];
      if(relatedRead)cue.append(' ',link(tr('相关导读 · ','Also read · ')+tr(...relatedRead.slice(1)),'notes/daily.html#'+relatedRead[0]));
    }
    if(current)nav.before(explore());
    const activeTab=nav.querySelector('[aria-pressed=true]');
    if(activeTab&&nav.scrollWidth>nav.clientWidth){
      nav.scrollLeft=activeTab.getBoundingClientRect().left-nav.getBoundingClientRect().left-10;
    }
    const papers=[...grouped.values()].sort((a,b)=>Number(!!a[0].summary)-Number(!!b[0].summary)||Number(cards.has(b[0].paper.card))-Number(cards.has(a[0].paper.card))||b[0].paper.year-a[0].paper.year);
    // Paint the controls and count immediately. Resolve each visible paper
    // independently, keeping the reviewed order even on a slow connection.
    for(const list of papers.slice(0,limit)){
      const slot=node('div',null,'brain-loading');
      panel.append(slot);
      const fill=async()=>{
        slot.textContent=tr('正在读取论文…','Loading paper…');
        try{
          await atlas.load(list);
          if(!slot.isConnected)return;
          slot.replaceWith(renderPaper(list));
          updatePicked();
        }catch{
          if(!slot.isConnected)return;
          slot.replaceChildren(node('span',tr('论文未能载入。','Paper unavailable. ')),
            button(tr('重试','Retry'),fill));
        }
      };
      fill();
    }
    if(papers.length>limit)panel.append(button(tr('查看更多论文','More papers'),()=>{limit+=5;render()}));
    if(selectedTask&&titlePatterns[selectedTask.id])panel.append(additional(selectedTask));
    updatePicked();
  }
  async function choose(code,keep=false,task=null,orient=false){
    const ticket=++request;
    current=code;selectedTask=task;select.value=selectedValue();
    onSelect(code,orient);panel.hidden=!code&&!task;
    if(panel.hidden){panel.replaceChildren();return}
    if(!keep){
      if(location.hash.startsWith('#task=')&&location.hash!=='#task='+task?.id){
        history.replaceState(history.state,'',location.pathname+location.search+(task?'#task='+task.id:''));
      }
      tab='';limit=5;
      panel.replaceChildren(node('h2',heading()),node('p',tr('正在查找相关研究…','Finding studies…')));
    }
    try{
      const data=await getIndex();
      if(ticket!==request)return;
      atlas=data;
      cards=atlas.cards;
      rows=atlas.matches(current,task);
      render();
    }catch(error){
      if(ticket!==request)return;
      panel.replaceChildren(node('p',tr('研究数据暂时无法加载。','Research data unavailable.')),button(tr('重试','Retry'),()=>choose(code,false,task)));
    }
    if(!keep){
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  options();
  // Warm the manifest on intent, never the full library on a home visit.
  const warm=()=>{if(!navigator.connection?.saveData)getIndex().catch(()=>{})};
  for(const control of [select,stage,document.querySelector('.atlas-toggle')]){
    control?.addEventListener('pointerdown',warm,{passive:true});
    control?.addEventListener('focus',warm);
  }
  select.onchange=()=>{
    const id=select.value.split(':')[1];
    if(id)choose(0,false,tasks.find(t=>t.id===id));
    else choose(Number(select.value),false,null,true);
  };
  stage.addEventListener('atlas:ready',()=>hover(0));
  document.addEventListener('cangjingge:language',()=>{options();if(current||selectedTask)choose(current,true,selectedTask)});
  function openTask(){
    const id=new URLSearchParams(location.hash.slice(1)).get('task');
    const task=tasks.find(t=>t.id===id);
    if(task)choose(0,false,task);
  }
  window.addEventListener('hashchange',openTask);
  if(document.readyState==='complete')queueMicrotask(openTask);
  else window.addEventListener('load',openTask,{once:true});
  return {choose,hover};
}
