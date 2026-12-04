import time, os
from playwright.sync_api import sync_playwright

URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))

def blocker(page): return page.evaluate("!document.getElementById('blocker').hidden")
def wait_state(page, s, timeout=12000):
    page.wait_for_function(f"Scenes._registry.room._state === '{s}'", timeout=timeout)
def wait_free(page, timeout=12000):
    page.wait_for_function("document.getElementById('blocker').hidden", timeout=timeout)
def click_el(page, sel):
    bb = page.locator(sel).bounding_box()
    page.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
def sub(page): return page.inner_text("#subtitle")
def ev(page, expr):
    return page.evaluate(f"(()=>{{const S=Scenes._registry.room._nono.state;{expr}}})()")

def cell_xy(page, i):
    bb = page.locator(f'.detail-nono .ng-cell[data-i="{i}"]').bounding_box()
    return bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2
def lclick(page, i): x, y = cell_xy(page, i); page.mouse.click(x, y)
def rclick(page, i): x, y = cell_xy(page, i); page.mouse.click(x, y, button="right")
def btn(page, name):
    bb = page.evaluate(f"(()=>{{const r=Scenes._registry.room._dev.items.nono.parts.buttons.{name}.getBoundingClientRect();return {{x:r.x,y:r.y,w:r.width,h:r.height}}}})()")
    page.mouse.click(bb["x"]+bb["w"]/2, bb["y"]+bb["h"]/2)
def btn_class(page, name, cls):
    return page.evaluate(f"Scenes._registry.room._dev.items.nono.parts.buttons.{name}.classList.contains('{cls}')")
def cell(page, i): return ev(page, f"return S.game.cells[{i}]")
def key(page): return ev(page, "return Array.from(S.board.solution).join('')")

def enter(page, lang):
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
    click_el(page, ".item-nono .hit"); wait_state(page, "item"); wait_free(page)

def find(page, want_black):
    return ev(page, f"const r=[];for(let i=0;i<100;i++) if(!!S.board.solution[i]==={str(want_black).lower()}) r.push(i);return r")
def fill_all_but_one(page):
    return ev(page, """
      const g=S.game,b=S.board; let last=-1;
      for(let i=0;i<100;i++){ if(!b.solution[i]) continue; if(last<0){last=i;continue;} g.set(i,1); }
      Scenes._registry.room._nono.paint(); return last;""")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    # ================= VI =================
    enter(page, "vi")
    check("Lưới 100 ô được dựng", page.locator(".detail-nono .ng-cell").count() == 100)
    nclue = page.locator(".detail-nono .ng-clue").count()
    expect = ev(page, "let n=0;S.board.rowClues.concat(S.board.colClues).forEach(c=>n+=c.length);return n")
    check("Số gợi ý hiện đủ (hàng + cột)", nclue == expect, f"{nclue}/{expect}")
    # Gợi ý nằm gọn trong màn hình máy (không tràn ra ngoài khung 340x340)
    inside = page.evaluate("""(()=>{ const s=Scenes._registry.room._dev.items.nono.parts.screen.getBoundingClientRect();
      return [...document.querySelectorAll('.detail-nono .ng-clue')].every(t=>{const r=t.getBoundingClientRect();
        return r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1;}); })()""")
    check("Mọi số gợi ý nằm trong màn hình máy", inside)
    page.screenshot(path="/tmp/p6_vi_start.png")

    B = find(page, True); Wh = find(page, False)
    lclick(page, B[0]); time.sleep(0.05)
    check("Chuột trái: tô đen", cell(page, B[0]) == 1)
    lclick(page, B[0]); time.sleep(0.05)
    check("Chuột trái lần nữa: xóa", cell(page, B[0]) == 0)
    rclick(page, Wh[0]); time.sleep(0.05)
    check("Chuột phải: đánh X", cell(page, Wh[0]) == 2 and ev(page, "return S.game.xPlaced") == 1)
    rclick(page, Wh[0]); time.sleep(0.05)
    check("Chuột phải lần nữa: xóa X", cell(page, Wh[0]) == 0)
    lclick(page, Wh[1]); rclick(page, Wh[1]); time.sleep(0.05)
    check("Bấm kiểu khác lên ô đã có nét: đổi sang nét mới", cell(page, Wh[1]) == 2)
    lclick(page, Wh[1]); time.sleep(0.05)
    check("Trái lên ô X: chuyển thành đen", cell(page, Wh[1]) == 1)
    lclick(page, Wh[1]); time.sleep(0.05)
    check("Trái lần nữa: xóa", cell(page, Wh[1]) == 0)

    # Nút X: đổi công dụng
    btn(page, "cross"); time.sleep(0.1)
    check("Nút X nhấn xuống (pressed)", btn_class(page, "cross", "pressed") and ev(page, "return S.xMode"))
    lclick(page, Wh[2]); time.sleep(0.05)
    check("Chế độ X: chuột trái = X", cell(page, Wh[2]) == 2)
    rclick(page, B[1]); time.sleep(0.05)
    check("Chế độ X: chuột phải = đen", cell(page, B[1]) == 1)
    btn(page, "black"); time.sleep(0.1)
    check("Bấm nút ô đen: nút X nhả lên", not btn_class(page, "cross", "pressed") and not ev(page, "return S.xMode"))
    btn(page, "cross"); time.sleep(0.05); btn(page, "cross"); time.sleep(0.05)
    check("Bấm nút X hai lần: nhả lên", not ev(page, "return S.xMode"))
    btn(page, "reset"); time.sleep(0.1)   # dọn sạch bảng trước khi thử kéo chuột
    # Kéo chuột tô liền
    row = [i for i in range(100) if i // 10 == 0]
    e = [i for i in row if cell(page, i) == 0]
    x0, y0 = cell_xy(page, row[0]); x1, y1 = cell_xy(page, row[2])
    page.mouse.move(x0, y0); page.mouse.down(); page.mouse.move(x1, y1, steps=8); page.mouse.up(); time.sleep(0.1)
    check("Kéo chuột trái qua 3 ô: tô đen liền cả 3", all(cell(page, i) == 1 for i in row[:3]))
    btn(page, "reset"); time.sleep(0.1)
    check("Nút reset: xóa sạch, VI giữ nguyên đề", sum(ev(page, "return Array.from(S.game.cells)")) == 0)

    # Sai quá 3 ô -> đỏ + reset
    key_before = key(page)
    for k in range(3): lclick(page, Wh[3 + k]); time.sleep(0.05)
    check("Sai 3 ô: chưa báo đỏ", ev(page, "return S.game.wrongCount()") == 3 and not ev(page, "return S.busy"))
    lclick(page, Wh[6]); time.sleep(0.15)
    check("Sai ô thứ 4: màn hình báo đỏ + khóa", page.evaluate("Scenes._registry.room._dev.items.nono.parts.screen.classList.contains('flash')") and blocker(page))
    page.screenshot(path="/tmp/p6_vi_red.png")
    wait_free(page); time.sleep(0.1)
    check("Sau báo đỏ: tự reset, VI giữ nguyên đề", key(page) == key_before and sum(ev(page, "return Array.from(S.game.cells)")) == 0)
    # Đánh X nhầm ô đen cũng tính sai
    for k in range(4): rclick(page, B[k]); time.sleep(0.05)
    time.sleep(0.15)
    check("Đánh X nhầm 4 ô đen: cũng báo đỏ + reset", page.evaluate("Scenes._registry.room._dev.items.nono.parts.screen.classList.contains('flash')") or ev(page, "return S.busy"))
    wait_free(page); time.sleep(0.1)

    # Thắng sau khi đã reset (VI) -> không phụ đề; tô đủ, không cần X
    last = fill_all_but_one(page); page.screenshot(path="/tmp/p6_vi_almost.png")
    lclick(page, last); time.sleep(0.3)
    check("Thắng: State.solved.nono = true", page.evaluate("State.solved.nono") is True)
    check("VI đã từng reset: KHÔNG có phụ đề 'game dễ'", sub(page) == "")
    wait_state(page, "closingItem", timeout=5000); wait_state(page, "box", timeout=8000); wait_free(page)
    check("Thắng: tự thoát về hộp", True)
    click_el(page, ".item-nono .hit"); wait_state(page, "item"); wait_free(page)
    check("VI sau thắng: máy khóa hẳn (lưới + reset)", not page.evaluate("document.querySelector('.detail-nono .game-grid').classList.contains('active')") and not btn_class(page, "reset", "btn-on"))
    n = sum(ev(page, "return Array.from(S.game.cells)"))
    btn(page, "reset"); time.sleep(0.1)
    check("VI sau thắng: bấm reset không có tác dụng", sum(ev(page, "return Array.from(S.game.cells)")) == n)

    # ================= VI: thắng sạch (không X, không reset) -> phụ đề =================
    enter(page, "vi")
    last = fill_all_but_one(page); lclick(page, last); time.sleep(0.3)
    VI_EASY = ["(Game là dễ)", "(Trò trẻ con)", "(Trò vặt vãnh)"]
    check("VI không đánh X, không reset, thắng: có phụ đề 'game dễ'", sub(page) in VI_EASY, sub(page))
    wait_state(page, "box", timeout=10000)

    # ================= VI: có đánh X -> không phụ đề =================
    enter(page, "vi")
    Wh = find(page, False); rclick(page, Wh[0]); time.sleep(0.05)
    last = fill_all_but_one(page); lclick(page, last); time.sleep(0.3)
    check("VI có đánh X rồi thắng: KHÔNG phụ đề", sub(page) == "" and page.evaluate("State.solved.nono") is True)
    wait_state(page, "box", timeout=10000)

    # ================= EN =================
    enter(page, "en")
    page.screenshot(path="/tmp/p6_en_start.png")
    old = key(page)
    btn(page, "reset"); time.sleep(0.1)
    check("EN: reset ra đề MỚI", key(page) != old)
    B = find(page, True); Wh = find(page, False)
    for k in range(4): lclick(page, Wh[k]); time.sleep(0.05)
    time.sleep(0.15)
    check("EN: sai quá 3 ô -> báo đỏ", page.evaluate("Scenes._registry.room._dev.items.nono.parts.screen.classList.contains('flash')") or ev(page, "return S.busy"))
    wait_free(page); time.sleep(0.1)
    check("EN: sau báo đỏ ván được reset (ván trống)", sum(ev(page, "return Array.from(S.game.cells)")) == 0)
    last = fill_all_but_one(page); lclick(page, last); time.sleep(0.3)
    EN_EASY = ["This game so easy", "Good game", "Not really hard"]
    check("EN không đánh X, thắng: có phụ đề tiếng Anh", sub(page) in EN_EASY, sub(page))
    wait_state(page, "box", timeout=10000)

    check("Không lỗi JS trong suốt quá trình", not errors, str(errors[:3]))
    b.close()

ok = sum(1 for r in results if r[1]); print(f"Tổng: {ok}/{len(results)} đạt")
raise SystemExit(0 if ok == len(results) else 1)
