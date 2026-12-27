import os
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from new_topics import baseline, enrich


class TopicIntake(unittest.TestCase):
    @patch.dict(os.environ, TOPIC_OFFLINE='1')
    def test_multiple_sources_and_preservation(self):
        rows = [
            dict(title='Cortical changes', abstract='We measured functional connectivity.'),
            dict(title='New measurements', keywords=['Transcranial magnetic stimulation']),
            dict(title='Hospital study', mesh=['Sleep deprivation']),
            dict(title='Cortical excitability', studyGroups=[
                dict(facts=[['Protocol', 'tDCS', 'p. 3', 'https://example.org']])]),
            dict(title='Cortical changes', topics=['01'], keywords=['Functional gradients', 'EEG']),
            dict(title='Cortical changes', topics=['01','01.05'], keywords=['Functional gradients']),
            dict(title='Measurement of temperature', studyGroups=[
                dict(facts=[['Wavelength', '810 nm', 'p. 1'], ['Protocol','tDCS', '']])]),
            dict(title='Photobiomodulation of skin', abstract='Previous studies used EEG. We measured wound closure.'),
            dict(title='Study on food', abstract='We excluded patients with major depression.'),
            dict(title='Correction: sample', keywords=['tACS']),
            dict(title='EEG measurement', id=next(iter(baseline()))),
        ]
        for i, row in enumerate(rows):
            row.setdefault('id', 'test-%d' % i)
            row.setdefault('topics', [])
        original = {r['id']:r['topics'][:] for r in rows}
        valid = set('01 01.02 01.05 02 02.02 02.03 07 07.03'.split())
        expected = [['01','01.05'],['02','02.02'],['07','07.03'],['02','02.03'],
                    ['01','01.02'],['01','01.05'],[],[],[],[],[]]
        for _ in range(2):
            enrich(rows,original,valid)
            self.assertEqual([r['topics'] for r in rows],expected)


    def test_direct_matching_only(self):
        from build_catalog import linked_facts
        row = dict(id='new', pmid='123', doi='10.1234/example')
        point = dict(kind='Direct', field='readout', value='EEG', where='p.3', pending=False)
        paper = dict(id='123', doi=row['doi'], groups={'arm':[point,dict(point,pending=True),
                     dict(point,kind='Estimated'),dict(point,where='')]})
        self.assertEqual(linked_facts(row,[paper]),[{'facts':[['readout','EEG','p.3']]}])
        self.assertFalse(linked_facts(row,[dict(paper,id='234')]))
        self.assertFalse(linked_facts(row,[dict(paper,doi='10.1234/other')]))
        self.assertFalse(linked_facts(row,[paper,paper]))
