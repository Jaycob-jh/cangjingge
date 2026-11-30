import copy,json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import build_reading_links as module

class MemberReadingLinks(unittest.TestCase):
    def setUp(self):
        self.record={'id':'paper','doi':'10.1234/formal','curated_path':'papers/curated.html'}
        self.publication={'id':'work','doi':'10.1234/formal','members':['member'],'versions':[{'doi':'https://doi.org/10.1234/PREPRINT'}]}
        self.members=[{'id':'member','name':'成员'}]
    def compile(self,notes,publications=None):
        return module.compile_links([self.record],[],[],[],notes,publications or [self.publication],self.members)
    def test_member_and_publication_backlinks_without_mutating_manual_content(self):
        note='---\ndoi: 10.1234/formal\ntitle: 人工题名\n---\n人工正文。\n## References\n[other](https://doi.org/10.1234/other)'
        original=copy.deepcopy(self.record)
        result=self.compile([('manual',note)])
        links=result['pages']['notes/posts/manual.html']
        self.assertEqual({x['kind'] for x in links},{'catalog','publication','member'})
        self.assertFalse(any('other' in x['href'] for x in links))
        self.assertFalse(any(x['href']=='notes/posts/manual.html' for x in links))
        self.assertEqual(self.record,original)
    def test_explicit_preprint_version_links_members_without_claiming_formal_study(self):
        result=self.compile([('preprint','---\ndoi: DOI:10.1234/preprint\ntitle: Earlier\n---\n')])
        links=result['pages']['notes/posts/preprint.html']
        self.assertTrue(any(x['href']=='people/member.html' for x in links))
        self.assertTrue(any(x['href']=='publications/index.html#work' for x in links))
        self.assertFalse(any(x['kind']=='study' for x in links))
    def test_version_identity_conflict_is_rejected(self):
        other=copy.deepcopy(self.publication);other['id']='another';other['doi']='10.1234/another'
        with self.assertRaisesRegex(ValueError,'Conflicting publication version'):
            self.compile([], [self.publication,other])
    def test_unknown_member_is_rejected(self):
        self.publication['members']=['unknown']
        with self.assertRaisesRegex(ValueError,'Unknown publication member'):
            self.compile([])
    def test_render_is_static_idempotent_and_authored_file_is_unchanged(self):
        out=Path(__file__).resolve().parents[3]/'cangjingge-work'/'test-artifacts'
        out.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=out) as temp:
            root=Path(temp)
            for path in ['assets','docs/notes/posts','docs/people','notes/posts']:(root/path).mkdir(parents=True,exist_ok=True)
            source=root/'notes/posts/manual.qmd';source.write_text('人工正文',encoding='utf-8')
            target=root/'docs/notes/posts/manual.html';target.write_text('<main><p>人工正文</p></main>',encoding='utf-8')
            (root/'docs/people/member.html').write_text('<main>Member</main>',encoding='utf-8')
            index={'pages':{'notes/posts/manual.html':[{'kind':'member','title':'成员','href':'people/member.html'}]}}
            (root/'assets/reading-links.json').write_text(json.dumps(index),encoding='utf-8')
            with patch.object(module,'ROOT',root):
                module.render_page_links();first=target.read_bytes();module.render_page_links()
            self.assertEqual(first,target.read_bytes())
            self.assertIn('../../people/member.html',target.read_text(encoding='utf-8'))
            self.assertEqual(source.read_text(encoding='utf-8'),'人工正文')

if __name__=='__main__':unittest.main()