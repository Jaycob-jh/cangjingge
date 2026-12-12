import sys
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from refresh_pubmed import verify, abstract


class Identity(unittest.TestCase):
    def test_new_id_needs_doi_and_title(self):
        tag = ET.fromstring(
            """<PubmedArticle><MedlineCitation><PMID>123456</PMID>
        <Article><ArticleTitle>Lateral targets</ArticleTitle></Article></MedlineCitation>
        <PubmedData><ArticleIdList><ArticleId IdType="doi">10.7890/test</ArticleId>
        </ArticleIdList></PubmedData></PubmedArticle>"""
        )
        r = dict(title="Lateral targets.", doi="10.7890/Test")
        self.assertEqual(verify(r, tag)["pmid"], "123456")
        for edit in [
            dict(title="Other study"),
            dict(doi="10.7890/wrong"),
            dict(pmid="33445"),
        ]:
            self.assertIsNone(verify({**r, **edit}, tag))

    def test_abstract_needs_license_and_same_id(self):
        article = (
            """<article><front><article-meta>
        <article-id pub-id-type="doi">10.7890/test</article-id>
        <article-id pub-id-type="pmid">123456</article-id>
        <permissions><license href="https://creativecommons.org/licenses/by/4.0/"/></permissions>
        <contrib-group><contrib contrib-type="author"><name><surname>Sample</surname></name></contrib></contrib-group>
        <abstract><p>"""
            + "Example text. " * 10
            + "</p></abstract></article-meta></front></article>"
        )
        query = ("key", {"pmcid": "PMC1234", "doi": "10.7890/test", "pmid": "123456"})
        self.assertEqual(
            abstract(query, ET.fromstring(article))[1]["authors"], ["Sample"]
        )
        for bad in [
            article.replace("by/", "by-nc/"),
            article.replace("123456", "123455"),
        ]:
            self.assertIsNone(abstract(query, ET.fromstring(bad))[1])
