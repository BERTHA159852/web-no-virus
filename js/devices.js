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

    // Máy phát video: 640 x 220. Bên phải có 3 đèn tín hiệu, mỗi đèn một dấu X đỏ
    const drawVideo = (gg) => {
      rect(gg, 0, 0, 640, 220, 'c-metal');
      rect(gg, 20, 20, 400, 180, 'c-screen');
      shape(gg, [[40, 40], [130, 40], [40, 110], [40, 40]], 'c-glare');
      const lamps = [55, 110, 165].map((y) => {
        const lamp = circ(gg, 520, y, 24, 'c-lamp');
        const x1 = shape(gg, [[507, y - 13], [533, y + 13]], 'c-x-red');
        const x2 = shape(gg, [[533, y - 13], [507, y + 13]], 'c-x-red');
        return { cx: 520, cy: y, lamp: lamp, x1: x1, x2: x2 };
      });
      return { lamps: lamps };
    };

    // Máy chơi game: 400 x 360. Màn hình ở trên, nút vật lý ở dưới.
    // kind: 'mine' | 'sudoku' | 'nono'
    const drawConsole = (gg, kind) => {
      rect(gg, 0, 0, 400, 360, 'c-metal');
      const screen = rect(gg, 30, 30, 340, 190, 'c-screen');
      // Chữ tạm trên màn hình; giai đoạn 4-6 sẽ thay bằng chính trò chơi
      const names = { mine: 'MINESWEEPER', sudoku: 'SUDOKU', nono: 'NONOGRAM' };
      text(gg, 200, 135, names[kind], 24, 'c-screen-text');

      const press = (x, y, r) => circ(gg, x, y, r, 'c-btn');
      const btn = {};
      const resetGlyph = (x, y) => {
        glyph(gg, 'M' + (x + 9) + ' ' + (y - 4) + 'A10 10 0 1 0 ' + (x + 10) + ' ' + (y + 4), 'c-glyph');
        glyph(gg, 'M' + (x + 9) + ' ' + (y - 4) + 'V' + (y - 12) + 'M' + (x + 9) + ' ' + (y - 4) + 'H' + (x + 1), 'c-glyph');
      };

      if (kind === 'mine') {
        btn.reset = press(80, 290, 24);   resetGlyph(80, 290);
        btn.flag = press(200, 290, 24);
        glyph(gg, 'M196 303V277', 'c-glyph');
        shape(gg, [[196, 277], [212, 284], [196, 291], [196, 277]], 'c-flag');
        btn.open = press(320, 290, 24);
        glyph(gg, 'M311 281H329V299H311Z', 'c-glyph');
      } else if (kind === 'nono') {
        btn.reset = press(80, 290, 24);   resetGlyph(80, 290);
        btn.black = press(200, 290, 24);
        shape(gg, [[190, 280], [210, 280], [210, 300], [190, 300], [190, 280]], 'c-ink-fill');
        btn.cross = press(320, 290, 24);
        glyph(gg, 'M310 280L330 300M330 280L310 300', 'c-glyph');
      } else {   // sudoku: nút reset + 10 nút số 0..9 (hai hàng, mỗi hàng 5 số)
        btn.reset = press(45, 290, 22);   resetGlyph(45, 290);
        btn.nums = [];
        for (let i = 0; i < 10; i++) {
          const x = 125 + (i % 5) * 55;
          const y = i < 5 ? 262 : 320;
          btn.nums.push(press(x, y, 19));
          text(gg, x, y + 6, String(i), 18, 'c-btn-text');
        }
      }
      return { screen: screen, buttons: btn };
    };

    // Thiết bị "Useless button": 300 x 340. Bảng số trên cùng, chữ khắc, nút to ở dưới
    const drawPress = (gg) => {
      rect(gg, 0, 0, 300, 340, 'c-metal');
      rect(gg, 40, 30, 220, 90, 'c-screen');
      // VI bắt đầu từ 00, EN bắt đầu từ 49 (giai đoạn 7 sẽ làm cho số đếm chạy)
      const digits = text(gg, 150, 100, State.lang === 'en' ? '49' : '00', 64, 'c-led');
      text(gg, 150, 160, 'Useless button', 20, 'c-engrave');
      circ(gg, 150, 250, 56, 'c-btn-ring');
      const button = circ(gg, 150, 250, 44, 'c-btn-red');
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
    [[620, 370], [800, 670], [980, 970]].forEach((c) => {
      glyph(interior, 'M' + (ox + c[0]) + ' 356V396H' + (ox + c[1]) + 'V430', 'c-cable');
    });

    const items = {};
    const layout = {
      video:  { x: 544,  y: 180, s: 0.8, w: 512, h: 176, draw: drawVideo },
      mine:   { x: 250,  y: 430, s: 0.6, w: 240, h: 216, draw: (g) => drawConsole(g, 'mine') },
      sudoku: { x: 550,  y: 430, s: 0.6, w: 240, h: 216, draw: (g) => drawConsole(g, 'sudoku') },
      nono:   { x: 850,  y: 430, s: 0.6, w: 240, h: 216, draw: (g) => drawConsole(g, 'nono') },
      button: { x: 1170, y: 430, s: 0.6, w: 180, h: 204, draw: drawPress }
    };

    // Cảnh chi tiết: mỗi món phóng to giữa màn hình trong vùng riêng
    const detail = {
      video:  { s: 2.2, w: 640, h: 220 },
      mine:   { s: 1.6, w: 400, h: 360 },
      sudoku: { s: 1.6, w: 400, h: 360 },
      nono:   { s: 1.6, w: 400, h: 360 },
      button: { s: 2.0, w: 300, h: 340 }
    };

    this.ORDER.forEach((name, i) => {
      const L = layout[name];
      // Nhóm món trong khay: vùng nhấn đặt ĐẦU, hình vẽ đặt sau
      const g = group(interior, 'item item-' + name);
      const hit = Draw.el('path', { d: rectD(ox + L.x, L.y, L.w, L.h), 'class': 'hit' }, g);
      place(g, ox + L.x, L.y, L.s, L.draw);

      // Cảnh chi tiết của món này
      const dx = this.DETAIL_X + i * this.DETAIL_STEP;
      const D = detail[name];
      const dg = group(svg, 'detail detail-' + name);
      const refs = place(dg,
        dx + (1600 - D.w * D.s) / 2, (900 - D.h * D.s) / 2, D.s, L.draw) || {};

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
      items: items
    };
  }
};
