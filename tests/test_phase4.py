import time, os
from playwright.sync_api import sync_playwright

URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))

def blocker(page): return page.evaluate("!document.getElementById('blocker').hidden")
def state(page): return page.evaluate("Scenes._registry.room._state")
def wait_state(page, s, timeout=10000):
    page.wait_for_function(f"Scenes._registry.room._state === '{s}'", timeout=timeout)
def wait_free(page, timeout=12000):
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=timeout)
def click_el(page, sel):
    bb = page.locator(sel).bounding_box()
    page.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
def sub(page): return page.inner_text("#subtitle")
S = "Scenes._registry.room._mine.state"
def ev(page, expr): return page.evaluate(f"(()=>{{const S={S};const M=Minesweeper;{expr}}})()")

def cell_xy(page, i):
    bb = page.locator(f'.detail-mine .mg-cell[data-i="{i}"]').bounding_box()
    return bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2
def lclick(page, i): x, y = cell_xy(page, i); page.mouse.click(x, y)
def rclick(page, i): x, y = cell_xy(page, i); page.mouse.click(x, y, button="right")
def chord(page, i):
    x, y = cell_xy(page, i); page.mouse.move(x, y)
    page.mouse.down(button="left"); page.mouse.down(button="right")
    page.mouse.up(button="left"); page.mouse.up(button="right")
def btn(page, name):
    bb = page.evaluate(f"(()=>{{const r=Scenes._registry.room._dev.items.mine.parts.buttons.{name}.getBoundingClientRect();return {{x:r.x,y:r.y,w:r.width,h:r.height}}}})()")
    page.mouse.click(bb["x"]+bb["w"]/2, bb["y"]+bb["h"]/2)
def btn_class(page, name, cls):
    return page.evaluate(f"Scenes._registry.room._dev.items.mine.parts.buttons.{name}.classList.contains('{cls}')")

def enter_mine(page, lang):
    page.goto(URL); page.wait_for_selector("#btn-start")
    if lang == "en":
        page.click("#btn-lang"); page.click("[data-lang=en]")
        page.fill("#gate-input", "Mama49"); page.keyboard.press("Enter")
    page.click("#btn-start"); page.wait_for_selector("#art")
    wait_state(page, "wall"); wait_free(page)
    click_el(page, ".door .hit"); wait_state(page, "room"); wait_free(page)
    click_el(page, ".table .hit"); wait_state(page, "table"); wait_free(page)
    click_el(page, ".letter-art .hit"); wait_free(page)
    page.keyboard.press("Escape"); wait_free(page)
    click_el(page, ".key .hit"); time.sleep(0.4)
    click_el(page, ".box .hit"); wait_state(page, "box"); wait_free(page)
    click_el(page, ".item-mine .hit"); wait_state(page, "item"); wait_free(page)

def start_click(page):
    s = ev(page, "return S.board.start")
    lclick(page, s); time.sleep(0.15)
    return s

def prepare_win_but_one(page):
    """Mở mọi ô an toàn trừ một ô số 'cô lập' (không kề ô 0 nào nên không bị mở lan). Trả về ô cuối."""
    last = ev(page, """
      const b=S.board,g=S.game; let last=-1;
      for(let i=0;i<256;i++){ if(b.mines[i]||g.revealed[i]||b.counts[i]===0) continue;
        if(M.NEIGHBORS[i].some(j=>b.counts[j]===0)) continue; last=i; break; }
      if(last<0) return -1;
      for(let i=0;i<256;i++) if(!b.mines[i]&&i!==last) g.reveal(i);
      Scenes._registry.room._mine.paint();
      return last;""")
    return last

VI_EASY = ["(Game là dễ)", "(Trò trẻ con)", "(Trò vặt vãnh)"]
EN_EASY = ["This game so easy", "Good game", "Not really hard"]

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    # ================= VI: A - chơi bình thường, thắng không cờ không reset =================
    enter_mine(page, "vi")
    check("Lưới 256 ô được dựng, 40 mìn", page.locator(".detail-mine .mg-cell").count() == 256 and ev(page, "let n=0;S.board.mines.forEach(x=>n+=x);return n") == 40)
    start = ev(page, "return S.board.start")
    check("Dấu X xanh hiện ở ô start", page.evaluate("getComputedStyle(document.querySelector('.detail-mine .mg-start')).display") != "none"
          and page.evaluate("getComputedStyle(document.querySelector('.detail-mine .mg-start')).fill") == "rgb(31, 157, 58)")
    page.screenshot(path="/tmp/p4_start.png")
    other = 0 if start != 0 else 255
    lclick(page, other); rclick(page, other); time.sleep(0.2)
    check("Trước lần bấm đầu: bấm/cắm cờ ô khác không có tác dụng", not ev(page, "return S.game.started") and ev(page, "return S.game.openedCount") == 0 and ev(page, "return S.game.flagsPlaced") == 0)
    # nút cắm cờ bấm trước lần đầu cũng không làm bấm ô khác hoạt động
    btn(page, "flag"); time.sleep(0.1)
    lclick(page, other); time.sleep(0.1)
    check("Chế độ cắm cờ trước lần đầu: ô khác vẫn không hoạt động", ev(page, "return S.game.flagsPlaced") == 0)
    check("Nút cắm cờ nhấn xuống (pressed) rồi bấm 'mở ô' thì nhả lên", btn_class(page, "flag", "pressed"))
    btn(page, "open"); time.sleep(0.1)
    check("Bấm nút mở ô: nút cắm cờ nhả lên", not btn_class(page, "flag", "pressed") and not ev(page, "return S.flagMode"))
    btn(page, "flag"); time.sleep(0.1); btn(page, "flag"); time.sleep(0.1)
    check("Bấm cắm cờ lần nữa: nhả lên", not ev(page, "return S.flagMode"))

    lclick(page, start); time.sleep(0.2)
    n_open = ev(page, "return S.game.openedCount")
    check("Bấm ô start: mở lan nhiều ô, X xanh biến mất", n_open > 1 and page.evaluate("getComputedStyle(document.querySelector('.detail-mine .mg-start')).display") == "none", f"mở {n_open}")
    page.screenshot(path="/tmp/p4_opened.png")

    # cắm cờ chuột phải, gỡ cờ
    hid = ev(page, "for(let i=0;i<256;i++) if(!S.game.revealed[i]) return i;")
    rclick(page, hid); time.sleep(0.1)
    check("Chuột phải: cắm cờ", ev(page, f"return S.game.flagged[{hid}]") == 1 and page.evaluate(f"getComputedStyle(document.querySelectorAll('.detail-mine .mg-flag')[{hid}]).display") != "none")
    lclick(page, hid); time.sleep(0.1)
    check("Chuột trái vào ô có cờ: không mở", ev(page, f"return S.game.revealed[{hid}]") == 0)
    rclick(page, hid); time.sleep(0.1)
    check("Chuột phải lần nữa: gỡ cờ", ev(page, f"return S.game.flagged[{hid}]") == 0)

    # chế độ cắm cờ: đổi công dụng
    btn(page, "flag"); time.sleep(0.1)
    lclick(page, hid); time.sleep(0.1)
    check("Chế độ cờ: chuột trái = cắm cờ", ev(page, f"return S.game.flagged[{hid}]") == 1)
    lclick(page, hid); time.sleep(0.1)
    check("Chế độ cờ: chuột trái lần nữa = gỡ cờ", ev(page, f"return S.game.flagged[{hid}]") == 0)
    safe_hid = ev(page, "for(let i=0;i<256;i++) if(!S.game.revealed[i]&&!S.board.mines[i]) return i;")
    rclick(page, safe_hid); time.sleep(0.1)
    check("Chế độ cờ: chuột phải = mở ô", ev(page, f"return S.game.revealed[{safe_hid}]") == 1)
    btn(page, "open"); time.sleep(0.1)

    # chord
    cc = ev(page, """for(let i=0;i<256;i++){ if(!S.game.revealed[i]||S.board.counts[i]===0) continue;
        if(M.NEIGHBORS[i].some(j=>!S.game.revealed[j]&&!S.board.mines[j])) return i; } return -1;""")
    if cc < 0:
        ev(page, "return 0")
    check("Tìm được số để thử chord", cc >= 0)
    before = ev(page, "return S.game.openedCount")
    chord(page, cc); time.sleep(0.15)
    check("Chord khi chưa đủ cờ: không mở gì", ev(page, "return S.game.openedCount") == before and not ev(page, "return S.game.lost"))
    mines_around = ev(page, f"return M.NEIGHBORS[{cc}].filter(j=>S.board.mines[j]&&!S.game.flagged[j])")
    for j in mines_around: rclick(page, j)
    time.sleep(0.1)
    chord(page, cc); time.sleep(0.2)
    check("Chord đủ cờ đúng: mở hết ô quanh số", ev(page, f"return M.NEIGHBORS[{cc}].every(j=>S.game.revealed[j]||S.game.flagged[j])") and not ev(page, "return S.game.lost"))
    for j in mines_around: rclick(page, j)       # gỡ cờ để người chơi 'no-flag' ở các test sau không bị nhiễu (reset trong VI sẽ không xảy ra)
    time.sleep(0.1)
    check("Đã cắm cờ -> flagsPlaced > 0 (sẽ không có phụ đề dễ ở lần này)", ev(page, "return S.game.flagsPlaced") > 0)

    # ------- Thắng NHƯNG đã từng cắm cờ: không phụ đề (VI) -------
    last = prepare_win_but_one(page)
    check("Chuẩn bị thắng: còn đúng 1 ô an toàn", last >= 0 and ev(page, "return 216-S.game.openedCount") == 1, str(last))
    lclick(page, last); time.sleep(0.4)
    check("VI thắng sau khi từng cắm cờ: không có phụ đề", ev(page, "return S.over") and sub(page) == "" and not blocker(page))
    check("Thắng: ghi nhận State.solved.mine", page.evaluate("State.solved.mine") is True)
    check("VI thắng: mìn hiện cờ, nút reset/cờ/mở đều khóa", not btn_class(page, "reset", "btn-on") and not btn_class(page, "flag", "btn-on") and not btn_class(page, "open", "btn-on")
          and page.evaluate("document.querySelector('.detail-mine .game-grid').classList.contains('active')") is False)
    snap = ev(page, "return Array.from(S.game.revealed).join('')")
    btn(page, "reset"); time.sleep(0.2)
    check("VI sau khi thắng: bấm reset không có tác dụng", ev(page, "return Array.from(S.game.revealed).join('')") == snap and ev(page, "return S.over"))
    page.screenshot(path="/tmp/p4_won_vi.png")

    # ------- Back rồi vào lại: ván giữ nguyên -------
    page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)
    click_el(page, ".item-mine .hit"); wait_state(page, "item"); wait_free(page)
    check("Thoát ra vào lại: ván vẫn giữ nguyên (đã thắng)", ev(page, "return Array.from(S.game.revealed).join('')") == snap and ev(page, "return S.over"))
    check("Thoát ra vào lại: VI không hiện phụ đề", sub(page) == "")

    # ================= VI: B - thắng sạch (không cờ, không reset) -> phụ đề dễ =================
    enter_mine(page, "vi")
    start_click(page)
    last = prepare_win_but_one(page)
    lclick(page, last); time.sleep(0.4)
    check("VI thắng không cờ không reset: hiện phụ đề 'dễ'", sub(page) in VI_EASY, sub(page))
    check("VI: phụ đề dễ không khóa tương tác", not blocker(page))
    page.screenshot(path="/tmp/p4_won_vi_sub.png")

    # ================= VI: C - thua (bấm mìn) -> báo đỏ -> tự reset cùng bảng; thắng sau reset: không phụ đề =================
    enter_mine(page, "vi")
    start_click(page)
    board_before = ev(page, "return [Array.from(S.board.mines).join(''), S.board.start]")
    mine = ev(page, "for(let i=0;i<256;i++) if(S.board.mines[i]&&!S.game.revealed[i]) return i;")
    lclick(page, mine); time.sleep(0.25)
    check("Bấm trúng mìn: màn hình báo đỏ + khóa tương tác", page.evaluate("document.querySelector('.detail-mine .c-screen').classList.contains('flash')") and blocker(page))
    page.screenshot(path="/tmp/p4_flash.png")
    time.sleep(0.9)
    check("Sau khi báo đỏ: tự reset, hết khóa", not blocker(page) and not ev(page, "return S.game.started") and ev(page, "return S.resetCount") == 1)
    check("VI reset: bảng GIỮ NGUYÊN (mìn y hệt, cùng ô start)", ev(page, "return [Array.from(S.board.mines).join(''), S.board.start]") == board_before)
    check("VI reset: X xanh hiện lại", page.evaluate("getComputedStyle(document.querySelector('.detail-mine .mg-start')).display") != "none")
    start_click(page)
    btn(page, "reset"); time.sleep(0.2)
    check("Nút reset (VI): quay về đầu, cùng bảng", not ev(page, "return S.game.started") and ev(page, "return Array.from(S.board.mines).join('')") == board_before[0] and ev(page, "return S.resetCount") == 2)
    start_click(page)
    last = prepare_win_but_one(page); lclick(page, last); time.sleep(0.4)
    check("VI thắng sau khi đã reset: KHÔNG có phụ đề", ev(page, "return S.over") and sub(page) == "")

    # ================= EN: D - lần thắng đầu có cờ => không phụ đề; reset (bảng mới); thắng sạch lần 2 => vẫn không phụ đề =================
    enter_mine(page, "en")
    check("EN: vào máy dò mìn (phụ đề đầu tiên đã hết)", sub(page) == "" and not blocker(page))
    start_click(page)
    hid = ev(page, "for(let i=0;i<256;i++) if(!S.game.revealed[i]) return i;")
    rclick(page, hid); rclick(page, hid)
    check("EN: cắm rồi gỡ cờ vẫn tính là đã dùng cờ", ev(page, "return S.game.flagsPlaced") == 1)
    last = prepare_win_but_one(page); lclick(page, last); time.sleep(0.4)
    check("EN thắng lần đầu có cờ: không phụ đề", ev(page, "return S.over") and sub(page) == "")
    check("EN sau khi thắng: nút reset còn dùng được, lưới thì không", btn_class(page, "reset", "btn-on") and not btn_class(page, "flag", "btn-on"))
    old = ev(page, "return Array.from(S.board.mines).join('')")
    btn(page, "reset"); time.sleep(0.3)
    check("EN reset: bảng MỚI (mìn khác), ván mới", ev(page, "return Array.from(S.board.mines).join('')") != old and not ev(page, "return S.over") and not ev(page, "return S.game.started"))
    check("EN reset sau khi thắng: State.solved.mine vẫn true", page.evaluate("State.solved.mine") is True)
    s2 = start_click(page)
    last = prepare_win_but_one(page); lclick(page, last); time.sleep(0.4)
    check("EN thắng lần 2 không cờ: KHÔNG có phụ đề (chỉ xét lần thắng đầu)", ev(page, "return S.over") and sub(page) == "")
    check("EN thắng lần 2: không khóa tương tác", not blocker(page))

    # ================= EN: E - lần thắng đầu sạch => phụ đề EN, khóa tương tác; thua -> bảng mới =================
    enter_mine(page, "en")
    start_click(page)
    old = ev(page, "return Array.from(S.board.mines).join('')")
    mine = ev(page, "for(let i=0;i<256;i++) if(S.board.mines[i]&&!S.game.revealed[i]) return i;")
    lclick(page, mine); time.sleep(1.1)
    check("EN thua: tự reset sang bảng MỚI", ev(page, "return Array.from(S.board.mines).join('')") != old and not ev(page, "return S.game.started") and not blocker(page))
    start_click(page)
    last = prepare_win_but_one(page); lclick(page, last); time.sleep(0.4)
    check("EN thắng lần đầu không cờ: phụ đề EN ngẫu nhiên", sub(page) in EN_EASY, sub(page))
    check("EN: phụ đề khóa tương tác", blocker(page))
    page.screenshot(path="/tmp/p4_won_en.png")
    wait_free(page)
    btn(page, "reset"); time.sleep(0.3)
    start_click(page)
    last = prepare_win_but_one(page); lclick(page, last); time.sleep(0.4)
    check("EN thắng lần 2: không còn phụ đề", sub(page) == "" and ev(page, "return S.over"))

    check("Không có lỗi JavaScript/console", len(errors) == 0, "; ".join(errors))
    b.close()

fails = [r for r in results if not r[1]]
print(f"\nTổng: {len(results)} kiểm tra, {len(fails)} lỗi")
