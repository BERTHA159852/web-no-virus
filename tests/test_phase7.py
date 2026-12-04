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
def sub(page): return page.inner_text("#subtitle")
def digits(page): return page.evaluate("Scenes._registry.room._dev.items.button.parts.digits.textContent")
def ev(page, expr): return page.evaluate(f"(()=>{{const R=Scenes._registry.room;{expr}}})()")
def press(page):
    bb = ev(page, "const r=R._dev.items.button.parts.button.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}")
    page.mouse.click(bb["x"]+bb["w"]/2, bb["y"]+bb["h"]/2)
def pressed_ok(page): return ev(page, "return R._dev.items.button.parts.button.classList.contains('btn-on')")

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
def open_button(page):
    click_el(page, ".item-button .hit"); wait_state(page, "item"); wait_free(page)
def back(page):
    page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)
def set_n(page, n): ev(page, f"R._button.state.n={n};R._button.paint()")
def lamp_state(page, i):
    return ev(page, f"const L=R._dev.items.video.parts.lamps[{i}];return [L.x1.style.display,L.o.style.display]")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))

    # ===================== VI =====================
    print("== VI ==")
    to_box(page, "vi"); open_button(page)
    check("VI: bắt đầu từ 00", digits(page) == "00", digits(page))
    press(page); check("VI: bấm 1 lần -> 01", digits(page) == "01", digits(page))
    for _ in range(18): press(page)
    check("VI: bấm đủ 19 lần -> 19", digits(page) == "19", digits(page))
    check("VI: ở 19 chưa có phụ đề", sub(page) == "")
    check("VI: ở 19 nút vẫn còn bấm được", pressed_ok(page))
    press(page)
    check("VI: bấm tiếp sau 19 -> phụ đề kẹt", sub(page) == "(chiếc nút bấm đã bị kẹt)", sub(page))
    check("VI: số vẫn là 19", digits(page) == "19", digits(page))
    check("VI: nút không còn nhận click", not pressed_ok(page))
    check("VI: phụ đề VI không khóa tương tác", page.evaluate("document.getElementById('blocker').hidden"))
    for _ in range(5): press(page)
    check("VI: bấm thêm vẫn là 19", digits(page) == "19", digits(page))
    time.sleep(3.5)
    # Vẫn thoát/vào lại được, nhưng nút kẹt
    back(page)
    check("VI: thoát nút kẹt không có phụ đề EN", sub(page) == "")
    tray_d = page.evaluate("document.querySelector('.item-button .c-led').textContent")
    check("VI: số trong khay đồng bộ (19)", tray_d == "19", tray_d)
    check("VI: vùng nhấn nút vẫn bật (chỉ nút kẹt)", ev(page, "return R._dev.items.button.hit.classList.contains('on')"))
    open_button(page); press(page)
    check("VI: vào lại vẫn 19 và kẹt", digits(page) == "19" and not pressed_ok(page), digits(page))
    check("VI: không có phụ đề lặp lại khi kẹt rồi", sub(page) == "", sub(page))

    # ===================== VI: đèn X -> O =====================
    print("== Đèn X/O ==")
    back(page)
    check("Đèn: ban đầu cả 3 là X", all(lamp_state(page, i) == ["", "none"] for i in range(3)))
    ev(page, "State.solved.mine=true;")
    click_el(page, ".item-button .hit"); wait_state(page, "item"); wait_free(page); back(page)
    check("Đèn: mine thắng -> đèn 0 thành O", lamp_state(page, 0) == ["none", ""], str(lamp_state(page, 0)))
    check("Đèn: đèn 1, 2 vẫn là X", lamp_state(page, 1) == ["", "none"] and lamp_state(page, 2) == ["", "none"])
    ev(page, "State.solved.sudoku=true;State.solved.nono=true;")
    click_el(page, ".item-button .hit"); wait_state(page, "item"); wait_free(page); back(page)
    check("Đèn: cả 3 thành O", all(lamp_state(page, i) == ["none", ""] for i in range(3)))
    # bản thu nhỏ trong khay cũng đổi
    tray = page.evaluate("document.querySelectorAll('.item-video .c-o-green').length")
    shown = page.evaluate("Array.from(document.querySelectorAll('.item-video .c-o-green')).filter(e=>e.style.display!=='none').length")
    check("Đèn: bản thu nhỏ trong khay có 3 O xanh hiện", tray == 3 and shown == 3, f"{tray}/{shown}")
    page.screenshot(path="/tmp/phase7_vi_box.png")

    # ===================== EN =====================
    print("== EN ==")
    to_box(page, "en"); open_button(page)
    check("EN: bắt đầu từ 48", digits(page) == "48", digits(page))
    time.sleep(4.5)   # chờ phụ đề lần đầu hết (khóa)
    wait_free(page)
    press(page); check("EN: bấm 1 lần -> 49", digits(page) == "49", digits(page))
    for _ in range(30): press(page)
    check("EN: bấm tiếp vẫn đếm (79)", digits(page) == "79", digits(page))
    check("EN: không có phụ đề khi chưa thoát", sub(page) == "")
    # Thoát khi chưa vượt 99: giữ số, vào lại được
    back(page)
    check("EN: thoát trước 99 không có phụ đề", sub(page) == "")
    check("EN: thoát trước 99 vùng nhấn vẫn bật", ev(page, "return R._dev.items.button.hit.classList.contains('on')"))
    open_button(page)
    check("EN: vào lại số giữ nguyên 79", digits(page) == "79", digits(page))
    set_n(page, 98)
    press(page); check("EN: 98 -> 99", digits(page) == "99", digits(page))
    check("EN: tới 99 chưa reset", digits(page) == "99")
    press(page); check("EN: bấm ở 99 -> 00", digits(page) == "00", digits(page))
    press(page); press(page)
    check("EN: tiếp tục đếm sau khi quay về (02)", digits(page) == "02", digits(page))
    check("EN: nút vẫn bấm được (không giới hạn)", pressed_ok(page))
    # Thoát sau khi đã vượt 99
    page.keyboard.press("Escape"); wait_state(page, "box")
    check("EN: thoát sau 99 -> phụ đề useless", sub(page) == "It's such a useless button, why am I wasting my time on it?", sub(page))
    check("EN: phụ đề khóa tương tác", not page.evaluate("document.getElementById('blocker').hidden"))
    wait_free(page, 8000)
    check("EN: vùng nhấn nút vô dụng bị tắt", not ev(page, "return R._dev.items.button.hit.classList.contains('on')"))
    check("EN: các món khác vẫn bật", ev(page, "return R._dev.items.mine.hit.classList.contains('on')"))
    # Cố bấm vào máy bị khóa
    click_el(page, ".item-button .hit"); time.sleep(0.5)
    check("EN: không vào lại được nút vô dụng", ev(page, "return R._state") == "box")
    R_ok = ev(page, "R._openItem('button');return R._state")
    check("EN: gọi trực tiếp cũng không vào được", R_ok == "box", R_ok)
    # Vào món khác rồi ra vẫn không bật lại
    click_el(page, ".item-mine .hit"); wait_state(page, "item"); wait_free(page, 8000)
    page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page, 8000)
    check("EN: sau khi đi món khác vẫn khóa", not ev(page, "return R._dev.items.button.hit.classList.contains('on')"))
    page.screenshot(path="/tmp/phase7_en_box.png")

    check("Không có lỗi JS", not errs, "; ".join(errs))
    b.close()

ok = sum(1 for _, c, _ in results if c)
print(f"Tổng: {ok}/{len(results)} đạt")
raise SystemExit(0 if ok == len(results) else 1)
