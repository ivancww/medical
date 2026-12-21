"""Verify illustrated medical journeys fit at common tablet and phone sizes."""
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MOTHER = Path(os.environ.get("AVA_MOTHER_ROOT", ROOT.parent / "avaplatform"))
OFFICIAL = {"status": "success", "version": "qa", "pages": [], "options": [], "journeyContent": []}

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        failures = []
        for width, height in [(390, 844), (768, 1024), (820, 1180), (1024, 768), (1180, 820), (795, 720), (1024, 600)]:
            context = browser.new_context(viewport={"width": width, "height": height}, service_workers="block")
            context.add_init_script("localStorage.setItem('ava.medical.official.v1'," + json.dumps(json.dumps(OFFICIAL)) + ");")
            page = context.new_page()
            page.route("**/exec**", lambda route: route.fulfill(json=OFFICIAL))
            def canonical(route):
                path = MOTHER / "design-system" / route.request.url.split("/")[-1]
                if path.exists():
                    route.fulfill(path=str(path), content_type="text/css")
                else:
                    route.abort()
            page.route("https://ivancww.github.io/avaplatform/design-system/*.css", canonical)
            page.goto(f"http://127.0.0.1:{server.server_port}/", wait_until="domcontentloaded")
            page.wait_for_function("typeof state !== 'undefined' && state.officialReadStatus === 'current'")
            def check(scene):
                assert page.locator(f'#pageCard[data-medical-scene="{scene}"]').count() == 1
                page.wait_for_function("Array.from(document.querySelectorAll('#pageCard img')).every(img => img.complete && img.naturalWidth > 0)")
                result = page.evaluate("""() => ({
                    height: document.documentElement.scrollHeight,
                    width: document.documentElement.scrollWidth,
                    bottom: document.querySelector('.medical-journey-navigation').getBoundingClientRect().bottom,
                    images: [...document.querySelectorAll('#pageCard img')].map(img => ({
                        fit: getComputedStyle(img).objectFit,
                        ratio: img.getBoundingClientRect().width / img.getBoundingClientRect().height
                    }))
                })""")
                if (result["height"] > height + 1 or result["width"] > width + 1
                    or result["bottom"] > height + 1
                    or not all(img["fit"] == "contain" and abs(img["ratio"] - 4/3) < .03 for img in result["images"])):
                    failures.append((width, height, scene, result))
                else:
                    print(width, height, scene, "fits", flush=True)
            page.locator('[data-journey="emotional"]').click()
            page.locator('[data-medical-branch="public"]').click()
            for scene in ["M02", "M03", "M04"]:
                check(scene)
                if scene != "M04":
                    page.locator("#nextBtn").click()
            page.locator("#backBtn").click()
            page.evaluate("renderHome()")
            page.locator('[data-journey="emotional"]').click()
            page.locator('[data-medical-branch="private"]').click()
            for scene in ["P02", "P03"]:
                check(scene)
                page.locator("#nextBtn").click()
            page.locator("#nextBtn").click()
            check("P05")
            context.close()
        browser.close()
        assert not failures, failures
finally:
    server.shutdown()
