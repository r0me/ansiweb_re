"""Run with python tests/smoke.py after installing Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
from threading import Thread

from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(4000)
    page.goto(f"http://127.0.0.1:{server.server_port}/ansiweb/")
    page.locator(".glyph-key").first.click()
    for key in ("Control+Space", "2", "]", "3", "Escape", "1", "F1"):
        page.keyboard.press(key)
    assert page.evaluate("ansi.data.slice(0,5).map(c => c.chr)") == [176, 177, 3, 49, 1]
    assert page.locator(".glyph-set").input_value() == "6"

    for width in (360, 768, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        for button in page.locator(".glyph-key").all():
            rect = button.bounding_box()
            assert rect and 0 <= rect["x"] <= width - rect["width"], rect

    def action(label):
        page.locator(".editnav").get_by_text(label, exact=True).click()

    def download(label):
        with page.expect_download() as result:
            action(label)
        return result.value.path()

    snapshot = page.evaluate("projectFiles.snapshot()")
    project = download("save")
    assert json.loads(project.read_bytes()) == snapshot
    assert download("png").read_bytes().startswith(b"\x89PNG\r\n\x1a\n")

    page.keyboard.press("a")
    changed = page.evaluate("projectFiles.snapshot()")
    assert changed != snapshot
    action("undo")
    assert page.evaluate("projectFiles.snapshot()") == snapshot
    action("redo")
    assert page.evaluate("projectFiles.snapshot()") == changed
    with page.expect_file_chooser() as chooser:
        action("open")
    chooser.value.set_files({"name": "drawing.json", "mimeType": "application/json", "buffer": project.read_bytes()})
    page.wait_for_function("data => JSON.stringify(projectFiles.snapshot()) === JSON.stringify(data)", arg=snapshot)
    page.locator(".charcolor").nth(2).click()
    page.keyboard.press("Control+ArrowRight")
    assert page.evaluate("ansi.charColor") == 3
    page.locator(".maincanvas").click(position={"x": 94, "y": 40})
    for key in ("a", "Control+z", "Control+Shift+z", "b"):
        page.keyboard.press(key)
    assert page.evaluate("ansi.data.slice(170,172).map(c => c.chr)") == [97, 98]
    assert not errors, errors


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[1])
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check(browser.new_page())
        browser.close()
        server.shutdown()
        print("Editor smoke checks passed.")
