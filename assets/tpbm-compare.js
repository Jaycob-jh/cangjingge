(() => {
  'use strict';
  const root = document.getElementById('tpbm-workbench');
  if (!root) return;
  const scriptURL = document.currentScript.src;
  const base = new URL('../', scriptURL);
  const labels = {population:'研究对象',design:'研究设计',wavelength:'波长',mode:'连续光 / 脉冲',target:'照射位置',irradiance:'辐照度 / 功率',spot:'光斑',duration:'时间与疗程',dose:'剂量',control:'对照怎么做',readout:'观察指标',timing:'测量时间',results:'主要结果',interpretation:'比较时注意'};
  const shortTitles = {'wavelength-pulse':'波长与脉冲','heat-control':'热效应与对照','brain-signals':'脑活动与连接',cognition:'注意与记忆','repeated-clinical':'疗程与临床','penetration':'光怎样进入脑内','sleep-homeostasis':'睡眠与腺苷'};
  const node = (tag, text, cls) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; };
  const button = (label, action, cls='') => {const b=node('button',label,cls);b.type='button';b.addEventListener('click',action);return b;};
  const link = (label,url) => {const a=node('a',label);a.href=url;return a;};
  const urlFor = s => s.parameterRows?new URL('research/tpbm-parameters.html?filters=1&f_paper='+encodeURIComponent(s.parameterRows[0].paper.id),base).href:new URL(`library/tpbm/${s.id}.html`,base).href;
  const armKeys=new URLSearchParams(location.search).getAll('arm');
  // An arm link needs both the full studies and their exact source rows.
  // The compressed snapshot already contains both. Ordinary visits stay smaller.
  const packet=armKeys.length
    ? import(new URL('search-data.mjs?v=20261227-latency',scriptURL)).then(m=>m.loadSearchData())
    : fetch(new URL('tpbm-studies.json',scriptURL)).then(async r=>{
       if(!r.ok)throw new Error('HTTP '+r.status);
       return {studies:await r.json()};
      });
  Promise.all([packet,...['parameter-labels.mjs','research-exports.mjs','reading-basket.mjs','research-map.mjs']
    .map(name=>import(new URL(name,scriptURL))),
    armKeys.length?import(new URL('match-detail.mjs',scriptURL)):null
  ]).then(async ([{studies:data,index},{description,studyMatches,studyText},{comparisonExports},{basketButton},{studyFlags},detail])=>{
    function methodBadges(s){
      const wrap=node('div',undefined,'study-flags');
      for(const flag of flagMap.get(s)){
        const a=source(s,flag.source);
        a.title=a.textContent;
        a.textContent=flag.label;
        a.dataset.flag=flag.kind;
        a.setAttribute('aria-label',flag.label+' · '+a.title);
        wrap.append(a);
      }
      return wrap;
    }
    let rebuildParameters;
    // Normalize only the search view, preserving each source and old URL.
    const canonical=v=>({'脑电':'EEG','睡眠脑电':'睡眠 EEG','连续+脉冲':'连续与脉冲'})[v]||String(v);
    const studies=data.studies.map(s=>({...s,wavelengths:s.wavelengths.map(String),
      measures:s.measures.map(canonical),mode_filter:canonical(s.mode_filter)})), byid=new Map(studies.map(s=>[s.id,s]));
    const flagMap=new Map(studies.map(s=>[s,studyFlags(s)]));
    if(armKeys.length){
      const {fallbackStudies,parameterStudies}=detail;
      const rows=(await fallbackStudies(armKeys,index)).flatMap(s=>s.parameterRows);
      rebuildParameters=()=>{for(const s of parameterStudies(rows)){byid.set(s.id,s);flagMap.set(s,[]);}};
      rebuildParameters();
    }
    const questionOptions = Object.entries(data.question_titles || shortTitles)
      .map(([id, title]) => [id, shortTitles[id] || title]);
    let selected=[], state={}, shown=[];
    const arrival=new URL(performance.getEntriesByType('navigation')[0]?.name || location.href);
    const readURL=(initial=false)=>{const p=new URLSearchParams(location.search);const wanted=[...new Set((p.get('selected')||'').split(',').filter(Boolean))];selected=wanted.filter(x=>byid.has(x)).slice(0,5);
      root.dataset.unavailable=String(wanted.length-selected.length);state={};for(const k of ['q','kind','wave','measure','mode','question','method'])state[k]=k==='q'?(p.get('query')||p.get('q')||(initial?arrival.searchParams.get('q'):'')||''):(p.get(k)||'');for(const k of ['measure','mode'])state[k]=canonical(state[k]);};
    readURL(true);syncURL();root.replaceChildren();root.setAttribute('aria-busy','false');
    const filters=node('form',undefined,'tp-filters');filters.setAttribute('role','search');filters.addEventListener('submit',e=>e.preventDefault());
    const inputs={};
    const field=(key,title,options)=>{const lab=node('label',title);let input;if(options){input=node('select');input.replaceChildren(new Option('全部',''),...Array.from(new Map(options),([v,t])=>new Option(t,v)));}else{input=node('input');input.type='search';input.placeholder='作者、题名、DOI、参数或结果';}input.name=key;input.value=state[key];input.addEventListener(options?'change':'input',event=>{
        if(event.isComposing)return;
        state[key]=input.value;syncURL();renderCards();
      });inputs[key]=input;lab.append(input);filters.append(lab);};
    const opts=key=>[...new Set(studies.flatMap(s=>Array.isArray(s[key])?s[key]:[s[key]]))].sort((a,b)=>String(a).localeCompare(String(b),'zh-CN',{numeric:true})).map(x=>[x,x]);
    field('q','搜索研究');field('question','研究问题',questionOptions);field('kind','研究类型',opts('kind'));field('wave','波长（nm）',opts('wavelengths'));field('measure','观察指标',opts('measures'));field('mode','出光方式',opts('mode_filter'));
    field('method','方法记录',[
      ['sham','假刺激'],['control','其他已标对照'],['temp','实测温度（含另组与离体）'],
      ['model','温升模拟'],['calibration','设备发热或另剂量标定']
    ]);
    if(!inputs.method.value)state.method='';
    const filterToggle=button('',()=>{
      filterToggle.setAttribute('aria-expanded',String(filterToggle.getAttribute('aria-expanded')!=='true'));
      updateFilters();
    },'tp-filter-toggle');
    filterToggle.translate=false;
    filterToggle.setAttribute('aria-expanded','false');
    const extra=Object.values(inputs).filter(input=>input.tagName==='SELECT');
    extra.forEach(input=>input.id='compare-filter-'+input.name);
    filterToggle.setAttribute('aria-controls',extra.map(input=>input.id).join(' '));
    inputs.q.parentElement.after(filterToggle);
    const fullQuestion=node('small');
    fullQuestion.className='compare-full-question';
    fullQuestion.translate=false;
    inputs.question.after(fullQuestion);
    function updateFilters(){
      const choice=inputs.question;
      fullQuestion.hidden=!choice.value;
      fullQuestion.textContent=choice.value?choice.selectedOptions[0]?.textContent||'':'';
      choice.title=fullQuestion.textContent;
      const english=document.documentElement.dataset.ui==='en';
      const open=filterToggle.getAttribute('aria-expanded')==='true';
      const count=extra.filter(input=>input.value).length;
      const label=open?(english?'Hide filters':'收起筛选'):(english?'More filters':'更多筛选');
      filterToggle.textContent=label+(count?' ('+count+')':'');
    }
    document.addEventListener('cangjingge:language', updateFilters);
    filters.append(button('清除筛选',()=>{for(const k in inputs){state[k]='';inputs[k].value='';}syncURL();renderCards();}));root.append(filters);
    const matrix=node('details',undefined,'study-matrix');
    matrix.append(node('summary','研究分布 · 按波长和研究对象选论文'),
      node('p','数字表示论文篇数。一篇论文可以包含多种波长，点击数字筛选。具体实验组请查实验参数。'));
    const grid=node('div');matrix.append(grid);root.append(matrix);
    function updateMatrix(){
      grid.replaceChildren();
      const subsets=shown.filter(s=>s.wavelengths.length);
      const kinds=opts('kind').map(([v])=>v).filter(v=>subsets.some(s=>s.kind===v));
      const waves=opts('wavelengths').map(([v])=>v).filter(v=>subsets.some(s=>s.wavelengths.includes(v)));
      if(!waves.length){grid.append(node('p','当前没有标明波长的研究。'));return;}
      const t=node('table'),head=node('tr');
      for(const title of ['波长 (nm)',...kinds]){const th=node('th',title);th.scope='col';head.append(th);}
      t.createTHead().append(head);
      const body=t.createTBody();
      for(const w of waves){
        const tr=body.insertRow(),th=node('th',w);th.scope='row';tr.append(th);
        for(const k of kinds){
          const cell=tr.insertCell(),n=subsets.filter(s=>s.kind===k&&s.wavelengths.includes(w)).length;
          if(!n){cell.textContent='–';continue;}
          const b=button(String(n),()=>{
            inputs.wave.value=state.wave=w;inputs.kind.value=state.kind=k;
            matrix.open=false;syncURL();renderCards();
            status.tabIndex=-1;status.focus({preventScroll:true});status.scrollIntoView({block:'center'});
          });
          b.setAttribute('aria-label',w+' nm，'+k+'，'+n+' 篇');
          b.style.setProperty('--weight',Math.min(0.42,0.08+Math.log2(n)*0.065));
          cell.append(b);
        }
      }
      grid.append(t);
    }
    matrix.ontoggle=()=>{if(matrix.open)updateMatrix();};
    const status=node('p',undefined,'tp-status');status.setAttribute('role','status');root.append(status);
    const tray=node('section',undefined,'tp-tray');tray.setAttribute('aria-label','已选研究');root.append(tray);
    const notice=node('p',undefined,'tp-notice');notice.setAttribute('role','status');root.append(notice);
    const compare=node('section',undefined,'tp-comparison');compare.id='comparison';compare.setAttribute('aria-label','已选论文对比');root.append(compare);
    const cards=node('div',undefined,'tp-cards');root.append(cards);
    const mobileJump=button('查看已选对比',()=>{compare.scrollIntoView({behavior:'auto'});compare.querySelector('h2').focus();},'tp-mobile-jump tp-primary');root.append(mobileJump);
    mobileJump.hidden=true;
    if('IntersectionObserver' in window){
      const visible=new Set();
      const observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(entry.isIntersecting)visible.add(entry.target);
          else visible.delete(entry.target);
        }
        mobileJump.hidden=visible.size>0;
      });
      observer.observe(tray);
      observer.observe(compare);
    }
    function syncURL(){const u=new URL(location.href);u.searchParams.delete('q');for(const[k,v]of Object.entries(state)){const key=k==='q'?'query':k;if(v)u.searchParams.set(key,v);else u.searchParams.delete(key);}if(selected.length)u.searchParams.set('selected',selected.join(','));else u.searchParams.delete('selected');history.replaceState(null,'',u);}
    function source(s,key){const r=s.sources[key];const a=link(r.label,r.url);a.className='tp-source';a.target='_blank';a.rel='noopener';return a;}
    function toggle(id){notice.textContent='';if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<5)selected.push(id);else{notice.textContent='最多同时比较 5 篇，请先移除一篇。';return;}syncURL();renderCards();renderCompare();const b=[...cards.querySelectorAll('button[data-study-id]')].find(b=>b.dataset.studyId===id);if(b)b.focus({preventScroll:true});}
    function renderTray(){tray.hidden=!selected.length;tray.replaceChildren();tray.append(node('strong',`已选 ${selected.length} / 5 篇`));for(const id of selected){const s=byid.get(id);tray.append(button(`${s.short} ×`,()=>toggle(id),'tp-chip'));}const jump=button('查看对比',()=>{compare.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});compare.querySelector('h2').focus();},'tp-primary');jump.disabled=!selected.length;tray.append(jump);if(selected.length){tray.append(button('清空已选',()=>{selected=[];syncURL();renderCards();renderCompare();}));tray.append(button('复制对比链接',async()=>{try{await navigator.clipboard.writeText(location.href);notice.textContent='已复制，可以分享当前筛选和已选研究。';}catch{notice.replaceChildren(node('span','复制此链接： '));const input=node('input');input.value=location.href;input.setAttribute('aria-label','对比链接');notice.append(input);input.select();}}));}}
    let count=18,lastFilter='';
    const searchTexts=new WeakMap();
    function searchable(s){
      if(!searchTexts.has(s))searchTexts.set(s,JSON.stringify(s).toLowerCase());
      return searchTexts.get(s);
    }
    function renderCards(){
      const filterKey=JSON.stringify(state);
      if(lastFilter!==filterKey){lastFilter=filterKey;count=18;}
      updateFilters();const q=state.q.toLowerCase().trim();shown=studies.filter(s=>(!state.method||flagMap.get(s).some(f=>f.kind===state.method))&&(!q||studyMatches(s.id,q)||searchable(s).includes(q))&&(!state.kind||s.kind===state.kind)&&(!state.wave||s.wavelengths.includes(state.wave))&&(!state.measure||s.measures.includes(state.measure))&&(!state.mode||s.mode_filter===state.mode)&&(!state.question||s.questions.includes(state.question))).sort((a,b)=>b.year-a.year);status.textContent=`${shown.length} / ${studies.length} 篇研究 · 全文整理 · 可选 1–5 篇对比`;if(matrix.open)updateMatrix();cards.replaceChildren();if(!shown.length)cards.append(node('p','没有符合条件的研究。试试减少筛选条件。'));for(const s of shown.slice(0,count)){const card=node('article',undefined,'tp-card');card.dataset.reviewId=s.id;const meta=node('p',`${s.short} · ${s.kind}`,'tp-meta');card.append(meta,methodBadges(s));const h=node('h3');const paper=link(s.title_zh||s.title,urlFor(s));if(s.title)paper.dataset.uiEn=s.title;h.append(paper);const spec=node('p',`${s.fields.wavelength.value} · ${s.mode_filter}`,'tp-spec');spec.dataset.uiEn=description(s.fields.wavelength.value,true)+' · '+(description(s.mode_filter,true));card.append(h,spec,node('p',s.fields.population.value),node('p',s.results[0].text,'tp-finding'));const actions=node('div',undefined,'tp-actions');const b=button(selected.includes(s.id)?'已加入 ✓':'加入对比',()=>toggle(s.id));b.dataset.studyId=s.id;if(s.title)b.dataset.uiEnLabel=(selected.includes(s.id)?'Remove from comparison: ':'Add to comparison: ')+s.title;b.setAttribute('aria-pressed',String(selected.includes(s.id)));b.setAttribute('aria-label',`${selected.includes(s.id)?'移除':'加入'} ${s.short}`);actions.append(b,link('查看参数与图表',urlFor(s)),basketButton({doi:s.doi,title:s.title}));card.append(actions);cards.append(card);}
      if(count<shown.length){
        const next=Math.min(shown.length-count,18);
        const more=button('再显示 '+next+' 篇（共 '+shown.length+' 篇）',()=>{
          const first=count;
          count+=next;renderCards();
          cards.children[first]?.querySelector('h3 a')?.focus({preventScroll:true});
        },'tp-more');
        more.dataset.uiEn='Show '+next+' more ('+shown.length+' total)';
        cards.append(more);
      }
      renderTray();
    }
    function cell(s,key){const box=node('div');box.dataset.reviewId=s.id;
      if(s.parameterRows&&key!=='interpretation'){
        const parts=key==='results'?s.results:s.fields[key]?.parts;
        if(!parts?.length)box.textContent='—';
        for(const part of parts||[]){const a=source(s,part.source);a.textContent=part.text;box.append(a,node('br'));}
        return box;
      }if(key==='control')box.append(methodBadges(s));if(key==='results'){for(const r of s.results){const p=node('p',r.text);p.append(document.createTextNode(' '),source(s,r.source));box.append(p);}}else if(key==='interpretation')box.append(node('p',s.interpretation));else{box.append(node('span',s.fields[key].value),document.createTextNode(' '),source(s,s.fields[key].source));}return box;}
    // Group only explicit statements. Keep units, qualifiers, and the paper's own wording.
    function outcomeReader(picked){
      const en=document.documentElement.dataset.ui==='en';
      const panel=node('details',undefined,'tp-outcomes');
      const title=node('summary',en?'Review results by outcome':'按结局核对研究结果');
      const field=node('input');field.type='search';
      field.placeholder=en?'Filter reported outcomes, e.g. PSQI':'按结局筛选，如 PSQI、反应时';
      field.setAttribute('aria-label',field.placeholder);
      const list=node('div');
      const direction=node('select');
      direction.setAttribute('aria-label',en?'Reported comparison':'报告的比较结果');
      const names=en?['All statements','Significant increase','Significant decrease','No significant difference','Other or mixed']:['全部结果','显著升高','显著降低','差异未达显著','其他或混合结果'];
      const rows=picked.flatMap(s=>s.results.map(r=>{
        const flags=[/显著(?:升高|增加|上升|高于|增大)/,/显著(?:下降|降低|减少|低于|减小)/,/未达(?:统计学)?显著|差异不显著|无显著差异|未见显著差异/].map(re=>re.test(r.text));
        const category=flags.filter(Boolean).length===1&&!/(?:并未|没有|未见|未能|未|无|不)显著(?:升高|下降|增加|降低|减少|上升|高于|低于)/.test(r.text)?flags.indexOf(true)+1:4;
        return {s,r,category};
      }));
      names.forEach((name,i)=>direction.add(new Option(name+' ('+rows.filter(x=>!i||x.category===i).length+')',i)));
      const render=()=>{
        list.replaceChildren();
        const q=field.value.trim().toLowerCase();
        for(const {s,r,category} of rows){
          if(+direction.value&&category!==+direction.value)continue;
          if(q&&!(r.text+' '+studyText(s.id,r.text,true)).toLowerCase().includes(q))continue;
          const p=node('p');p.dataset.reviewId=s.id;
          p.append(node('strong',s.short+' · '+names[category]),node('br'),node('span',r.text),' ');
          if(s.sources[r.source])p.append(source(s,r.source));
          list.append(p);
        }
        if(!list.childElementCount)list.append(node('p',en?'No matching statement.':'没有匹配的结果。'));
      };
      field.oninput=direction.onchange=render;
      panel.append(title,node('p',en?'Labels reflect explicit wording in the Chinese notes. Counts are statements, not studies. A decrease is not necessarily a benefit. Check the original comparison.':'按中文笔记中明确报告的措辞筛选，数字为结果条数。升降不代表获益或损害，请核对比较对象和原文。'),field,direction,list);
      render();return panel;
    }
    function renderCompare(){compare.hidden=!selected.length&&!+root.dataset.unavailable;compare.replaceChildren();const h=node('h2','已选研究');h.tabIndex=-1;compare.append(h);if(+root.dataset.unavailable)compare.append(node('p','部分研究未能载入，请回到实验参数核对。'));if(!selected.length){compare.append(node('p','在下方选择研究，选中后即可比较参数、对照和结果。'));return;}compare.append(node('p','点击方法标签查看原文。测温可能来自独立实验，假刺激不代表盲法成功。单点、单次与整个疗程的剂量分开比较。','tp-note'));const picked=selected.map(id=>byid.get(id));compare.append(comparisonExports(picked,labels),outcomeReader(picked));const wrap=node('div',undefined,'tp-table-wrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','研究对比表，可横向滚动');const table=node('table',undefined,'tp-table');const cap=node('caption','经颅光刺激：参数、设计与结果');table.append(cap);const head=node('thead'),hr=node('tr');const label=node('th','比较项目');label.scope='col';hr.append(label);for(const s of picked){const th=node('th');th.scope='col';th.append(link(s.short,urlFor(s)),node('small',s.kind));hr.append(th);}head.append(hr);
      const sticky=node('div',undefined,'tp-sticky-header');
      const headerTable=node('table',undefined,'tp-table');
      headerTable.setAttribute('role','presentation');
      headerTable.append(head.cloneNode(true));sticky.append(headerTable);
      head.className='visually-hidden';
      head.querySelectorAll('a').forEach(a=>a.tabIndex=-1);
      cap.className='visually-hidden';
      table.append(head);const body=node('tbody');for(const[k,l]of Object.entries(labels)){const tr=node('tr');const th=node('th',l);th.scope='row';tr.append(th);for(const s of picked){const td=node('td');td.append(cell(s,k));tr.append(td);}body.append(tr);}table.append(body);wrap.append(table);
      wrap.addEventListener('scroll',()=>{sticky.scrollLeft=wrap.scrollLeft;},{passive:true});
      let onlyChanges=null;
      if(picked.length>1){
        onlyChanges=node('input');onlyChanges.type='checkbox';
        const label=node('label',undefined,'tp-differences');
        label.append(onlyChanges,' 隐藏表述完全相同的行');
        compare.append(label);
      }
      compare.append(sticky,wrap);const mobile=node('div',undefined,'tp-mobile-compare');for(const[k,l]of Object.entries(labels)){const details=node('details');details.open=['population','wavelength','control','results'].includes(k);details.append(node('summary',l));for(const s of picked){const block=node('div',undefined,'tp-mobile-cell');block.append(link(`${s.short} · ${s.kind}`,urlFor(s)),cell(s,k));details.append(block);}mobile.append(details);}compare.append(mobile);
      if(onlyChanges)onlyChanges.onchange=()=>{
        Object.keys(labels).forEach((key,i)=>{
          const values=picked.map(s=>key==='results'?s.results.map(r=>r.text).join('\n'):key==='interpretation'?s.interpretation:s.fields[key].value);
          const hidden=onlyChanges.checked&&new Set(values).size===1;
          body.rows[i].hidden=hidden;mobile.children[i].hidden=hidden;
        });
      };
    }
    const navbar=document.querySelector('#quarto-header');
    const alignHeader=()=>compare.style.setProperty('--comparison-header-top',
      Math.max(0,Math.ceil(navbar?.getBoundingClientRect().bottom||0))+'px');
    addEventListener('scroll',alignHeader,{passive:true});
    addEventListener('resize',alignHeader,{passive:true});
    // Headroom can hide the navigation after the last scroll event.
    // Reduced motion skips transitionend, so also track the class change.
    if(navbar){
      navbar.addEventListener('transitionend',alignHeader);
      new MutationObserver(()=>requestAnimationFrame(alignHeader))
        .observe(navbar,{attributes:true,attributeFilter:['class','style']});
    }
    alignHeader();
    document.addEventListener('cangjingge:language',()=>{
      const different=compare.querySelector('.tp-differences input')?.checked;
      const open=[...compare.querySelectorAll('details')].map(d=>d.open);
      const offset=compare.querySelector('.tp-table-wrap')?.scrollLeft;
      rebuildParameters?.();renderCards();renderCompare();
      if(different)compare.querySelector('.tp-differences input')?.click();
      compare.querySelectorAll('details').forEach((d,i)=>{if(i<open.length)d.open=open[i]});
      if(offset)compare.querySelector('.tp-table-wrap').scrollLeft=offset;
    });
    addEventListener('popstate',()=>{readURL();for(const k in inputs)inputs[k].value=state[k];renderCards();renderCompare();});
    renderCards();renderCompare();
    if(selected.length&&location.hash==='#comparison')requestAnimationFrame(()=>compare.scrollIntoView({behavior:'instant'}));
  }).catch(()=>{root.setAttribute('aria-busy','false');root.replaceChildren(node('p','研究数据暂未载入，请刷新重试。下方文字目录仍可阅读。'));});
})();
