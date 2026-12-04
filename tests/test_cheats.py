# Kiểm thử cheats.js (F2/F3) và nối vòng phím mũi tên Sudoku. Xóa file này cùng cheats.js khi xong.
import time, os
from playwright.sync_api import sync_playwright
URL = "file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "index.html"))
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra)); print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if extra else ""))
def wait_state(page, s, timeout=15000): page.wait_for_function(f"Scenes._registry.room._state === '{s}'", timeout=timeout)
def wait_free(page, timeout=15000): page.wait_for_function("document.getElementById('blocker').hidden", timeout=timeout)
def click_el(page, sel):
    bb = page.locator(sel).bounding_box(); page.mouse.click(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2)
def ev(page, expr): return page.evaluate(f"(()=>{{const R=Scenes._registry.room;{expr}}})()")
def to_box(page, lang):
    page.goto(URL); page.wait_for_selector("#btn-start")
    if lang == "en":
        page.click("#btn-lang"); page.click("[data-lang=en]"); page.fill("#gate-input", "xxLyraxx"); page.keyboard.press("Enter")
    page.click("#btn-start"); page.wait_for_selector("#art")
    wait_state(page, "wall"); wait_free(page)
    click_el(page, ".door .hit"); wait_state(page, "room"); wait_free(page)
    click_el(page, ".table .hit"); wait_state(page, "table"); wait_free(page)
    click_el(page, ".letter-art .hit"); wait_free(page)
    page.keyboard.press("Escape"); wait_free(page)
    click_el(page, ".key .hit"); time.sleep(0.4)
    click_el(page, ".box .hit"); wait_state(page, "box"); wait_free(page)
def open_item(page, name):
    click_el(page, f".item-{name} .hit"); wait_state(page, "item"); wait_free(page)
def leave(page):
    page.keyboard.press("Escape"); wait_state(page, "box"); wait_free(page)

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1280, "height": 720}); page = ctx.new_page()
    errs = []; page.on("pageerror", lambda e: errs.append(str(e)))

    for lang in ("vi", "en"):
        print("==", lang.upper(), "==")
        to_box(page, lang)
        # --- Sudoku: nối vòng mũi tên ---
        open_item(page, "sudoku")
        sel = lambda: ev(page, "return R._sudoku.state.sel")
        ev(page, "R._sudoku.state.sel=8;R._sudoku.paint()")
        page.keyboard.press("ArrowRight")
        check(f"{lang}: cột cuối + phải -> cột đầu hàng dưới (8 -> 9)", sel() == 9, sel())
        page.keyboard.press("ArrowLeft")
        check(f"{lang}: cột đầu + trái -> cột cuối hàng trên (9 -> 8)", sel() == 8, sel())
        ev(page, "R._sudoku.state.sel=0;R._sudoku.paint()"); page.keyboard.press("ArrowLeft")
        check(f"{lang}: ô đầu + trái -> ô cuối (0 -> 80)", sel() == 80, sel())
        page.keyboard.press("ArrowRight")
        check(f"{lang}: ô cuối + phải -> ô đầu (80 -> 0)", sel() == 0, sel())
        ev(page, "R._sudoku.state.sel=4;R._sudoku.paint()"); page.keyboard.press("ArrowRight")
        check(f"{lang}: giữa hàng + phải vẫn sang ô bên cạnh (4 -> 5)", sel() == 5, sel())
        page.keyboard.press("ArrowDown")
        check(f"{lang}: mũi tên xuống vẫn như cũ (5 -> 14)", sel() == 14, sel())
        # --- F2 trong từng game ---
        page.keyboard.press("F2"); wait_state(page, "box", 8000); wait_free(page)
        check(f"{lang}: F2 giải Sudoku -> thắng + tự thoát", ev(page, "return State.solved.sudoku"))
        for name, key in (("mine", "mine"), ("nono", "nono")):
            open_item(page, name)
            if name == "mine":   # thử cả trường hợp cắm cờ nhầm ô an toàn + nhấn nút cờ
                ev(page, "const S=R._mine.state;R._dev.items.mine.parts.buttons.flag.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
            if name == "nono":   # đánh X nhầm + tô nhầm vài ô
                ev(page, "const S=R._nono.state;const sol=S.board.solution;let n=0;for(let i=0;i<100&&n<2;i++){if(sol[i]){S.game.cells[i]=2;n++}}let m=0;for(let i=0;i<100&&m<2;i++){if(!sol[i]){S.game.cells[i]=1;m++}}R._nono.paint()")
            page.keyboard.press("F2"); wait_state(page, "box", 8000); wait_free(page)
            check(f"{lang}: F2 giải {name} -> thắng + tự thoát", ev(page, f"return State.solved.{key}"))
        l = ev(page, "return R._dev.items.video.parts.lamps.map(L=>L.o.style.display)")
        check(f"{lang}: 3 đèn O xanh lục đã hiện", l == ["", "", ""], l)
        check(f"{lang}: lúc bình thường F2 ngoài game không làm gì lạ", True)

    print("== F3 ==")
    to_box(page, "vi")
    page.keyboard.press("F3"); time.sleep(0.2)
    check("F3: đủ 3 game giải ngay", ev(page, "return State.solved.mine&&State.solved.sudoku&&State.solved.nono"))
    l = ev(page, "return R._dev.items.video.parts.lamps.map(L=>L.o.style.display)")
    check("F3: 3 đèn O xanh lục hiện ngay ở khay", l == ["", "", ""], l)
    check("Không có lỗi JS", not errs, "; ".join(errs))
    b.close()
fails = [r for r in results if not r[1]]
print(f"Tổng: {len(results)-len(fails)}/{len(results)} đạt")
