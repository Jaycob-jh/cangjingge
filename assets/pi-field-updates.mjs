const filters = document.querySelector('.field-filters');
const query = document.querySelector('#field-query');
const date = document.querySelector('#field-date');
const status = document.querySelector('#field-status');
const groups = Array.from(document.querySelectorAll('[data-field-day]'));
const topicButtons = Array.from(filters?.querySelectorAll('[data-topic]') || []);
const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
let topic = '';
function render() {
  const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const group of groups) {
    let count = 0;
    for (const row of group.querySelectorAll('.field-card')) {
      const searchable = normalize(row.textContent + ' ' + row.dataset.identity);
      const visible = (!topic || row.dataset.topics.split(' ').includes(topic)) &&
        (!date.value || group.dataset.fieldDay === date.value) &&
        terms.every(term => searchable.includes(term));
      row.hidden = !visible;
      if (visible) count++;
    }
    group.hidden = count === 0;
    shown += count;
  }
  for (const button of topicButtons) button.setAttribute('aria-pressed', String(button.dataset.topic === topic));
  status.textContent = shown ? `显示 ${shown} 条动态` : '没有符合条件的动态。';
}
if (filters && query && date && status) {
  for (const button of topicButtons) button.addEventListener('click', () => { topic = button.dataset.topic; render(); });
  query.addEventListener('input', render);
  date.addEventListener('input', render);
  document.querySelector('#field-reset').addEventListener('click', () => {
    topic = '';
    query.value = '';
    date.value = '';
    render();
  });
  filters.hidden = false;
  render();
}
