/* ============================================================
   devices.js  -  Hình vẽ bên TRONG chiếc hộp và 5 món đồ trong hộp.

   Cách bố trí: mọi thứ nằm trong cùng một thẻ SVG của cảnh phòng, nhưng ở
   những vùng tọa độ rất xa căn phòng. Máy quay (Camera) chỉ cần đổi viewBox
   sang vùng đó là "nhảy" được sang cảnh khác.
     - Cảnh NỘI THẤT HỘP : vùng bắt đầu từ x = 3200 (5 món xếp gọn trong khay)
     - 5 cảnh CHI TIẾT   : mỗi món một vùng riêng, bắt đầu từ x = 4900, cách nhau 1700

   Mỗi món được vẽ bằng MỘT hàm (drawVideo, drawConsole, drawPress) trong một
   khung tọa độ nhỏ riêng; hàm place() đặt nó vào cảnh với kích cỡ tùy ý.
   Nên cùng một hình dùng được cho cả cảnh nội thất (thu nhỏ) lẫn cảnh chi tiết (phóng to).

   Giai đoạn 3 chỉ dựng VỎ của các máy. Phần chơi game (giai đoạn 4-6), nút bấm
   đếm số (giai đoạn 7) và video (giai đoạn 8) sẽ được gắn vào các tham chiếu
   mà Devices.build() trả về (screen, lamps, digits ...).
   ============================================================ */

const Devices = {

  INTERIOR_X: 3200,                 // gốc vùng cảnh nội thất hộp
  DETAIL_X: 4900,                   // gốc vùng cảnh chi tiết đầu tiên
  DETAIL_STEP: 1700,                // khoảng cách giữa các cảnh chi tiết
  ORDER: ['video', 'mine', 'sudoku', 'nono', 'button'],

  build(svg) {
    const rand = Draw.rng(33);

    /* ---------- Công cụ vẽ nhỏ ---------- */
    const group = (parent, cls, attrs) => Draw.el('g', Object.assign({ 'class': cls || '' }, attrs), parent);
    // Nét hơi run như vẽ tay; mọi hình đều có class "hl" để rê chuột làm đậm viền
    const shape = (parent, pts, cls) => Draw.path(parent, Draw.wobble(pts, 0.8, rand), 'ns hl ' + (cls || ''));
    const rect = (parent, x, y, w, h, cls) =>
      shape(parent, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], cls);
    const circ = (parent, x, y, r, cls) => Draw.path(parent, Draw.circle(x, y, r), 'ns hl ' + (cls || ''));
    // Nét phụ (ký hiệu trên nút): không đổi độ đậm khi rê chuột
    const glyph = (parent, d, cls) => Draw.path(parent, d, 'ns ' + (cls || ''));
    const text = (parent, x, y, str, size, cls) => {
      const t = Draw.el('text', { x: x, y: y, 'font-size': size, 'text-anchor': 'middle', 'class': cls || '' }, parent);
      t.textContent = str;
      return t;
    };
    const rectD = (x, y, w, h) => 'M' + x + ' ' + y + 'H' + (x + w) + 'V' + (y + h) + 'H' + x + 'Z';
    // Đặt một hình vào cảnh: tịnh tiến (ox, oy) rồi phóng s lần
    const place = (parent, ox, oy, s, draw) =>
      draw(group(parent, '', { transform: 'translate(' + ox + ' ' + oy + ') scale(' + s + ')' }));

    /* ============================================================
       CÁC MÓN ĐỒ (khung tọa độ riêng của từng món)
       ============================================================ */

    const allDigits = [];    // bảng số của nút vô dụng (bản thu nhỏ trong khay + bản cảnh chi tiết)
    const videoLamps = [];   // mỗi lần vẽ máy video thêm một bộ 3 đèn (khay + cảnh chi tiết)

    // Máy phát video: 640 x 310. Màn hình tỉ lệ 16:9 (480 x 270) cho vừa video điện thoại quay ngang.
    // Cột bên phải: 3 đèn tín hiệu (mỗi đèn một dấu X đỏ) + nút PHÁT ở dưới.
    // detail = true khi vẽ cho cảnh chi tiết (bản thu nhỏ trong khay không có lớp chữ/video).
    const drawVideo = (gg, detail) => {
      const CX = 570;   // tâm cột bên phải
      rect(gg, 0, 0, 640, 310, 'c-metal');
      const screen = rect(gg, 20, 20, 480, 270, 'c-screen');
      shape(gg, [[40, 40], [150, 40], [40, 120], [40, 40]], 'c-glare');
      const lamps = [55, 110, 165].map((y) => {
        const lamp = circ(gg, CX, y, 24, 'c-lamp');
        const x1 = shape(gg, [[CX - 13, y - 13], [CX + 13, y + 13]], 'c-x-red');
        const x2 = shape(gg, [[CX + 13, y - 13], [CX - 13, y + 13]], 'c-x-red');
        // Dấu O xanh lục (giai đoạn 7): ẩn sẵn, hiện khi mini game tương ứng được giải
        const o = Draw.path(gg, Draw.circle(CX, y, 13), 'ns c-o-green');
        o.style.display = 'none';
        return { cx: CX, cy: y, lamp: lamp, x1: x1, x2: x2, o: o };
      });
      videoLamps.push(lamps);   // nhớ cả bản thu nhỏ trong khay lẫn bản ở cảnh chi tiết

      // Nút PHÁT (giai đoạn 8): hình tam giác. Chỉ có tác dụng khi cả 3 mini game đã giải (xem video-ui.js)
      const play = circ(gg, CX, 245, 30, 'c-btn');
      shape(gg, [[CX - 8, 230], [CX + 14, 245], [CX - 8, 260], [CX - 8, 230]], 'c-ink-fill');

      // Nhóm trống nằm trên màn hình: nơi video-ui.js vẽ chữ giữ chỗ / video vào (tọa độ máy)
      const grid = detail ? group(gg, 'game-grid') : null;
      return { screen: screen, lamps: lamps, play: play, grid: grid };
    };

    // Máy chơi game: 520 x 400. Màn hình VUÔNG bên trái (340 x 340, đủ chỗ cho lưới 16x16),
    // cột nút vật lý bên phải. kind: 'mine' | 'sudoku' | 'nono'.
    // detail = true khi vẽ cho cảnh chi tiết (bản thu nhỏ trong khay thì không có lưới chơi).
    const drawConsole = (gg, kind, detail) => {
      rect(gg, 0, 0, 520, 400, 'c-metal');
      const screen = rect(gg, 30, 30, 340, 340, 'c-screen');
      // Chữ tạm trên màn hình; giai đoạn 5-6 sẽ thay bằng chính trò chơi
      // (cảnh chi tiết: trò chơi phủ lên màn hình nên không cần chữ)
      const names = { mine: 'MINESWEEPER', sudoku: 'SUDOKU', nono: 'NONOGRAM' };
      if (!detail) text(gg, 200, 205, names[kind], 24, 'c-screen-text');

      const press = (x, y, r) => circ(gg, x, y, r, 'c-btn');
      const btn = {};
      const resetGlyph = (x, y) => {
        glyph(gg, 'M' + (x + 9) + ' ' + (y - 4) + 'A10 10 0 1 0 ' + (x + 10) + ' ' + (y + 4), 'c-glyph');
        glyph(gg, 'M' + (x + 9) + ' ' + (y - 4) + 'V' + (y - 12) + 'M' + (x + 9) + ' ' + (y - 4) + 'H' + (x + 1), 'c-glyph');
      };
      const X = 450;   // tâm cột nút bên phải

      if (kind === 'mine') {
        btn.reset = press(X, 90, 28);   resetGlyph(X, 90);
        btn.flag = press(X, 200, 28);
        glyph(gg, 'M' + (X - 4) + ' 215V185', 'c-glyph');
        shape(gg, [[X - 4, 185], [X + 14, 193], [X - 4, 201], [X - 4, 185]], 'c-flag');
        btn.open = press(X, 310, 28);
        glyph(gg, 'M' + (X - 10) + ' 300H' + (X + 10) + 'V320H' + (X - 10) + 'Z', 'c-glyph');
      } else if (kind === 'nono') {
        btn.reset = press(X, 90, 28);   resetGlyph(X, 90);
        btn.black = press(X, 200, 28);
        shape(gg, [[X - 11, 189], [X + 11, 189], [X + 11, 211], [X - 11, 211], [X - 11, 189]], 'c-ink-fill');
        btn.cross = press(X, 310, 28);
        glyph(gg, 'M' + (X - 11) + ' 299L' + (X + 11) + ' 321M' + (X + 11) + ' 299L' + (X - 11) + ' 321', 'c-glyph');
      } else {   // sudoku: nút reset + nút bút chì (hàng trên) + 10 nút số 0..9 (hai cột, mỗi cột 5 số)
        btn.reset = press(420, 50, 22);   resetGlyph(420, 50);
        btn.pencil = press(480, 50, 22);
        // Hình cây bút chì nghiêng: thân + vạch ngăn đầu bút
        glyph(gg, 'M472 59L474 52L486 40L491 45L479 57Z', 'c-glyph');
        glyph(gg, 'M474 52L479 57', 'c-glyph');
        btn.nums = [];
        for (let i = 0; i < 10; i++) {
          const x = 420 + Math.floor(i / 5) * 60;
          const y = 120 + (i % 5) * 55;
          btn.nums.push(press(x, y, 19));
          text(gg, x, y + 6, String(i), 18, 'c-btn-text');
        }
      }
      // Nhóm trống nằm trên màn hình: nơi giao diện trò chơi (SVG) được vẽ vào (tọa độ máy)
      const grid = detail ? group(gg, 'game-grid') : null;
      return { screen: screen, buttons: btn, grid: grid };
    };

    // Thiết bị "Useless button": 300 x 340. Bảng số trên cùng, chữ khắc, nút to ở dưới
    const drawPress = (gg) => {
      rect(gg, 0, 0, 300, 340, 'c-metal');
      rect(gg, 40, 30, 220, 90, 'c-screen');
      // Số bắt đầu: VI 00, EN 48 (UselessUI mới là nơi làm cho số đếm chạy)
      const start = State.lang === 'en' ? Config.USELESS_EN_START : Config.USELESS_VI_START;
      const digits = text(gg, 150, 100, (start < 10 ? '0' : '') + start, 64, 'c-led');
      text(gg, 150, 160, 'Useless button', 20, 'c-engrave');
      circ(gg, 150, 250, 56, 'c-btn-ring');
      const button = circ(gg, 150, 250, 44, 'c-btn-red');
      allDigits.push(digits);
      return { digits: digits, button: button };
    };

    /* ============================================================
       CẢNH NỘI THẤT HỘP: 5 món xếp gọn trong khay
       ============================================================ */
    const ox = this.INTERIOR_X;
    const interior = group(svg, 'interior');
    rect(interior, ox + 140, 110, 1320, 680, 'c-tray');
    rect(interior, ox + 170, 140, 1260, 620, 'c-tray-in');

    // Dây nối từ máy video xuống 3 máy game (vẽ trước để nằm dưới các máy)
    [[640, 403], [800, 692], [960, 981]].forEach((c) => {
      glyph(interior, 'M' + (ox + c[0]) + ' 361V396H' + (ox + c[1]) + 'V430', 'c-cable');
    });

    const items = {};
    const layout = {
      video:  { x: 608,  y: 175, s: 0.6, w: 384, h: 186, draw: (g, d) => drawVideo(g, d) },
      mine:   { x: 284,  y: 430, s: 0.46, w: 239, h: 184, draw: (g, d) => drawConsole(g, 'mine', d) },
      sudoku: { x: 573,  y: 430, s: 0.46, w: 239, h: 184, draw: (g, d) => drawConsole(g, 'sudoku', d) },
      nono:   { x: 862,  y: 430, s: 0.46, w: 239, h: 184, draw: (g, d) => drawConsole(g, 'nono', d) },
      button: { x: 1151, y: 430, s: 0.55, w: 165, h: 187, draw: drawPress }
    };

    // Cảnh chi tiết: mỗi món phóng to giữa màn hình trong vùng riêng
    const detail = {
      video:  { s: 2.2, w: 640, h: 310 },
      mine:   { s: 2.1, w: 520, h: 400 },
      sudoku: { s: 2.1, w: 520, h: 400 },
      nono:   { s: 2.1, w: 520, h: 400 },
      button: { s: 2.0, w: 300, h: 340 }
    };

    this.ORDER.forEach((name, i) => {
      const L = layout[name];
      // Nhóm món trong khay: vùng nhấn đặt ĐẦU, hình vẽ đặt sau
      const g = group(interior, 'item item-' + name);
      const hit = Draw.el('path', { d: rectD(ox + L.x, L.y, L.w, L.h), 'class': 'hit' }, g);
      place(g, ox + L.x, L.y, L.s, (gg) => L.draw(gg, false));

      // Cảnh chi tiết của món này
      const dx = this.DETAIL_X + i * this.DETAIL_STEP;
      const D = detail[name];
      const dg = group(svg, 'detail detail-' + name);
      const refs = place(dg,
        dx + (1600 - D.w * D.s) / 2, (900 - D.h * D.s) / 2, D.s, (gg) => L.draw(gg, true)) || {};

      items[name] = {
        hit: hit,
        view: { x: dx, y: 0, w: 1600, h: 900 },
        // Tham chiếu cho các giai đoạn sau gắn logic vào (đèn X/O, màn hình, nút, bảng số...)
        parts: refs,
        // Vị trí khung hình của chi tiết trên màn hình thế giới (để gắn lớp HTML nếu cần)
        box: { x: dx + (1600 - D.w * D.s) / 2, y: (900 - D.h * D.s) / 2, w: D.w * D.s, h: D.h * D.s }
      };
    });

    return {
      interior: interior,
      interiorView: { x: ox, y: 0, w: 1600, h: 900 },
      items: items,
      // Đổi đèn thứ i (0 = dò mìn, 1 = Sudoku, 2 = Nonogram) giữa X đỏ và O xanh,
      // ở cả bản thu nhỏ trong khay lẫn bản ở cảnh chi tiết
      // Đổi chữ trên bảng số của nút vô dụng ở cả hai bản
      setDigits(str) { allDigits.forEach((t) => { t.textContent = str; }); },
      setLamp(i, solved) {
        videoLamps.forEach((set) => {
          const l = set[i];
          l.x1.style.display = l.x2.style.display = solved ? 'none' : '';
          l.o.style.display = solved ? '' : 'none';
        });
      }
    };
  }
};
