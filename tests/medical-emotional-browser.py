"""Exercise the new journey and offline shell with synthetic Official data."""
import importlib.util
import json
import os
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
def screenshot(page, name, width):
    destination=os.environ.get('MEDICAL_QA_SCREENSHOTS')
    if destination:
        Path(destination).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(destination)/f'v140-{name}-{width}.png'), full_page=True)
spec = importlib.util.spec_from_file_location('medical_fixture', ROOT / 'tests/ready-product-browser.py')
fixture = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)
server = ThreadingHTTPServer(('127.0.0.1', 0), fixture.QuietHandler)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox'])
        for width, height in [(390, 844), (402, 900), (768, 1024), (820, 1180), (1024, 768), (1180, 820), (795, 720)]:
            context = browser.new_context(viewport={'width': width, 'height': height}, accept_downloads=True)
            context.add_init_script("localStorage.setItem('ava.medical.official.v1'," + json.dumps(json.dumps(fixture.OFFICIAL, ensure_ascii=False)) + ");")
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            mother = Path(os.environ.get('AVA_MOTHER_ROOT', ROOT.parent / 'avaplatform'))
            if (mother / 'design-system' / 'tokens.css').exists():
                page.route('https://ivancww.github.io/avaplatform/design-system/*.css', lambda route: route.fulfill(path=str(mother / 'design-system' / route.request.url.split('/')[-1]), content_type='text/css'))
            page.route('**/exec**', lambda route: route.fulfill(status=200, content_type='application/json', body=json.dumps({'status': 'success', **fixture.OFFICIAL})))
            page.route('https://ivancww.github.io/avaplatform/**', lambda route: route.abort())
            page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='domcontentloaded')
            page.wait_for_function("typeof state !== 'undefined' && state.officialReadStatus === 'current' && navigator.serviceWorker.controller !== null")
            page.wait_for_load_state('networkidle')
            page.wait_for_function("typeof state !== 'undefined' && state.officialReadStatus === 'current'")
            page.locator('.app-header').wait_for(state='hidden')
            toggle_box = page.locator('#headerToggle').bounding_box()
            assert toggle_box and toggle_box['width'] >= 44 and toggle_box['height'] >= 44
            page.locator('#headerToggle').click()
            page.locator('.app-header').wait_for(state='visible')
            assert page.locator('.app-header a').is_visible()
            page.locator('#headerToggle').click()
            page.locator('.app-header').wait_for(state='hidden')
            page.locator('#headerToggle').click()
            page.evaluate("setMode('presentation')")
            page.locator('.app-header').wait_for(state='hidden')
            page.evaluate("setMode('use')")
            page.locator('[data-journey="emotional"]').click()
            assert page.evaluate("Boolean(document.querySelector('#pageCard').compareDocumentPosition(document.querySelector('#viewPlansBtn')) & Node.DOCUMENT_POSITION_FOLLOWING)")
            assert page.locator('[data-medical-branch]').count() == 2
            assert page.locator('#viewPlansBtn').is_hidden()
            assert page.locator('#medicalReleaseFooter').is_hidden()
            assert page.locator('#backBtn').is_visible()
            assert page.locator('#nextBtn').is_hidden()
            page.evaluate("window.__originalJourneyContent=state.official.journeyContent;state.official.journeyContent=[{content_id:'V14-M01-public',title:'公立醫療',route_target:'private'},{content_id:'V14-M01-private',title:'私人醫療',route_target:'private'}];renderPage()")
            assert page.locator('[data-medical-branch=public]').count() == 1 and page.locator('[data-medical-branch=private]').count() == 1
            page.evaluate("state.official.journeyContent=window.__originalJourneyContent;renderPage()")
            screenshot(page,'branch-choice',width)
            page.locator('[data-medical-branch="public"]').click()
            assert '公立醫療主要由醫療系統' in page.locator('#pageCard h2').inner_text()
            page.wait_for_function("document.querySelectorAll('.medical-scene-cards img').length === 4 && Array.from(document.querySelectorAll('.medical-scene-cards img')).every(img => img.naturalWidth > 0)")
            assert page.locator('.photo-credit').count() == 0
            assert page.locator('[data-medical-choice=doctor] img').get_attribute('src') == './assets/journey/public-doctor-choice.webp'
            assert page.locator('[data-medical-choice=doctor] img').evaluate('img => img.naturalWidth === 1600 && img.naturalHeight === 1200')
            for key, filename in [('ward','public-ward-owner.jpeg'),('treatment','public-investigation-owner.jpeg'),('consult','public-consult-owner.jpeg')]:
                assert filename in page.locator(f'[data-medical-choice={key}] img').get_attribute('src')
            assert page.locator('.medical-journey-navigation .card-back-action #backBtn').count() == 1
            assert page.locator('.medical-scene-cards img').first.evaluate("e=>getComputedStyle(e).objectFit === 'contain' && e.naturalWidth > 0 && e.clientWidth > 0 && Math.abs(e.clientWidth/e.clientHeight-1.6)<0.03")
            screenshot(page,'public-arrangements',width)
            if width >= 768:
                print('LAYOUT', width, height, 'M02', page.evaluate('({height:document.documentElement.scrollHeight, width:document.documentElement.scrollWidth})'), flush=True)

            page.locator('[data-medical-choice="consult"]').click()
            assert page.locator('[data-medical-choice="consult"]').get_attribute('aria-pressed') == 'true'
            page.locator('[data-medical-choice="consult"]').click()
            assert page.locator('[data-medical-choice="consult"]').get_attribute('aria-pressed') == 'false'
            page.locator('#nextBtn').click()
            assert '公立醫療並不是全部有資助' in page.locator('#pageCard h2').inner_text()
            page.wait_for_function("document.querySelectorAll('.medical-cost-cards img').length === 4 && Array.from(document.querySelectorAll('.medical-cost-cards img')).every(img => img.naturalWidth > 0)")
            assert page.locator('.medical-cost-cards details').count() == 1
            assert '癌症治療' in page.locator('.medical-cost-cards details summary').inner_text()
            page.locator('.medical-cost-cards details summary').click()
            assert page.locator('.medical-cost-cards details[open]').count() == 1
            assert page.locator('.medical-cost-cards a').count() == 0
            screenshot(page,'public-expenses',width)
            if width >= 768:
                print('LAYOUT', width, height, 'M03 expanded', page.evaluate('({height:document.documentElement.scrollHeight, width:document.documentElement.scrollWidth})'), flush=True)

            page.locator('#nextBtn').click()
            page.wait_for_function("Array.from(document.querySelectorAll('.medical-scene-cards img')).length === 4 && Array.from(document.querySelectorAll('.medical-scene-cards img')).every(img => img.naturalWidth > 0)")
            for key in ['doctor', 'time', 'treatment', 'ward']:
                image = page.locator(f'[data-medical-choice={key}] img')
                assert image.get_attribute('src') == f'./assets/journey/public-autonomy-{key}.webp'
                image.scroll_into_view_if_needed()
                page.wait_for_function('(img) => img.complete && img.naturalWidth === 1600 && img.naturalHeight === 1200', arg=image.element_handle())
            page.locator('#autonomyYes').click()
            assert page.locator('#backBtn').is_hidden()
            assert page.locator('#medicalReleaseFooter').is_hidden()
            page.locator('[data-hub-section="premiums"]').click()
            page.locator('#premiumVitality').check()
            page.locator('[data-hub-section="poster"]').click()
            screenshot(page,'poster',width)
            page.locator('#medicalPosterSave').click()
            page.wait_for_selector('.poster-download-link')
            assert page.locator('.poster-download-link').count() == 2
            with page.expect_download() as downloaded:
                page.locator('.poster-download-link').first.click()
            assert downloaded.value.suggested_filename == 'AVA-Medical-1.png'
            destination = Path('/tmp') / f'ava-medical-{width}.png'
            downloaded.value.save_as(destination)
            assert destination.read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
            page.evaluate("Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true}); Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__sharedFiles=data.files.map(f=>f.name)}})")
            page.locator('#medicalPosterShare').click()
            page.wait_for_function("window.__sharedFiles?.length === 2")
            page.locator('#returnGuidedFlowBtn').click()
            page.locator('#autonomyNo').click()
            assert page.locator('#home').is_visible()
            page.locator('#directPlansBtn').click()
            assert page.locator('#viewPlansBtn').is_hidden() and page.locator('#nextBtn').is_hidden()
            assert page.locator('#backBtn').is_hidden()
            assert page.locator('#medicalReleaseFooter').is_hidden()
            page.locator('#returnGuidedFlowBtn').click()
            assert page.locator('#home').is_visible()
            page.locator('#directPlansBtn').click()
            page.locator('[data-hub-section=claims]').click()
            page.locator('[data-company-choice=yes]').click()
            page.locator('#companyCoverage').fill('50000')
            page.locator('#companyRate').fill('80')
            assert 'HK$40,000' in page.locator('.claim-flow__company').inner_text()
            assert page.locator('#claimCostDirect').evaluate("input=>{const style=getComputedStyle(input),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');ctx.font=style.font;return ctx.measureText(input.value).width <= input.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)}")
            assert page.locator('.claim-result').count() == 2
            for card in page.locator('.claim-result').all():
                kinds = card.locator('.claim-bar span').evaluate_all("xs=>xs.map(x=>x.className)")
                assert kinds == (['deductible','company','plan'] if card.locator('.claim-result--deductible').count() or 'claim-result--deductible' in (card.get_attribute('class') or '') else ['company','plan','customer'])
                assert 'HK$40,000' in card.locator('.claim-bar-labels').inner_text()
            screenshot(page,'claim-comparison',width)
            page.locator('[data-hub-section=plans]').click()
            page.locator('[data-plan-id=ELITE]').uncheck()
            page.locator('[data-plan-id=WISE]').uncheck()
            page.locator('[data-hub-section=premiums]').click()
            page.locator('#premiumAge').fill('35')
            page.locator('#premiumAge').dispatch_event('change')
            assert page.locator('[data-product-id=FLEXI].premium-result').get_attribute('aria-pressed') == 'true'
            page.locator('#premiumVitality').check()
            page.locator('[data-hub-section="poster"]').click()
            poster=page.locator('#pageCard').inner_text()
            assert '靈活醫療計劃' in poster and 'HK$7,000' in poster and 'HK$6,300' in poster and '月繳' not in poster
            page.evaluate("() => { window.__posterDrawn=[];window.__originalFillText=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(text,...args){window.__posterDrawn.push(String(text));return window.__originalFillText.call(this,text,...args)}; }")
            with page.expect_download() as direct_poster:
                page.locator('#medicalPosterSave').click()
            assert direct_poster.value.suggested_filename == 'AVA-Medical.png'
            drawn=page.evaluate('window.__posterDrawn')
            assert any('靈活醫療計劃' in line for line in drawn) and any('HK$7,000' in line for line in drawn) and any('HK$6,300' in line for line in drawn)
            assert not any('月繳' in line for line in drawn)
            page.evaluate('() => { CanvasRenderingContext2D.prototype.fillText=window.__originalFillText; }')
            page.locator('#returnGuidedFlowBtn').click()
            assert page.locator('#home').is_visible()
            page.locator('[data-journey="emotional"]').click()
            page.locator('[data-medical-branch="private"]').click()
            page.wait_for_function("document.querySelectorAll('[data-private-choice] img').length === 4 && Array.from(document.querySelectorAll('[data-private-choice] img')).every(img => img.naturalWidth > 0)")
            screenshot(page,'private-reasons',width)
            assert len(set(page.locator('[data-private-choice] img').evaluate_all("xs=>xs.map(x=>x.getAttribute('src'))"))) == 4
            page.locator('[data-private-choice="doctor"]').click()
            page.locator('#nextBtn').click()
            page.wait_for_function("document.querySelectorAll('[data-private-cost] img').length === 3 && Array.from(document.querySelectorAll('[data-private-cost] img')).every(img => img.naturalWidth > 0)")
            screenshot(page,'private-expenses',width)
            page.locator('[data-private-cost="pci"]').click()
            page.locator('#nextBtn').click()
            assert page.evaluate("state.medicalCostScenario") == 'pci'
            page.locator('#nextBtn').click()
            page.wait_for_function("document.querySelectorAll('[data-private-choice] img').length === 4 && Array.from(document.querySelectorAll('[data-private-choice] img')).every(img => img.naturalWidth > 0)")
            screenshot(page,'financial-impact',width)
            assert page.locator('#viewPlansBtn').is_hidden()
            assert page.locator('#nextBtn').inner_text() == '繼續'
            assert len(set(page.locator('[data-private-choice] img').evaluate_all("xs=>xs.map(x=>x.getAttribute('src'))"))) == 4
            assert '醫療費用' in page.locator('#pageCardContent h2').inner_text()
            assert page.locator('[data-private-choice]').all_inner_texts() == ['打亂規劃／部署', '被迫降低生活質素', '成為家人負擔', '被迫動用儲備']
            page.locator('[data-private-choice="family"]').click()
            assert page.locator('[data-private-choice="family"]').get_attribute('aria-pressed') == 'true'

            page.locator('#nextBtn').click()
            assert page.locator('[data-hub-section="plans"]').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            assert not errors, errors
            if width == 390:
                page.evaluate('navigator.serviceWorker.ready')
                page.reload(wait_until='domcontentloaded')
                page.wait_for_function('navigator.serviceWorker.controller !== null')
                page.evaluate("sessionStorage.removeItem('ava.medical.journey.session.v1')")
                context.set_offline(True)
                page.reload(wait_until='domcontentloaded')
                page.locator('[data-journey="emotional"]').click()
                offline_back=page.locator('#backBtn').bounding_box()
                assert offline_back and offline_back['width'] >= 44 and offline_back['height'] >= 44
                assert page.locator('[data-medical-branch]').count() == 2
                page.wait_for_function("Array.from(document.querySelectorAll('[data-medical-branch] img')).length === 2 && Array.from(document.querySelectorAll('[data-medical-branch] img')).every(img => img.naturalWidth > 0)")
                page.locator('[data-medical-branch=public]').click()
                page.wait_for_function("document.querySelectorAll('.medical-scene-cards img').length === 4 && Array.from(document.querySelectorAll('.medical-scene-cards img')).every(img => img.naturalWidth > 0)")
                page.locator('#nextBtn').click()
                page.wait_for_function("document.querySelectorAll('.medical-cost-cards img').length === 4 && Array.from(document.querySelectorAll('.medical-cost-cards img')).every(img => img.naturalWidth > 0)")
                page.locator('#nextBtn').click()
                page.wait_for_function("document.querySelectorAll('.medical-scene-cards img').length === 4 && Array.from(document.querySelectorAll('.medical-scene-cards img')).every(img => img.naturalWidth > 0)")
                page.locator('#autonomyNo').click()
                page.locator('[data-journey=emotional]').click()
                page.locator('[data-medical-branch=private]').click()
                page.wait_for_function("document.querySelectorAll('[data-private-choice] img').length === 4 && Array.from(document.querySelectorAll('[data-private-choice] img')).every(img => img.naturalWidth > 0)")
                page.evaluate("state.official.journeyContent=[{content_id:'V14-P02-doctor',title:'希望選擇合適醫生',image_url:'https://example.invalid/unavailable.webp',enabled:true}];renderPage()")
                page.wait_for_function("document.querySelector('[data-private-choice=doctor] img')?.getAttribute('src') === './assets/journey/private-choice-doctor.png' && document.querySelector('[data-private-choice=doctor] img').naturalWidth > 0")
                page.locator('#nextBtn').click()
                page.wait_for_function("document.querySelectorAll('[data-private-cost] img').length === 3 && Array.from(document.querySelectorAll('[data-private-cost] img')).every(img => img.naturalWidth > 0)")
                page.locator('#nextBtn').click()
                page.locator('#nextBtn').click()
                page.wait_for_function("document.querySelectorAll('[data-private-choice] img').length === 4 && Array.from(document.querySelectorAll('[data-private-choice] img')).every(img => img.naturalWidth > 0)")
            print('PASS emotional journey, PNG and viewport', width, height, flush=True)
            context.close()
        browser.close()
finally:
    server.shutdown()
