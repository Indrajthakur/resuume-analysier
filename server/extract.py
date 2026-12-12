"""Extract in memory; no OCR, disk writes, or raw-document logging."""
import io, json, sys, zipfile
from defusedxml import ElementTree as ET
from pypdf import PdfReader

MAX_BYTES = 5 * 1024 * 1024
MAX_TEXT = 60000
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'

class ExtractionError(ValueError):
    pass

def extract(data, extension):
    if not 0 < len(data) <= MAX_BYTES:
        raise ExtractionError('File must be between 1 byte and 5 MB.')
    if extension == 'pdf':
        if not data.startswith(b'%PDF-'):
            raise ExtractionError('This is not a valid PDF file.')
        reader = PdfReader(io.BytesIO(data), strict=False)
        if reader.is_encrypted:
            raise ExtractionError('Encrypted PDFs are not supported. Paste the text instead.')
        if len(reader.pages) > 100:
            raise ExtractionError('PDF exceeds the 100-page limit. Paste the relevant text instead.')
        parts = []
        size = 0
        for page in reader.pages:
            part = page.extract_text() or ''
            parts.append(part)
            size += len(part) + 1
            if size > MAX_TEXT: break
        text = '\n'.join(parts)
    elif extension == 'docx':
        if not data.startswith(b'PK\x03\x04'):
            raise ExtractionError('This is not a valid DOCX file.')
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            infos = z.infolist()
            if len(infos) > 2000 or sum(i.file_size for i in infos) > 30*1024*1024:
                raise ExtractionError('DOCX expands beyond the extraction limit.')
            if '[Content_Types].xml' not in z.namelist() or 'word/document.xml' not in z.namelist():
                raise ExtractionError('This ZIP is not a Word DOCX document.')
            xml = z.read('word/document.xml')
            root = ET.fromstring(xml)
            paragraphs = []
            for p in root.iter(W+'p'):
                chunks = []
                for node in p.iter():
                    if node.tag == W+'t': chunks.append(node.text or '')
                    elif node.tag == W+'tab': chunks.append('\t')
                    elif node.tag in (W+'br', W+'cr'): chunks.append('\n')
                paragraphs.append(''.join(chunks))
            text = '\n'.join(paragraphs)
    else:
        raise ExtractionError('Choose a PDF or DOCX file.')
    text = text.replace('\x00','').strip()
    return {'text': text[:MAX_TEXT], 'truncated': len(text)>MAX_TEXT}

def main():
    try:
        result=extract(sys.stdin.buffer.read(MAX_BYTES+1),sys.argv[1])
    except ExtractionError as e:
        result={'error':str(e)}
    except Exception:
        result={'error':'Could not read this document. It may be damaged or unsupported. Paste the résumé text instead.'}
    # ASCII JSON also avoids Windows console encoding mismatches.
    print(json.dumps(result, ensure_ascii=True))
if __name__=='__main__': main()
