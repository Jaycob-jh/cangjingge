import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from enrich_abstracts_europepmc import candidate


class AbstractPermissions(unittest.TestCase):
    def setUp(self):
        self.record = dict(doi='https://doi.org/10.1000/ABC', pmid='12345', authors=['Example A'])
        self.row = dict(language='eng', doi='10.1000/abc', pmid='12345',
                        abstractText='<h4>Results</h4><p>O<sub>2</sub> &lt; 5%</p>',
                        license='https://creativecommons.org/licenses/by/4.0/')

    def test_licensed_non_pmc(self):
        item = candidate(self.record, self.row)
        self.assertEqual(item['pmcid'], '')
        self.assertIn('O2 < 5%', item['text'])
        self.assertEqual(item['authors'], ['Example A'])

    def test_ambiguous_licence_is_skipped(self):
        for value in ('', 'cc by', 'https://example.org/licenses/by/4.0/'):
            self.assertIsNone(candidate(self.record, dict(self.row, license=value)))

    def test_metadata_mismatch(self):
        for key, value in [('pmid','6789'), ('doi','10.1000/other'), ('language','fra')]:
            self.assertIsNone(candidate(self.record, dict(self.row, **{key:value})))
