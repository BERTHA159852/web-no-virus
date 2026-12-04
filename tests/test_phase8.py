# Giai đoạn 8: đèn xanh lục, nút PHÁT, màn hình video 16:9, chữ giữ chỗ 7s, màn nhiễu + dòng ẩn, trang 404
import time, os
from playwright.sync_api import sync_playwright

URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))

def wait_state(page, s, timeout=12000):
    page.wait_for_function(f"Scenes._registry.room._state === '{s}'", timeout=timeout)
def wait_free(page, timeout=12000):
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=timeout)
def click_el(page, sel):
    bb = page.locator(sel).bounding_box()
    page.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
def ev(page, expr): return page.evaluate(f"(()=>{{const R=Scenes._registry.room;{expr}}})()")

def to_box(page, lang):
    page.goto(URL); page.wait_for_selector("#btn-start")
    if lang == "en":
        page.click("#btn-lang"); page.click("[data-lang=en]")
        page.fill("#gate-input", "xxLyraxx"); page.keyboard.press("Enter")
    page.click("#btn-start"); page.wait_for_selector("#art")
    wait_state(page, "wall"); wait_free(page)
    click_el(page, ".door .hit"); wait_state(page, "room"); wait_free(page)
    click_el(page, ".table .hit"); wait_state(page, "table"); wait_free(page)
    click_el(page, ".letter-art .hit"); wait_free(page)
    page.keyboard.press("Escape"); wait_free(page)
    click_el(page, ".key .hit"); time.sleep(0.4)
    click_el(page, ".box .hit"); wait_state(page, "box"); wait_free(page)
def open_video(page):
    click_el(page, ".item-video .hit"); wait_state(page, "item"); wait_free(page)
def press_play(page):
    bb = ev(page, "const r=R._dev.items.video.parts.play.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}")
    page.mouse.click(bb["x"]+bb["w"]/2, bb["y"]+bb["h"]/2)
def grid_text(page):
    return ev(page, "return R._dev.items.video.parts.grid.textContent")
def solve(page, which):
    ev(page, "const w=%s; w.forEach(k=>State.solved[k]=true); R._syncLamps();" % which)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))

    print("== VI ==")
    to_box(page, "vi")
    page.screenshot(path="/tmp/p8_tray.png")
    open_video(page)

    # Màn hình 16:9
    r = ev(page, "const r=R._dev.items.video.parts.screen.getBoundingClientRect();return {w:r.width,h:r.height}")
    check("Màn hình video tỉ lệ 16:9", abs(r["w"]/r["h"] - 16/9) < 0.03, f"{r['w']:.0f}x{r['h']:.0f}")
    page.screenshot(path="/tmp/p8_detail_before.png")

    # Đèn xanh lục
    col = page.evaluate("getComputedStyle(document.querySelector('.item-video .c-o-green')).stroke")
    check("Dấu O là xanh lục (rgb 31,157,58)", col == "rgb(31, 157, 58)", col)

    # Chưa giải: nút PHÁT không có tác dụng
    press_play(page); time.sleep(0.3)
    check("Chưa giải game nào: bấm PHÁT không hiện chữ", grid_text(page) == "")
    check("Chưa giải game nào: không khóa tương tác", page.evaluate("document.getElementById('blocker').hidden"))
    solve(page, "['mine','sudoku']")
    press_play(page); time.sleep(0.3)
    check("Mới giải 2/3: bấm PHÁT không hiện chữ", grid_text(page) == "")
    check("Mới giải 2/3: không khóa tương tác", page.evaluate("document.getElementById('blocker').hidden"))

    # Giải đủ 3: bấm PHÁT
    solve(page, "['nono']")
    page.evaluate("""window.__seen=[]; window.__t0=performance.now();
      setInterval(()=>{const pre=document.getElementById('js-code'); if(pre) window.__seen.push([performance.now(), pre.textContent.includes('How did you manage to read this line?')]);},8);""")
    press_play(page); t0 = time.time(); time.sleep(0.4)
    txt = grid_text(page)
    check("Đủ 3 game: hiện <Placeholder>", "<Placeholder>" in txt, txt)
    check("Đủ 3 game: hiện mã truy cập xxLyraxx", "The access code to the English is xxLyraxx" in txt, txt)
    check("Mã EN trong config là xxLyraxx", page.evaluate("Config.EN_ACCESS_CODE") == "xxLyraxx")
    check("Đang phát: khóa tương tác", not page.evaluate("document.getElementById('blocker').hidden"))
    page.screenshot(path="/tmp/p8_placeholder.png")
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("Đang phát: Esc không thoát được", ev(page, "return R._state") == "item")
    time.sleep(5.6 - (time.time() - t0))   # ~6,0s kể từ lúc bấm
    check("Còn ~1s: vẫn ở cảnh phòng (chữ giữ chỗ chưa hết 7s)", page.evaluate("Scenes.current === Scenes._registry.room"))
    page.wait_for_function("Scenes.current === Scenes._registry.endingVI", timeout=4000)
    dt = time.time() - t0
    check("Chữ giữ chỗ kéo dài ~7s", 6.8 <= dt <= 7.6, f"{dt:.2f}s")
    check("Chuyển tức thì sang màn nhiễu (không mờ)", page.evaluate("!document.getElementById('stage').classList.contains('fading')"))
    time.sleep(0.5)
    page.screenshot(path="/tmp/p8_jumpscare.png")
    check("Màn nhiễu có canvas nhiễu + code", page.evaluate("!!document.getElementById('js-noise') && document.getElementById('js-code').textContent.length > 200"))
    page.wait_for_selector(".e404", timeout=5000)
    seen = page.evaluate("window.__seen")
    on = [t for t, v in seen if v]
    check("Dòng ẩn 'How did you manage to read this line?' xuất hiện", len(on) > 0)
    if on:
        dur = (on[-1] - on[0]) / 1000
        check("Dòng ẩn hiện dưới nửa giây", dur < 0.5, f"{dur:.2f}s")
    page.screenshot(path="/tmp/p8_404.png")
    t404 = page.inner_text(".e404")
    check("Trang 404 có 404, Not Found, LiteSpeed", "404" in t404 and "Not Found" in t404 and "LiteSpeed" in t404 and page.title() == "404 Not Found", t404.replace("\n", " | "))
    check("Trang 404: không còn khóa kẹt gây lỗi (không có nút nào)", page.locator("button:visible").count() == 0)
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("404: Esc không làm gì", page.evaluate("!!document.querySelector('.e404')"))

    print("== EN ==")
    to_box(page, "en")
    open_video(page)
    solve(page, "['mine','sudoku','nono']")
    press_play(page); time.sleep(0.6)
    # (Luồng EN đầy đủ: video tạm, rè, rời phòng, True ending được kiểm ở test_phase9.py)
    check("EN: bấm PHÁT hiện phụ đề 'It seems like I've finished it.' và khóa tương tác", page.inner_text("#subtitle") == "It seems like I've finished it." and not page.evaluate("document.getElementById('blocker').hidden"))

    check("Không có lỗi JS", not errs, "; ".join(errs))
    b.close()

fails = [r for r in results if not r[1]]
print(f"Tổng: {len(results)-len(fails)}/{len(results)} đạt")
raise SystemExit(1 if fails else 0)
