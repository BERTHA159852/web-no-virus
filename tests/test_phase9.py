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

    print("== EN: luồng đầy đủ (link mặc định) ==")
    to_video(page)
    check("Config: link mặc định đúng", page.evaluate("Config.MORE_INFO_URL") == "https://bertha.gitbook.io/untitled" and page.evaluate("Config.MORE_INFO_LABEL") == "After the end?... | Untitled")

    ev(page, "State.solved.mine = true; R._syncLamps();")
    press_play(page); time.sleep(0.4)
    check("Mới giải 1/3: bấm PHÁT không hiện phụ đề, không khóa", sub(page) == "" and page.evaluate("document.getElementById('blocker').hidden"))

    ev(page, "State.solved.mine = State.solved.sudoku = State.solved.nono = true; R._syncLamps();")
    press_play(page); t0 = time.time(); time.sleep(0.5)
    check("Đủ 3 game: hiện phụ đề 'It seems like I've finished it.'", sub(page) == "It seems like I've finished it.", sub(page))
    check("Bấm PHÁT: khóa tương tác và video phát NGAY (không đợi phụ đề)", not page.evaluate("document.getElementById('blocker').hidden") and "<Placeholder>" in grid_text(page), grid_text(page))
    page.screenshot(path="/tmp/p9_video.png")
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("Esc không thoát được máy video", ev(page, "return R._state") == "item")
    txt = grid_text(page)
    check("Video tạm giống bên VI (<Placeholder> + mã truy cập)", "<Placeholder>" in txt and "The access code to the English is xxLyraxx" in txt, txt)
    check("Phụ đề 'finished' vẫn hiện trong lúc video đang phát", sub(page) == "It seems like I've finished it.", sub(page))

    page.wait_for_selector(".video-glitch", state="attached", timeout=6000)
    dt = time.time() - t0
    check("Máy bắt đầu rè ~4s sau khi bấm PHÁT (video không bị cắt ngắn)", 3.6 <= dt <= 4.7, f"{dt:.2f}s")
    time.sleep(0.9)
    check("Đang rè: có vệt rè trên màn hình", page.evaluate("document.querySelectorAll('.video-glitch rect').length") >= 2)
    page.screenshot(path="/tmp/p9_glitch.png")

    # Màn hình đen -> đứng yên 5s, giây thứ 3 hiện "That all?..." trong 2s
    page.wait_for_function("Scenes._registry.room._video.state.broken", timeout=4000)
    tb = time.time()
    check("Rè xong: màn hình đen, chữ biến mất", grid_text(page) == "" and page.evaluate("document.querySelectorAll('.video-glitch rect').length") == 1)
    time.sleep(2.5)
    check("Giây ~2,5 sau khi đen: chưa có phụ đề", sub(page) == "", sub(page))
    check("Vẫn đang ở cảnh máy video (item)", ev(page, "return R._state") == "item")
    page.wait_for_function("document.getElementById('subtitle').textContent === 'That all?...'", timeout=2000)
    dt = time.time() - tb
    check("Phụ đề 'That all?...' hiện ở giây ~3 sau khi đen", 2.8 <= dt <= 3.4, f"{dt:.2f}s")
    wait_state(page, "leaving", timeout=2000)
    dt2 = time.time() - tb
    check("Hết 'That all?...' (2s) thì chuyển cảnh ở giây ~5", 4.8 <= dt2 <= 5.5, f"{dt2:.2f}s")
    check("Bắt đầu chuyển cảnh: hiện phụ đề 'What a useless room. Let's get rid of it.'", sub(page) == "What a useless room. Let's get rid of it.", sub(page))

    # 1) cảnh chiếc hộp (5 món)
    time.sleep(0.6)
    v = vb(page); I = ev(page, "return R._dev.interiorView")
    check("Chuyển về cảnh chiếc hộp (nội thất 5 món)", abs(v["x"]-I["x"]) < 1 and abs(v["w"]-I["w"]) < 1, f"{v}")
    page.screenshot(path="/tmp/p9_box.png")
    check("Nút Back ẩn trong lúc chuyển cảnh", page.evaluate("document.getElementById('back-btn').hidden"))
    t_box = time.time()
    # 2) về căn phòng sau ~1s
    page.wait_for_function("Math.abs(Camera.vb.x - Art.ROOM_VIEW.x) < 1 && Math.abs(Camera.vb.w - Art.ROOM_VIEW.w) < 1", timeout=3000)
    dt = time.time() - t_box + 0.6 + 0.0
    check("Ở cảnh hộp ~1s rồi về căn phòng (ROOM_VIEW)", 0.9 <= dt + 0.0 <= 2.2, f"{dt:.2f}s")
    page.screenshot(path="/tmp/p9_room.png")
    # 3) xoay về cửa
    time.sleep(1.0)
    vm = vb(page)
    check("Đang xoay: camera trượt sang phải", vm["x"] > page.evaluate("Art.ROOM_VIEW.x") + 20, f"x={vm['x']:.0f}")
    page.screenshot(path="/tmp/p9_turn.png")
    page.wait_for_function("Math.abs(Camera.vb.x - Art.TURN_END_VIEW.x) < 1 && Math.abs(Camera.vb.w - Art.TURN_END_VIEW.w) < 1", timeout=5000)
    page.screenshot(path="/tmp/p9_turned.png")
    check("Xoay xong: nhìn thấy phòng phía đối diện có cánh cửa, không còn bàn", page.evaluate("document.querySelectorAll('.turn-art path').length") >= 8)
    lf = page.locator(".turn-art .door-leaf").bounding_box()
    check("Cánh cửa vẫn MỞ: cánh cửa là dải hẹp sát bản lề (bên phải), không che ô cửa", lf is not None and lf["width"] < lf["height"] * 0.25, str(lf))
    # 4) zoom thật sâu vào ô cửa: nét vẽ trôi ra khỏi màn hình, chỉ còn nền trắng
    def ink(path):
        from PIL import Image
        im = Image.open(path).convert("L")
        return sum(1 for px in im.getdata() if px < 200)
    time.sleep(0.9)
    page.screenshot(path="/tmp/p9_zoom_mid.png")
    check("Giữa lúc zoom: vẫn còn nét vẽ trên màn hình", ink("/tmp/p9_zoom_mid.png") > 50, str(ink("/tmp/p9_zoom_mid.png")))
    page.wait_for_function("Math.abs(Camera.vb.w - Art.DOOR_ZOOM_VIEW.w) < 0.05", timeout=6000)
    tz = time.time()
    time.sleep(0.3)
    page.screenshot(path="/tmp/p9_doorzoom.png")
    check("Zoom xong: màn hình CHỈ CÒN NỀN TRẮNG (không còn nét nào)", ink("/tmp/p9_doorzoom.png") == 0, str(ink("/tmp/p9_doorzoom.png")))
    check("Zoom xong: vẫn là cảnh phòng, chưa hiện True ending", page.evaluate("Scenes.current === Scenes._registry.room"))
    page.wait_for_function("Scenes.current === Scenes._registry.endingEN", timeout=4000)
    dt = time.time() - tz
    check("Đợi ~1s sau khi zoom rồi mới hiện True ending", 0.9 <= dt <= 1.8, f"{dt:.2f}s")

    # True ending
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
    check("True ending: link 'After the end?... | Untitled' trỏ tới gitbook", "More information: After the end?... | Untitled" in t and page.get_attribute(".ee-more", "data-href") == "https://bertha.gitbook.io/untitled", t.replace("\n", " | "))
    check("Dòng link là vùng bấm (role=link, trỏ gitbook)", page.get_attribute(".ee-more", "role") == "link" and page.get_attribute(".ee-more", "data-href") == "https://bertha.gitbook.io/untitled")
    bb = page.locator(".ee-more").bounding_box()
    sp = page.locator(".ee-link").bounding_box()
    check("Vùng bấm rộng hơn chữ link", bb["width"] > sp["width"] + 100 and bb["height"] > sp["height"] + 10, f"{bb['width']:.0f}x{bb['height']:.0f} vs {sp['width']:.0f}x{sp['height']:.0f}")
    page.evaluate("window.__opened=[]; window.open=(u,t,f)=>{window.__opened.push([u,t,f]);return null;}; true")
    page.mouse.click(bb["x"] + 8, bb["y"] + bb["height"]/2)     # bấm vào mép TRÁI vùng, xa chữ link
    check("Bấm vào khu vực chứa link (không cần trúng chữ) -> mở trang gitbook trong tab mới", page.evaluate("window.__opened.length") == 1 and page.evaluate("window.__opened[0][0]") == "https://bertha.gitbook.io/untitled" and page.evaluate("window.__opened[0][1]") == "_blank" and "noopener" in page.evaluate("window.__opened[0][2]"), str(page.evaluate("window.__opened")))
    page.mouse.click(bb["x"] + bb["width"] - 8, bb["y"] + 4)    # góc phải trên của vùng
    check("Bấm góc khác của vùng cũng mở", page.evaluate("window.__opened.length") == 2)
    page.mouse.click(bb["x"] + bb["width"]/2, bb["y"] - 80)     # ngoài vùng
    check("Bấm ngoài vùng không mở gì", page.evaluate("window.__opened.length") == 2)
    check("True ending: nền trắng, không có nút nào", page.locator("button:visible").count() == 0 and page.evaluate("getComputedStyle(document.querySelector('.end-en')).backgroundColor") == "rgb(255, 255, 255)")
    check("True ending: hết mọi khóa tương tác (link bấm được)", page.evaluate("State._locks") == 0 and page.evaluate("document.getElementById('blocker').hidden"))
    check("Tiêu đề tab vẫn là Untitled", page.title() == "Untitled", page.title())
    page.keyboard.press("Escape"); time.sleep(0.2)
    check("Esc không làm gì ở True ending", page.evaluate("!!document.querySelector('.end-en')"))

    print("== EN: URL rỗng (tạm hiện '(link)') ==")
    to_video(page)
    page.evaluate("Config.MORE_INFO_URL = ''")
    page.evaluate("Object.assign(Config, {EN_VIDEO_PLAY_MS: 300, EN_VIDEO_GLITCH_MS: 300, EN_BLACK_HOLD_MS: 600, EN_THAT_ALL_AT_MS: 100, EN_BOX_HOLD_MS: 100, EN_TURN_MS: 400, EN_DOOR_ZOOM_MS: 400, EN_LEAVE_HOLD_MS: 100, END_EN_STEP_MS: 300})")
    ev(page, "State.solved.mine = State.solved.sudoku = State.solved.nono = true; R._syncLamps();")
    press_play(page)
    page.wait_for_selector(".ee-more.show", timeout=15000)
    t = page.inner_text(".end-en")
    check("URL rỗng: hiện '(link)' không bấm được", "More information: (link)" in t and page.locator("a.ee-link").count() == 0, t.replace("\n", " | "))

    print("== Thư ==")
    to_video(page)  # tải lại trang VI->EN chỉ để có phòng; kiểm thư ở tuyến VI bên dưới
    L = page.evaluate("I18N.vi.letter")
    check("Thư: 3 đoạn đúng nội dung mới", len(L["paragraphs"]) == 3 and L["paragraphs"][0].startswith("Hôm nay nhân ngày 4/7/2026, ngày mẹ bước qua tuổi 48") and "mẹ đừng gian lận nhé." in L["paragraphs"][1] and "Con tin mẹ làm được" in L["paragraphs"][2], str(L["paragraphs"]))

    print("== VI: không bị ảnh hưởng ==")
    check("Cảnh endingEN đã đăng ký, endingVI vẫn còn", page.evaluate("!!Scenes._registry.endingEN && !!Scenes._registry.endingVI"))

    check("Không có lỗi JS", not errs, "; ".join(errs))
    b.close()

fails = [r for r in results if not r[1]]
print(f"Tổng: {len(results)-len(fails)}/{len(results)} đạt")
