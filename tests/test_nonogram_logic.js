// Kiểm thử LOGIC THUẦN của Nonogram bằng Node:  node tests/test_nonogram_logic.js
const NG = require('../js/games/nonogram.js');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) pass++; else fail++;
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : ''));
}

// Đếm số nghiệm độc lập với bộ giải từng dòng: quay lui theo hàng, cắt nhánh theo gợi ý cột
function countSolutions(rowClues, colClues, limit) {
  const W = 10, rows = [];
  rowClues.forEach((cl) => {            // mọi cách xếp của một hàng (dạng 0/1)
    const out = [];
    const cur = new Array(W).fill(0);
    (function rec(k, pos) {
      if (cl.length === 1 && cl[0] === 0) { out.push(cur.slice()); return; }
      if (k === cl.length) { out.push(cur.slice()); return; }
      let need = 0; for (let j = k; j < cl.length; j++) need += cl[j] + (j > k ? 1 : 0);
      for (let s = pos; s + need <= W; s++) {
        for (let t = 0; t < cl[k]; t++) cur[s + t] = 1;
        rec(k + 1, s + cl[k] + 1);
        for (let t = 0; t < cl[k]; t++) cur[s + t] = 0;
      }
    })(0, 0);
    rows.push(out);
  });
  const grid = []; let count = 0;
  // Phần đầu của cột có thể là phần đầu của dãy gợi ý không?
  function colPrefixOk(c, depth, final) {
    const cl = colClues[c], runs = []; let run = 0;
    for (let r = 0; r < depth; r++) { if (grid[r][c]) run++; else if (run) { runs.push(run); run = 0; } }
    const open = run; if (open) runs.push(open);
    const target = cl[0] === 0 ? [] : cl;
    if (runs.length > target.length) return false;
    for (let k = 0; k < runs.length; k++) {
      const last = k === runs.length - 1 && open > 0 && !final;
      if (last ? runs[k] > target[k] : runs[k] !== target[k]) return false;
    }
    if (final && runs.length !== target.length) return false;
    return true;
  }
  (function rec(r) {
    if (count >= limit) return;
    if (r === 10) { for (let c = 0; c < W; c++) if (!colPrefixOk(c, 10, true)) return; count++; return; }
    for (const arr of rows[r]) {
      grid[r] = arr;
      let ok = true; for (let c = 0; c < W && ok; c++) ok = colPrefixOk(c, r + 1, false);
      if (ok) rec(r + 1);
      if (count >= limit) return;
    }
  })(0);
  return count;
}

const T = 200; let bad = { solve: 0, match: 0, clues: 0, unique: 0, rounds: 0, dens: 0 }, worst = 0, maxAtt = 0, dens = [];
for (let k = 0; k < T; k++) {
  const t = Date.now(); const b = NG.generate(); worst = Math.max(worst, Date.now() - t); maxAtt = Math.max(maxAtt, b.attempts);
  const res = NG.solveByLines(b.rowClues, b.colClues);
  if (!res) { bad.solve++; continue; }
  if (!res.solution.every((x, i) => x === b.solution[i])) bad.match++;
  const cl = NG.cluesOf(b.solution);
  if (JSON.stringify(cl.rowClues) !== JSON.stringify(b.rowClues) || JSON.stringify(cl.colClues) !== JSON.stringify(b.colClues)) bad.clues++;
  if (b.rounds < 3) bad.rounds++;
  let n = 0; b.solution.forEach((x) => (n += x)); dens.push(n);
  if (n < 35 || n > 70) bad.dens++;
  if (k < 30 && countSolutions(b.rowClues, b.colClues, 2) !== 1) bad.unique++;
}
check(T + ' đề: giải được hoàn toàn bằng logic từng dòng', bad.solve === 0);
check(T + ' đề: nghiệm của bộ giải khớp hình gốc', bad.match === 0);
check(T + ' đề: gợi ý khớp hình, mỗi dòng 1-5 đoạn', bad.clues === 0);
check('30 đề: đếm bằng quay lui cho ĐÚNG 1 nghiệm', bad.unique === 0);
check(T + ' đề: cần ít nhất 3 vòng quét (không quá dễ)', bad.rounds === 0);
check(T + ' đề: số ô đen hợp lý (35-70)', bad.dens === 0, 'trung bình ' + (dens.reduce((a, b) => a + b, 0) / dens.length).toFixed(1));
check('Tốc độ tạo đề: chậm nhất < 1500 ms', worst < 1500, 'chậm nhất ' + worst + ' ms, tối đa ' + maxAtt + ' lần thử');

// ---- Ván chơi ----
const b = NG.generate(), g = new NG.Game(b);
const black = [], white = [];
for (let i = 0; i < 100; i++) (b.solution[i] ? black : white).push(i);
check('Tô đen ô đúng: ghi nhận, wrongCount = 0', g.set(black[0], 1) && g.wrongCount() === 0);
check('Tô đen ô sai: wrongCount tăng', g.set(white[0], 1) && g.wrongCount() === 1);
check('Đánh X nhầm ô đen: wrongCount tăng', g.set(black[1], 2) && g.wrongCount() === 2);
check('Đánh X đúng ô trắng: không sai, xPlaced tăng', g.set(white[1], 2) && g.wrongCount() === 2 && g.xPlaced === 2);
check('Đặt cùng trạng thái lần nữa: không đổi', !g.set(white[1], 2) && g.xPlaced === 2);
g.set(white[0], 0); g.set(black[1], 0);
check('Xóa (0): hết sai', g.wrongCount() === 0);
check('Chưa tô hết: chưa thắng', !g.won());
black.forEach((i) => g.set(i, 1));
check('Tô đủ ô đen (không cần đánh X): thắng', g.won() && g.wrongCount() === 0);
console.log('Tổng: ' + pass + ' đạt, ' + fail + ' hỏng');
process.exit(fail ? 1 : 0);
