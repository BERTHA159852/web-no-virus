/* ============================================================
   cheats.js  -  CHEAT CODE để thử nhanh (chỉ dùng khi làm game).
   >>> KHI XONG: xóa file này VÀ xóa dòng <script src="js/cheats.js"> trong index.html. <<<
   Không file nào khác tham chiếu tới nó, nên xóa là sạch.

   Phím tắt (chỉ hoạt động khi đang trong phòng; phím F, không đụng tới phím chơi):
     F2  Tự giải mini game đang mở (dò mìn / Sudoku / Nonogram), đi đúng luồng thắng thật
         (phụ đề "game dễ", đèn đổi O xanh lục, tự thoát về hộp...).
     F3  Đánh dấu CẢ 3 mini game là đã giải ngay lập tức (đèn đổi O xanh lục),
         để thử thẳng nút PHÁT của máy video.

   Cách làm: giả lập chuột bấm lên đúng các ô/nút của game (giống người chơi thật),
   nên không cần sửa bất kỳ file game nào.
   ============================================================ */

(function () {
  const room = () => (Scenes.current === Scenes._registry.room ? Scenes._registry.room : null);

  // Một cú bấm chuột đầy đủ (nhấn + nhả) lên phần tử el. button: 0 = trái, 2 = phải
  const click = (el, button) => {
    const o = { bubbles: true, cancelable: true, button: button || 0 };
    el.dispatchEvent(new MouseEvent('mousedown', o));
    el.dispatchEvent(new MouseEvent('mouseup', o));
  };
  // Bấm nút vật lý của máy (nút dùng sự kiện click)
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const cell = (parts, i) => parts.grid.querySelector('[data-i="' + i + '"]');

  /* ---------- Dò mìn: mở mọi ô an toàn ---------- */
  const solveMine = (R) => {
    const S = R._mine.state, parts = R._dev.items.mine.parts;
    if (!S.game || S.over || S.busy) return;
    press(parts.buttons.open);                              // nhả nút cờ (nếu đang nhấn)
    const g = S.game, mines = S.board.mines;
    if (!g.started) click(cell(parts, S.board.start));      // lần bấm đầu phải là ô start
    for (let i = 0; i < Minesweeper.N; i++) {
      if (mines[i] || g.revealed[i]) continue;
      if (g.flagged[i]) click(cell(parts, i), 2);           // cờ cắm nhầm ô an toàn: gỡ trước
      click(cell(parts, i));
    }
  };

  /* ---------- Sudoku: điền đúng mọi ô còn thiếu/sai ---------- */
  const solveSudoku = (R) => {
    const S = R._sudoku.state, parts = R._dev.items.sudoku.parts;
    if (!S.game || S.over || S.busy) return;
    const sol = S.board.solution;
    for (let i = 0; i < Sudoku.N; i++) {
      if (S.game.isGiven(i) || S.game.values[i] === sol[i]) continue;
      click(cell(parts, i));                                // chọn ô
      press(parts.buttons.nums[sol[i]]);                    // bấm nút số
    }
  };

  /* ---------- Nonogram: xóa ô đen sai, tô ô đen còn thiếu ---------- */
  const solveNono = (R) => {
    const S = R._nono.state, parts = R._dev.items.nono.parts;
    if (!S.game || S.over || S.busy) return;
    const sol = S.board.solution, cells = S.game.cells;
    press(parts.buttons.black);                             // nhả nút X: chuột trái = tô đen
    for (let i = 0; i < sol.length; i++) {                  // 1) ô đen nhầm: bấm lại để xóa
      if (!sol[i] && cells[i] === 1) click(cell(parts, i));
    }
    for (let i = 0; i < sol.length; i++) {                  // 2) ô cần đen mà chưa đen (kể cả đang là X)
      if (sol[i] && cells[i] !== 1) click(cell(parts, i));
    }
  };

  const solvers = { mine: solveMine, sudoku: solveSudoku, nono: solveNono };

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' && e.key !== 'F3') return;
    const R = room();
    if (!R) return;
    e.preventDefault();
    if (State.isLocked()) return;                           // đang chuyển cảnh/phụ đề khóa: bấm lại sau

    if (e.key === 'F2') {
      if (R._state === 'item' && solvers[R._item]) solvers[R._item](R);
    } else {
      State.solved.mine = State.solved.sudoku = State.solved.nono = true;
      R._syncLamps();
    }
  }, true);
})();
