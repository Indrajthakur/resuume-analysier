import unittest, pathlib, sys, io, zipfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'server'))
from extract import extract
FIX=pathlib.Path(__file__).parent/'fixtures'
class ExtractionTests(unittest.TestCase):
    def test_pdf(self):
        self.assertIn('Built a SQL database',extract((FIX/'resume.pdf').read_bytes(),'pdf')['text'])
    def test_docx(self):
        self.assertIn('Built a SQL database',extract((FIX/'resume.docx').read_bytes(),'docx')['text'])
    def test_scanned_pdf(self):
        self.assertEqual(extract((FIX/'scan.pdf').read_bytes(),'pdf')['text'],'')
    def test_invalid(self):
        with self.assertRaises(ValueError):extract(b'not a PDF','pdf')
        with self.assertRaises(ValueError):extract(b'','docx')
        with self.assertRaises(ValueError):extract(b'x'*(5*1024*1024+1),'pdf')
    def test_zip_not_docx(self):
        b=io.BytesIO()
        with zipfile.ZipFile(b,'w') as z:z.writestr('file.txt','not a word file')
        with self.assertRaises(ValueError):extract(b.getvalue(),'docx')
