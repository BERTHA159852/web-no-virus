/* ============================================================
   games/sudoku.js  -  LOGIC THUẦN của Sudoku (không đụng tới giao diện).
   Bảng 9x9, ô được đánh số idx = hàng * 9 + cột (0..80). Giá trị 0 = ô trống.

     Sudoku.generate()        -> { puzzle, solution, candidates, givens }
     Sudoku.solveBySingles(p) -> bảng đã giải (hoặc null nếu quy tắc cơ bản không giải hết)
     Sudoku.Game(board)       -> một ván chơi (đặt số, xóa số, đếm ô sai, thắng)

   ĐỘ KHÓ: TRUNG BÌNH. Mỗi đề có đúng 34 ô gốc và được kiểm tra là giải được
   CHỈ BẰNG HAI QUY TẮC CƠ BẢN (không bao giờ phải đoán mò):
     1) "Ô duy nhất"   : một ô chỉ còn đúng 1 số có thể điền.
     2) "Số duy nhất"  : trong một hàng / cột / khối 3x3, một số chỉ còn đúng 1 chỗ điền được.
   Nếu giải hết bằng hai quy tắc này thì đáp án chắc chắn là DUY NHẤT.

   SỐ ỨNG VIÊN (nút bút chì): với mỗi ô trống, các số không trùng hàng/cột/khối với
   CÁC Ô GỐC. Chỉ tính MỘT LẦN từ đề ban đầu; người chơi điền thêm số thì không cập nhật.
   ============================================================ */

const Sudoku = (function () {
  const N = 81, GIVENS = 34, FULL = 0x1FF;   // FULL: 9 bit, bit d-1 bật = số d còn khả năng

  // Danh sách 3 nhóm (hàng, cột, khối) chứa mỗi ô, và các ô "cùng nhóm" (peers)
  const UNITS = [];                           // 27 nhóm, mỗi nhóm là 9 chỉ số ô
  for (let r = 0; r < 9; r++) { const u = []; for (let c = 0; c < 9; c++) u.push(r * 9 + c); UNITS.push(u); }
  for (let c = 0; c < 9; c++) { const u = []; for (let r = 0; r < 9; r++) u.push(r * 9 + c); UNITS.push(u); }
  for (let b = 0; b < 9; b++) {
    const u = [], r0 = Math.floor(b / 3) * 3, c0 = (b % 3) * 3;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) u.push((r0 + r) * 9 + c0 + c);
    UNITS.push(u);
  }
  const PEERS = [];
  for (let i = 0; i < N; i++) {
    const set = new Set();
    UNITS.forEach((u) => { if (u.indexOf(i) >= 0) u.forEach((j) => { if (j !== i) set.add(j); }); });
    PEERS.push(Array.from(set));
  }

  const bitCount = (m) => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; };

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- Bảng đầy đủ ngẫu nhiên ----------
     Lấy mẫu chuẩn (r*3 + r/3 + c) % 9 rồi xáo: đổi nhãn số, hoán đổi hàng trong cùng dải,
     hoán đổi các dải, tương tự với cột; xong thì có thể lật ngang (transpose). */
  function randomSolution() {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const band = () => { const o = shuffle([0, 1, 2]); return o; };
    const rows = [], cols = [];
    shuffle([0, 1, 2]).forEach((b) => band().forEach((k) => rows.push(b * 3 + k)));
    shuffle([0, 1, 2]).forEach((b) => band().forEach((k) => cols.push(b * 3 + k)));
    const flip = Math.random() < 0.5;
    const out = new Int8Array(N);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const v = digits[(rows[r] * 3 + Math.floor(rows[r] / 3) + cols[c]) % 9];
        if (flip) out[c * 9 + r] = v; else out[r * 9 + c] = v;
      }
    }
    return out;
  }

  /* ---------- Bộ giải bằng quy tắc cơ bản ----------
     Trả về bảng đã giải hoặc null nếu kẹt (cần quy tắc cao hơn hoặc có nhiều đáp án / vô nghiệm). */
  function solveBySingles(puzzle) {
    const v = Int8Array.from(puzzle);
    const cand = new Int16Array(N);
    for (let i = 0; i < N; i++) cand[i] = v[i] ? 0 : FULL;
    // Loại các số đã có trong hàng/cột/khối
    for (let i = 0; i < N; i++) {
      if (!v[i]) continue;
      const bit = 1 << (v[i] - 1);
      for (let k = 0; k < PEERS[i].length; k++) {
        const j = PEERS[i][k];
        if (v[j] === v[i]) return null;          // đề sai: hai số giống nhau cùng nhóm
        cand[j] &= ~bit;
      }
    }
    const place = (i, d) => {
      v[i] = d; cand[i] = 0;
      const bit = 1 << (d - 1);
      PEERS[i].forEach((j) => { cand[j] &= ~bit; });
    };

    let progress = true;
    while (progress) {
      progress = false;
      // Quy tắc 1: ô duy nhất
      for (let i = 0; i < N; i++) {
        if (v[i]) continue;
        const m = cand[i];
        if (m === 0) return null;                // ô trống mà hết số -> mâu thuẫn
        if ((m & (m - 1)) === 0) { place(i, Math.log2(m) + 1); progress = true; }
      }
      // Quy tắc 2: số duy nhất trong một nhóm
      for (let u = 0; u < UNITS.length; u++) {
        for (let d = 1; d <= 9; d++) {
          const bit = 1 << (d - 1);
          let where = -1, count = 0, has = false;
          for (let k = 0; k < 9; k++) {
            const i = UNITS[u][k];
            if (v[i] === d) { has = true; break; }
            if (cand[i] & bit) { count++; where = i; }
          }
          if (has) continue;
          if (count === 0) return null;
          if (count === 1) { place(where, d); progress = true; }
        }
      }
    }
    for (let i = 0; i < N; i++) if (!v[i]) return null;
    return v;
  }

  /* ---------- Số ứng viên (chỉ tính từ các ô gốc) ----------
     Trả về mảng 81 phần tử; mỗi phần tử là mảng các số (tăng dần) cho ô trống, [] cho ô gốc. */
  function candidates(puzzle) {
    const out = [];
    for (let i = 0; i < N; i++) {
      if (puzzle[i]) { out.push([]); continue; }
      const used = {};
      PEERS[i].forEach((j) => { if (puzzle[j]) used[puzzle[j]] = true; });
      const list = [];
      for (let d = 1; d <= 9; d++) if (!used[d]) list.push(d);
      out.push(list);
    }
    return out;
  }

  /* ---------- Bộ tạo đề ----------
     Xóa dần từng ô (thứ tự ngẫu nhiên); chỉ giữ việc xóa nếu đề vẫn giải được bằng
     quy tắc cơ bản. Dừng khi còn đúng 34 ô gốc. Nếu kẹt sớm thì làm lại từ bảng khác. */
  function generate() {
    for (let attempts = 1; ; attempts++) {
      const solution = randomSolution();
      const puzzle = Int8Array.from(solution);
      let givens = N;
      const order = shuffle(Array.from({ length: N }, (_, i) => i));
      for (let k = 0; k < order.length && givens > GIVENS; k++) {
        const i = order[k], keep = puzzle[i];
        puzzle[i] = 0;
        if (solveBySingles(puzzle)) givens--; else puzzle[i] = keep;
      }
      if (givens === GIVENS) {
        return { puzzle: puzzle, solution: solution, candidates: candidates(puzzle), givens: givens, attempts: attempts };
      }
    }
  }

  /* ---------- Một ván chơi ---------- */
  function Game(board) {
    this.board = board;
    this.values = Int8Array.from(board.puzzle);   // số đang có trên bảng (gốc + người chơi điền)
  }
  Game.prototype.isGiven = function (i) { return this.board.puzzle[i] !== 0; };
  // Điền số d (1..9) vào ô i; d = 0 là xóa. Ô gốc không sửa được. Trả về true nếu có thay đổi.
  Game.prototype.set = function (i, d) {
    if (this.isGiven(i) || d < 0 || d > 9 || this.values[i] === d) return false;
    this.values[i] = d;
    return true;
  };
  // Số ô người chơi điền mà khác đáp án
  Game.prototype.wrongCount = function () {
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (!this.isGiven(i) && this.values[i] !== 0 && this.values[i] !== this.board.solution[i]) n++;
    }
    return n;
  };
  Game.prototype.won = function () {
    for (let i = 0; i < N; i++) if (this.values[i] !== this.board.solution[i]) return false;
    return true;
  };

  return {
    N: N, GIVENS: GIVENS, UNITS: UNITS, PEERS: PEERS,
    generate: generate, solveBySingles: solveBySingles, candidates: candidates, Game: Game
  };
})();

if (typeof module !== 'undefined') module.exports = Sudoku;   // để chạy test bằng Node
