import {dailyButton} from './meeting.mjs';
const topicKey = name => ({'fMRI 脑网络':'fMRI 与脑网络','fMRI and brain networks':'fMRI 与脑网络','经颅聚焦超声':'经颅超声','Transcranial ultrasound':'经颅超声'})[name] || name;
// Source titles remain intact when switching back to Chinese.
const form = document.querySelector('.recommendation-controls');
const query = document.querySelector('#recommendation-query');
const topic = document.querySelector('#recommendation-topic');
const date = document.querySelector('#recommendation-date');
const source = document.querySelector('#recommendation-source');
const lanes = [...document.querySelectorAll('.recommendation-source')];
const clear = document.querySelector('#recommendation-reset');
const count = document.querySelector('#recommendation-count');
const empty = document.querySelector('#recommendation-empty');
const more = document.querySelector('#recommendation-more');
const pageSize = 12;
const groups = [...document.querySelectorAll('.recommendation-day')];
const grouped = document.querySelector('#recommendation-results').dataset.grouped === 'true';
const normalize = value => value.normalize('NFKC').toLowerCase().trim();
const cards = [...document.querySelectorAll('.recommendation-card')].map(element => {
  const body = element.querySelector('.recommendation-text');
  const title=element.querySelector('summary span');
  const original=body?.querySelector('.recommendation-original-title')?.textContent;
  if(title && original){
    const english=document.createElement('span');
    english.lang='en';english.translate=false;english.textContent=original;
    english.className='daily-en-title';title.className='daily-zh-title';
    title.after(english);
  }
  element.querySelector('.recommendation-text nav')?.append(dailyButton(element));
  const articleIds = [...(body?.querySelectorAll('a[href^="https://"]') || [])]
    .map(link => link.getAttribute('href')).join(' ');
  return {
    element,
    date: element.dataset.date,
    topics: JSON.parse(element.dataset.topics).map(topicKey),
    source: element.dataset.source,
    search: normalize([element.dataset.search, body?.textContent || '', articleIds].join(' ')),
  };
});

for (const name of new Set(cards.flatMap(card => card.topics))) {
  topic.add(new Option(name, name));
}
const params = new URLSearchParams(location.search);
const oldCategory = new URLSearchParams(location.hash.slice(1)).get('category');
query.value = params.get('keyword') || '';
topic.value = topicKey(params.get('topic') || oldCategory || '');
date.value = params.get('date') || '';
source.value = params.get('source') || '';

let limit = pageSize;
function render() {
  const words = normalize(query.value).split(/\s+/).filter(Boolean);
  let matches = 0;
  const matchedDays = new Set();
  for (const card of cards) {
    const match = (!topic.value || card.topics.includes(topic.value)) &&
      (!date.value || card.date === date.value) &&
      (!source.value || card.source === source.value) &&
      words.every(word => card.search.includes(word));
    if (match) {
      matches += 1;
      matchedDays.add(card.date);
    }
    card.element.hidden = !match || (grouped ? matchedDays.size : matches) > limit;
  }
  const pages = grouped ? matchedDays.size : matches;
  for (const lane of lanes) lane.hidden = !lane.querySelector('.recommendation-card:not([hidden])');
  for (const group of groups) {
    group.hidden = !group.querySelector('.recommendation-card:not([hidden])');
  }
  count.textContent = grouped ? `${matchedDays.size} 天 · ${matches} 条推荐` : `共 ${matches} 期荐读`;
  empty.hidden = matches > 0;
  more.hidden = pages <= limit;
}

function filter(event) {
  if (event?.isComposing) return;
  const url = new URL(location.href);
  for (const [name, value] of [['keyword', query.value.trim()], ['topic', topic.value], ['date', date.value], ['source', source.value]]) {
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
  }
  if (oldCategory) url.hash = '';
  history.replaceState(null, '', url);
  limit = pageSize;
  render();
}

query.addEventListener('input', filter);
query.addEventListener('compositionend', filter);
topic.addEventListener('change', filter);
date.addEventListener('change', filter);
source.addEventListener('change', filter);
clear.addEventListener('click', () => {
  query.value = topic.value = date.value = source.value = '';
  filter();
  query.focus();
});
more.addEventListener('click', () => {
  const start = limit;
  limit += pageSize;
  render();
  const shown = grouped ? groups.filter(group => !group.hidden) :
    cards.filter(card => !card.element.hidden).map(card => card.element);
  shown[start]?.querySelector('h2 a').focus();
});
form.hidden = count.hidden = false;
render();
const linked = document.getElementById(location.hash.slice(1));
if (linked instanceof HTMLDetailsElement && linked.closest('.recommendation-day')) linked.open = true;
