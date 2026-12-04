/* ============================================================
   games/sudoku-ui.js  -  Giao diện của máy Sudoku (vẽ bằng SVG, gắn vào màn hình
   của máy trong cảnh chi tiết). Luật chơi nằm ở sudoku.js; file này chỉ lo:
     - vẽ lưới 9x9: số gốc (ĐỎ), số người chơi điền, số ứng viên (chữ nhỏ)
     - chọn ô bằng chuột, nhập số bằng 10 nút trên máy hoặc bằng bàn phím
     - nút 0 = XÓA số đã điền; nút bút chì = bật/tắt hiện số ứng viên
     - điền sai quá 3 ô thì báo đỏ rồi tự reset; thắng; phụ đề "game dễ"

   Quy ước tuyến:
     VI: reset giữ NGUYÊN đề; bút chì mặc định TẮT; giải xong mà chưa từng bật bút chì
         thì hiện phụ đề; thắng xong thì máy khóa hẳn.
     EN: reset tạo đề MỚI; bút chì mặc định BẬT lần đầu; tắt bút chì thì reset sang đề mới
         và bút chì VẪN TẮT (giữ nguyên qua các lần reset); thắng mà chưa bật bút chì ở đề
         đó thì có phụ đề "game dễ"; thắng xong vẫn bấm reset để chơi đề mới.

   Số ứng viên chỉ được tính MỘT LẦN từ các ô gốc (xem sudoku.js), nên khi người chơi
   điền thêm số, các số ứng viên ở ô khác KHÔNG tự cập nhật.
   ============================================================ */

const SudokuUI = {

  CELL: 36,            // cỡ một ô (đơn vị máy); 9 ô = 324, vừa màn hình vuông 340
  OX: 38, OY: 38,      // góc trên trái của lưới trên màn hình

  // parts = Devices...items.sudoku.parts: { screen, buttons: {reset, pencil, nums[0..9]}, grid }
  // onWin: hàm gọi khi thắng (room.js dùng để tự thoát về hộp)
  // isActive: hàm cho biết người chơi có đang đứng trong cảnh máy Sudoku không (để nhận phím)
  create(parts, onWin, isActive) {
    const CELL = this.CELL, OX = this.OX, OY = this.OY;
    const SU = Sudoku;
    const grid = parts.grid, btn = parts.buttons;

    const S = {
      board: null, game: null,
      sel: -1,             // ô đang chọn (-1: chưa chọn)
      pencil: null,        // đang hiện số ứng viên (null: chưa khởi tạo; EN bật sẵn lần đầu, sau đó GIỮ NGUYÊN qua các lần reset)
      pencilEver: false,   // VI: đã từng bật bút chì (điều kiện phụ đề)
      pencilBoard: false,  // EN: bút chì đã bật ở đề hiện tại (điều kiện phụ đề)
      over: false,         // ván đã thắng
      busy: false,         // đang báo đỏ (điền sai quá 3 ô)
      everSolved: false,   // đã từng thắng (phụ đề chỉ xét ở lần thắng đầu)
      locks: 0, timers: []
    };

    /* ---------- Dựng lưới 81 ô ---------- */
    const cells = [];
    for (let i = 0; i < SU.N; i++) {
      const x = OX + (i % 9) * CELL, y = OY + Math.floor(i / 9) * CELL;
      const g = Draw.el('g', null, grid);
      const rect = Draw.el('rect', { x: x, y: y, width: CELL, height: CELL, 'class': 'sg-cell', 'data-i': i }, g);
      // 9 chữ ứng viên nhỏ, xếp 3x3 (số 1 góc trên trái, số 9 góc dưới phải)
      const cands = [];
      for (let d = 1; d <= 9; d++) {
        const t = Draw.el('text', {
          x: x + 6 + ((d - 1) % 3) * 12, y: y + 9 + Math.floor((d - 1) / 3) * 12,
          'font-size': 9, 'text-anchor': 'middle', 'class': 'sg-cand'
        }, g);
        cands.push(t);
      }
      const num = Draw.el('text', { x: x + CELL / 2, y: y + 27, 'font-size': 24, 'text-anchor': 'middle', 'class': 'sg-num' }, g);
      cells.push({ rect: rect, cands: cands, num: num });
    }
    // Đường kẻ đậm ngăn các khối 3x3 (không nhận chuột)
    for (let k = 0; k <= 3; k++) {
      const p = k * 3 * CELL, len = 9 * CELL;
      Draw.el('path', { d: 'M' + (OX + p) + ' ' + OY + 'V' + (OY + len), 'class': 'sg-box' }, grid);
      Draw.el('path', { d: 'M' + OX + ' ' + (OY + p) + 'H' + (OX + len), 'class': 'sg-box' }, grid);
    }

    /* ---------- Vẽ lại theo trạng thái ---------- */
    const paint = () => {
      const g = S.game, b = S.board;
      for (let i = 0; i < SU.N; i++) {
        const c = cells[i], v = g.values[i], given = g.isGiven(i);
        c.rect.setAttribute('class', 'sg-cell' + (i === S.sel ? ' sel' : ''));
        c.num.textContent = v ? String(v) : '';
        c.num.setAttribute('class', 'sg-num' + (given ? ' given' : ''));
        // Ứng viên chỉ hiện ở ô trống khi bút chì bật; danh sách lấy từ đề gốc (không đổi)
        const list = (S.pencil && !v) ? b.candidates[i] : [];
        for (let d = 1; d <= 9; d++) cells[i].cands[d - 1].textContent = list.indexOf(d) >= 0 ? String(d) : '';
      }
    };

    // Bật/tắt khả năng nhận click của lưới và các nút theo hoàn cảnh
    const refresh = () => {
      const vi = State.lang !== 'en';
      const live = !S.over && !S.busy;
      grid.classList.toggle('active', live);
      btn.reset.classList.toggle('btn-on', !S.busy && !(S.over && vi));
      btn.pencil.classList.toggle('btn-on', live);
      btn.pencil.classList.toggle('pressed', S.pencil);
      btn.nums.forEach((n) => n.classList.toggle('btn-on', live));
    };

    /* ---------- Thua / thắng / reset ---------- */
    const lock = () => { S.locks++; State.lock(); };
    const unlock = () => { if (S.locks > 0) { S.locks--; State.unlock(); } };

    const newGame = () => {
      S.game = new SU.Game(S.board);
      S.sel = -1;
      S.over = false;
      if (State.lang === 'en') {
        if (S.pencil === null) S.pencil = true;  // EN: bật sẵn lần đầu; sau đó giữ nguyên trạng thái người chơi đã chọn
        S.pencilBoard = S.pencil;                // đề mới: tính lại xem đã dùng bút chì chưa
      } else {
        S.pencil = false;                        // VI: reset thì tắt lại bút chì
      }
      paint(); refresh();
    };

    // Reset: VI giữ nguyên đề, EN tạo đề mới
    const doReset = () => {
      if (State.lang === 'en') S.board = SU.generate();
      newGame();
    };

    const lose = () => {
      S.busy = true; S.sel = -1; lock(); paint(); refresh();
      parts.screen.classList.add('flash');
      S.timers.push(setTimeout(() => {
        parts.screen.classList.remove('flash');
        S.busy = false;
        unlock();
        doReset();                  // điền sai quá 3 ô = tự reset
      }, 700));
    };

    const win = () => {
      S.over = true; S.sel = -1;
      paint(); refresh();
      State.solved.sudoku = true;
      const first = !S.everSolved;
      S.everSolved = true;
      // Phụ đề "game dễ": chỉ ở lần thắng đầu, và chỉ khi không dùng bút chì:
      //   VI: chưa từng bật bút chì; EN: chưa bật bút chì ở đề này
      //   (tắt bút chì ở EN thì reset sang đề mới, nên không thể xem ứng viên rồi tắt để lấy phụ đề)
      const noPencil = State.lang === 'en' ? !S.pencilBoard : !S.pencilEver;
      if (first && noPencil) {
        const list = I18N[State.lang === 'en' ? 'en' : 'vi'].sub.easy;
        UI.subtitle(list[Math.floor(Math.random() * list.length)]);
      }
      if (onWin) S.timers.push(setTimeout(onWin, 900));   // chờ 0,9s rồi thoát giao diện
    };

    /* ---------- Nhập số ---------- */
    const canAct = () => !S.over && !S.busy && !State.isLocked();

    // d = 1..9 điền số; d = 0 xóa số của ô đang chọn (ô gốc không sửa được)
    const input = (d) => {
      if (!canAct() || S.sel < 0) return;
      if (!S.game.set(S.sel, d)) return;
      paint();
      if (S.game.wrongCount() > 3) { lose(); return; }
      if (S.game.won()) win();
    };

    /* ---------- Chuột trên lưới: chọn ô ---------- */
    grid.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !canAct()) return;
      const t = e.target;
      if (!t || !t.classList || !t.classList.contains('sg-cell')) return;
      e.preventDefault();
      S.sel = Number(t.getAttribute('data-i'));
      paint();
    });

    /* ---------- Bàn phím (chỉ hỗ trợ): số 1-9, 0/Backspace/Delete để xóa, phím mũi tên ---------- */
    const onKey = (e) => {
      if (!isActive || !isActive() || !canAct()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      let handled = true;
      if (e.key >= '0' && e.key <= '9') input(Number(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete') input(0);
      else if (e.key.indexOf('Arrow') === 0) {
        let s = S.sel < 0 ? 40 : S.sel;
        let r = Math.floor(s / 9), c = s % 9;
        if (S.sel >= 0) {
          if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
          if (e.key === 'ArrowDown') r = Math.min(8, r + 1);
          // Trái/phải nối vòng: ở cột cuối bấm phải thì sang cột đầu của hàng dưới,
          // ở cột đầu bấm trái thì sang cột cuối của hàng trên (ô cuối <-> ô đầu nối với nhau)
          if (e.key === 'ArrowLeft') { s = (s + SU.N - 1) % SU.N; r = Math.floor(s / 9); c = s % 9; }
          if (e.key === 'ArrowRight') { s = (s + 1) % SU.N; r = Math.floor(s / 9); c = s % 9; }
        }
        S.sel = r * 9 + c; paint();
      } else handled = false;
      if (handled) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);

    /* ---------- Các nút vật lý ---------- */
    btn.reset.addEventListener('click', () => {
      if (S.busy || State.isLocked()) return;
      if (S.over && State.lang !== 'en') return;
      doReset();
    });
    btn.nums.forEach((n, d) => n.addEventListener('click', () => input(d)));
    btn.pencil.addEventListener('click', () => {
      if (!canAct()) return;
      if (State.lang === 'en') {
        if (S.pencil) {
          // EN: tắt bút chì -> reset màn chơi ngay (đề mới); bút chì VẪN TẮT
          S.pencil = false;
          doReset();
        } else {
          S.pencil = true; S.pencilBoard = true;
          paint(); refresh();
        }
        return;
      }
      S.pencil = !S.pencil;
      if (S.pencil) S.pencilEver = true;
      paint(); refresh();
    });

    return {
      state: S,
      paint: paint,          // (cho kiểm thử) vẽ lại sau khi chỉnh trạng thái trực tiếp
      // Gọi trước khi vào cảnh chi tiết: lần đầu thì tạo đề
      ensure() {
        if (!S.board) { S.board = SU.generate(); newGame(); }
      },
      dispose() {
        S.timers.forEach(clearTimeout);
        while (S.locks > 0) unlock();
        document.removeEventListener('keydown', onKey);
      }
    };
  }
};
