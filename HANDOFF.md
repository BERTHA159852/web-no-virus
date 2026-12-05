# HANDOFF: Mini game sinh nhật ("cmsn")

Đọc file này đầu tiên khi bắt đầu đoạn chat mới. Nó mô tả chính xác những gì đã code,
các quy ước, các quyết định đã chốt và việc còn lại.

Spec gốc của người dùng: `docs/cmsn.docx` (tiếng Việt).

## 1. Trạng thái

- Giai đoạn 0 (chốt đặc tả), 1 (khung, màn bắt đầu, nhập mã, phụ đề) và 2 (cảnh vẽ nét, cửa, phòng, bàn) đã xong và được người dùng duyệt.
- Giai đoạn 3 (hộp, thư, chìa khóa, nội thất hộp 5 món) đã code xong, qua kiểm thử tự động.
- **Giai đoạn 4 (dò mìn) đã code xong và qua kiểm thử tự động; cả giai đoạn 3 và 4 CHƯA được người dùng duyệt bằng mắt.** Sau phản hồi: phụ đề có nền giấy + viền (đọc được trên cảnh tối); thắng dò mìn thì tự thoát về hộp sau 0,9s.
- Đã làm thêm theo yêu cầu: tô màu bàn/hộp/thư, phụ đề +1 giây, chân bàn sau chạm sàn thấp hơn chân tường.
- Kiểm thử tự động (Playwright + Chromium): `test_phase1.py` 39, `test_phase2.py` 32, `test_phase3.py` 63, `test_phase4.py` 43, `test_phase5.py` 43, `test_phase6.py` 33 (trình duyệt), `test_minesweeper_logic.js` 22, `test_sudoku_logic.js` 14, `test_nonogram_logic.js` 15 (Node, logic thuần), đều đạt.
- **Giai đoạn 5 (Sudoku) đã code xong và qua kiểm thử tự động (CHƯA được người dùng duyệt bằng mắt).** Kèm theo: chặn menu chuột phải của trình duyệt trên toàn trang.
- **Giai đoạn 3-5 đã được người dùng duyệt. Giai đoạn 6 (Nonogram) đã code xong và qua kiểm thử tự động (CHƯA được duyệt bằng mắt).**
- **Giai đoạn 7 (nút vô dụng đếm số + X đỏ -> O xanh) đã code xong và qua kiểm thử tự động `test_phase7.py` 40 (CHƯA được duyệt bằng mắt).** Câu hỏi 'quay về 0' đã được người dùng trả lời (xem mục 6, 'Nút vô dụng').
- **Giai đoạn 8 (phần 1) đã code xong và qua kiểm thử `test_phase8.py` 22 (CHƯA được duyệt bằng mắt):** đèn O đổi từ xanh nước sang XANH LỤC; máy video có nút PHÁT (chỉ chạy khi đủ 3 game) và màn hình 16:9 cho video điện thoại quay ngang; chữ giữ chỗ 7s -> màn nhiễu + code chạy nhanh (có dòng ẩn) -> trang 404 (chỉ tuyến VI). Mã EN tạm đổi thành `xxLyraxx`. Xem mục 6 'Video + kết thúc VI'.
- **CHEAT TẠM (`js/cheats.js`, kiểm thử bằng `tests/test_cheats.py`): CẦN XÓA khi xong** (xóa file + dòng `<script src="js/cheats.js">` trong index.html + test_cheats.py; không file nào khác tham chiếu). F2 = tự giải mini game đang mở (giả lập chuột, đi đúng luồng thắng), F3 = đánh dấu cả 3 game đã giải ngay để thử nút PHÁT.
- Sudoku (đã thêm, tính năng thật, KHÔNG phải cheat): phím mũi tên trái/phải nối vòng: ở cột cuối bấm phải sang cột đầu hàng dưới, ở cột đầu bấm trái sang cột cuối hàng trên; ô cuối <-> ô đầu nối với nhau. Lên/xuống không nối vòng.
- **Giai đoạn 9/10 (kết thúc tuyến EN + True ending) đã code xong và qua kiểm thử `test_phase9.py` 42 (CHƯA được duyệt bằng mắt).** Video EN hiện dùng TẠM chữ giữ chỗ giống bên VI. Luồng (đã chỉnh theo yêu cầu mới): bấm PHÁT (đủ 3 game) -> video tạm phát NGAY cùng lúc hiện phụ đề "It seems like I've finished it." -> máy RÈ sau 4s kể từ lúc bấm 1,6s -> màn hình ĐEN, đứng yên 5s (giây 3 hiện phụ đề "That all?..." trong 2s) -> phụ đề "What a useless room. Let's get rid of it." hiện ngay khi bắt đầu cắt về cảnh chiếc hộp, 1s -> cắt về căn phòng -> xoay về phía cánh cửa (trượt ngang sang phòng đối diện, trống, cửa VẪN MỞ) -> zoom thật sâu vào ô cửa tới khi chỉ còn nền trắng -> đợi 1s -> True ending. Xem mục 6 'Kết thúc EN'. Đây là bước code cuối cùng; còn lại là các chỗ người dùng tự điền (mục 8).
- **Việc tiếp theo:** người dùng sẽ hỏi cách chèn video, âm thanh, kéo dài phụ đề và liệt kê các chỗ tự chỉnh sửa (xem mục 8 'Danh sách chỗ người dùng tự điền'); sau đó giai đoạn 12 (kiểm thử tổng, xóa cheat, đưa lên GitHub Pages).
- Nút vô dụng ĐÃ CHỐT: VI kẹt ở 19 và dừng hẳn (không bấm thêm được); EN bắt đầu 48, đến 99 quay về 0, bấm không giới hạn. Code hiện hiển thị '00' (VI) và '48' (EN), chưa đếm (giai đoạn 7).
- Chưa làm: video (phát khi cả 3 đèn O), kết thúc VI, tuyến EN đầy đủ, âm thanh. Máy video mới chỉ có VỎ + 3 đèn đổi X -> O. Dò mìn, Sudoku và Nonogram đã chơi được.

## 2. Công nghệ và cách chạy

- HTML/CSS/JS thuần, KHÔNG framework, KHÔNG module ES (dùng thẻ `<script>` thường, biến toàn cục).
- Mở thẳng `index.html` bằng Chrome là chạy (không cần server). Đích triển khai: GitHub Pages.
- Không dùng localStorage hay lưu trạng thái: tải lại trang là reset hết (yêu cầu của người dùng).
- Người dùng là người mới học lập trình: code cần comment tiếng Việt rõ ràng, giải thích ngắn gọn.
- Mẹo kiểm thử: thêm `?device=mobile` hoặc `?device=pc` vào địa chỉ để ép chế độ thiết bị.

## 3. Cấu trúc file và thứ tự nạp (index.html)

```
index.html
css/  base.css  scenes.css
js/   config.js  state.js  i18n-vi.js  i18n-en.js  ui.js  draw.js  art.js  devices.js
      games/minesweeper.js  games/minesweeper-ui.js  games/sudoku.js  games/sudoku-ui.js  games/nonogram.js  games/nonogram-ui.js
      scenes/start.js  scenes/room.js  scenes/ending-vi.js  scenes/ending-en.js
      main.js
assets/ video/ audio/   (để trống, có .gitkeep)
docs/cmsn.docx          (spec gốc)
tests/ test_phase9.py  test_phase7.py  test_phase1.py  test_phase2.py  test_phase3.py  test_phase4.py  test_phase5.py  test_phase6.py  test_minesweeper_logic.js  test_sudoku_logic.js  test_nonogram_logic.js
```

Thứ tự nạp (quan trọng, file sau dùng thứ của file trước):
`config → state → i18n-vi → i18n-en → ui → draw → art → devices → games/minesweeper → games/minesweeper-ui → games/sudoku → games/sudoku-ui → games/nonogram → games/nonogram-ui → games/useless-ui → games/video-ui → scenes/start → scenes/room → scenes/ending-vi → scenes/ending-en → main`.
File mới phải được thêm vào `index.html` đúng vị trí.

## 4. Các đối tượng toàn cục (API)

- **Config** (`config.js`): `EN_ACCESS_CODE` (hiện là mã tạm `'xxLyraxx'`, CẦN ĐỔI khi có mã thật), `CODE_MAX_LENGTH: 8`, `MORE_INFO_URL: 'https://bertha.gitbook.io/untitled'` + `MORE_INFO_LABEL: 'After the end?... | Untitled'`, `FADE_MS: 300`, `SUBTITLE_MIN_MS: 1000`, `SUBTITLE_MAX_MS: 3000`, `SUBTITLE_MS_PER_CHAR: 45`, `SUBTITLE_EXTRA_MS: 1000`, `SUBTITLE_FADE_MS: 600`, và (giai đoạn 8) `VIDEO_PLACEHOLDER_MS: 7000`, `JUMPSCARE_MS: 2600`, `JUMPSCARE_LINE_AT_MS: 1000`, `JUMPSCARE_LINES_PER_SEC: 120`, và (kết thúc EN) `EN_VIDEO_PLAY_MS: 4000`, `EN_VIDEO_GLITCH_MS: 1600`, `EN_BLACK_HOLD_MS: 5000`, `EN_THAT_ALL_AT_MS: 3000`, `EN_THAT_ALL_MS: 2000`, `EN_BOX_HOLD_MS: 1000`, `EN_TURN_MS: 2400`, `EN_DOOR_ZOOM_MS: 2800`, `EN_LEAVE_HOLD_MS: 1000`, `END_EN_STEP_MS: 1800`, `MORE_INFO_LABEL`, `MORE_INFO_URL`. Có comment cà khịa dành cho người đọc mã nguồn.
- **State** (`state.js`): `lang` ('vi'|'en'), `enUnlocked`, `solved` ({mine, sudoku, nono}: đặt true khi giải xong; giai đoạn 7 dùng để đổi X đỏ thành O xanh), `lock()`, `unlock()`, `isLocked()`. Khóa tương tác là bộ đếm; còn khóa nào thì lớp `#blocker` (trong suốt) chặn mọi click.
- **I18N** (`i18n-vi.js`, `i18n-en.js`): `I18N.vi` có `mobileBlock`, `letter` (title, paragraphs[], sign; NỘI DUNG TẠM), `sub.boxLocked`, `sub.easy` (3 câu 'game dễ'), `sub.uselessJam`. `I18N.en` có `gate`, `sub.intro`, `sub.boxLocked`, `sub.easy`, `sub.letterLang`, `sub.keyFound`, `sub.item.{video,mine,sudoku,nono,button}`, `sub.uselessWhy`, `sub.finished` ("It seems like I've finished it."), `sub.leave` ("What a useless room. Let's get rid of it."), `sub.thatAll` ("That all?..."), `ending.{title,quote,more,linkEmpty}`. Phụ đề VI luôn nằm trong ngoặc đơn.
- **UI** (`ui.js`): `isMobileDevice()`, `subtitle(text, {lock})`, `setBack(fn|null)`, `init()`. Phụ đề: hiện `SUBTITLE_EXTRA_MS + clamp(700 + ký_tự*45, min, max)` ms rồi nhạt dần; mặc định khóa tương tác ở tuyến EN, không khóa ở VI. `_triggerBack` bị bỏ qua khi đang khóa. `UI.subtitle(text, {totalMs})` ép tổng thời gian hiện (gồm nhạt dần). `UI.subtitleDuration(text)` = tổng thời gian từ lúc phụ đề hiện đến lúc nhạt hẳn (cho code cần đợi phụ đề xong). Esc gọi cùng handler với nút Back.
- **Scenes** (`ui.js`): `register(name, {enter(stage, ctx), exit()})`, `go(name, ctx)` (mờ dần, khóa trong lúc chuyển, bỏ qua lệnh thứ hai khi đang bận).
- **Draw** (`draw.js`): `el`, `path`, `rng(seed)`, `wobble(points, amp, rand)`, `circle`, `drawIn(paths)`, `finishDraw(paths)`, `tween(ms, fn, ease)`, `wait`, `cancelAll()`.
- **Camera** (`draw.js`): `init(svg, vb)`, `set(vb)`, `to(target, ms, onUpdate)`. Camera chính là `viewBox` của SVG.
- **Art** (`art.js`): `build(svg)` dựng tường/cửa/phòng/bàn, trả về `{svg, wall, wallPaths, doorHit, leaf, room, tableHit, boxHit, boxG, keyHit, keyG, letterHit, letterG}`. Góc nhìn: `WALL_VIEW`, `ROOM_VIEW`, `TABLE_VIEW`, `BOX_VIEW` (zoom sát hộp).
- **Devices** (`devices.js`): `build(svg)` dựng cảnh nội thất hộp + 5 cảnh chi tiết ở vùng tọa độ xa phòng (nội thất bắt đầu x=3200; chi tiết x=4900+i*1700, `Devices.ORDER` = video, mine, sudoku, nono, button). Trả về `{interior, interiorView, items:{tên:{hit, view, parts, box}}}`. `parts` là chỗ gắn logic cho giai đoạn sau: video `{lamps:[{cx,cy,lamp,x1,x2,o}]}` (3 dấu X đỏ; `o` là dấu O xanh ẩn sẵn), console `{screen, buttons}` (mine: reset/flag/open; nono: reset/black/cross; sudoku: reset + nums[0..9]), button `{digits, button}` (số hiển thị; VI '00', EN '48'). `box` là khung của máy trong cảnh chi tiết (tọa độ thế giới) để đặt lớp HTML của game lên nếu cần. Chữ tạm trên màn hình (SUDOKU, NONOGRAM) sẽ được thay bằng game. `Devices.build()` còn trả về `setLamp(i, solved)` (i: 0 mine, 1 sudoku, 2 nono; đổi X<->O ở cả bản khay lẫn bản chi tiết) và `setDigits(str)` (đổi bảng số nút vô dụng ở cả hai bản).
- **Nút vô dụng** (giai đoạn 7): `UselessUI.create(parts, setDigits)` (`games/useless-ui.js`) trả về `{state, paint, canEnter(), onExit(), dispose}`. `state`: `n`, `jammed` (VI), `wrapped` (EN đã vượt 99), `locked` (EN khóa vĩnh viễn). room.js tạo ở `enter()`; `_setItemHits` và `_openItem` kiểm `canEnter()`; `_closeItem` gọi `_syncLamps()` (đổi đèn theo `State.solved`) và `onExit()` (nếu true thì hiện `I18N.en.sub.uselessWhy`). Config: `USELESS_VI_START/VI_JAM/EN_START/EN_WRAP`.
  Máy game (giai đoạn 4 thiết kế lại): thân 520x400 (cảnh chi tiết phóng 2,1 lần), màn hình VUÔNG 340x340 ở (30,30), cột nút bên phải (tâm x=450). `parts.grid` là nhóm `<g class="game-grid">` TRỐNG nằm trên màn hình (chỉ máy mine có, và chỉ ở cảnh chi tiết); Sudoku/Nonogram làm tương tự: vẽ game bằng SVG vào nhóm này (tọa độ máy, màn hình từ (30,30) đến (370,370)). `drawConsole(g, kind, detail)` nhận cờ `detail`.
- **Game dò mìn**: `Minesweeper` (`games/minesweeper.js`, logic thuần, chạy được cả bằng Node): `generate()` -> `{mines, counts, start, attempts}`, `isSolvable()`, `Game` (`reveal`, `toggleFlag`, `chord`, `won`; `flagsPlaced` đếm tổng lần cắm cờ). `MineUI.create(parts)` (`games/minesweeper-ui.js`) dựng lưới SVG và gắn chuột/nút; trả về `{state, paint, ensure, dispose}`; room.js tạo nó khi vào phòng, gọi `ensure()` (tạo bảng lần đầu) khi mở máy mine, gọi `dispose()` ở `exit()`. Mẫu để làm Sudoku/Nonogram theo.

- **Game Sudoku**: `Sudoku` (`games/sudoku.js`, logic thuần, chạy được bằng Node): `generate()` -> `{puzzle, solution, candidates, givens, attempts}` (Int8Array 81 ô, 0 = trống), `solveBySingles(p)`, `candidates(p)`, `Game` (`set(i,d)` với d=0 là xóa, `isGiven`, `wrongCount`, `won`). `SudokuUI.create(parts, onWin, isActive)` (`games/sudoku-ui.js`) trả về `{state, paint, ensure, dispose}`; room.js tạo khi vào phòng, gọi `ensure()` khi mở máy sudoku, `dispose()` ở `exit()`. `isActive` cho biết đang đứng trong cảnh máy Sudoku để nhận phím.
- **Game Nonogram**: `Nonogram` (`games/nonogram.js`, logic thuần, chạy được bằng Node): `generate()` -> `{solution, rowClues, colClues, rounds, attempts}` (solution: Uint8Array 100, 1 = đen), `cluesOf`, `solveByLines(rc, cc)`, `Game` (`cells` 0 trống/1 đen/2 X, `set(i,v)`, `xPlaced`, `wrongCount`, `won`). `NonoUI.create(parts, onWin)` (`games/nonogram-ui.js`) trả về `{state, paint, ensure, dispose}`, cùng mẫu với MineUI/SudokuUI. Từ giờ `drawConsole` tạo nhóm `game-grid` cho CẢ 3 máy ở cảnh chi tiết và không vẽ chữ tạm.
- **UI.blockBrowserMenus()** (`ui.js`, gọi đầu tiên trong `main.js`): chặn `contextmenu` (capture, ở document + window), phím ContextMenu / Shift+F10, chuột giữa, `auxclick`, `dragstart`, `selectstart` (trừ ô nhập mã); CSS `user-select: none` cho body. Dò mìn vẫn cắm cờ bằng chuột phải vì đọc `mousedown`. Hạn chế đã biết: Firefox cho phép Shift+chuột phải bỏ qua chặn của trang (không chặn được).

## 5. Quy ước kỹ thuật quan trọng

**Màn bắt đầu** (`scenes/start.js`): nút START và LANGUAGE (VI/EN). Chọn EN mà chưa mở khóa thì hiện ô nhập mã (chỉ nhận a-z, A-Z, 0-9, tối đa 8, phân biệt hoa/thường). Sai thì báo "Wrong code." và ở lại VI. Back/Esc đóng ô nhập mã. Mở khóa EN chỉ trong phiên hiện tại. Ô nhập mã luôn bằng tiếng Anh. START gọi `Scenes.go('room')`.

**Chặn điện thoại** (`main.js`): điện thoại/máy tính bảng chỉ thấy màn tiếng Việt "Vui lòng truy cập bằng máy tính".

**Hình vẽ SVG** (`art.js`, `scenes.css`):
- Thế giới 1600x900, hiển thị trong khung 16:9 ở giữa màn hình (`.world`).
- Hai lớp hình: lớp TƯỜNG + CỬA ở cỡ lớn; lớp PHÒNG + BÀN thu nhỏ 1/3, đặt vừa ô cửa (gốc `(533.33, 420)`). Hàm `Art.R(x, y)` đổi tọa độ phòng (1600x900) sang tọa độ thế giới. Khi cửa mở, camera zoom vào ô cửa đến khi căn phòng vừa khít màn hình.
- Nét: khi đang vẽ dùng đơn vị thế giới (để ra 2px), vẽ xong chuyển sang class `.ns` (`vector-effect: non-scaling-stroke`, 2px) nên độ dày không đổi khi zoom.
- Vùng nhấn: path có class `hit` đặt ĐẦU nhóm; chỉ nhận click khi có thêm class `on`. Rê chuột làm các path `hl` cùng nhóm đậm lên 3px (`.hit.on:hover ~ .hl`). Mỗi lúc chỉ bật đúng vùng cần thiết.
- **Tô màu**: vật thể có màu, khung cảnh (tường, phòng, cửa) KHÔNG màu. Bảng màu là biến CSS ở đầu `scenes.css`; mỗi hình mang class `c-...`. Vật thể thêm về sau phải theo cùng quy ước. Lưu ý: `--paper` của `base.css` là nền trắng trang, màu thư dùng `--letter`.
- Hình học bàn (tọa độ phòng): mặt bàn y 520 đến 585; chân trước chạm y=770; chân sau chạm y=705 (phải thấp hơn chân tường y=680).

**Luồng `scenes/room.js`** (máy trạng thái, mỗi bước chỉ chạy từ đúng trạng thái và khóa tương tác trong lúc chuyển):
`drawing → wall → opening → room → zoomingTable → table → zoomingRoom → room`
- `drawing`: các nét tường + cửa được vẽ song song (~2–3 giây). Tuyến EN hiện phụ đề `I18N.en.sub.intro`.
- `wall`: chỉ cửa nhận click. `opening`: cửa co về bản lề, rồi camera zoom vào phòng (1,6 giây), tường mờ dần.
- `room`: chỉ bàn nhận click. `table`: camera zoom sát bàn, hiện nút Back; Back/Esc lùi ra phòng.
- Ở bước tường và phòng KHÔNG có nút Back (muốn thoát thì tải lại trang).
- Trên bàn (giai đoạn 3), thêm các trạng thái: `reading` (đang đọc thư), `openingBox` / `box` / `closingBox` (cảnh nội thất hộp), `item` / `closingItem` (cảnh chi tiết một món; tên món ở `_item`). Cờ: `_letterRead`, `_keyShown`, `_keyTaken` (= hộp đã mở khóa), `_seen` (món đã bấm lần đầu, cho phụ đề EN).
- Chuyển cảnh trong hộp dùng `_cut(view)`: mờ SVG 150ms -> `Camera.set(view)` -> hiện lại (không zoom). Mở hộp: zoom `BOX_VIEW` 0,5s rồi `_cut` sang nội thất; Back làm ngược lại.
- Bức thư là lớp HTML `#letter.letter-overlay` (z-index 5, dưới Back/blocker/phụ đề), nội dung từ `I18N.vi.letter`. Đóng thư (Back/Esc): thư biến mất, chìa hiện; bấm chìa: chìa mờ dần và biến mất, hộp mở khóa vĩnh viễn trong phiên.
- Tuyến EN ở bàn: bấm thư khóa mọi thao tác 0,5s rồi hiện "WTF is this language" (phụ đề EN tự khóa tiếp; lúc này vẫn chưa thoát thư được); đóng thư hiện "Oh, the key to the box is here"; hộp khóa hiện "This box is locked"; lần đầu bấm mỗi món hiện phụ đề riêng (lần 2 không hiện).
- Vùng nhấn: `_setTableHits(on)` (hộp, thư, chìa), `_setItemHits(on)` (5 món). Quy tắc hover mới trong CSS: `.hit.on:hover ~ g .hl` để hình lồng trong `<g transform>` cũng đậm viền.

## 6. Quyết định đã chốt (người dùng đã nói)

- Chơi hết chỉ bằng chuột; bàn phím chỉ hỗ trợ (trừ nhập mã).
- Mã EN: tối đa 8 ký tự gồm chữ thường, hoa, số; phân biệt hoa/thường; để công khai trong mã nguồn kèm comment cà khịa và link đích thông tin thêm (link bổ sung sau).
- Màn chặn điện thoại bằng tiếng Việt (thiết kế cho mẹ của người dùng).
- Phụ đề EN khóa mọi tương tác kể cả Back; phụ đề VI không khóa; mọi phụ đề kéo dài thêm 1 giây.
- Nút vô dụng: thoát trước khi vượt 99 thì giữ nguyên số và vẫn bấm tiếp được.
- Sudoku: số 0 là nút xóa. Dò mìn 16x16 với 40 bom. Nonogram 10x10. Độ khó Sudoku do Claude quyết (đã chọn 34 ô gốc, nghiệm duy nhất, giải bằng quy tắc cơ bản).
- Thắng thì tự nhận biết. Đặt sai quá 3 ô thì màn hình báo đỏ và tự reset.
- Mở hộp hiện chung cả 5 món; bấm máy nào thì hiện chi tiết máy đó.
- Video do người dùng tự quay và tự đặt vào. Hình vẽ dựng bằng SVG.
- Jumpscare: không nhấp nháy, chỉ chuyển nền đen cùng dòng code chạy cực nhanh.
- Camera "xoay về phía cánh cửa" được mô phỏng 2D bằng zoom/trượt.
- Chỉ có thể reset bằng cách tải lại trang.
- Tô màu vật thể, khung cảnh không màu.
- Theo ghi chú dự án của người dùng (cần đối chiếu với spec khi làm giai đoạn 4–6):
  - Màn chơi được tạo ngẫu nhiên khi bấm START ở cả hai tuyến. Tuyến VI: bấm reset giữ nguyên layout, tải lại trang mới ra layout mới. Tuyến EN: mỗi lần reset ra layout mới.
  - Giải xong dò mìn/Nonogram mà không đánh dấu bom/X thì hiện phụ đề ngẫu nhiên: VI "(Game là dễ)" / "(Trò trẻ con)" / "(Trò vặt vãnh)"; EN "This game so easy" / "Good game" / "Not really hard".
  - Sudoku có nút bút chì hiển thị số ứng viên: tuyến VI mặc định tắt, giải xong mà không bật thì hiện phụ đề; tuyến EN mặc định bật, tắt đi thì reset màn chơi ngay.

### Nút vô dụng + đèn (giai đoạn 7, người dùng đã chốt)
- VI: bắt đầu 00, mỗi lần bấm +1 đến 19. Bấm THÊM một lần khi đang ở 19 thì hiện phụ đề "(chiếc nút bấm đã bị kẹt)", nút kẹt vĩnh viễn (số giữ 19, không nhận click nữa). Phụ đề VI không khóa; Back và vào lại vẫn được, chỉ nút là bất động. Không thể chạm 99 ở VI. Không tự lùi camera/thoát (spec cũ có "camera lùi ra", chưa làm vì lời chốt mới không nhắc; hỏi lại nếu muốn).
- EN: bắt đầu 48, bấm không giới hạn; bấm khi đang ở 99 thì về 00. Thoát giao diện nút TRƯỚC khi vượt 99: giữ số, vào lại bình thường. Thoát SAU khi đã vượt 99 ít nhất một lần: phụ đề "It's such a useless button, why am I wasting my time on it?" (khóa tương tác như mọi phụ đề EN) và vùng nhấn nút vô dụng trong khay tắt vĩnh viễn (không vào lại được).
- Giả định: "thoát giao diện số" sau khi vượt 99 mới khóa (khớp spec cũ "nếu nó vượt qua 99 thì khi thoát...").
- Đèn X đỏ -> O xanh: đèn 0/1/2 = dò mìn/Sudoku/Nonogram; đổi khi thoát máy về khay nếu `State.solved[...]` là true; không đổi ngược (EN chơi lại không ảnh hưởng). Video chưa phát (giai đoạn 8).

### Video + kết thúc VI (giai đoạn 8, phần 1)
- Đèn: dấu O đổi từ xanh nước biển sang xanh lục `#1f9d3a` (biến CSS `--o-green`, class `c-o-green`).
- Máy video 640x310: màn hình 16:9 (480x270) bên trái; cột phải có 3 đèn + nút PHÁT (tam giác) ở dưới. Trong khay thu nhỏ 0,6 lần (đã dời dây cáp). `parts` của video: `{screen, lamps, play, grid}` (`grid` chỉ có ở cảnh chi tiết).
- `VideoUI.create(parts, onEnd)` (`games/video-ui.js`): nút PHÁT luôn trông bấm được (lún xuống) nhưng CHỈ có tác dụng khi `State.solved` đủ 3 game. VI: khóa tương tác (kể cả Back/Esc), hiện `<Placeholder>` + `The access code to the English is <Config.EN_ACCESS_CODE>` trong `VIDEO_PLACEHOLDER_MS` (7s), rồi gọi `onEnd` -> `Scenes.go('endingVI', null, {instant:true})`. EN: bấm PHÁT chưa làm gì (video EN ở giai đoạn 9/10).
- `Scenes.go(name, ctx, opts)`: thêm `opts.instant` = chuyển cảnh tức thì không mờ.
- Cảnh `endingVI` (`scenes/ending-vi.js`): nền đen + hạt nhiễu xám tối (canvas, ~20 lần/giây, không chói) + code ngẫu nhiên chạy 120 dòng/giây trong `JUMPSCARE_MS` (2,6s). Dòng ẩn "How did you manage to read this line?" chèn đúng một lần ở ms 1000, hiện ~0,4s. Sau đó trang 404 giống trang lỗi mặc định của LiteSpeed (theo ảnh người dùng gửi: "404 / Not Found / The resource requested could not be found on this server!" + thanh chân trang xám; tiêu đề tab đổi thành `404 Not Found`; không có nút; tải lại trang để chơi lại). Giả định: màn nhiễu phủ TOÀN màn hình (không nằm trong màn hình nhỏ của máy video).
- Chưa làm: video thật (thay phần chữ giữ chỗ trong `start()` của video-ui.js), phần EN, âm thanh.

### Kết thúc EN + True ending (giai đoạn 9/10)
- `VideoUI` nhánh EN (`games/video-ui.js`, `startEN`): khóa tương tác cả đoạn. Phụ đề `sub.finished` (tự khóa) và video TẠM (chữ giữ chỗ y hệt VI) bắt đầu CÙNG LÚC ngay khi bấm PHÁT (không đợi phụ đề), sau `EN_VIDEO_PLAY_MS` (4s, tính từ lúc bấm) gọi `glitch()` (vệt xám + chữ rung, không nháy toàn màn hình, `EN_VIDEO_GLITCH_MS`), rồi màn hình đen, `state.broken = true` (nút PHÁT chết vĩnh viễn). Từ lúc đen: đứng yên `EN_BLACK_HOLD_MS` (5s); ở giây `EN_THAT_ALL_AT_MS` (3s) hiện phụ đề `sub.thatAll` "That all?..." với `totalMs = EN_THAT_ALL_MS` (2s, hết đúng lúc 5s); hết 5s gọi `onEnd()`.
- `room.js` `_enEnding()` (state `leaving`): `UI.subtitle(sub.leave)` ngay đầu, rồi `_cut(interiorView)` (cảnh chiếc hộp 5 món) -> đợi `EN_BOX_HOLD_MS` -> hiện nhóm `turn-art` -> `_cut(Art.ROOM_VIEW)` -> `Camera.to(Art.TURN_END_VIEW, EN_TURN_MS)` (xoay) -> `Camera.zoomTo(tâm cửa, Art.DOOR_ZOOM_VIEW.w, EN_DOOR_ZOOM_MS)` (zoom thật sự theo cấp số nhân vào khoảng trống trong ô cửa, rộng cuối chỉ 24 đơn vị phòng nên mọi nét vẽ trôi ra khỏi màn hình, chỉ còn nền trắng) -> đợi `EN_LEAVE_HOLD_MS` (1s) -> `Scenes.go('endingEN')`. Không có Back.
- Xoay về cửa (`art.js` `Art.buildTurn(svg)`, gọi trong room.js `enter`): mô phỏng 2D bằng trượt ngang qua dải 3 tấm cạnh phòng thật (cùng độ cao, `Art.RT(k,x,y)` = tọa độ phòng dịch k*1600): k=0 phòng thật (có bàn), k=1 tường hông trống, k=2 phòng nhìn từ phía đối diện = đúng khung phòng ban đầu (tường cuối + 4 đường góc) nhưng giữa tường có CÁNH CỬA đang MỞ (khung cửa + cánh cửa co thành dải hẹp sát bản lề bên phải, class `door-leaf`; không màu), không đồ vật. Nhóm ẩn (`display:none`) cho tới `_enEnding`. `Art.TURN_END_VIEW`, `Art.DOOR_ZOOM_VIEW` + `Art.DOOR_ZOOM_CENTER` (đích zoom). `Camera.zoomTo(cx, cy, w, ms)` trong draw.js.
- Cảnh `endingEN` (`scenes/ending-en.js`): nền trắng, chữ đen, ba phần hiện dần cách nhau `END_EN_STEP_MS`: "True ending", đoạn "How was this space created?...", "More information: <link>". CẢ DÒNG "More information: ..." là vùng bấm (`.ee-more.ee-clickable`, role=link, có padding, Enter cũng mở) vì trang chặn bôi đen/chuột phải; bấm bất kỳ chỗ nào trong vùng -> `window.open(MORE_INFO_URL, '_blank', 'noopener,noreferrer')`. Chữ hiển thị `Config.MORE_INFO_LABEL`. URL rỗng thì hiện tạm "(link)" và không bấm được. Vào cảnh này còn reset `State._locks = 0` để chắc chắn không có khóa kẹt. Không có Back/Esc. Tiêu đề tab giữ "Untitled".
- Phụ đề "What a useless room. Let's get rid of it." được GIỮ LẠI theo yêu cầu: hiện ngay khi bắt đầu chuyển về cảnh chiếc hộp (thay "That all?..." vừa hết).
- Giả định của Claude (chưa xác nhận): "cảnh chiếc hộp" = cảnh bên trong hộp (5 món); "căn phòng vẫn trống rỗng" = phần phòng phía đối diện không có đồ; chuyển giữa các cảnh là "cắt" (mờ 150ms) như các cảnh khác trong hộp.
- Bức thư VI đã chốt (3 đoạn người dùng viết, ngày 4/7/2026, mẹ 48 tuổi); giữ tiêu đề "Gửi mẹ," và chữ ký "Con của mẹ" cũ; sửa "Chia khóa" thành "Chìa khóa" và thêm dấu chấm cuối.

### Dò mìn (giai đoạn 4, theo yêu cầu người dùng)
- 16x16, 40 mìn, đảm bảo no-guess: bộ giải dùng 2 quy tắc (đủ cờ/đủ mìn, và so sánh tập con hai số), bảng nào bộ giải không giải hết thì bỏ và tạo lại (trung bình ~1,7 lần thử, chậm nhất ~11 ms). Ô `start` là ô "0" (8 ô quanh không có mìn) nên bấm vào luôn mở ra một vùng.
- Trước lần bấm đầu: chỉ ô có dấu X xanh nhận click; mọi ô khác (kể cả cắm cờ) không phản ứng.
- Chuột: trái mở, phải cắm/gỡ cờ, bấm cả hai trên số đã đủ cờ = chord (mở mọi ô chưa mở quanh nó, cờ sai thì nổ). Nút cờ nhấn xuống: trái/phải đổi công dụng (chord vẫn là cả hai); nút "mở ô" hoặc bấm lại nút cờ thì nhả lên.
- Thua (bấm/chord trúng mìn): màn hình đỏ 0,7s (khóa tương tác) rồi TỰ RESET (tính như một lần reset). Cắm cờ sai không tính lỗi.
- Reset: VI giữ nguyên bảng (cùng mìn, cùng ô start); EN tạo bảng mới. Reset cũng nhả nút cờ.
- Thắng: mọi ô an toàn đã mở; mìn hiện cờ (chỉ để nhìn); `State.solved.mine = true`. VI: máy khóa hẳn (kể cả reset). EN: lưới/nút cờ/nút mở khóa, nút reset vẫn dùng để chơi màn mới.
- Phụ đề "game dễ" (ngẫu nhiên 1/3): chỉ xét ở LẦN THẮNG ĐẦU; điều kiện: chưa từng cắm cờ trong ván đó (cắm rồi gỡ vẫn tính là đã dùng); ở VI thêm: chưa reset lần nào (kể cả tự reset khi thua). Thắng lần sau (EN) không bao giờ có phụ đề, thắng lại không ảnh hưởng máy video.
- Ván giữ nguyên khi Back ra rồi vào lại; tải lại trang thì mất hết.

### Sudoku (giai đoạn 5)
- Độ khó TRUNG BÌNH: đúng 34 ô gốc, nghiệm duy nhất, giải hết chỉ bằng "ô duy nhất" + "số duy nhất" (đã kiểm bằng quay lui độc lập trên 40 đề). Bộ tạo đề chậm nhất ~23 ms.
- Máy: màn hình vuông, lưới 9x9 (ô 36 đơn vị). Số gốc ĐỎ, số người chơi điền xanh đậm, ô đang chọn tô vàng. Nút hàng trên: reset (x=420) và BÚT CHÌ (x=480); bên dưới 10 nút số 0..9. **Nút 0 = xóa** số của ô đang chọn.
- Nhập: bấm ô rồi bấm nút số trên máy, hoặc gõ phím 1-9; 0/Backspace/Delete xóa; phím mũi tên dời ô chọn. Ô gốc không sửa được.
- Bút chì: số ứng viên của ô trống = các số không trùng hàng/cột/khối với CÁC Ô GỐC, tính MỘT LẦN từ đề ban đầu, hiện theo vị trí 3x3 (1 góc trên trái, 9 góc dưới phải); điền thêm số thì ứng viên ở ô khác KHÔNG cập nhật; ô đã điền số thì ẩn ứng viên của nó, xóa số thì hiện lại.
- VI: bút chì mặc định tắt (bấm để bật/tắt); reset giữ nguyên đề và tắt lại bút chì; thắng mà CHƯA TỪNG bật bút chì (tính cả qua các lần reset) thì hiện phụ đề ngẫu nhiên "game dễ" (chỉ lần thắng đầu); thắng xong máy khóa hẳn. EN: bút chì bật sẵn lần đầu; tắt bút chì = reset ngay sang đề mới và bút chì VẪN TẮT (trạng thái giữ nguyên qua các lần reset, bật lại thì không reset); reset luôn ra đề mới; phụ đề "game dễ" (chỉ lần thắng đầu) hiện nếu chưa bật bút chì ở đề đó (để người chơi không thể xem ứng viên rồi tắt đi lấy phụ đề).
- Thua: số ô điền SAI (khác đáp án) đang có trên bảng > 3 (tính ngay khi điền ô thứ 4; sửa lại ô sai thì giảm) -> màn hình đỏ 0,7s (khóa tương tác) rồi tự reset. Không tô lỗi trùng số cho người chơi.
- Thắng: điền đủ đúng đáp án -> `State.solved.sudoku = true`, 0,9s sau máy tự thoát về hộp (như dò mìn).

### Nonogram (giai đoạn 6)
- 10x10, độ khó TRUNG BÌNH: đáp án duy nhất (đã kiểm bằng quay lui độc lập trên 30 đề), giải hết bằng logic từng dòng (liệt kê mọi cách xếp của một hàng/cột rồi chốt ô chắc chắn), cần >= 3 vòng quét, ~52-62% ô đen, mỗi dòng có ô đen và tối đa 5 số gợi ý. Tạo đề chậm nhất ~6 ms.
- Máy: số gợi ý hàng ở bên trái, cột ở phía trên (chữ xanh lá trên màn hình tối); lưới 24 đơn vị/ô, đường đậm sau mỗi 5 ô. Ô đen = tô đen, X = dấu gạch chéo.
- Chuột: trái = tô đen, phải = X; bấm lại cùng loại thì xóa, bấm loại khác lên ô đã có nét thì đổi nét; KÉO chuột để tô/xóa liền nhiều ô (tô chỉ vào ô trống, xóa chỉ ô cùng loại). Nút X nhấn xuống: trái/phải đổi công dụng; nút ô đen hoặc bấm lại nút X thì nhả lên (giống cờ của dò mìn).
- Sai quá 3 ô (tô đen nhầm ô trắng HOẶC đánh X nhầm ô đen, đang có trên bảng) -> màn hình đỏ 0,7s rồi tự reset (tính là một lần reset). Thắng khi các ô đen khớp đáp án (dấu X không cần); `State.solved.nono = true`, 0,9s sau tự thoát về hộp.
- Reset: VI giữ nguyên đề, EN đề mới; VI thắng xong máy khóa hẳn, EN vẫn reset được.
- Phụ đề "game dễ" (chỉ lần thắng đầu): chưa từng đánh X trong ván đó; ở VI thêm: chưa reset lần nào (giống dò mìn).

## 7. Giả định của Claude, CHƯA được xác nhận (hỏi lại nếu cần)

- Back chỉ có ở cảnh bàn và các cảnh con của nó (thư, hộp, từng món) và ô nhập mã, không có ở cảnh tường/phòng.
- "Sai quá 3 ô" áp dụng cho Sudoku (số sai) và Nonogram (ô đen/X sai). Dò mìn: bấm trúng mìn thì báo đỏ và reset; cắm cờ sai không tính.
- Video EN rè và hỏng sau khoảng 4 giây phát.
- Kế hoạch ban đầu của Claude giả định màn VI cố định theo spec gốc, nhưng ghi chú dự án (mục 6) nói ngẫu nhiên cả hai tuyến. Cần xác nhận khi làm giai đoạn 4-6.
- Giai đoạn 3: bức thư VI là nội dung TẠM; VI không có phụ đề khi lộ chìa khóa hay bấm chìa (spec chỉ có phụ đề này ở EN); sau khi mở khóa hộp không có hiệu ứng riêng (ổ khóa trên hộp vẫn vẽ nguyên); mở hộp là "cắt" sang cảnh bên trong chứ không có hoạt hình nắp mở; xuống cảnh chi tiết từng món cũng là "cắt" (mờ rồi hiện), không zoom.
- Giai đoạn 4: "no-flag" hiểu là không cắm cờ lần nào trong ván thắng; thua = tự reset (VI cùng bảng, EN bảng mới); sau khi thắng ở EN, lưới khóa nhưng reset còn dùng được; sửa nhỏ giai đoạn 3: lớp thư không chặn click khi đang mờ dần.
- (Đã giải quyết ở giai đoạn 7) Spec ghi VI kẹt ở 20 + camera lùi ra; người dùng chốt kẹt ở 19 với phụ đề mới, không nhắc camera.

## 8. Việc còn lại

### Danh sách chỗ người dùng tự điền / chỉnh (chuẩn bị sẵn cho câu hỏi cuối của người dùng)
- **Video VI thật:** `js/games/video-ui.js`, hàm `startVI` (dòng `showPlaceholder()` có chú thích "THAY VIDEO THẬT (VI)"); gọi `onEnd()` khi video kết thúc. File video để ở `assets/video/`.
- **Video EN thật:** `js/games/video-ui.js`, hàm `startEN`, chú thích "THAY VIDEO THẬT (EN)": thay `showPlaceholder()` bằng thẻ video; thay hẹn giờ `EN_VIDEO_PLAY_MS` bằng "sau ~4 giây phát thì `glitch(...)`".
- **Âm thanh / lồng tiếng EN:** chưa có code; file để ở `assets/audio/`. Chỗ gắn: mỗi lần gọi `UI.subtitle(...)` ở tuyến EN (ui.js, room.js, video-ui.js) là một câu thoại.
- **Thời gian phụ đề:** `js/config.js`: `SUBTITLE_MIN_MS`, `SUBTITLE_MAX_MS`, `SUBTITLE_MS_PER_CHAR`, `SUBTITLE_EXTRA_MS` (cộng thêm cho mọi phụ đề), `SUBTITLE_FADE_MS`.
- **Mã EN thật:** `Config.EN_ACCESS_CODE` (hiện tạm `xxLyraxx`, cũng hiện trong chữ giữ chỗ của video).
- **Link More information:** đã điền (`Config.MORE_INFO_URL`, `MORE_INFO_LABEL`).
- **Nội dung thư VI:** đã chốt (`I18N.vi.letter`, i18n-vi.js). Các phụ đề VI còn thiếu cũng ở i18n-vi.js.
- **Comment cà khịa trong config.js:** cần viết lại cho khớp docs/web-no-virus.docx và thêm bản tiếng Anh.
- **Xóa cheat khi xong:** `js/cheats.js` + dòng `<script src="js/cheats.js">` trong index.html + `tests/test_cheats.py`.
- **Trước khi đưa lên GitHub Pages:** kiểm bằng mắt cả hai tuyến (chưa ai duyệt bằng mắt giai đoạn 6-10).


Cần làm tiếp trước: **Giai đoạn 8 (video + kết thúc VI)**; giai đoạn 7 đã xong (mục 6).

(Mô tả cũ: nonogram.js, 10x10, giao diện vào `parts.grid`.) Giai đoạn 5 đã xong: xem mục 6.

Các giai đoạn sau:
3 (xong, chờ duyệt). 4 (xong, chờ duyệt). 5 (Sudoku, xong, đã duyệt). 6. Nonogram (xong, chờ duyệt) (logic thuần trong `js/games/`, tách khỏi giao diện) · 7. Nút vô dụng, X đỏ thành O xanh (xong, chờ duyệt) · 8. Video và kết thúc VI (jumpscare, trang 404) · 9. Tuyến EN đầy đủ (phụ đề, thư tiếng Việt, nút 49→99, bộ tạo đề đảm bảo nghiệm duy nhất, giải được bằng logic) · 10. True ending EN (xong, chờ duyệt) · 11. (Tùy chọn) âm thanh, lồng tiếng · 12. Kiểm thử tổng và đưa lên GitHub Pages.

Nội dung cần bổ sung sau (người dùng cho phép Claude tự viết tạm): nội dung bức thư VI, các phụ đề VI còn thiếu, nội dung trang 404, `MORE_INFO_URL`, mã EN thật.

## 9. Kiểm thử

```
pip install playwright && playwright install chromium
python3 tests/test_phase1.py
python3 tests/test_phase2.py
python3 tests/test_phase3.py
python3 tests/test_phase4.py   # ~1 phút
python3 tests/test_phase5.py
python3 tests/test_phase6.py
python3 tests/test_phase7.py
python3 tests/test_phase8.py   # ~15 giây
python3 tests/test_phase9.py   # ~50 giây (kết thúc EN)
python3 tests/test_cheats.py   # cheat + mũi tên Sudoku (xóa cùng cheats.js)
node tests/test_minesweeper_logic.js
node tests/test_sudoku_logic.js
node tests/test_nonogram_logic.js
```
Mỗi test in `PASS`/`FAIL` cho từng phép kiểm tra và dòng `Tổng`. Ảnh chụp lưu ở `/tmp`. Các test dùng trình duyệt headless thật, nên bắt được lỗi bố cục lẫn logic; nhưng cảm giác tốc độ, nhịp hoạt hình vẫn cần người dùng tự xem bằng mắt.

## 10. Ghi chú câu chuyện (người dùng xác nhận, nguồn: docs/web-no-virus.docx + trả lời)

Đây là nội dung trang `MORE_INFO_URL` và các quyết định về ý nghĩa. Người dùng sẽ tự sửa một số chi tiết khác sau.

- **Tờ tiền / video EN**: lẽ ra tờ tiền là đích cuối trong video EN; tuyến VI chỉ là bản nháp/test. Tờ tiền đã tặng mẹ nên video EN bị rè: chủ đích, để tránh lộ thông tin. Video rè sau ~4 giây (đã có trong mục 7).
- **Nhân vật EN rời phòng** vì phòng không còn gì thú vị; "useless" lặp lại là ngẫu nhiên (chủ đích, không phải chủ đề).
- **Nút vô dụng (giai đoạn 7)**: số 99 quay về 0 vì không thiết kế được số 3 chữ số. Ý ngoài hộp: con người không sống mãi; bấm không giới hạn, như lời chúc sống lâu. Không có giới hạn số lần bấm.
  - Đã rõ: quay về 0 chỉ áp dụng cho EN; VI kẹt ở 19 (xem mục 6).
- **Lá thư**: không có thật, chỉ là màn giới thiệu của không gian đó.
- **Trang 404**: giống trang lỗi LiteSpeed thật (người dùng gửi ảnh mẫu), tiếng Anh; không có gì để khám phá.
- **Tiêu đề "Untitled"**, đồ họa đơn sơ, không lưu trạng thái: chủ đích. Không gian chưa hoàn thiện, là lý do tạo ra hai phiên bản và cốt truyện.
- **Link More information** bằng tiếng Việt: là lời tâm sự với mẹ; người khác vẫn có thể dịch.
- **Dòng code ẩn** "How did you manage to read this line?" ở màn code VI (giai đoạn 8), chỉ hiện dưới nửa giây.
- **Comment cà khịa** trong config.js: cần viết lại cho khớp tài liệu, và thêm bản tiếng Anh.
