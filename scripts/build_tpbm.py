"""Build sourced study cards and question pages from the public curation data."""
from pathlib import Path
import json
from html import escape
from literature_common import normalize_doi

ROOT = Path(__file__).resolve().parents[1]
LABELS = {'population':'研究对象','design':'研究设计','wavelength':'波长','mode':'连续光 / 脉冲','target':'照射位置','irradiance':'辐照度 / 功率','spot':'光斑','duration':'照射时间与疗程','dose':'剂量','control':'对照怎么做','readout':'观察指标','timing':'测量时间'}

def connect_parameter_cards(studies):
    """Fill missing DOI links without changing extracted evidence or edited links."""
    path = ROOT/'assets/tpbm-parameters.json'
    if not path.is_file():
        return
    parameters = json.loads(path.read_text(encoding='utf8'))
    cards = {normalize_doi(s['doi']): s['id'] for s in studies}
    added = 0
    for paper in parameters['papers']:
        if not paper.get('doi'):
            continue
        card = cards.get(normalize_doi(paper.get('doi', '')))
        if card and not paper.get('card'):
            paper['card'] = card
            added += 1
    exclusions = json.loads((ROOT/'data/tpbm-parameter-exclusions.json').read_text(encoding='utf-8'))
    identities = {paper['id']: paper for paper in parameters['papers']}
    screened = set()
    for review in exclusions:
        paper = identities.get(review['pmid'])
        if not paper or normalize_doi(paper['doi']) != normalize_doi(review['doi']) or not review['reason'].strip():
            raise ValueError('参数检索范围记录的文献身份或依据无效')
        if review['pmid'] in screened or paper.get('card'):
            raise ValueError('排除项重复或与全文对比卡冲突：' + review['pmid'])
        screened.add(review['pmid'])
    if added or exclusions != parameters.get('exclusions'):
        parameters['exclusions'] = exclusions
        path.write_text(json.dumps(parameters, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf8')
    print(f'Parameter index: {added} missing study-card links added')

def link(s, key):
    r = s['sources'][key]
    return f"[{r['label']}]({r['url']})"

def main():
    data = json.loads((ROOT/'data/tpbm-studies.json').read_text(encoding='utf8'))
    questions = json.loads((ROOT/'data/tpbm-questions.json').read_text(encoding='utf8'))
    studies = data['studies']
    assert len({s['id'] for s in studies}) == len(studies)
    assert len({s['doi'].lower() for s in studies}) == len(studies)
    byid = {s['id']:s for s in studies}
    qids = {q['id'] for q in questions}
    for q in questions:
        expected = {s['id'] for s in studies if q['id'] in s['questions']}
        actual = set(q['studies'])
        assert actual == expected, f"研究与问题关联不一致：{q['id']}；问题页缺少 {sorted(expected-actual)}；研究卡缺少 {sorted(actual-expected)}"
    (ROOT/'library/tpbm').mkdir(exist_ok=True)
    (ROOT/'research/questions').mkdir(exist_ok=True)
    for s in studies:
        assert set(s['fields']) == set(LABELS), s['id']
        assert set(s['questions']) <= qids
        for item in [*s['fields'].values(), *s['results']]:
            assert item['source'] in s['sources'], s['id']
        assert all(x['url'].startswith('https://') for x in s['sources'].values())
        lines = ['---', 'title: '+json.dumps(s['title_zh'],ensure_ascii=False), 'toc: true', 'css: ../../assets/tpbm-study.css', '---', '',
            f"**{s['short']} · {s['kind']}**", '', s['title'], '',
            f"*{s['journal']}* · [DOI: {s['doi']}](https://doi.org/{s['doi']}) · [阅读全文]({s['fulltext']})", '',
            f"阅读范围：{s['reading']}。", '',
            '::: {.tp-study-actions}', '[看主要结果](#结果怎么看){.btn .btn-primary}',
            f"[加入研究对比](../../research/tpbm-compare.html?selected={s['id']}){{.btn .btn-outline-secondary}}", ':::', '',
            '## 怎么做', '', '```{=html}', '<dl class="tp-study-fields">']
        for key,label in LABELS.items():
            f=s['fields'][key]
            src=s['sources'][f['source']]
            lines.append(f'<div><dt>{escape(label)}</dt><dd>{escape(f["value"])}<br><a href="{escape(src["url"],quote=True)}" target="_blank" rel="noopener">{escape(src["label"])}</a></dd></div>')
        lines += ['</dl>', '```']
        lines += ['', '## 结果怎么看', '']
        for r in s['results']: lines += [f"- {r['text']}（{link(s,r['source'])}）"]
        lines += ['', '## 对实验设计有什么用', '', s['interpretation'], '', '## 接着读', '']
        for q in questions:
            if q['id'] in s['questions']: lines += [f"- [{q['title']}](../../research/questions/{q['id']}.qmd)"]
        lines += ['', '```{=html}', f'<div id="study-reading-links" data-study="{s["id"]}"></div>',
                  '<script type="module" src="../../assets/reading-links.js"></script>', '```']
        lines += ['', '[修改这篇研究的整理](https://github.com/Jaycob-jh/cangjingge/edit/main/data/tpbm-studies.json)', '']
        (ROOT/f"library/tpbm/{s['id']}.qmd").write_text('\n'.join(lines),encoding='utf8')
    index = ['---','title: "经颅光刺激：按问题读"','toc: false','page-layout: full','---','','<details class="step-guide"><summary>使用说明</summary><ol class="zk-steps" aria-label="使用步骤"><li>选择要解决的实验问题；</li><li>读关键研究，查看原文图表；</li><li>将相关研究加入对比。</li></ol></details>','','[打开研究对比](tpbm-compare.qmd){.btn .btn-primary}','','::: {.zk-grid}']
    for q in questions:
        assert set(q['studies']) <= set(byid)
        index += ['::: {.zk-card}',f"### [{q['title']}](questions/{q['id']}.qmd)",q['intro'],':::','']
        lines=['---','title: '+json.dumps(q['title'],ensure_ascii=False),'toc: true','---','',q['answer'],'',f"[对比本页研究](../tpbm-compare.html?question={q['id']}) · [全部问题](../tpbm-questions.qmd)",'']
        lines += ['```{=html}', f'<div id="topic-updates" data-topic-watch="question-{escape(q["id"])}"></div>', '<script defer src="../../assets/topic-updates.js"></script>', '```', '']
        lines += ['## 把研究放在一起看', '']
        for block in q['evidence']:
            s=byid[block['study']]
            lines += [f"### {s['short']}：{block['heading']}",'',block['text'],'',f"[研究参数与结果](../../library/tpbm/{s['id']}.qmd) · "+' · '.join(link(s,k) for k in block['sources']),'']
        lines += ['## 做实验时看什么','']+['- '+x for x in q['takeaways']]
        lines += ['','## 相关研究','']+[f"- [{byid[i]['short']}：{byid[i]['title_zh']}](../../library/tpbm/{i}.qmd)" for i in q['studies']]
        lines += ['','[修改这页内容](https://github.com/Jaycob-jh/cangjingge/edit/main/data/tpbm-questions.json)','']
        (ROOT/f"research/questions/{q['id']}.qmd").write_text('\n'.join(lines),encoding='utf8')
    index += [':::','']
    (ROOT/'research/tpbm-questions.qmd').write_text('\n'.join(index),encoding='utf8')
    (ROOT/'library/tpbm-index.md').write_text('\n'.join(f"- [{s['short']}：{s['title_zh']}](../library/tpbm/{s['id']}.qmd)" for s in sorted(studies,key=lambda s:s['year'],reverse=True))+'\n',encoding='utf8')
    data['question_titles'] = {q['id']: q['title'] for q in questions}
    target = ROOT / 'assets/tpbm-studies.json'
    target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    connect_parameter_cards(studies)
    print(f'TPBM: {len(studies)} sourced studies, {len(questions)} question pages')

if __name__ == '__main__': main()
