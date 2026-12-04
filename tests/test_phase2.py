import time
from playwright.sync_api import sync_playwright

import os
URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))

def blocker(page): return page.evaluate("!document.getElementById('blocker').hidden")
def state(page): return page.evaluate("Scenes._registry.room._state")
def vb(page): return page.evaluate("document.getElementById('art').getAttribute('viewBox')")
def wait_state(page, s, timeout=8000):
    page.wait_for_function(f"Scenes._registry.room._state === '{s}'", timeout=timeout)
def click_el(page, sel):
    bb = page.locator(sel).bounding_box()
    page.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    # ======== TUYẾN VI ========
    page.goto(URL); page.wait_for_selector("#btn-start")
    page.click("#btn-start")
    page.wait_for_selector("#art")
    time.sleep(0.9); page.screenshot(path="/tmp/p2_draw1.png")
    check("Đang vẽ: trạng thái drawing + khóa tương tác", state(page) == "drawing" and blocker(page))
    check("VI: không có phụ đề khi vẽ", page.inner_text("#subtitle") == "")
    time.sleep(0.9); page.screenshot(path="/tmp/p2_draw2.png")
    t0 = time.time()
    wait_state(page, "wall")
    check("Vẽ xong: sang trạng thái wall", state(page) == "wall", f"{time.time()-t0:.1f}s sau mốc 1,8s")
    check("Vẽ xong: hết khóa", not blocker(page))
    page.screenshot(path="/tmp/p2_wall.png")
    n_ns = page.evaluate("document.querySelectorAll('.wall-art path.ns').length")
    n_all = page.evaluate("Scenes._registry.room._refs.wallPaths.length")
    check("Mọi nét tường/cửa đã chuyển sang nét 2px cố định", n_ns == n_all, f"{n_ns}/{n_all}")
    check("Chỉ cửa nhận click (bàn thì chưa)", page.evaluate("document.querySelector('.door .hit').classList.contains('on')") and not page.evaluate("document.querySelector('.table .hit').classList.contains('on')"))

    # click vào tường (ngoài cửa): không có gì xảy ra
    pg = page.locator("#art").bounding_box()
    page.mouse.click(pg["x"]+pg["width"]*0.25, pg["y"]+pg["height"]*0.5)
    page.mouse.click(pg["x"]+pg["width"]*0.5, pg["y"]+pg["height"]*0.1)
    time.sleep(0.2)
    check("Click vào tường (ngoài cửa): không phản ứng", state(page) == "wall")

    # Click đúp cửa
    bb = page.locator(".door .hit").bounding_box()
    cx, cy = bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2
    page.mouse.dblclick(cx, cy, delay=30)
    time.sleep(0.5)
    check("Click cửa: chuyển sang opening và khóa", state(page) == "opening" and blocker(page))
    time.sleep(0.5); page.screenshot(path="/tmp/p2_opening.png")
    time.sleep(1.0); page.screenshot(path="/tmp/p2_zoom_mid.png")
    wait_state(page, "room")
    v = [float(x) for x in vb(page).split()]
    exp = page.evaluate("Object.values(Art.ROOM_VIEW)")
    check("Zoom phòng: viewBox đúng góc nhìn phòng", all(abs(a-b2) < 0.01 for a, b2 in zip(v, exp)), vb(page))
    check("Zoom phòng: tường đã mờ hết, bỏ vùng cắt", page.evaluate("getComputedStyle(document.querySelector('.wall-art')).opacity") in ("0",) and page.evaluate("!document.querySelector('.room-art').hasAttribute('clip-path')"))
    check("Click đúp cửa chỉ chạy một lần (leaf co lại đúng một lần)", "scale(0.15" in page.evaluate("document.querySelector('.leaf').getAttribute('transform')"))
    check("Phòng: chỉ bàn nhận click", page.evaluate("document.querySelector('.table .hit').classList.contains('on')") and not page.evaluate("document.querySelector('.door .hit').classList.contains('on')"))
    check("Phòng: không có nút Back", not page.is_visible("#back-btn"))
    time.sleep(0.8); page.screenshot(path="/tmp/p2_room.png")

    # click ngoài bàn: không phản ứng
    page.mouse.click(pg["x"]+pg["width"]*0.1, pg["y"]+pg["height"]*0.15)
    time.sleep(0.2)
    check("Phòng: click ngoài bàn không phản ứng", state(page) == "room")
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("Phòng: Esc không làm gì", state(page) == "room")

    # Click bàn
    click_el(page, ".table .hit")
    time.sleep(0.4)
    check("Click bàn: khóa trong lúc zoom", state(page) == "zoomingTable" and blocker(page))
    wait_state(page, "table")
    v = [float(x) for x in vb(page).split()]
    exp = page.evaluate("Object.values(Art.TABLE_VIEW)")
    check("Zoom bàn: viewBox đúng góc nhìn bàn", all(abs(a-b2) < 0.01 for a, b2 in zip(v, exp)), vb(page))
    check("Bàn: hiện nút Back", page.is_visible("#back-btn"))
    check("Bàn: hết khóa", not blocker(page))
    time.sleep(0.2); page.screenshot(path="/tmp/p2_table.png")

    # Back bằng chuột
    page.click("#back-btn")
    time.sleep(0.4)
    check("Back (chuột): bắt đầu lùi ra, khóa", state(page) == "zoomingRoom" and blocker(page))
    wait_state(page, "room")
    v = [float(x) for x in vb(page).split()]
    exp = page.evaluate("Object.values(Art.ROOM_VIEW)")
    check("Back: về đúng góc nhìn phòng", all(abs(a-b2) < 0.01 for a, b2 in zip(v, exp)))
    check("Back: nút Back ẩn lại, bàn nhận click lại", not page.is_visible("#back-btn") and page.evaluate("document.querySelector('.table .hit').classList.contains('on')"))

    # Vào bàn lần 2, Back bằng Esc
    click_el(page, ".table .hit"); wait_state(page, "table")
    page.keyboard.press("Escape"); wait_state(page, "room")
    check("Esc từ bàn: lùi ra phòng", state(page) == "room")
    # Esc spam trong lúc đang lùi: không lỗi
    click_el(page, ".table .hit"); wait_state(page, "table")
    page.keyboard.press("Escape"); page.keyboard.press("Escape"); page.keyboard.press("Escape")
    wait_state(page, "room"); time.sleep(0.3)
    check("Nhấn Esc nhiều lần: vẫn về phòng gọn gàng", state(page) == "room" and not blocker(page))

    # Tải lại: về màn đầu
    page.reload(); page.wait_for_selector("#btn-start")
    check("Tải lại: về màn bắt đầu", page.is_visible("#btn-start"))

    # ======== TUYẾN EN ========
    page.click("#btn-lang"); page.click("[data-lang=en]")
    page.fill("#gate-input", "xxLyraxx"); page.keyboard.press("Enter")
    page.click("#btn-start"); page.wait_for_selector("#art")
    time.sleep(0.5)
    check("EN: phụ đề mở đầu hiện lúc vẽ", page.inner_text("#subtitle") == "Where am I, and who am I?")
    check("EN: đang vẽ thì khóa", blocker(page) and state(page) == "drawing")
    page.screenshot(path="/tmp/p2_en_draw.png")
    wait_state(page, "wall")
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=6000)
    check("EN: vẽ xong, hết khóa, phụ đề đã tắt", not blocker(page) and page.inner_text("#subtitle") == "")
    click_el(page, ".door .hit"); wait_state(page, "room")
    click_el(page, ".table .hit"); wait_state(page, "table")
    check("EN: đi hết luồng tới bàn", state(page) == "table")

    check("Không có lỗi JavaScript/console", len(errors) == 0, "; ".join(errors))
    ctx.close()

    # Cửa sổ khác tỉ lệ 16:9 (4:3 và siêu rộng)
    for w, h in [(1024, 768), (1900, 700)]:
        c = b.new_context(viewport={"width": w, "height": h})
        pg2 = c.new_page(); errs = []
        pg2.on("pageerror", lambda e: errs.append(str(e)))
        pg2.goto(URL); pg2.wait_for_selector("#btn-start"); pg2.click("#btn-start")
        pg2.wait_for_function("Scenes._registry.room._state === 'wall'", timeout=8000)
        bb = pg2.locator(".door .hit").bounding_box()
        pg2.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
        pg2.wait_for_function("Scenes._registry.room._state === 'room'", timeout=8000)
        bb = pg2.locator(".table .hit").bounding_box()
        pg2.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
        pg2.wait_for_function("Scenes._registry.room._state === 'table'", timeout=8000)
        check(f"Cửa sổ {w}x{h}: đi hết luồng, không lỗi", len(errs) == 0)
        pg2.screenshot(path=f"/tmp/p2_{w}x{h}.png")
        c.close()
    b.close()

fails = [r for r in results if not r[1]]
print(f"\nTổng: {len(results)} kiểm tra, {len(fails)} lỗi")
