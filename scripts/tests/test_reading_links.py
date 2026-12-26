import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_reading_links import primary_doi, compile_links, uncatalogued_public_dois


class ReadingLinks(unittest.TestCase):
    def test_result_previews_keep_manual_summaries_and_inline_numbers(self):
        import tempfile
        from unittest.mock import patch
        import build_reading_links as reading
        with tempfile.TemporaryDirectory() as d, patch.object(reading, 'ROOT', Path(d)):
            posts = Path(d) / 'notes' / 'posts'
            posts.mkdir(parents=True)
            note = posts / 'demo.qmd'
            source = '<a href="../notes/posts/demo.html" class="quarto-grid-link"><div class="card-text listing-description delink"><strong>英文题名</strong> Title</div></a>'
            page = posts / 'demo.html'
            page.write_text('<section id="结果怎么读"><h2>结果怎么读</h2><p>组间差异不显著（p = 0.18）。 <a href="https://example.org">原文</a></p>', encoding='utf8')
            note.write_text('---\ntitle: demo\ndescription: chosen\n---', encoding='utf8')
            self.assertEqual(reading.note_previews(source, posts), source)
            note.write_text('---\ntitle: demo\n---', encoding='utf8')
            result = reading.note_previews(source, posts)
            self.assertIn('组间差异不显著（p = 0.18）。', result)
            self.assertIn('英文题名', result)
            self.assertEqual(result, reading.note_previews(result, posts))
            self.assertNotIn('https://', result)

    def test_report_missing_papers_without_treating_citations_as_primary(self):
        catalog = [{'doi': '10.1234/known'}]
        studies = [{'id': 'card', 'doi': '10.1234/missing'}]
        notes = [
            ('known', '---\ndoi: "https://doi.org/10.1234/KNOWN"\n---'),
            ('new', '---\ndoi: 10.1234/new\n---'),
            ('guide', 'A guide\n## References\nhttps://doi.org/10.1234/citation'),
        ]
        self.assertEqual(uncatalogued_public_dois(catalog, studies, notes), [
            ('10.1234/missing', 'library/tpbm/card'),
            ('10.1234/new', 'notes/posts/new'),
        ])

    def test_parameter_link_requires_same_verified_pmid_and_doi(self):
        doi = '10.1234/example'
        article = {'id': 'card', 'doi': doi, 'pmid': '42258987'}
        def links(references):
            index = compile_links([article], [], [], [], [], parameter_identities=references)
            return index['records'].get('card', [])
        self.assertEqual(links([(doi, '42258986'), ('10.1234/other', '42258987')]), [])
        self.assertEqual(links([(doi, '42258987')])[0]['href'], 'research/tpbm-parameters.html?filters=1&f_paper=42258987')

    def test_pmid_only_parameter_link_does_not_cross_records(self):
        pmid = '34291201'
        records = [{'id': 'exact', 'pmid': pmid}, {'id': 'other', 'pmid': '34291202'},
                   {'id': 'conflict', 'pmid': pmid, 'doi': '10.1234/other'}]
        links = compile_links(records, [], [], [], [], parameter_identities=[('', pmid)])['records']
        self.assertEqual(set(links), {'exact'})
        self.assertTrue(links['exact'][0]['href'].endswith('f_paper=' + pmid))

    def test_citations_after_heading_are_not_primary(self):
        self.assertIsNone(primary_doi('---\ntitle: Guide\n---\nGeneral guide\n## References\n[paper](https://doi.org/10.1234/cited)'))

    def test_ambiguous_versions_require_explicit_identity(self):
        text = '---\ntitle: Versions\n---\n[formal](https://doi.org/10.1234/formal) [preprint](https://doi.org/10.1234/preprint)'
        self.assertIsNone(primary_doi(text))
        explicit = text.replace('title: Versions', 'title: Versions\ndoi: "https://doi.org/10.1234/FORMAL"')
        self.assertEqual(primary_doi(explicit), '10.1234/formal')

    def test_parentheses_inside_doi_survive_markdown(self):
        self.assertEqual(primary_doi('[DOI](https://doi.org/10.1016/S1053-8119(03)00483-X)'), '10.1016/s1053-8119(03)00483-x')

    def test_reciprocal_links_and_manual_fields(self):
        record = {'id': 'paper', 'doi': 'DOI:10.1234/Example', 'curated_path': 'papers/manual.html'}
        study = {'id': 'study', 'doi': '10.1234/example', 'questions': ['q']}
        topics = [{'id': 'topic', 'title': 'Topic', 'entries': [{'study_id': 'study'}, {'catalog_id': 'paper'}]}]
        note = '---\ndoi: 10.1234/example\ntitle: Note\n---\n## References\n[other](https://doi.org/10.1234/unrelated)'
        result = compile_links([record], [study], [{'id': 'q', 'title': 'Question'}], topics, [('note', note)])
        self.assertEqual(record['curated_path'], 'papers/manual.html')
        links = result['records']['paper']
        self.assertEqual({x['kind'] for x in links}, {'study', 'compare', 'note', 'topic', 'question'})
        self.assertEqual(len(links), 5)
        self.assertTrue(any(x['href'] == 'library/record.html?id=paper' for x in result['studies']['study']))
        self.assertFalse(any('unrelated' in x['href'] for x in links))


if __name__ == '__main__':
    unittest.main()
