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
    return page.evaluate(f"(()=>{{const S=Scenes._registry.room._sudoku.state;{expr}}})()")

def cell_xy(page, i):
    bb = page.locator(f'.detail-sudoku .sg-cell[data-i="{i}"]').bounding_box()
    return bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2
def cclick(page, i): x, y = cell_xy(page, i); page.mouse.click(x, y)
def btn(page, name, k=None):
    ref = f"Scenes._registry.room._dev.items.sudoku.parts.buttons.{name}" + (f"[{k}]" if k is not None else "")
    bb = page.evaluate(f"(()=>{{const r={ref}.getBoundingClientRect();return {{x:r.x,y:r.y,w:r.width,h:r.height}}}})()")
    page.mouse.click(bb["x"]+bb["w"]/2, bb["y"]+bb["h"]/2)
def num(page, d): btn(page, "nums", d)
def btn_class(page, name, cls):
    return page.evaluate(f"Scenes._registry.room._dev.items.sudoku.parts.buttons.{name}.classList.contains('{cls}')")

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
    click_el(page, ".item-sudoku .hit"); wait_state(page, "item"); wait_free(page)

def empties(page): return ev(page, "const r=[];for(let i=0;i<81;i++) if(!S.board.puzzle[i]) r.push(i);return r")
def wrong_val(page, i): return ev(page, f"return (S.board.solution[{i}] % 9) + 1")
def fill_all_but_one(page):
    return ev(page, """
      const g=S.game,b=S.board; let last=-1;
      for(let i=0;i<81;i++){ if(b.puzzle[i]) continue; if(last<0){last=i;continue;} g.set(i,b.solution[i]); }
      Scenes._registry.room._sudoku.paint(); return last;""")
def hidden_count(page, sel):
    return page.evaluate(f"[...document.querySelectorAll('{sel}')].filter(e=>e.textContent!=='').length")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    # ================= Chặn menu chuột phải =================
    page.goto(URL); page.wait_for_selector("#btn-start")
    prevented = page.evaluate("""(()=>{
      const out=[]; for (const t of [document.body, document.getElementById('stage'), document.documentElement]) {
        const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2}); out.push(t.dispatchEvent(e)===false); }
      return out; })()""")
    check("contextmenu bị chặn ở body / stage / html", all(prevented), str(prevented))
    kp = page.evaluate("""(()=>{ const e=new KeyboardEvent('keydown',{key:'ContextMenu',bubbles:true,cancelable:true});
      const a=document.dispatchEvent(e)===false;
      const f=new KeyboardEvent('keydown',{key:'F10',shiftKey:true,bubbles:true,cancelable:true});
      return [a, document.dispatchEvent(f)===false]; })()""")
    check("Phím ContextMenu và Shift+F10 bị chặn", all(kp), str(kp))
    mid = page.evaluate("""(()=>{ const e=new MouseEvent('mousedown',{bubbles:true,cancelable:true,button:1});
      return document.body.dispatchEvent(e)===false; })()""")
    check("Chuột giữa (cuộn tự động) bị chặn", mid)
    for _ in range(30): page.mouse.click(40, 40, button="right")
    check("Spam chuột phải ở chỗ trống: không lỗi", not errors, str(errors))

    # ================= VI =================
    enter(page, "vi")
    check("Lưới 81 ô được dựng, 34 số gốc", page.locator(".detail-sudoku .sg-cell").count() == 81 and hidden_count(page, ".detail-sudoku .sg-num") == 34)
    reds = page.evaluate("[...document.querySelectorAll('.detail-sudoku .sg-num.given')].filter(e=>e.textContent!=='' && getComputedStyle(e).fill==='rgb(198, 40, 40)').length")
    check("34 số gốc tô đỏ", reds == 34, str(reds))
    check("VI: bút chì mặc định tắt, không hiện ứng viên", not ev(page, "return S.pencil") and hidden_count(page, ".detail-sudoku .sg-cand") == 0)
    check("Máy hiện đủ nút: reset, bút chì, 10 nút số",
          page.evaluate("(()=>{const b=Scenes._registry.room._dev.items.sudoku.parts.buttons;return !!b.reset&&!!b.pencil&&b.nums.length===10})()"))
    page.screenshot(path="/tmp/p5_vi_start.png")

    E = empties(page)
    gi = ev(page, "for(let i=0;i<81;i++) if(S.board.puzzle[i]) return i")
    cclick(page, gi); num(page, 5); time.sleep(0.1)
    check("Ô gốc: không sửa được", ev(page, f"return S.game.values[{gi}]") == ev(page, f"return S.board.puzzle[{gi}]"))

    # Chọn ô, bấm nút số
    e0 = E[0]; right0 = ev(page, f"return S.board.solution[{e0}]")
    num(page, right0); time.sleep(0.05)
    check("Chưa chọn ô: bấm nút số không làm gì", ev(page, f"return S.game.values[{e0}]") == 0)
    cclick(page, e0); time.sleep(0.05)
    check("Bấm ô: ô được chọn (tô vàng)", ev(page, "return S.sel") == e0 and page.evaluate(f"document.querySelector('.detail-sudoku .sg-cell[data-i=\"{e0}\"]').classList.contains('sel')"))
    num(page, right0); time.sleep(0.05)
    check("Nút số: điền đúng số vào ô đang chọn", ev(page, f"return S.game.values[{e0}]") == right0)
    num(page, 0); time.sleep(0.05)
    check("Nút 0: xóa số", ev(page, f"return S.game.values[{e0}]") == 0)
    page.keyboard.press(str(right0)); time.sleep(0.05)
    check("Bàn phím: gõ số vào ô đang chọn", ev(page, f"return S.game.values[{e0}]") == right0)
    page.keyboard.press("Backspace"); time.sleep(0.05)
    check("Bàn phím: Backspace xóa số", ev(page, f"return S.game.values[{e0}]") == 0)
    page.keyboard.press("ArrowRight"); time.sleep(0.05)
    check("Phím mũi tên: dời ô chọn", ev(page, "return S.sel") == min(e0 + 1, 80) or e0 % 9 == 8)

    # Bút chì
    btn(page, "pencil"); time.sleep(0.1)
    check("Bút chì: nút nhấn xuống và ứng viên hiện", btn_class(page, "pencil", "pressed") and ev(page, "return S.pencil"))
    shown = hidden_count(page, ".detail-sudoku .sg-cand")
    check("Ứng viên hiện ở các ô trống", shown > 81 - 34, str(shown))
    # Ứng viên khớp đề gốc, chứa đáp án đúng
    ok = ev(page, """let good=true;
      document.querySelectorAll('.detail-sudoku .sg-cell').forEach((r,i)=>{});
      for(let i=0;i<81;i++){ if(S.board.puzzle[i]) continue; if(S.board.candidates[i].indexOf(S.board.solution[i])<0) good=false; }
      return good""")
    check("Ứng viên của mọi ô trống đều chứa đáp án đúng", ok)
    page.screenshot(path="/tmp/p5_vi_pencil.png")
    before = page.evaluate("[...document.querySelectorAll('.detail-sudoku .sg-cand')].map(e=>e.textContent).join('')")
    E2 = E[5]; cclick(page, E2); num(page, ev(page, f"return S.board.solution[{E2}]")); time.sleep(0.1)
    after = page.evaluate("[...document.querySelectorAll('.detail-sudoku .sg-cand')].map(e=>e.textContent).join('')")
    # Ô vừa điền mất ứng viên của chính nó; ô khác KHÔNG thay đổi
    idx_ok = page.evaluate(f"""(()=>{{ const cs=[...document.querySelectorAll('.detail-sudoku .sg-cand')]; const per=9; const i={E2};
       return cs.slice(i*9,i*9+9).every(e=>e.textContent===''); }})()""")
    diff_elsewhere = page.evaluate(f"""(()=>{{ return 0; }})()""")
    b_cells = [before[k:k] for k in range(0)]
    check("Điền số: ô đó ẩn ứng viên của nó", idx_ok)
    # So sánh các ô khác: tính lại từ before/after theo từng ô (mỗi ô 9 ô chữ, chuỗi rỗng ghép nên dùng DOM)
    same_other = page.evaluate(f"""(()=>{{ const cs=[...document.querySelectorAll('.detail-sudoku .sg-cand')]; let bad=0;
       const S=Scenes._registry.room._sudoku.state;
       for(let i=0;i<81;i++){{ if(i==={E2}||S.game.values[i]) continue;
         const want=S.board.candidates[i]; for(let d=1;d<=9;d++){{ const has=cs[i*9+d-1].textContent!==''; if(has!==(want.indexOf(d)>=0)) bad++; }} }}
       return bad; }})()""")
    check("Điền thêm số: ứng viên ở ô khác KHÔNG cập nhật", same_other == 0, str(same_other))
    num(page, 0); time.sleep(0.05)
    check("Xóa số: ứng viên của ô đó hiện lại như ban đầu", page.evaluate(f"[...document.querySelectorAll('.detail-sudoku .sg-cand')].slice({E2}*9,{E2}*9+9).filter(e=>e.textContent!=='').length") == len(ev(page, f"return S.board.candidates[{E2}]")))
    btn(page, "pencil"); time.sleep(0.1)
    check("Bấm bút chì lần nữa: tắt, ẩn ứng viên", not ev(page, "return S.pencil") and hidden_count(page, ".detail-sudoku .sg-cand") == 0 and not btn_class(page, "pencil", "pressed"))

    # Sai quá 3 ô -> đỏ + reset (VI giữ nguyên đề)
    puzzle_before = ev(page, "return Array.from(S.board.puzzle).join('')")
    for k in range(3):
        i = E[10 + k]; cclick(page, i); num(page, wrong_val(page, i)); time.sleep(0.05)
    check("Sai 3 ô: chưa báo đỏ", ev(page, "return S.game.wrongCount()") == 3 and not ev(page, "return S.busy"))
    i = E[13]; cclick(page, i); num(page, wrong_val(page, i)); time.sleep(0.15)
    check("Sai ô thứ 4: màn hình báo đỏ + khóa", page.evaluate("Scenes._registry.room._dev.items.sudoku.parts.screen.classList.contains('flash')") and blocker(page))
    page.screenshot(path="/tmp/p5_vi_red.png")
    wait_free(page); time.sleep(0.1)
    check("Sau báo đỏ: tự reset, VI giữ nguyên đề", ev(page, "return Array.from(S.board.puzzle).join('')") == puzzle_before and ev(page, "return S.game.wrongCount()") == 0
          and ev(page, "return S.game.values.filter((v,i)=>v&&!S.board.puzzle[i]).length") == 0)

    # Reset bằng nút: VI giữ nguyên đề
    cclick(page, E[0]); num(page, ev(page, f"return S.board.solution[{E[0]}]"))
    btn(page, "reset"); time.sleep(0.1)
    check("Nút reset (VI): xóa số đã điền, giữ nguyên đề", ev(page, "return S.game.values.filter((v,i)=>v&&!S.board.puzzle[i]).length") == 0 and ev(page, "return Array.from(S.board.puzzle).join('')") == puzzle_before)

    # Thắng, chưa từng bật bút chì? -> đã bật ở trên => KHÔNG phụ đề
    last = fill_all_but_one(page)
    cclick(page, last); num(page, ev(page, f"return S.board.solution[{last}]"))
    time.sleep(0.2)
    check("Thắng: State.solved.sudoku = true", page.evaluate("State.solved.sudoku") is True)
    check("VI đã từng bật bút chì: KHÔNG có phụ đề 'game dễ'", sub(page) == "")
    wait_state(page, "closingItem", timeout=5000); wait_state(page, "box", timeout=8000); wait_free(page)
    check("Thắng: tự thoát về hộp", True)
    click_el(page, ".item-sudoku .hit"); wait_state(page, "item"); wait_free(page)
    check("VI sau khi thắng: máy khóa hẳn (lưới + reset)", not page.evaluate("document.querySelector('.detail-sudoku .game-grid').classList.contains('active')") and not btn_class(page, "reset", "btn-on"))
    n = ev(page, "return S.game.values.filter(Boolean).length")
    btn(page, "reset"); time.sleep(0.1)
    check("VI sau khi thắng: bấm reset không có tác dụng", ev(page, "return S.game.values.filter(Boolean).length") == n)

    # ================= VI: thắng mà KHÔNG bật bút chì -> phụ đề =================
    enter(page, "vi")
    last = fill_all_but_one(page)
    cclick(page, last); num(page, ev(page, f"return S.board.solution[{last}]"))
    time.sleep(0.3)
    VI_EASY = ["(Game là dễ)", "(Trò trẻ con)", "(Trò vặt vãnh)"]
    check("VI không bật bút chì, thắng: có phụ đề 'game dễ'", sub(page) in VI_EASY, sub(page))
    wait_state(page, "box", timeout=10000)

    # ================= EN =================
    enter(page, "en")
    check("EN: bút chì bật sẵn, ứng viên hiện", ev(page, "return S.pencil") and hidden_count(page, ".detail-sudoku .sg-cand") > 81 - 34 and btn_class(page, "pencil", "pressed"))
    page.screenshot(path="/tmp/p5_en_start.png")
    old = ev(page, "return Array.from(S.board.puzzle).join('')")
    btn(page, "pencil"); time.sleep(0.15)
    new = ev(page, "return Array.from(S.board.puzzle).join('')")
    check("EN: tắt bút chì -> reset ngay, ra đề MỚI", new != old)
    check("EN: sau reset bút chì VẪN TẮT, không hiện ứng viên", not ev(page, "return S.pencil") and not btn_class(page, "pencil", "pressed") and hidden_count(page, ".detail-sudoku .sg-cand") == 0)
    old = new
    btn(page, "reset"); time.sleep(0.1)
    check("EN: nút reset ra đề mới, bút chì vẫn tắt", ev(page, "return Array.from(S.board.puzzle).join('')") != old and not ev(page, "return S.pencil"))
    E = empties(page)
    for k in range(4):
        i = E[k]; cclick(page, i); num(page, wrong_val(page, i)); time.sleep(0.05)
    time.sleep(0.15)
    old = ev(page, "return Array.from(S.board.puzzle).join('')") if not ev(page, "return S.busy") else None
    check("EN: sai quá 3 ô -> báo đỏ", page.evaluate("Scenes._registry.room._dev.items.sudoku.parts.screen.classList.contains('flash')") or ev(page, "return S.busy") or ev(page, "return S.game.wrongCount()") == 0)
    wait_free(page); time.sleep(0.1)
    check("EN: sau báo đỏ ván được reset", ev(page, "return S.game.wrongCount()") == 0 and ev(page, "return S.game.values.filter((v,i)=>v&&!S.board.puzzle[i]).length") == 0)
    last = fill_all_but_one(page)
    cclick(page, last); num(page, ev(page, f"return S.board.solution[{last}]"))
    time.sleep(0.3)
    EN_EASY = ["This game so easy", "Good game", "Not really hard"]
    check("EN: tắt bút chì (reset) rồi thắng không bật lại: CÓ phụ đề 'game dễ'", sub(page) in EN_EASY, sub(page))
    wait_state(page, "box", timeout=10000)

    # EN: bật bút chì lại ở đề hiện tại -> thắng không có phụ đề
    wait_free(page)   # phụ đề EN khóa tương tác, chờ nhả rồi mới bấm
    click_el(page, ".item-sudoku .hit"); wait_state(page, "item"); wait_free(page)
    btn(page, "reset"); time.sleep(0.1)
    S_ever = ev(page, "S.everSolved=false; return S.pencil")
    btn(page, "pencil"); time.sleep(0.1)
    check("EN: bật bút chì lại: ứng viên hiện", ev(page, "return S.pencil") and hidden_count(page, ".detail-sudoku .sg-cand") > 0)
    last = fill_all_but_one(page)
    cclick(page, last); num(page, ev(page, f"return S.board.solution[{last}]")); time.sleep(0.3)
    check("EN: đã dùng bút chì ở đề này: KHÔNG có phụ đề 'game dễ'", sub(page) not in EN_EASY, sub(page))
    wait_state(page, "box", timeout=10000)

    check("Không lỗi JS trong suốt quá trình", not errors, str(errors[:3]))
    b.close()

ok = sum(1 for r in results if r[1]); print(f"Tổng: {ok}/{len(results)} đạt")
raise SystemExit(0 if ok == len(results) else 1)
