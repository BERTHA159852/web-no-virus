import time
from playwright.sync_api import sync_playwright

import os
URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))

def blocker_visible(page):
    return page.evaluate("!document.getElementById('blocker').hidden")

def wait_scene(page, selector, timeout=3000):
    page.wait_for_selector(selector, timeout=timeout, state="visible")

with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- Desktop ----------
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(URL)
    wait_scene(page, "#btn-start")
    check("Desktop: thấy START", page.is_visible("#btn-start"))
    check("Desktop: thấy LANGUAGE mặc định VI", "VI" in page.inner_text("#btn-lang"))
    check("Desktop: nền trắng", page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(255, 255, 255)")
    time.sleep(0.6); page.screenshot(path="/tmp/shot_start.png")

    # Menu ngôn ngữ
    page.click("#btn-lang")
    check("Mở menu ngôn ngữ: thấy VI và EN", page.is_visible("[data-lang=vi]") and page.is_visible("[data-lang=en]"))

    # Chọn EN -> ô nhập mã
    page.click("[data-lang=en]")
    check("Chọn EN: hiện ô nhập mã", page.is_visible("#gate-input"))
    check("Chọn EN: menu chính bị ẩn", not page.is_visible("#btn-start"))
    check("Ô nhập mã: nút Back hiện", page.is_visible("#back-btn"))
    time.sleep(0.4); page.screenshot(path="/tmp/shot_gate.png")

    # Lọc ký tự + giới hạn 8
    page.fill("#gate-input", "")
    page.type("#gate-input", "ab!c d-1234567890")
    val = page.input_value("#gate-input")
    check("Ô nhập mã: lọc ký tự lạ và tối đa 8", val == "abcd1234", val)

    # Sai mã (đúng chữ nhưng sai hoa/thường)
    page.fill("#gate-input", "mama49")
    page.click("#gate-ok")
    check("Sai mã (sai hoa/thường): báo Wrong code.", page.inner_text("#gate-msg") == "Wrong code.")
    check("Sai mã: vẫn ở màn nhập mã", page.is_visible("#gate-input"))
    check("Sai mã: ngôn ngữ vẫn là VI", page.evaluate("State.lang") == "vi" and not page.evaluate("State.enUnlocked"))

    # Esc đóng ô nhập mã
    page.keyboard.press("Escape")
    check("Esc: đóng ô nhập mã, về menu", page.is_visible("#btn-start") and not page.is_visible("#gate-input"))
    check("Sau Esc: ngôn ngữ vẫn VI", "VI" in page.inner_text("#btn-lang"))

    # Nút Back (chuột) đóng ô nhập mã
    page.click("#btn-lang"); page.click("[data-lang=en]")
    page.click("#back-btn")
    check("Back (chuột): đóng ô nhập mã", page.is_visible("#btn-start") and not page.is_visible("#gate-input"))

    # Đúng mã bằng phím Enter
    page.click("#btn-lang"); page.click("[data-lang=en]")
    page.fill("#gate-input", "xxLyraxx")
    page.keyboard.press("Enter")
    check("Đúng mã (Enter): chuyển sang EN", page.evaluate("State.lang") == "en" and page.evaluate("State.enUnlocked"))
    check("Đúng mã: nhãn LANGUAGE: EN", "EN" in page.inner_text("#btn-lang"))
    check("Đúng mã: nút Back đã ẩn", not page.is_visible("#back-btn"))

    # Đã mở khóa: chuyển VI <-> EN không hỏi mã lại
    page.click("#btn-lang"); page.click("[data-lang=vi]")
    page.click("#btn-lang"); page.click("[data-lang=en]")
    check("Đã mở khóa: đổi lại EN không hỏi mã", page.evaluate("State.lang") == "en" and not page.is_visible("#gate-input"))
    page.click("#btn-lang"); page.click("[data-lang=vi]")

    # ---------- Phụ đề (gọi thẳng UI.subtitle trên màn bắt đầu) ----------
    page.evaluate("UI.subtitle(I18N.vi.sub.boxLocked)")
    check("VI: phụ đề hiện đúng chữ", page.inner_text("#subtitle") == "(Nó đã bị khoá)")
    check("VI: phụ đề KHÔNG khóa tương tác", not blocker_visible(page))
    page.wait_for_function("document.getElementById('subtitle').textContent === ''", timeout=8000)

    page.click("#btn-lang"); page.click("[data-lang=en]")
    check("EN vẫn mở khóa sau khi đổi qua lại", page.evaluate("State.lang") == "en")
    page.evaluate("UI.subtitle(I18N.en.sub.intro)")
    t0 = time.time()
    check("EN: phụ đề hiện đúng chữ", page.inner_text("#subtitle") == "Where am I, and who am I?")
    check("EN: phụ đề khóa tương tác", blocker_visible(page))
    page.keyboard.press("Escape")
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=8000)
    dt_short = time.time() - t0
    check("EN: phụ đề ngắn (25 ký tự) khóa khoảng 3,0-4,0s (đã +1s, gồm nhạt dần)", 3.0 <= dt_short <= 4.2, f"{dt_short:.2f}s")
    check("EN: hết phụ đề, chữ đã xóa", page.inner_text("#subtitle") == "")

    page.evaluate("UI.subtitle(I18N.en.sub.uselessWhy)")
    t1 = time.time()
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=8000)
    dt_long = time.time() - t1
    check("EN: phụ đề dài bị chặn ở tối đa 4s + nhạt 0,6s", 4.3 <= dt_long <= 5.0, f"{dt_long:.2f}s")

    # ---------- Tải lại: mọi thứ reset ----------
    page.reload(); wait_scene(page, "#btn-start")
    check("Tải lại: về VI và mất mở khóa EN", page.evaluate("State.lang") == "vi" and not page.evaluate("State.enUnlocked"))
    page.click("#btn-lang"); page.click("[data-lang=en]")
    check("Tải lại: chọn EN phải nhập mã lại", page.is_visible("#gate-input"))

    check("Desktop: không có lỗi JavaScript/console", len(errors) == 0, "; ".join(errors))
    ctx.close()

    # ---------- Điện thoại ----------
    for name, kwargs in [
        ("iPhone", p.devices["iPhone 13"]),
        ("Android", p.devices["Pixel 7"]),
        ("iPad", p.devices["iPad (gen 7)"]),
    ]:
        c = b.new_context(**kwargs)
        pg = c.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL)
        pg.wait_for_selector(".mobile-block", timeout=3000)
        check(f"{name}: hiện màn yêu cầu dùng PC", "máy tính" in pg.inner_text(".mobile-block").lower())
        check(f"{name}: không có START", pg.locator("#btn-start").count() == 0)
        check(f"{name}: không lỗi JS", len(errs) == 0, "; ".join(errs))
        if name == "iPhone":
            pg.screenshot(path="/tmp/shot_mobile.png")
        c.close()

    # Tham số ép thiết bị
    c = b.new_context(viewport={"width": 1280, "height": 720})
    pg = c.new_page()
    pg.goto(URL + "?device=mobile")
    pg.wait_for_selector(".mobile-block", timeout=3000)
    check("?device=mobile: ép hiện màn chặn trên PC", True)
    c.close()

    b.close()

fails = [r for r in results if not r[1]]
print(f"\nTổng: {len(results)} kiểm tra, {len(fails)} lỗi")
