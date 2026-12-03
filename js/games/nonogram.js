/* ============================================================
   games/nonogram.js  -  LOGIC THUẦN của Nonogram (không đụng tới giao diện).
   Bảng 10x10, ô được đánh số idx = hàng * 10 + cột (0..99).

     Nonogram.generate()           -> { solution, rowClues, colClues, rounds, attempts }
     Nonogram.solveByLines(rc, cc) -> { solution, rounds } hoặc null nếu giải bằng logic không hết
     Nonogram.Game(board)          -> một ván chơi (tô đen / đánh X, đếm ô sai, thắng)

   Cách chơi: mỗi hàng/cột có dãy số gợi ý, ví dụ "3 1" nghĩa là có một đoạn 3 ô đen liền
   nhau, rồi (cách ít nhất 1 ô trắng) một ô đen đơn. Tô đúng các ô đen thì hiện ra hình.

   ĐỘ KHÓ: TRUNG BÌNH. Mỗi đề có đúng MỘT đáp án và giải được hoàn toàn bằng logic "từng
   dòng": với một hàng/cột, liệt kê mọi cách xếp hợp lệ còn lại rồi chốt những ô mà mọi cách
   xếp đều đen (hoặc đều trắng). Không bao giờ phải đoán mò. (Giải được bằng cách này thì
   đáp án chắc chắn là duy nhất.)

   Trạng thái một ô của người chơi: 0 = trống, 1 = tô đen, 2 = đánh X (đánh dấu "chắc chắn trắng").
   ============================================================ */

const Nonogram = (function () {
  const W = 10, H = 10, N = W * H;
  const MAX_CLUES = 5;                       // một dòng 10 ô có tối đa 5 đoạn đen (1 1 1 1 1)

  // Dãy số gợi ý của một dòng (mảng 0/1); dòng không có ô đen -> [0]
  function lineClue(cells) {
    const out = []; let run = 0;
    for (let k = 0; k < cells.length; k++) {
      if (cells[k]) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out.length ? out : [0];
  }

  function cluesOf(solution) {
    const rowClues = [], colClues = [];
    for (let r = 0; r < H; r++) rowClues.push(lineClue(Array.from(solution.slice(r * W, r * W + W))));
    for (let c = 0; c < W; c++) { const col = []; for (let r = 0; r < H; r++) col.push(solution[r * W + c]); colClues.push(lineClue(col)); }
    return { rowClues: rowClues, colClues: colClues };
  }

  /* ---------- Mọi cách xếp hợp lệ của một dòng (nhớ lại để khỏi tính lặp) ----------
     Mỗi cách xếp là mảng 10 phần tử: 1 = đen, 2 = trắng. */
  const cache = {};
  function arrangements(clue) {
    const key = clue.join(',');
    if (cache[key]) return cache[key];
    const out = [], n = W;
    const cur = new Array(n).fill(2);
    function rec(k, pos) {                   // đặt đoạn thứ k bắt đầu từ vị trí >= pos
      if (k === clue.length) { out.push(cur.slice()); return; }
      // chỗ cần để đặt các đoạn còn lại (mỗi đoạn + 1 ô trắng ngăn cách)
      let need = 0; for (let j = k; j < clue.length; j++) need += clue[j] + (j > k ? 1 : 0);
      for (let s = pos; s + need <= n; s++) {
        for (let t = 0; t < clue[k]; t++) cur[s + t] = 1;
        rec(k + 1, s + clue[k] + 1);
        for (let t = 0; t < clue[k]; t++) cur[s + t] = 2;
      }
    }
    if (clue.length === 1 && clue[0] === 0) out.push(cur.slice());   // dòng trống
    else rec(0, 0);
    cache[key] = out;
    return out;
  }

  /* ---------- Bộ giải bằng logic từng dòng ----------
     Trả về { solution, rounds } hoặc null nếu kẹt / mâu thuẫn.
     rounds = số vòng quét (đề càng khó thì càng nhiều vòng). */
  function solveByLines(rowClues, colClues) {
    const g = new Uint8Array(N);             // 0 chưa biết, 1 đen, 2 trắng
    let rounds = 0, progress = true;

    // Xử lý một dòng: thu hẹp các cách xếp rồi chốt các ô chắc chắn. Trả về -1 nếu mâu thuẫn.
    function solveLine(clue, getCell, setCell) {
      const arrs = arrangements(clue), cur = [];
      for (let k = 0; k < W; k++) cur.push(getCell(k));
      let sure = null, changed = 0;
      for (let a = 0; a < arrs.length; a++) {
        const arr = arrs[a]; let ok = true;
        for (let k = 0; k < W; k++) if (cur[k] && cur[k] !== arr[k]) { ok = false; break; }
        if (!ok) continue;
        if (!sure) sure = arr.slice();
        else for (let k = 0; k < W; k++) if (sure[k] !== arr[k]) sure[k] = 0;
      }
      if (!sure) return -1;
      for (let k = 0; k < W; k++) if (sure[k] && !cur[k]) { setCell(k, sure[k]); changed++; }
      return changed;
    }

    while (progress) {
      progress = false; rounds++;
      for (let r = 0; r < H; r++) {
        const res = solveLine(rowClues[r], (k) => g[r * W + k], (k, v) => { g[r * W + k] = v; });
        if (res < 0) return null; if (res > 0) progress = true;
      }
      for (let c = 0; c < W; c++) {
        const res = solveLine(colClues[c], (k) => g[k * W + c], (k, v) => { g[k * W + c] = v; });
        if (res < 0) return null; if (res > 0) progress = true;
      }
    }
    const sol = new Uint8Array(N);
    for (let i = 0; i < N; i++) { if (!g[i]) return null; sol[i] = g[i] === 1 ? 1 : 0; }
    return { solution: sol, rounds: rounds - 1 };   // vòng cuối chỉ để xác nhận không còn gì mới
  }

  /* ---------- Bộ tạo đề ----------
     Rải ô đen ngẫu nhiên (khoảng 52-62%), giữ lại nếu: mọi dòng có ô đen, mỗi dòng không quá
     5 đoạn gợi ý, giải được hoàn toàn bằng logic từng dòng, và cần ít nhất 3 vòng quét
     (để không quá dễ). Các đề không đạt thì bỏ và tạo lại. */
  function generate() {
    for (let attempts = 1; ; attempts++) {
      const p = 0.52 + Math.random() * 0.10;
      const sol = new Uint8Array(N);
      for (let i = 0; i < N; i++) sol[i] = Math.random() < p ? 1 : 0;
      const cl = cluesOf(sol);
      const lines = cl.rowClues.concat(cl.colClues);
      if (lines.some((c) => c[0] === 0 || c.length > MAX_CLUES)) continue;
      const res = solveByLines(cl.rowClues, cl.colClues);
      if (!res || res.rounds < 3) continue;
      return { solution: sol, rowClues: cl.rowClues, colClues: cl.colClues, rounds: res.rounds, attempts: attempts };
    }
  }

  /* ---------- Một ván chơi ---------- */
  function Game(board) {
    this.board = board;
    this.cells = new Uint8Array(N);          // trạng thái từng ô: 0 trống, 1 đen, 2 X
    this.xPlaced = 0;                        // tổng số lần đánh X (cho phụ đề "game dễ")
  }
  // Đặt trạng thái v (0, 1, 2) cho ô i. Trả về true nếu có thay đổi.
  Game.prototype.set = function (i, v) {
    if (i < 0 || i >= N || v < 0 || v > 2 || this.cells[i] === v) return false;
    this.cells[i] = v;
    if (v === 2) this.xPlaced++;
    return true;
  };
  // Số ô sai: tô đen nhầm ô trắng, hoặc đánh X nhầm ô đen
  Game.prototype.wrongCount = function () {
    let n = 0;
    for (let i = 0; i < N; i++) {
      const s = this.board.solution[i], c = this.cells[i];
      if ((c === 1 && !s) || (c === 2 && s)) n++;
    }
    return n;
  };
  // Thắng: các ô đen của người chơi khớp đúng đáp án (dấu X không ảnh hưởng)
  Game.prototype.won = function () {
    for (let i = 0; i < N; i++) if ((this.cells[i] === 1) !== !!this.board.solution[i]) return false;
    return true;
  };

  return { W: W, H: H, N: N, cluesOf: cluesOf, solveByLines: solveByLines, generate: generate, Game: Game };
})();

if (typeof module !== 'undefined') module.exports = Nonogram;   // để chạy test bằng Node
