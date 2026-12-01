"""Regression checks for catalog identity, topic integrity and public schema."""
import copy,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from build_catalog import validate_catalog

def fixture():
 return {'updated':'2026-12-01','topics':[{'id':'02','name':'调控','parent':None},{'id':'02.04','name':'经颅光刺激','parent':'02'}],'records':[{'id':'one','title':'Study','doi':'10.1234/example','topics':['02.04']}]}

class CatalogValidation(unittest.TestCase):
 def test_real_catalog_and_preservation(self):
  data=json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'));before=copy.deepcopy(data)
  self.assertEqual(validate_catalog(data),(len(data['records']),len(data['topics'])));self.assertEqual(data,before)
 def test_doi_normalization_prevents_duplicates(self):
  for alias in [' https://doi.org/10.1234/EXAMPLE ','doi:10.1234/EXAMPLE','10.1234/example']:
   data=fixture();data['records'].append({**data['records'][0],'id':'two','doi':alias})
   with self.assertRaisesRegex(ValueError,'Duplicate DOI'):validate_catalog(data)
 def test_explicit_pmid_and_public_url_agree_and_are_unique(self):
  data=fixture()
  article=data['records'][0]
  article['pmid']='42258987'
  article['url']='https://pubmed.ncbi.nlm.nih.gov/42258987/?utm_source=share'
  validate_catalog(data)
  data['records'].append({'id':'two','title':'Other','url':article['url'],'topics':[]})
  with self.assertRaisesRegex(ValueError,'Duplicate PMID'):validate_catalog(data)
  data['records'].pop()
  article['pmid']='42258986'
  with self.assertRaisesRegex(ValueError,'Conflicting PubMed'):validate_catalog(data)
  article['pmid']='not an identifier'
  with self.assertRaisesRegex(ValueError,'Invalid PMID'):validate_catalog(data)
 def test_unknown_topic(self):
  data=fixture();data['records'][0]['topics']=['02.05']
  with self.assertRaisesRegex(ValueError,'Unknown topic'):validate_catalog(data)
 def test_duplicate_record_and_alias_identities(self):
  data=fixture();data['records'].append(copy.deepcopy(data['records'][0]))
  with self.assertRaisesRegex(ValueError,'identity'):validate_catalog(data)
  data=fixture();data['records'][0]['aliases']=['one']
  with self.assertRaisesRegex(ValueError,'aliases'):validate_catalog(data)
 def test_private_record_and_top_level_fields_rejected(self):
  data=fixture();data['records'][0]['source_account']='private-library'
  with self.assertRaisesRegex(ValueError,'schema'):validate_catalog(data)
  data=fixture();data['source_statistics']={}
  with self.assertRaisesRegex(ValueError,'public catalog fields'):validate_catalog(data)
 def test_topic_schema_does_not_export_extra_fields(self):
  data=fixture();data['topics'][0]['source_account']='private-library'
  with self.assertRaisesRegex(ValueError,'topic schema'):validate_catalog(data)
 def test_topic_identity_and_parent_graph(self):
  data=fixture();data['topics'].append(copy.deepcopy(data['topics'][0]))
  with self.assertRaisesRegex(ValueError,'Duplicate topic'):validate_catalog(data)
  for parent in ['missing','02.04']:
   data=fixture();data['topics'][0]['parent']=parent
   with self.assertRaisesRegex(ValueError,'parent'):validate_catalog(data)
 def test_public_reference_and_curated_card_boundaries(self):
  for url in ['file:///I:/private/paper.pdf','I:/private/paper.pdf']:
   data=fixture();data['records'][0]['url']=url
   with self.assertRaisesRegex(ValueError,'reference URL'):validate_catalog(data)
  for path in ['missing','../index']:
   data=fixture();data['records'][0]['curated_path']=path
   with self.assertRaisesRegex(ValueError,'curated card'):validate_catalog(data)

if __name__=='__main__':unittest.main()
