/* Follow public topics in this browser. Reading does not acknowledge updates. */
(async () => {
  const topicPanel = document.querySelector('[data-topic-watch]');
  const overview = document.querySelector('[data-topic-following]');
  if (!topicPanel && !overview) return;
  const store = 'cangjingge.topic-watch.v1:';
  const make = (tag, text) => Object.assign(document.createElement(tag), {textContent: text});
  const buttons = (text, action) => {
    const button = make('button', text);
    button.type = 'button';
    button.className = 'btn btn-outline-primary btn-sm me-2';
    button.onclick = action;
    return button;
  };
  const link = (text, href) => Object.assign(make('a', text), {href});
  const status = make('p', '');
  status.setAttribute('role', 'status');
  let topics;
  try {
    const res = await fetch(new URL('topic-updates.json', document.currentScript.src), {cache:'no-cache'});
    if (!res.ok) throw Error();
    topics = await res.json();
  } catch {
    (topicPanel || overview).append(make('p', '专题更新暂时未载入，可刷新重试。'));
    return;
  }
  function read(id) {
    const value = JSON.parse(localStorage.getItem(store + id));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  }
  function snapshot(papers) {
    return Object.fromEntries(Object.entries(papers).map(([key, {anchor,title,href,...revisions}]) => [key,revisions]));
  }
  function changes(topic, prior) {
    const now = snapshot(topic.papers), result = [];
    for (const [key, current] of Object.entries(now)) {
      const old = prior[key];
      const fields = [...new Set([...Object.keys(old || {}), ...Object.keys(current)])]
        .filter(name => current[name] !== old?.[name]);
      if (!old || fields.length) result.push({paper:topic.papers[key], label:old ? fields.join('、') + '有更新' : '新收录'});
    }
    return result;
  }
  function write(id, value, message) {
    try {
      if (value === null) localStorage.removeItem(store + id);
      else localStorage.setItem(store + id, JSON.stringify(value));
      render();
      status.textContent = message;
    } catch { status.textContent = '浏览器未能保存关注设置。'; }
  }
  function render() {
    if (topicPanel) {
      const id = topicPanel.dataset.topicWatch, topic = topics[id], prior = read(id);
      const subject = id.startsWith('question-') ? '问题' : '专题';
      topicPanel.replaceChildren(make('h3',subject+'更新'));
      topicPanel.append(make('p',prior ? '关注保存在此浏览器。' : '关注后，再来可看到新增论文、参数和笔记。'));
      if (!prior) topicPanel.append(buttons('关注本'+subject, () => write(id, snapshot(topic.papers), '已关注，从本次开始比较。')));
      else {
        const delta = changes(topic,prior);
        topicPanel.append(make('p',delta.length ? delta.length + ' 篇论文有更新' : '已读完当前更新。'));
        if (delta.length) {
          const list = document.createElement('ul');
          for (const {paper,label} of delta) {
            const item = make('li',label+' · ');
            item.append(link(paper.title, paper.href || '#'+paper.anchor)); list.append(item);
          }
          topicPanel.append(list,buttons('标为已读',() => write(id,snapshot(topic.papers),'本次更新已读。')));
        }
        topicPanel.append(buttons('取消关注',() => write(id,null,'已取消关注。')));
      }
      topicPanel.append(status);
    } else {
      overview.replaceChildren();
      const followed = Object.entries(topics).filter(([id]) => read(id));
      if (!followed.length) return;
      overview.append(make('h2','我关注的专题和问题'));
      const list = document.createElement('ul');
      for (const [id,topic] of followed) {
        const count = changes(topic,read(id)).length;
        const item = document.createElement('li');
        item.append(link(topic.title,(topic.path || 'topic-'+id+'.html')+'#topic-updates'),document.createTextNode(count ? ' · '+count+' 篇有更新' : ' · 已读'));
        list.append(item);
      }
      overview.append(list);
    }
  }
  if (topicPanel) topicPanel.id = 'topic-updates';
  function refresh() {
    try { render(); } catch { (topicPanel || overview).replaceChildren(make('p','当前浏览器无法读取关注设置。')); }
  }
  refresh();
  window.addEventListener('storage', e => { if (!e.key || e.key.startsWith(store)) refresh(); });
})();