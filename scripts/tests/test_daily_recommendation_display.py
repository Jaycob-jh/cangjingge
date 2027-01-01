
import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from daily_recommendations import (dated_issues, equivalent_url, merge, message_markup,
                                   reading_scope, results_locations, text_metadata, recheck_markup)


class DailyRecommendationDisplayTests(unittest.TestCase):
    def test_later_check_does_not_replace_original_or_duplicate_links(self):
        url = 'https://example.org/abstract'
        item = dict(scope='abstract', date='2027-01-02', locator='Results',
                    url=url, zh='均值 < 2', en='Mean < 2')
        self.assertEqual(recheck_markup(None, set()), '')
        out = recheck_markup(item, {equivalent_url(url)})
        self.assertIn('仅摘要', out)
        self.assertIn('Mean &lt; 2', out)
        self.assertNotIn('href=', out)
        self.assertNotIn('translate="no"><div', out)
        self.assertIn(url, recheck_markup(item, set()))
        with self.assertRaises(ValueError):
            recheck_markup(dict(item, url='file:///notes.pdf'), set())

    def test_markdown_keeps_primary_link_once_in_presentation(self):
        source = 'https://example.com/article'
        raw = '**来源**　*BMC Psychiatry*\n原文：[期刊原文]('+source+')'
        result = message_markup(raw, source)
        self.assertIn('<em>BMC Psychiatry</em>', result)
        self.assertIn('<strong>来源</strong>', result)
        self.assertNotIn(source, result)
        self.assertIn('*BMC Psychiatry*', raw)

    def test_preserves_links_to_distinct_figure_and_pdf_page(self):
        source = 'https://example.com/paper'
        raw = '[论文]('+source+')\n\n[图 5]('+source+'#fig5)\n\n[表 3]('+source+'.pdf#page=20)'
        result = message_markup(raw, source)
        self.assertNotIn('href="'+source+'"', result)
        self.assertIn(source+'#fig5', result)
        self.assertIn(source+'.pdf#page=20', result)
        self.assertNotEqual(equivalent_url(source), equivalent_url(source+'#fig5'))

    def test_inlined_body_link_is_safe_and_preserved(self):
        source='https://example.com/fig(a)'
        raw='<script>bad</script> [原文]('+source+') *期刊*'
        result=message_markup(raw, source, inline_sources={equivalent_url(source)})
        self.assertIn('&lt;script&gt;', result)
        self.assertIn(source, result)
        self.assertNotIn('<script>',result)

    def test_reading_scope_uses_reading_not_availability(self):
        self.assertEqual(reading_scope('**阅读范围**　校样全文，核对结果和图 3。'), '作者稿或校样全文')
        self.assertEqual(reading_scope('目前仅核实题录，未能取得可核查摘要或全文。'), '仅核对书目信息')
        self.assertEqual(reading_scope('依据公开摘要。全文待补。'), '摘要阅读')
        self.assertEqual(reading_scope('原文：[期刊全文](https://example.com/paper)'), '')
        self.assertEqual(reading_scope('正式发表，建议阅读全文。'), '')
        self.assertEqual(reading_scope('局限。待核查线索：另一篇已读全文。'), '')
        self.assertEqual(text_metadata('英文标题：An English title','英文标题'), 'An English title')

    def test_result_label_survives_even_with_same_primary_url(self):
        source='https://example.com/article'
        study=dict(results=[dict(source='r',text='照射后的差异')],
                   sources={'r':dict(url=source,label='原文表 4，第 6 页')})
        label, links=results_locations('报告组间差异','',study,source)
        self.assertIn('表 4',label)
        self.assertEqual(len(links),1)

    def test_issue_does_not_reclassify_same_paper_on_another_date(self):
        issues=[('2026-12-23-minimal','[读论文](../posts/example.qmd#section)')]
        lookup=dated_issues(issues)
        self.assertEqual(lookup[('2026-12-23','example')],'2026-12-23-minimal')
        self.assertNotIn(('2026-12-22','example'),lookup)

    def test_explicit_scope_takes_priority_over_link_labels(self):
        self.assertEqual(reading_scope('**阅读范围**　公开预印本正文图 1–5。\n[摘要](https://example.org/a)'), '部分图表')
        self.assertEqual(reading_scope('阅读范围：期刊接收稿摘要与公开图表（图 3–4）。'), '摘要与公开图表')
        self.assertEqual(reading_scope('结论。阅读范围：期刊接收稿摘要与样本筛选方法。'), '摘要与部分正文')
        self.assertFalse(reading_scope('[PMC全文](https://example.org/full)'))

    def test_preserve_manual_review_and_allow_later_follow_up(self):
        row = dict(date='2026-12-31', identity='doi:10.1016/example', title='原题', topic='经颅光刺激',
                   url='https://example.org/paper', texts=['原始解读', '手动补记'])
        same = dict(row, identity='pmid:1234567', texts=['原始解读'])
        aliases = {same['identity']: row['identity']}
        self.assertEqual(merge([row], [same], aliases=aliases), [row])
        with self.assertRaisesRegex(ValueError, 'Conflicting delivery'):
            merge([row], [dict(same, texts=['另一份草稿'])], aliases=aliases)
        later = dict(same, date='2027-01-01', texts=['后续进展'])
        self.assertEqual(merge([row], [later], aliases=aliases), [later, row])
        self.assertEqual(row['texts'], ['原始解读', '手动补记'])

    def test_old_batch_format_is_idempotent(self):
        row=dict(date='2026-12-23',identity='doi:10.1016/example',title='推荐',topic='光刺激',
                 url='https://example.com/paper',texts=['**原推送**　*保持原文*'])
        self.assertEqual(merge([row],[row]),[row])


if __name__ == '__main__':
    unittest.main()
