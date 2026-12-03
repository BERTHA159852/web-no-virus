/* ============================================================
   games/nonogram-ui.js  -  Giao diện của máy Nonogram (vẽ bằng SVG, gắn vào màn hình
   của máy trong cảnh chi tiết). Luật chơi nằm ở nonogram.js; file này chỉ lo:
     - vẽ lưới 10x10 cùng dãy số gợi ý (bên trái và phía trên)
     - chuột: trái = tô đen, phải = đánh X (kéo chuột để tô liền nhiều ô)
     - 3 nút vật lý: reset, ô đen, X (nút X nhấn xuống thì trái/phải đổi công dụng,
       giống nút cắm cờ của dò mìn; nút ô đen hoặc bấm lại nút X thì nhả lên)
     - điền sai quá 3 ô thì báo đỏ rồi tự reset; thắng; phụ đề "game dễ"

   Quy ước tuyến:
     VI: reset giữ NGUYÊN đề; thắng xong thì máy khóa hẳn.
     EN: reset tạo đề MỚI; thắng xong vẫn bấm reset để chơi đề mới.
   ============================================================ */

const NonoUI = {

  CELL: 24,            // cỡ một ô (đơn vị máy); 10 ô = 240
  SLOT: 15,            // bề rộng/cao một ô chữ gợi ý; tối đa 5 số mỗi dòng = 75
  OX: 117, OY: 117,    // góc trên trái của lưới (chừa chỗ cho số gợi ý bên trái và phía trên)

  // parts = Devices...items.nono.parts: { screen, buttons: {reset, black, cross}, grid }
  // onWin: hàm gọi khi thắng (room.js dùng để tự thoát về hộp)
  create(parts, onWin) {
    const CELL = this.CELL, SLOT = this.SLOT, OX = this.OX, OY = this.OY;
    const NG = Nonogram, W = NG.W;
    const grid = parts.grid, btn = parts.buttons;

    const S = {
      board: null, game: null,
      xMode: false,        // nút X đang nhấn: trái/phải đổi công dụng
      over: false,         // ván đã thắng
      busy: false,         // đang báo đỏ (thua)
      resetCount: 0,       // số lần reset (kể cả tự reset khi thua) -> điều kiện phụ đề ở VI
      everSolved: false,   // đã từng thắng (phụ đề "game dễ" chỉ xét ở lần thắng đầu)
      drag: null,          // đang kéo chuột: { type, value } hoặc null
      locks: 0, timers: []
    };

    /* ---------- Dãy số gợi ý (vẽ lại mỗi khi có đề mới) ---------- */
    const clueLayer = Draw.el('g', null, grid);
    const drawClues = () => {
      while (clueLayer.firstChild) clueLayer.removeChild(clueLayer.firstChild);
      S.board.rowClues.forEach((cl, r) => {
        cl.forEach((n, k) => {
          const t = Draw.el('text', {
            x: OX - SLOT / 2 - 2 - (cl.length - 1 - k) * SLOT, y: OY + r * CELL + 16,
            'font-size': 13, 'text-anchor': 'middle', 'class': 'ng-clue'
          }, clueLayer);
          t.textContent = String(n);
        });
      });
      S.board.colClues.forEach((cl, c) => {
        cl.forEach((n, k) => {
          const t = Draw.el('text', {
            x: OX + c * CELL + CELL / 2, y: OY - 5 - (cl.length - 1 - k) * SLOT,
            'font-size': 13, 'text-anchor': 'middle', 'class': 'ng-clue'
          }, clueLayer);
          t.textContent = String(n);
        });
      });
    };

    /* ---------- Dựng lưới 100 ô ---------- */
    const cells = [];
    for (let i = 0; i < NG.N; i++) {
      const x = OX + (i % W) * CELL, y = OY + Math.floor(i / W) * CELL;
      const g = Draw.el('g', null, grid);
      const rect = Draw.el('rect', { x: x, y: y, width: CELL, height: CELL, 'class': 'ng-cell', 'data-i': i }, g);
      const mark = Draw.el('path', {
        d: 'M' + (x + 6) + ' ' + (y + 6) + 'L' + (x + CELL - 6) + ' ' + (y + CELL - 6) +
           'M' + (x + CELL - 6) + ' ' + (y + 6) + 'L' + (x + 6) + ' ' + (y + CELL - 6),
        'class': 'ng-x'
      }, g);
      mark.style.display = 'none';
      cells.push({ rect: rect, mark: mark });
    }
    // Đường kẻ đậm sau mỗi 5 ô để dễ đếm (không nhận chuột)
    [0, 5, 10].forEach((k) => {
      Draw.el('path', { d: 'M' + (OX + k * CELL) + ' ' + OY + 'V' + (OY + 10 * CELL), 'class': 'ng-guide' }, grid);
      Draw.el('path', { d: 'M' + OX + ' ' + (OY + k * CELL) + 'H' + (OX + 10 * CELL), 'class': 'ng-guide' }, grid);
    });

    /* ---------- Vẽ lại theo trạng thái ---------- */
    const paint = () => {
      const g = S.game;
      for (let i = 0; i < NG.N; i++) {
        const v = g.cells[i];
        cells[i].rect.setAttribute('class', 'ng-cell' + (v === 1 ? ' black' : ''));
        cells[i].mark.style.display = (v === 2) ? '' : 'none';
      }
    };

    // Bật/tắt khả năng nhận click của lưới và các nút theo hoàn cảnh
    const refresh = () => {
      const vi = State.lang !== 'en';
      const live = !S.over && !S.busy;
      grid.classList.toggle('active', live);
      btn.reset.classList.toggle('btn-on', !S.busy && !(S.over && vi));
      btn.black.classList.toggle('btn-on', live);
      btn.cross.classList.toggle('btn-on', live);
      btn.cross.classList.toggle('pressed', S.xMode);
    };

    /* ---------- Thua / thắng / reset ---------- */
    const lock = () => { S.locks++; State.lock(); };
    const unlock = () => { if (S.locks > 0) { S.locks--; State.unlock(); } };

    const newGame = () => {
      S.game = new NG.Game(S.board);
      S.xMode = false;
      S.over = false;
      S.drag = null;
      drawClues(); paint(); refresh();
    };

    // Reset: VI giữ nguyên đề, EN tạo đề mới
    const doReset = () => {
      S.resetCount++;
      if (State.lang === 'en') S.board = NG.generate();
      newGame();
    };

    const lose = () => {
      S.busy = true; S.drag = null; lock(); refresh();
      parts.screen.classList.add('flash');
      S.timers.push(setTimeout(() => {
        parts.screen.classList.remove('flash');
        S.busy = false;
        unlock();
        doReset();                  // điền sai quá 3 ô = tự reset (tính như một lần reset)
      }, 700));
    };

    const win = () => {
      S.over = true; S.drag = null;
      paint(); refresh();
      State.solved.nono = true;
      const first = !S.everSolved;
      S.everSolved = true;
      // Phụ đề "game dễ": chỉ ở lần thắng đầu, chưa từng đánh X trong ván đó;
      // ở VI còn đòi chưa reset lần nào (giống dò mìn)
      const noReset = State.lang === 'en' || S.resetCount === 0;
      if (first && S.game.xPlaced === 0 && noReset) {
        const list = I18N[State.lang === 'en' ? 'en' : 'vi'].sub.easy;
        UI.subtitle(list[Math.floor(Math.random() * list.length)]);
      }
      if (onWin) S.timers.push(setTimeout(onWin, 900));   // chờ 0,9s rồi thoát giao diện
    };

    // Sau mỗi thay đổi: kiểm tra thua / thắng. Trả về true nếu ván đã kết thúc.
    const afterChange = () => {
      paint();
      if (S.game.wrongCount() > 3) { lose(); return true; }
      if (S.game.won()) { win(); return true; }
      return false;
    };

    /* ---------- Chuột trên lưới ---------- */
    const idxOf = (el) => (el && el.getAttribute && el.classList && el.classList.contains('ng-cell'))
      ? Number(el.getAttribute('data-i')) : -1;
    const canAct = () => !S.over && !S.busy && !State.isLocked();

    // Loại nét của nút chuột: mặc định trái = đen, phải = X; nút X nhấn xuống thì đổi ngược
    const typeOf = (button) => {
      const leftIsBlack = !S.xMode;
      return ((button === 0) === leftIsBlack) ? 1 : 2;
    };

    // Áp một nét lên ô i. Tô thêm chỉ vào ô TRỐNG; xóa chỉ ở ô cùng loại.
    const applyTo = (i, type, value) => {
      const cur = S.game.cells[i];
      if (value !== 0 && cur !== 0) return false;
      if (value === 0 && cur !== type) return false;
      return S.game.set(i, value);
    };

    grid.addEventListener('mousedown', (e) => {
      const i = idxOf(e.target);
      if (i < 0 || (e.button !== 0 && e.button !== 2) || !canAct() || S.drag) return;
      e.preventDefault();
      const type = typeOf(e.button);
      const cur = S.game.cells[i];
      // Bấm vào ô đã có đúng loại nét này -> xóa; ngược lại -> tô (đè lên loại khác nếu cần)
      let value = (cur === type) ? 0 : type;
      if (value !== 0 && cur !== 0) S.game.cells[i] = 0;      // đổi đen <-> X trực tiếp
      S.drag = { type: type, value: value };
      applyTo(i, type, value);
      afterChange();
    });
    grid.addEventListener('mouseover', (e) => {
      if (!S.drag || !canAct()) return;
      const i = idxOf(e.target);
      if (i < 0) return;
      if (applyTo(i, S.drag.type, S.drag.value)) afterChange();
    });
    const onUp = () => { S.drag = null; };
    window.addEventListener('mouseup', onUp);
    window.addEventListener('blur', onUp);

    /* ---------- 3 nút vật lý ---------- */
    btn.reset.addEventListener('click', () => {
      if (S.busy || State.isLocked()) return;
      if (S.over && State.lang !== 'en') return;
      doReset();
    });
    btn.cross.addEventListener('click', () => {
      if (S.over || S.busy || State.isLocked()) return;
      S.xMode = !S.xMode; refresh();               // bấm lại để nhả lên
    });
    btn.black.addEventListener('click', () => {
      if (S.over || S.busy || State.isLocked()) return;
      S.xMode = false; refresh();
    });

    return {
      state: S,
      paint: paint,          // (cho kiểm thử) vẽ lại sau khi chỉnh trạng thái trực tiếp
      // Gọi trước khi vào cảnh chi tiết: lần đầu thì tạo đề
      ensure() {
        if (!S.board) { S.board = NG.generate(); newGame(); }
      },
      dispose() {
        S.timers.forEach(clearTimeout);
        while (S.locks > 0) unlock();
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('blur', onUp);
      }
    };
  }
};
