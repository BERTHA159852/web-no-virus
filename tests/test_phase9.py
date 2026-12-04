# Giai đoạn 9/10: kết thúc tuyến EN (phụ đề -> video tạm -> máy rè -> camera lùi ra -> True ending)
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

def to_video(page):
    page.goto(URL); page.wait_for_selector("#btn-start")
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
    click_el(page, ".item-video .hit"); wait_state(page, "item"); wait_free(page)
def press_play(page):
    bb = ev(page, "const r=R._dev.items.video.parts.play.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}")
    page.mouse.click(bb["x"]+bb["w"]/2, bb["y"]+bb["h"]/2)
def grid_text(page): return ev(page, "return R._dev.items.video.parts.grid.textContent")
def vb(page): return page.evaluate("Camera.vb")
def sub(page): return page.inner_text("#subtitle")

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))

    print("== EN: luồng đầy đủ (có link) ==")
    to_video(page)
    page.evaluate("Config.MORE_INFO_URL = 'https://example.com/more'")

    # Chưa giải đủ: PHÁT không có tác dụng
    ev(page, "State.solved.mine = true; R._syncLamps();")
    press_play(page); time.sleep(0.4)
    check("Mới giải 1/3: bấm PHÁT không hiện phụ đề, không khóa", sub(page) == "" and page.evaluate("document.getElementById('blocker').hidden"))

    ev(page, "State.solved.mine = State.solved.sudoku = State.solved.nono = true; R._syncLamps();")
    press_play(page); t0 = time.time(); time.sleep(0.5)
    check("Đủ 3 game: hiện phụ đề 'It seems like I've finished it.'", sub(page) == "It seems like I've finished it.", sub(page))
    check("Đang phụ đề: khóa tương tác", not page.evaluate("document.getElementById('blocker').hidden"))
    check("Đang phụ đề: chưa phát video (màn hình trống)", grid_text(page) == "")
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("Esc không thoát được máy video", ev(page, "return R._state") == "item")

    # Video tạm bắt đầu SAU khi phụ đề nhạt hẳn
    dur = page.evaluate("UI.subtitleDuration(I18N.en.sub.finished)") / 1000
    page.wait_for_function("R=Scenes._registry.room; R._dev.items.video.parts.grid.textContent.includes('<Placeholder>')", timeout=8000)
    dt = time.time() - t0
    check("Video tạm hiện sau khi phụ đề nhạt hẳn", abs(dt - dur) < 0.5, f"{dt:.2f}s vs {dur:.2f}s")
    txt = grid_text(page)
    check("Video tạm giống bên VI (<Placeholder> + mã truy cập)", "<Placeholder>" in txt and "The access code to the English is xxLyraxx" in txt, txt)
    page.screenshot(path="/tmp/p9_video.png")

    # Sau ~4s: máy rè
    t1 = time.time()
    page.wait_for_selector(".item-video .video-glitch, .video-glitch", state="attached", timeout=6000)
    dt = time.time() - t1
    check("Máy bắt đầu rè sau ~4s phát", 3.5 <= dt <= 4.6, f"{dt:.2f}s")
    time.sleep(0.9)
    check("Đang rè: có vệt rè trên màn hình", page.evaluate("document.querySelectorAll('.video-glitch rect').length") >= 2)
    page.screenshot(path="/tmp/p9_glitch.png")

    # Rè xong: màn hình tối, máy hỏng
    page.wait_for_function("Scenes._registry.room._video.state.broken", timeout=4000)
    check("Rè xong: chữ biến mất, màn hình tối", grid_text(page) == "" and page.evaluate("document.querySelectorAll('.video-glitch rect').length") == 1)
    page.screenshot(path="/tmp/p9_dead.png")

    # Camera trở lại góc bao quát phòng + phụ đề rời phòng
    wait_state(page, "leaving", timeout=4000)
    time.sleep(0.5)
    v = vb(page); R = page.evaluate("Art.ROOM_VIEW")
    check("Camera về góc bao quát phòng (ROOM_VIEW)", abs(v["x"]-R["x"]) < 5 and abs(v["w"]-R["w"]) < 5, f"{v}")
    check("Hiện phụ đề 'What a useless room. Let's get rid of it.'", sub(page) == "What a useless room. Let's get rid of it.", sub(page))
    check("Nút Back ẩn khi rời phòng", page.evaluate("document.getElementById('back-btn').hidden"))
    page.screenshot(path="/tmp/p9_room.png")
    time.sleep(1.2)
    v2 = vb(page)
    check("Camera đang lùi ra (viewBox rộng dần)", v2["w"] > v["w"] + 20, f"{v['w']:.0f} -> {v2['w']:.0f}")
    page.screenshot(path="/tmp/p9_zoomout.png")

    # Tới cánh cửa
    page.wait_for_function("Math.abs(Camera.vb.w - Art.WALL_VIEW.w) < 1", timeout=5000)
    time.sleep(0.7)
    check("Camera lùi tới góc nhìn cánh cửa (WALL_VIEW)", True)
    wall_op = ev(page, "return getComputedStyle(R._refs.wall).opacity")
    clip = ev(page, "return R._refs.room.getAttribute('clip-path')")
    check("Bức tường hiện lại, căn phòng nằm gọn sau ô cửa", float(wall_op) > 0.95 and clip == "url(#doorClip)", f"opacity={wall_op} clip={clip}")
    page.screenshot(path="/tmp/p9_wall.png")

    # True ending
    page.wait_for_function("Scenes.current === Scenes._registry.endingEN", timeout=4000)
    page.wait_for_selector(".end-en")
    time.sleep(0.4)
    first = page.evaluate("[...document.querySelectorAll('.ee-part')].map(e=>e.classList.contains('show'))")
    check("True ending: lúc đầu chưa hiện hết (hiện dần)", not all(first), str(first))
    page.wait_for_selector(".ee-more.show", timeout=8000)
    time.sleep(1.4)
    page.screenshot(path="/tmp/p9_ending.png")
    t = page.inner_text(".end-en")
    check("True ending: có tiêu đề 'True ending'", "True ending" in t, t.replace("\n", " | "))
    check("True ending: có đoạn 'How was this space created?...' đầy đủ", page.evaluate("I18N.en.ending.quote") in t and "forgotten by the very person who created it" in t)
    check("True ending: có 'More information:' + link bấm được", "More information:" in t and page.evaluate("document.querySelector('.ee-link').tagName") == "A" and page.get_attribute(".ee-link", "href") == "https://example.com/more")
    check("Link mở tab mới, an toàn (rel noopener)", page.get_attribute(".ee-link", "target") == "_blank" and "noopener" in page.get_attribute(".ee-link", "rel"))
    check("True ending: nền trắng, không có nút nào", page.locator("button:visible").count() == 0 and page.evaluate("getComputedStyle(document.querySelector('.end-en')).backgroundColor") == "rgb(255, 255, 255)")
    check("True ending: hết mọi khóa tương tác (link bấm được)", page.evaluate("State._locks") == 0 and page.evaluate("document.getElementById('blocker').hidden"))
    check("Tiêu đề tab vẫn là Untitled", page.title() == "Untitled", page.title())
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("Esc không làm gì ở True ending", page.evaluate("!!document.querySelector('.end-en')"))

    print("== EN: chưa có link (tạm hiện '(link)') ==")
    to_video(page)
    page.evaluate("Object.assign(Config, {EN_VIDEO_PLAY_MS: 300, EN_VIDEO_GLITCH_MS: 300, EN_VIDEO_DEAD_MS: 100, EN_LEAVE_DELAY_MS: 100, EN_LEAVE_MS: 400, EN_LEAVE_HOLD_MS: 100, END_EN_STEP_MS: 300})")
    ev(page, "State.solved.mine = State.solved.sudoku = State.solved.nono = true; R._syncLamps();")
    press_play(page)
    page.wait_for_selector(".ee-more.show", timeout=15000)
    t = page.inner_text(".end-en")
    check("Chưa có MORE_INFO_URL: hiện '(link)' không bấm được", "More information: (link)" in t and page.locator("a.ee-link").count() == 0, t.replace("\n", " | "))

    print("== VI: không bị ảnh hưởng ==")
    check("Cảnh endingEN đã đăng ký, endingVI vẫn còn", page.evaluate("!!Scenes._registry.endingEN && !!Scenes._registry.endingVI"))

    check("Không có lỗi JS", not errs, "; ".join(errs))
    b.close()

fails = [r for r in results if not r[1]]
print(f"Tổng: {len(results)-len(fails)}/{len(results)} đạt")
