"""Optional browser regression test. Run preview server first, then this script.
Requires pip install playwright and playwright install chromium (or CHROMIUM_BIN).
"""
import os, pathlib
from playwright.sync_api import sync_playwright
BASE=os.environ.get('TEST_URL','http://127.0.0.1:8765')
FIX=pathlib.Path(__file__).parent/'fixtures'
with sync_playwright() as p:
    options={'args':['--no-sandbox']}
    if os.environ.get('CHROMIUM_BIN'):options['executable_path']=os.environ['CHROMIUM_BIN']
    b=p.chromium.launch(**options)
    page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE)
    page.get_by_role('button',name='Student · no formal experience').click()
    page.locator('#analyze').click()
    assert page.locator('#first .priority-row').count()==3
    assert page.get_by_text('Supported',exact=True).count()>=2
    page.locator('#edits [data-action=accept]').first.click()
    assert page.locator('#revised').input_value().count('Built a campus event tracker')==1
    page.locator('#edits [data-action=undo]').first.click()
    assert page.locator('#revised').input_value().count('Built a campus event tracker')==2
    page.locator('#edits [data-action=accept]').first.click()
    with page.expect_download() as d:page.locator('#download').click()
    assert pathlib.Path(d.value.path()).read_text().count('Built a campus event tracker')==1
    page.locator('#reset').click()
    assert page.locator('#resume').input_value()=='' and page.locator('#results').is_hidden()
    if os.environ.get('SCREEN_DIR'):page.screenshot(path=os.environ['SCREEN_DIR']+'/ResumeLens-home.png',full_page=True)
    for name in ['resume.pdf','resume.docx','scan.pdf']:
        page.locator('#file').set_input_files(str(FIX/name))
        page.wait_for_function("!document.getElementById('analyze').disabled")
        if name=='scan.pdf':assert 'No readable text' in page.locator('#upload-status').inner_text(),page.locator('#upload-status').inner_text()
        else:assert 'Built a SQL database' in page.locator('#resume').input_value(),page.locator('#upload-status').inner_text()
    page.locator('#resume').fill('Projects\n- Built a SQL database for a class project.')
    page.locator('#jd').fill('Required:\nSQL');page.locator('#analyze').click()
    assert page.get_by_text('Supported',exact=True).count()==1
    with page.expect_download() as d:page.locator('#download').click()
    assert 'Built a SQL database' in pathlib.Path(d.value.path()).read_text()
    page.locator('#reset').click()
    page.get_by_role('button',name='Career switcher · retail to data').click();page.locator('#analyze').click()
    if os.environ.get('SCREEN_DIR'):page.locator('#results').screenshot(path=os.environ['SCREEN_DIR']+'/ResumeLens-review.png')
    page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if os.environ.get('SCREEN_DIR'):page.locator('#results').scroll_into_view_if_needed();page.screenshot(path=os.environ['SCREEN_DIR']+'/ResumeLens-mobile.png')
    assert not errors,errors
    print('Browser tests PASS: sample, evidence, accept/undo, download, reset, PDF/DOCX/scan, paste, mobile width')
    b.close()
