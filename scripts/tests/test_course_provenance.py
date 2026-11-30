"""Protect arm/phase identity and original public source locations."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('courses',ROOT/'scripts/build_tpbm_courses.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class CourseProvenance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        read=lambda f:json.loads((ROOT/f).read_text(encoding='utf-8'))
        cls.data=read('data/tpbm-course-arms.json')
        cls.studies={s['id']:s for s in read('data/tpbm-studies.json')['studies']}
        cls.base=read('assets/tpbm-parameters.json')
    def test_sources_validate_without_mutation(self):
        before=copy.deepcopy(self.data)
        self.assertEqual(module.validate(self.data,self.studies,self.base),len(self.data['arms']))
        self.assertEqual(self.data,before)
    def test_publisher_pdf_cannot_be_borrowed_by_another_paper(self):
        data=copy.deepcopy(self.data)
        doi='10.34172/jlms.2022.65'
        pdf=data['source_editions'][doi][0]
        other=next(arm for arm in data['arms'] if arm['doi'] and arm['doi']!=doi)
        other['entries'][0]['source_url']=pdf+'#page=3'
        with self.assertRaisesRegex(ValueError,'同篇原文'):
            module.validate(data,self.studies,self.base)

    def test_publisher_edition_has_a_single_article_identity(self):
        data=copy.deepcopy(self.data)
        keys=list(data['source_editions'])
        data['source_editions'][keys[1]].extend(data['source_editions'][keys[0]])
        with self.assertRaisesRegex(ValueError,'唯一'):
            module.validate(data,self.studies,self.base)

    def test_cross_arm_entry_rejected(self):
        data=copy.deepcopy(self.data)
        data['arms'][0]['entries'][0]['course_plan_id']='another-arm'
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)
    def test_sham_cannot_borrow_emitted_wavelength(self):
        data=copy.deepcopy(self.data)
        sham=next(a for a in data['arms'] if a['emission']=='none')
        entry=copy.deepcopy(sham['entries'][0]);entry['field']='Wavelength_nm';entry['value']='808'
        sham['entries'].append(entry)
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)
    def test_wrong_paper_source_rejected(self):
        data=copy.deepcopy(self.data)
        data['arms'][0]['entries'][0]['source_url']='https://pmc.ncbi.nlm.nih.gov/articles/PMC123/'
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)
    def test_pending_not_published_as_verified(self):
        data=copy.deepcopy(self.data);data['arms'][0]['entries'][0]['pending']=True
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)
    def test_uncertain_fields_require_a_reason_and_two_flags(self):
        data=copy.deepcopy(self.data)
        entry=next(e for arm in data['arms'] for e in arm['entries'] if e['pending'])
        entry['source_note']=''
        with self.assertRaisesRegex(ValueError,'原因'):
            module.validate(data,self.studies,self.base)

    def test_positive_on_time_rejected_for_lights_off(self):
        data=copy.deepcopy(self.data)
        entry=next(e for arm in data['arms'] if arm['emission']=='none' for e in arm['entries'] if e['field']=='Duration_min')
        entry['durationBasis']='on'
        with self.assertRaisesRegex(ValueError,'不出光'):
            module.validate(data,self.studies,self.base)

    def test_actual_attendance_cannot_be_calculated(self):
        data=copy.deepcopy(self.data)
        arm=next(a for a in data['arms'] if any(e['field']=='Session_Count_Basis' and e['value']=='Completed' for e in a['entries']) and any(e['field']=='Total_Sessions' for e in a['entries']))
        next(e for e in arm['entries'] if e['field']=='Total_Sessions')['kind']='Calculated'
        with self.assertRaisesRegex(ValueError,'实际完成次数'):module.validate(data,self.studies,self.base)
    def test_actual_attendance_cannot_be_converted(self):
        data=copy.deepcopy(self.data)
        arm=next(a for a in data['arms'] if any(e['field']=='Session_Count_Basis' and e['value']=='Completed' for e in a['entries']) and any(e['field']=='Total_Sessions' for e in a['entries']))
        next(e for e in arm['entries'] if e['field']=='Total_Sessions')['kind']='Converted'
        with self.assertRaisesRegex(ValueError,'实际完成次数'):module.validate(data,self.studies,self.base)

    def test_completed_session_summary_is_not_a_numeric_count(self):
        data=copy.deepcopy(self.data)
        arm=next(a for a in data['arms'] if any(e['field']=='Session_Count_Basis' and e['value']=='Completed' for e in a['entries']) and any(e['field']=='Completion_Summary' for e in a['entries']))
        next(e for e in arm['entries'] if e['field']=='Completion_Summary')['kind']='Converted'
        module.validate(data,self.studies,self.base)

    def test_completed_session_mean_and_sd_must_be_direct(self):
        for field in ('Completed_Sessions_Mean','Completed_Sessions_SD'):
            data=copy.deepcopy(self.data)
            arm=next(a for a in data['arms'] if any(e['field']=='Session_Count_Basis' and e['value']=='Completed' for e in a['entries']))
            template=copy.deepcopy(next(e for e in arm['entries'] if e['field']=='Session_Count_Basis'))
            template.update(field=field,value='2',kind='Converted')
            arm['entries'].append(template)
            with self.subTest(field=field):
                with self.assertRaisesRegex(ValueError,'实际完成次数'):module.validate(data,self.studies,self.base)

    def test_session_count_basis_must_be_exactly_one_planned_or_completed(self):
        cases=[]
        unknown=copy.deepcopy(self.data)
        basis=next(e for e in unknown['arms'][0]['entries'] if e['field']=='Session_Count_Basis')
        basis['value']='Estimated'
        cases.append(unknown)
        duplicate=copy.deepcopy(self.data)
        basis=next(e for e in duplicate['arms'][0]['entries'] if e['field']=='Session_Count_Basis')
        duplicate['arms'][0]['entries'].append(copy.deepcopy(basis))
        cases.append(duplicate)
        missing=copy.deepcopy(self.data)
        missing['arms'][0]['entries']=[e for e in missing['arms'][0]['entries'] if e['field']!='Session_Count_Basis']
        cases.append(missing)
        for data in cases:
            with self.subTest():
                with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)

    def test_planned_session_count_may_be_converted(self):
        data=copy.deepcopy(self.data)
        arm=next(a for a in data['arms'] if any(e['field']=='Session_Count_Basis' and e['value']=='Planned' for e in a['entries']) and any(e['field']=='Total_Sessions' for e in a['entries']))
        next(e for e in arm['entries'] if e['field']=='Total_Sessions')['kind']='Converted'
        module.validate(data,self.studies,self.base)
    def test_non_card_document_identity_rejected(self):
        data=copy.deepcopy(self.data)
        key=next(iter(data['documents']))
        data['documents'][key]['doi']='10.0000/wrong-paper'
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)
    def test_document_path_cannot_point_to_another_pmc(self):
        data=copy.deepcopy(self.data)
        key=next(iter(data['documents']))
        data['documents'][key]['url']='https://pmc.ncbi.nlm.nih.gov/articles/PMC123/'
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)

    def test_no_doi_requires_verified_pmid_document(self):
        data=copy.deepcopy(self.data)
        del data['documents']['34291201']
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)

    def test_no_doi_cannot_match_another_empty_doi(self):
        data=copy.deepcopy(self.data)
        arm=next(a for a in data['arms'] if a['id']=='epc2019-delayed')
        arm['paper_id']='111'
        with self.assertRaises(ValueError):module.validate(data,self.studies,self.base)

if __name__=='__main__':unittest.main()
