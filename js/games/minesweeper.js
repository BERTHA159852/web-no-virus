/* ============================================================
   games/minesweeper.js  -  LOGIC THUẦN của dò mìn (không đụng tới giao diện).
   Bảng 16x16, 40 mìn. Ô được đánh số idx = hàng * 16 + cột.

     Minesweeper.generate()  -> bảng { mines, counts, start } đảm bảo giải được
                                 bằng logic thuần (no-guess) kể từ ô `start`
     Minesweeper.Game(board) -> một ván chơi trên bảng đó (mở ô, cắm cờ, chord)

   "No-guess" ở đây nghĩa là: chỉ cần hai quy tắc suy luận sau là giải hết,
   không bao giờ phải đoán mò:
     1) Một số đã đủ mìn xung quanh -> các ô còn lại an toàn;
        số ô chưa mở bằng đúng số mìn còn thiếu -> tất cả đều là mìn.
     2) So sánh hai con số: nếu ô chưa mở của số A nằm trọn trong số B
        thì phần chênh lệch của B có đúng (mìn B - mìn A) quả mìn.
   ============================================================ */

const Minesweeper = (function () {
  const W = 16, H = 16, N = W * H, MINES = 40;

  // Danh sách chỉ số các ô láng giềng (tối đa 8 ô)
  const NEIGHBORS = [];
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / W), c = i % W, list = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < H && cc >= 0 && cc < W) list.push(rr * W + cc);
      }
    }
    NEIGHBORS.push(list);
  }

  // Số mìn quanh từng ô
  function computeCounts(mines) {
    const counts = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      let n = 0;
      NEIGHBORS[i].forEach((j) => { if (mines[j]) n++; });
      counts[i] = n;
    }
    return counts;
  }

  /* ---------- Bộ giải bằng logic (dùng để kiểm tra bảng có no-guess không) ----------
     Trả về true nếu giải hết được kể từ ô `start`.
     Mỗi suy luận đều được tự kiểm tra với đáp án thật (assert) để bắt lỗi logic. */
  function isSolvable(mines, counts, start) {
    const state = new Uint8Array(N);   // 0: chưa biết, 1: đã mở, 2: biết chắc là mìn
    let opened = 0;

    function reveal(first) {
      const stack = [first];
      while (stack.length) {
        const i = stack.pop();
        if (state[i] !== 0) continue;
        if (mines[i]) throw new Error('Bộ giải suy luận sai: mở trúng mìn');
        state[i] = 1; opened++;
        if (counts[i] === 0) NEIGHBORS[i].forEach((j) => { if (state[j] === 0) stack.push(j); });
      }
    }
    function markMine(i) {
      if (!mines[i]) throw new Error('Bộ giải suy luận sai: đánh dấu nhầm mìn');
      state[i] = 2;
    }

    reveal(start);
    let progress = true;
    while (progress && opened < N - MINES) {
      progress = false;

      // Lập danh sách ràng buộc từ mọi số đã mở
      const cons = [];
      for (let i = 0; i < N; i++) {
        if (state[i] !== 1 || counts[i] === 0) continue;
        const unk = []; let m = counts[i];
        NEIGHBORS[i].forEach((j) => { if (state[j] === 0) unk.push(j); else if (state[j] === 2) m--; });
        if (unk.length) cons.push({ unk: unk, m: m, set: new Set(unk) });
      }

      // Quy tắc 1
      for (const c of cons) {
        if (c.m === 0) { c.unk.forEach((j) => { if (state[j] === 0) { reveal(j); progress = true; } }); }
        else if (c.m === c.unk.length) { c.unk.forEach((j) => { if (state[j] === 0) { markMine(j); progress = true; } }); }
      }
      if (progress) continue;

      // Quy tắc 2 (so sánh hai ràng buộc)
      outer:
      for (const a of cons) {
        for (const b of cons) {
          if (a === b || a.unk.length >= b.unk.length) continue;
          if (!a.unk.every((j) => b.set.has(j))) continue;
          const diff = b.unk.filter((j) => !a.set.has(j));
          const dm = b.m - a.m;
          if (dm === 0) { diff.forEach((j) => { if (state[j] === 0) reveal(j); }); progress = true; break outer; }
          if (dm === diff.length) { diff.forEach((j) => markMine(j)); progress = true; break outer; }
        }
      }
    }
    return opened === N - MINES;
  }

  /* ---------- Tạo bảng ----------
     Ô `start` được chọn ngẫu nhiên và luôn là ô "0" (cả 8 ô quanh nó đều không có mìn),
     nên bấm vào đó chắc chắn an toàn và mở ra một vùng. Thử lại đến khi bảng no-guess. */
  function generate(rand) {
    const random = rand || Math.random;
    for (let attempt = 1; attempt <= 20000; attempt++) {
      const start = Math.floor(random() * N);
      const banned = new Set([start].concat(NEIGHBORS[start]));
      const pool = [];
      for (let i = 0; i < N; i++) if (!banned.has(i)) pool.push(i);
      // Xáo trộn và lấy 40 ô đầu làm mìn
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      const mines = new Uint8Array(N);
      for (let k = 0; k < MINES; k++) mines[pool[k]] = 1;
      const counts = computeCounts(mines);
      if (isSolvable(mines, counts, start)) {
        return { mines: mines, counts: counts, start: start, attempts: attempt };
      }
    }
    throw new Error('Không tạo được bảng no-guess');
  }

  /* ============================================================
     Game  -  một ván chơi trên một bảng cho trước.
     Trạng thái: revealed[i], flagged[i]; started (đã bấm ô an toàn đầu tiên chưa).
     Các hàm mở ô trả về { hitMine, opened } để giao diện vẽ lại.
     ============================================================ */
  function Game(board) {
    this.board = board;
    this.revealed = new Uint8Array(N);
    this.flagged = new Uint8Array(N);
    this.started = false;
    this.openedCount = 0;
    this.lost = false;
    this.flagsPlaced = 0;     // tổng số lần cắm cờ trong ván (kể cả đã gỡ) -> để biết "no-flag"
  }

  // Mở một ô (và lan ra nếu là ô 0). Trước lần bấm đầu: chỉ ô `start` được mở.
  Game.prototype.reveal = function (i) {
    const out = { hitMine: false, opened: [] };
    if (this.lost || this.revealed[i] || this.flagged[i]) return out;
    if (!this.started) {
      if (i !== this.board.start) return out;
      this.started = true;
    }
    if (this.board.mines[i]) { this.lost = true; out.hitMine = true; return out; }
    const stack = [i];
    while (stack.length) {
      const k = stack.pop();
      if (this.revealed[k] || this.flagged[k]) continue;
      this.revealed[k] = 1; this.openedCount++; out.opened.push(k);
      if (this.board.counts[k] === 0) {
        NEIGHBORS[k].forEach((j) => { if (!this.revealed[j] && !this.flagged[j]) stack.push(j); });
      }
    }
    return out;
  };

  // Cắm / gỡ cờ. Trả về true nếu có thay đổi. Chưa bấm ô đầu tiên thì không cắm được.
  Game.prototype.toggleFlag = function (i) {
    if (this.lost || !this.started || this.revealed[i]) return false;
    this.flagged[i] = this.flagged[i] ? 0 : 1;
    if (this.flagged[i]) this.flagsPlaced++;
    return true;
  };

  // Chord: bấm vào số đã mở có đủ cờ xung quanh -> mở mọi ô chưa mở, chưa cắm cờ quanh nó.
  // Nếu cờ cắm sai, một ô mìn bị mở và thua.
  Game.prototype.chord = function (i) {
    const out = { hitMine: false, opened: [] };
    if (this.lost || !this.started || !this.revealed[i] || this.board.counts[i] === 0) return out;
    let flags = 0;
    NEIGHBORS[i].forEach((j) => { if (this.flagged[j]) flags++; });
    if (flags !== this.board.counts[i]) return out;
    NEIGHBORS[i].forEach((j) => {
      if (this.revealed[j] || this.flagged[j] || this.lost) return;
      const r = this.reveal(j);
      if (r.hitMine) out.hitMine = true;
      out.opened = out.opened.concat(r.opened);
    });
    return out;
  };

  Game.prototype.won = function () { return !this.lost && this.openedCount === N - MINES; };

  return { W: W, H: H, N: N, MINES: MINES, NEIGHBORS: NEIGHBORS, generate: generate, isSolvable: isSolvable, Game: Game };
})();

if (typeof module !== 'undefined') module.exports = Minesweeper;   // để chạy test bằng Node
