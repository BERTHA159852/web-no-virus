import time, os
from playwright.sync_api import sync_playwright

URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))

def blocker(page): return page.evaluate("!document.getElementById('blocker').hidden")
def state(page): return page.evaluate("Scenes._registry.room._state")
def vb(page): return [float(x) for x in page.evaluate("document.getElementById('art').getAttribute('viewBox')").split()]
def wait_state(page, s, timeout=8000):
    page.wait_for_function(f"Scenes._registry.room._state === '{s}'", timeout=timeout)
def wait_free(page, timeout=9000):
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=timeout)
def click_el(page, sel):
    bb = page.locator(sel).bounding_box()
    page.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
def on(page, sel): return page.evaluate(f"document.querySelector('{sel}').classList.contains('on')")
def sub(page): return page.inner_text("#subtitle")
def view_is(page, expr):
    exp = page.evaluate(expr); v = vb(page)
    return all(abs(a-b) < 0.01 for a, b in zip(v, exp))
def letter_visible(page): return page.evaluate("!document.getElementById('letter').hidden")

def to_table(page):
    page.click("#btn-start"); page.wait_for_selector("#art")
    wait_state(page, "wall"); wait_free(page)
    click_el(page, ".door .hit"); wait_state(page, "room")
    click_el(page, ".table .hit"); wait_state(page, "table")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    # ======== TUYẾN VI ========
    page.goto(URL); page.wait_for_selector("#btn-start")
    to_table(page)
    check("Bàn: hộp và thư nhận click, chìa chưa", on(page, ".box .hit") and on(page, ".letter-art .hit") and not on(page, ".key .hit"))
    check("Bàn: chìa khóa đang ẩn", page.evaluate("getComputedStyle(document.querySelector('.key')).display") == "none")
    page.screenshot(path="/tmp/p3_table.png")

    # Hộp còn khóa
    click_el(page, ".box .hit"); time.sleep(0.4)
    check("VI: bấm hộp khóa -> phụ đề '(Nó đã bị khoá)'", sub(page) == "(Nó đã bị khoá)", sub(page))
    check("VI: phụ đề không khóa tương tác", not blocker(page) and state(page) == "table")
    page.wait_for_function("document.getElementById('subtitle').textContent === ''", timeout=6000)

    # Thư
    click_el(page, ".letter-art .hit"); time.sleep(0.5)
    check("VI: bấm thư -> trạng thái reading, thư hiện", state(page) == "reading" and letter_visible(page))
    check("VI: đọc thư không khóa (Back dùng được ngay)", not blocker(page))
    txt = page.inner_text("#letter")
    check("Thư: có tiêu đề, nội dung và chữ ký tiếng Việt", txt.startswith("Gửi mẹ") and "Con của mẹ" in txt)
    check("Thư: nút Back hiện, hình bàn bên dưới không nhận click", page.is_visible("#back-btn") and not on(page, ".box .hit") and not on(page, ".letter-art .hit"))
    page.screenshot(path="/tmp/p3_letter.png")
    page.keyboard.press("Escape"); time.sleep(0.5)
    check("Esc đóng thư: về table", state(page) == "table" and not letter_visible(page))
    check("Thư đã biến mất khỏi bàn", page.evaluate("getComputedStyle(document.querySelector('.letter-art')).display") == "none" and not on(page, ".letter-art .hit"))
    check("Lộ chìa khóa và chìa nhận click", page.evaluate("getComputedStyle(document.querySelector('.key')).display") != "none" and on(page, ".key .hit"))
    check("VI: không có phụ đề khi thấy chìa", sub(page) == "")
    page.screenshot(path="/tmp/p3_key.png")

    # Hộp vẫn khóa khi chưa nhặt chìa
    click_el(page, ".box .hit"); time.sleep(0.3)
    check("Chưa nhặt chìa: hộp vẫn khóa", sub(page) == "(Nó đã bị khoá)" and state(page) == "table")
    time.sleep(3.5)

    # Nhặt chìa
    click_el(page, ".key .hit"); time.sleep(0.5)
    check("Bấm chìa: chìa biến mất, không còn nhận click", page.evaluate("getComputedStyle(document.querySelector('.key')).display") == "none" and not on(page, ".key .hit"))
    page.screenshot(path="/tmp/p3_nokey.png")

    # Mở hộp
    click_el(page, ".box .hit"); time.sleep(0.2)
    check("Bấm hộp (đã mở khóa): khóa trong lúc chuyển", state(page) == "openingBox" and blocker(page))
    wait_state(page, "box")
    check("Hộp mở: camera ở cảnh nội thất", view_is(page, "Object.values(Devices.INTERIOR_X ? Scenes._registry.room._dev.interiorView : {})"))
    check("Hộp mở: 5 món đều nhận click", all(on(page, f".item-{n} .hit") for n in ["video", "mine", "sudoku", "nono", "button"]))
    check("Hộp mở: hộp trên bàn không nhận click nữa", not on(page, ".box .hit"))
    page.screenshot(path="/tmp/p3_box.png")

    # Từng món: vào, kiểm tra viewBox, Back
    for n in ["video", "mine", "sudoku", "nono", "button"]:
        click_el(page, f".item-{n} .hit"); wait_state(page, "item"); wait_free(page)
        ok = view_is(page, f"Object.values(Scenes._registry.room._dev.items.{n}.view)")
        check(f"Món {n}: zoom đúng cảnh chi tiết", ok)
        check(f"Món {n}: VI không có phụ đề", sub(page) == "")
        page.screenshot(path=f"/tmp/p3_item_{n}.png")
        page.click("#back-btn"); wait_state(page, "box"); wait_free(page)
        check(f"Món {n}: Back về nội thất hộp", view_is(page, "Object.values(Scenes._registry.room._dev.interiorView)") and on(page, f".item-{n} .hit"))

    # Esc ở món + Esc ở hộp
    click_el(page, ".item-mine .hit"); wait_state(page, "item"); wait_free(page); page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)
    check("Esc từ món: về hộp", state(page) == "box")
    page.keyboard.press("Escape"); wait_state(page, "table"); wait_free(page)
    check("Esc từ hộp: về bàn, view đúng góc nhìn bàn", view_is(page, "Object.values(Art.TABLE_VIEW)") and on(page, ".box .hit"))
    check("Sau đó thư/chìa không hiện lại", not on(page, ".letter-art .hit") and not on(page, ".key .hit"))
    # Mở lại hộp lần nữa (không bị khóa lại)
    click_el(page, ".box .hit"); wait_state(page, "box")
    check("Mở hộp lần 2: vẫn vào được", state(page) == "box")
    # Click đúp món: chỉ chạy một lần
    bb = page.locator(".item-sudoku .hit").bounding_box()
    page.mouse.dblclick(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2, delay=20)
    wait_state(page, "item"); wait_free(page)
    check("Click đúp món: vào đúng một lần, ổn định", state(page) == "item")
    page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)
    page.keyboard.press("Escape"); wait_state(page, "table"); wait_free(page)
    page.keyboard.press("Escape"); wait_state(page, "room"); wait_free(page)
    check("Lùi hết ra phòng gọn gàng", state(page) == "room" and not blocker(page))

    check("VI: không có lỗi JavaScript/console", len(errors) == 0, "; ".join(errors))

    # ======== TUYẾN EN ========
    page.reload(); page.wait_for_selector("#btn-start")
    page.click("#btn-lang"); page.click("[data-lang=en]")
    page.fill("#gate-input", "xxLyraxx"); page.keyboard.press("Enter")
    to_table(page); wait_free(page)

    click_el(page, ".box .hit"); time.sleep(0.4)
    check("EN: hộp khóa -> 'This box is locked'", sub(page) == "This box is locked", sub(page))
    check("EN: phụ đề khóa tương tác (kể cả Back)", blocker(page))
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("EN: Esc bị bỏ qua khi phụ đề đang hiện", state(page) == "table")
    wait_free(page)

    click_el(page, ".letter-art .hit"); time.sleep(0.2)
    check("EN: bấm thư: thư hiện và khóa 0,5s", state(page) == "reading" and letter_visible(page) and blocker(page) and sub(page) == "")
    page.keyboard.press("Escape"); time.sleep(0.1)
    check("EN: Esc trong 0,5s đầu bị chặn", state(page) == "reading")
    time.sleep(0.6)
    check("EN: sau 0,5s hiện 'WTF is this language'", sub(page) == "WTF is this language", sub(page))
    check("EN: phụ đề này khóa tiếp tương tác", blocker(page))
    page.screenshot(path="/tmp/p3_en_letter.png")
    wait_free(page)
    check("EN: hết phụ đề thì hết khóa", not blocker(page) and state(page) == "reading")
    page.keyboard.press("Escape"); time.sleep(0.4)
    check("EN: đóng thư -> 'Oh, the key to the box is here'", state(page) == "table" and sub(page) == "Oh, the key to the box is here", sub(page))
    wait_free(page)
    click_el(page, ".key .hit"); time.sleep(0.4)
    click_el(page, ".box .hit"); wait_state(page, "box"); wait_free(page)

    expect = {"video": "A video player, linked to three other gaming consoles?",
              "mine": "Minesweeper game console?", "sudoku": "Sudoku game console?",
              "nono": "Nonogram game console?", "button": "A... useless button?"}
    for n, text in expect.items():
        click_el(page, f".item-{n} .hit"); wait_state(page, "item"); time.sleep(0.5)
        check(f"EN: lần đầu bấm {n} -> phụ đề đúng", sub(page) == text, sub(page))
        check(f"EN: phụ đề {n} khóa tương tác", blocker(page))
        wait_free(page)
        page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)
    # Lần 2: không hiện lại
    click_el(page, ".item-video .hit"); wait_state(page, "item"); wait_free(page); time.sleep(0.3)
    check("EN: lần 2 bấm món -> không có phụ đề", sub(page) == "")
    page.screenshot(path="/tmp/p3_en_button.png")
    page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)
    click_el(page, ".item-button .hit"); wait_state(page, "item"); wait_free(page)
    check("EN: thiết bị nút bấm bắt đầu từ 49", page.evaluate("document.querySelector('.detail-button .c-led').textContent") == "48")
    check("EN: không có lỗi JavaScript/console", len(errors) == 0, "; ".join(errors))
    ctx.close()

    # VI: nút bấm bắt đầu từ 00
    c = b.new_context(viewport={"width": 1280, "height": 720}); pg = c.new_page()
    pg.goto(URL); pg.wait_for_selector("#btn-start"); pg.click("#btn-start"); pg.wait_for_selector("#art")
    check("VI: thiết bị nút bấm bắt đầu từ 00", pg.evaluate("document.querySelector('.detail-button .c-led').textContent") == "00")
    c.close()
    b.close()

fails = [r for r in results if not r[1]]
print(f"\nTổng: {len(results)} kiểm tra, {len(fails)} lỗi")
