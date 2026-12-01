# HANDOFF: Mini game sinh nhật ("cmsn")

Đọc file này đầu tiên khi bắt đầu đoạn chat mới. Nó mô tả chính xác những gì đã code,
các quy ước, các quyết định đã chốt và việc còn lại.

Spec gốc của người dùng: `docs/cmsn.docx` (tiếng Việt).

## 1. Trạng thái

- Giai đoạn 0 (chốt đặc tả), 1 (khung, màn bắt đầu, nhập mã, phụ đề) và 2 (cảnh vẽ nét, cửa, phòng, bàn) đã xong và được người dùng duyệt.
- **Giai đoạn 3 (hộp, thư, chìa khóa, nội thất hộp 5 món) đã code xong và qua kiểm thử tự động; CHƯA được người dùng duyệt bằng mắt.**
- Đã làm thêm theo yêu cầu: tô màu bàn/hộp/thư, phụ đề +1 giây, chân bàn sau chạm sàn thấp hơn chân tường.
- Kiểm thử tự động (Playwright + Chromium): `test_phase1.py` 39, `test_phase2.py` 32, `test_phase3.py` 63 phép kiểm tra, đều đạt.
- **Việc tiếp theo: giai đoạn 4 (dò mìn)** sau khi người dùng duyệt giai đoạn 3.
- Chưa làm: video, dò mìn, Sudoku, Nonogram, nút vô dụng (đếm số), tuyến EN đầy đủ, âm thanh. Các máy mới chỉ có VỎ (hình + nút vẽ sẵn, chưa bấm được).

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
      scenes/start.js  scenes/room.js
      main.js
assets/ video/ audio/   (để trống, có .gitkeep)
docs/cmsn.docx          (spec gốc)
tests/ test_phase1.py  test_phase2.py  test_phase3.py
```

Thứ tự nạp (quan trọng, file sau dùng thứ của file trước):
`config → state → i18n-vi → i18n-en → ui → draw → art → devices → scenes/start → scenes/room → main`.
File mới phải được thêm vào `index.html` đúng vị trí.

## 4. Các đối tượng toàn cục (API)

- **Config** (`config.js`): `EN_ACCESS_CODE` (hiện là mã tạm `'Mama49'`, CẦN ĐỔI), `CODE_MAX_LENGTH: 8`, `MORE_INFO_URL: ''` (bổ sung sau), `FADE_MS: 300`, `SUBTITLE_MIN_MS: 1000`, `SUBTITLE_MAX_MS: 3000`, `SUBTITLE_MS_PER_CHAR: 45`, `SUBTITLE_EXTRA_MS: 1000`, `SUBTITLE_FADE_MS: 600`. Có comment cà khịa dành cho người đọc mã nguồn.
- **State** (`state.js`): `lang` ('vi'|'en'), `enUnlocked`, `lock()`, `unlock()`, `isLocked()`. Khóa tương tác là bộ đếm; còn khóa nào thì lớp `#blocker` (trong suốt) chặn mọi click.
- **I18N** (`i18n-vi.js`, `i18n-en.js`): `I18N.vi` có `mobileBlock`, `letter` (title, paragraphs[], sign; NỘI DUNG TẠM), `sub.boxLocked`, `sub.uselessJam`. `I18N.en` có `gate`, `sub.intro`, `sub.boxLocked`, `sub.letterLang`, `sub.keyFound`, `sub.item.{video,mine,sudoku,nono,button}`, `sub.uselessWhy`. Phụ đề VI luôn nằm trong ngoặc đơn.
- **UI** (`ui.js`): `isMobileDevice()`, `subtitle(text, {lock})`, `setBack(fn|null)`, `init()`. Phụ đề: hiện `SUBTITLE_EXTRA_MS + clamp(700 + ký_tự*45, min, max)` ms rồi nhạt dần; mặc định khóa tương tác ở tuyến EN, không khóa ở VI. `_triggerBack` bị bỏ qua khi đang khóa. Esc gọi cùng handler với nút Back.
- **Scenes** (`ui.js`): `register(name, {enter(stage, ctx), exit()})`, `go(name, ctx)` (mờ dần, khóa trong lúc chuyển, bỏ qua lệnh thứ hai khi đang bận).
- **Draw** (`draw.js`): `el`, `path`, `rng(seed)`, `wobble(points, amp, rand)`, `circle`, `drawIn(paths)`, `finishDraw(paths)`, `tween(ms, fn, ease)`, `wait`, `cancelAll()`.
- **Camera** (`draw.js`): `init(svg, vb)`, `set(vb)`, `to(target, ms, onUpdate)`. Camera chính là `viewBox` của SVG.
- **Art** (`art.js`): `build(svg)` dựng tường/cửa/phòng/bàn, trả về `{svg, wall, wallPaths, doorHit, leaf, room, tableHit, boxHit, boxG, keyHit, keyG, letterHit, letterG}`. Góc nhìn: `WALL_VIEW`, `ROOM_VIEW`, `TABLE_VIEW`, `BOX_VIEW` (zoom sát hộp).
- **Devices** (`devices.js`): `build(svg)` dựng cảnh nội thất hộp + 5 cảnh chi tiết ở vùng tọa độ xa phòng (nội thất bắt đầu x=3200; chi tiết x=4900+i*1700, `Devices.ORDER` = video, mine, sudoku, nono, button). Trả về `{interior, interiorView, items:{tên:{hit, view, parts, box}}}`. `parts` là chỗ gắn logic cho giai đoạn sau: video `{lamps:[{cx,cy,lamp,x1,x2}]}` (3 dấu X đỏ), console `{screen, buttons}` (mine: reset/flag/open; nono: reset/black/cross; sudoku: reset + nums[0..9]), button `{digits, button}` (số hiển thị; VI '00', EN '49'). `box` là khung của máy trong cảnh chi tiết (tọa độ thế giới) để đặt lớp HTML của game lên nếu cần. Chữ tạm trên màn hình (MINESWEEPER...) sẽ được thay bằng game.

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

## 7. Giả định của Claude, CHƯA được xác nhận (hỏi lại nếu cần)

- Back chỉ có ở cảnh bàn và các cảnh con của nó (thư, hộp, từng món) và ô nhập mã, không có ở cảnh tường/phòng.
- "Sai quá 3 ô" áp dụng cho Sudoku (số sai) và Nonogram (ô đen/X sai). Dò mìn: bấm trúng mìn thì báo đỏ và reset; cắm cờ sai không tính.
- Video EN rè và hỏng sau khoảng 4 giây phát.
- Kế hoạch ban đầu của Claude giả định màn VI cố định theo spec gốc, nhưng ghi chú dự án (mục 6) nói ngẫu nhiên cả hai tuyến. Cần xác nhận khi làm giai đoạn 4-6.
- Giai đoạn 3: bức thư VI là nội dung TẠM; VI không có phụ đề khi lộ chìa khóa hay bấm chìa (spec chỉ có phụ đề này ở EN); sau khi mở khóa hộp không có hiệu ứng riêng (ổ khóa trên hộp vẫn vẽ nguyên); mở hộp là "cắt" sang cảnh bên trong chứ không có hoạt hình nắp mở; xuống cảnh chi tiết từng món cũng là "cắt" (mờ rồi hiện), không zoom.
- Spec ghi nút vô dụng ở VI kẹt ở 20 và camera lùi ra, trong khi mục 6 ghi "thoát trước khi vượt 99 thì giữ nguyên số": cần đối chiếu lại khi làm giai đoạn 7.

## 8. Việc còn lại

Cần làm tiếp trước: **Giai đoạn 4 (dò mìn)**: logic thuần trong `js/games/minesweeper.js` (bố cục 16x16, 40 bom, một ô tick an toàn 100% để bắt đầu, mở lan, cắm cờ, thắng/thua), rồi gắn vào cảnh chi tiết `mine` (màn hình + 3 nút reset/flag/open đã vẽ sẵn ở `Devices`). Nhớ nối với đèn X đỏ của máy video và phụ đề "game dễ" nếu giải mà không cắm cờ.

Các giai đoạn sau:
3 (xong, chờ duyệt). 4. Dò mìn · 5. Sudoku · 6. Nonogram (logic thuần trong `js/games/`, tách khỏi giao diện) · 7. Nút vô dụng, X đỏ thành O xanh · 8. Video và kết thúc VI (jumpscare, trang 404) · 9. Tuyến EN đầy đủ (phụ đề, thư tiếng Việt, nút 49→99, bộ tạo đề đảm bảo nghiệm duy nhất, giải được bằng logic) · 10. True ending EN · 11. (Tùy chọn) âm thanh, lồng tiếng · 12. Kiểm thử tổng và đưa lên GitHub Pages.

Nội dung cần bổ sung sau (người dùng cho phép Claude tự viết tạm): nội dung bức thư VI, các phụ đề VI còn thiếu, nội dung trang 404, `MORE_INFO_URL`, mã EN thật.

## 9. Kiểm thử

```
pip install playwright && playwright install chromium
python3 tests/test_phase1.py
python3 tests/test_phase2.py
python3 tests/test_phase3.py
```
Mỗi test in `PASS`/`FAIL` cho từng phép kiểm tra và dòng `Tổng`. Ảnh chụp lưu ở `/tmp`. Các test dùng trình duyệt headless thật, nên bắt được lỗi bố cục lẫn logic; nhưng cảm giác tốc độ, nhịp hoạt hình vẫn cần người dùng tự xem bằng mắt.
