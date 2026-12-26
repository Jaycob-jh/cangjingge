import {normalize, readingQuery} from './reading-query.mjs';

const endpoint='https://cangjingge-wechat-index.jaycob6677.chatgpt.site/catalogue';
const topics=new Map([
  ['经颅光刺激','Transcranial photobiomodulation'],
  ['光刺激与光遗传','Light stimulation and optogenetics'],
  ['神经调控','Neuromodulation'],
  ['经颅磁刺激','Transcranial magnetic stimulation'],
  ['经颅电刺激','Transcranial electrical stimulation']
]);

export function publicArticles(data){
  const unique=new Map();
  for(const row of data){
    if(!row || typeof row.title!=='string' || typeof row.topic!=='string' ||
       !row.title.trim() || !row.topic.trim() || !URL.canParse(row.url))continue;
    const url=new URL(row.url);
    if(url.origin!=='https://mp.weixin.qq.com' || url.username || url.password)continue;
    url.hash='';
    if(url.pathname==='/s'){
      if(!['__biz','mid','idx','sn'].every(name=>url.searchParams.get(name)))continue;
      const params=new URLSearchParams();
      for(const key of ['__biz','mid','idx','sn'])params.set(key,url.searchParams.get(key));
      url.search=params;
    }else if(/^\/s\/[\w-]+$/.test(url.pathname))url.search='';
    else continue;
    if(!unique.has(url.href))unique.set(url.href,{title:row.title,topic:row.topic,url:url.href});
  }
  return [...unique.values()];
}

export function findArticles(rows,query,topic){
  const matches=readingQuery(query);
  return rows.filter(row=>(!topic || row.topic===topic) &&
    matches(normalize([row.title,row.topic,topics.get(row.topic)].join(' '))));
}

if(typeof document!=='undefined'){
  const field=document.getElementById('wx-search');
  const status=document.getElementById('wx-status');
  const list=document.getElementById('wx-list');
  const filters=document.getElementById('wx-topics');
  const reset=document.getElementById('wx-reset');
  const retry=document.getElementById('wx-retry');
  const params=new URLSearchParams(location.search);
  let selected=params.get('topic')||'';
  field.value=params.get('keyword')||'';
  let articles;
  function render(){
    const en=document.documentElement.dataset.ui==='en';
    const label=name=>en?topics.get(name)||name:name;
    filters.setAttribute('aria-label',en?'Filter by topic':'筛选主题');
    retry.textContent=en?'Retry':'重试';
    if(!articles){
      status.textContent=retry.hidden?(en?'Loading articles…':'正在读取目录…'):
        (en?'Could not load articles.':'目录暂时无法读取。');
      return;
    }
    const matches=findArticles(articles,field.value,selected);
    const all=findArticles(articles,field.value,'');
    for(const button of filters.children){
      const name=button.value;
      const n=name?all.filter(row=>row.topic===name).length:all.length;
      button.hidden=Boolean(name)&&name!==selected&&!n;
      button.textContent=(name?label(name):en?'All':'全部')+' · '+n;
      button.setAttribute('aria-pressed',String(name===selected));
    }
    reset.hidden=!field.value&&!selected;
    reset.textContent=en?'Clear filters':'清空筛选';
    status.textContent=matches.length?
      (en?matches.length+(matches.length===1?' article':' articles'):matches.length+' 篇'):
      (en?'No matches. Try fewer words or clear filters.':'没有匹配文章，试试减少关键词或清空筛选。');
    list.replaceChildren();
    for(const row of matches){
      const item=document.createElement('li');
      const topic=document.createElement('small');
      topic.textContent=label(row.topic);
      const link=document.createElement('a');
      link.href=row.url;
      link.rel='noreferrer';
      link.lang='zh';
      link.textContent=row.title;
      item.append(topic,link);
      list.append(item);
    }
  }
  function update(){
    const url=new URL(location.href);
    for(const [key,value] of [['keyword',field.value.trim()],['topic',selected]]){
      if(value)url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null,'',url);
    render();
  }
  async function load(){
    retry.hidden=true;
    render();
    try{
      const response=await fetch(endpoint,{credentials:'omit',cache:'no-store',
        referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error();
      const data=await response.json();
      const rows=publicArticles(data);
      if(data.length&&!rows.length)throw Error();
      articles=rows;
      const names=new Set(['',...rows.map(row=>row.topic)]);
      if(!names.has(selected))selected='';
      for(const name of names){
        const button=document.createElement('button');
        button.type='button';
        button.value=name;
        button.onclick=()=>{selected=name;update()};
        filters.append(button);
      }
    }catch{
      retry.hidden=false;
    }
    render();
  }
  field.oninput=event=>{if(!event.isComposing)update()};
  field.oncompositionend=update;
  reset.onclick=()=>{field.value='';selected='';update();field.focus()};
  retry.onclick=load;
  document.addEventListener('cangjingge:language',render);
  load();
}
