const Sudoku = (function () {
  const N = 81, GIVENS = 34, FULL = 0x1FF;

  const UNITS = [];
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

  function solveBySingles(puzzle) {
    const v = Int8Array.from(puzzle);
    const cand = new Int16Array(N);
    for (let i = 0; i < N; i++) cand[i] = v[i] ? 0 : FULL;

    for (let i = 0; i < N; i++) {
      if (!v[i]) continue;
      const bit = 1 << (v[i] - 1);
      for (let k = 0; k < PEERS[i].length; k++) {
        const j = PEERS[i][k];
        if (v[j] === v[i]) return null;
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

      for (let i = 0; i < N; i++) {
        if (v[i]) continue;
        const m = cand[i];
        if (m === 0) return null;
        if ((m & (m - 1)) === 0) { place(i, Math.log2(m) + 1); progress = true; }
      }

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

  function Game(board) {
    this.board = board;
    this.values = Int8Array.from(board.puzzle);
  }
  Game.prototype.isGiven = function (i) { return this.board.puzzle[i] !== 0; };

  Game.prototype.set = function (i, d) {
    if (this.isGiven(i) || d < 0 || d > 9 || this.values[i] === d) return false;
    this.values[i] = d;
    return true;
  };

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

if (typeof module !== 'undefined') module.exports = Sudoku;
