// Kiểm thử LOGIC THUẦN của Sudoku bằng Node:  node tests/test_sudoku_logic.js
const S = require('../js/games/sudoku.js');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) pass++; else fail++;
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : ''));
}

// Đếm số nghiệm bằng quay lui (độc lập với bộ giải quy tắc cơ bản) để kiểm tra "đáp án duy nhất"
function countSolutions(p, limit) {
  const v = Int8Array.from(p); let count = 0;
  function ok(i, d) { return S.PEERS[i].every((j) => v[j] !== d); }
  function rec() {
    if (count >= limit) return;
    let best = -1, bestN = 10, bestList = null;
    for (let i = 0; i < 81; i++) {
      if (v[i]) continue;
      const list = []; for (let d = 1; d <= 9; d++) if (ok(i, d)) list.push(d);
      if (list.length < bestN) { best = i; bestN = list.length; bestList = list; if (bestN === 0) return; }
    }
    if (best < 0) { count++; return; }
    for (const d of bestList) { v[best] = d; rec(); v[best] = 0; if (count >= limit) return; }
  }
  rec(); return count;
}

const T = 200; let bad = { givens: 0, valid: 0, singles: 0, unique: 0, subset: 0, cand: 0 }, worst = 0, maxAtt = 0;
for (let k = 0; k < T; k++) {
  const t = Date.now(); const b = S.generate(); worst = Math.max(worst, Date.now() - t); maxAtt = Math.max(maxAtt, b.attempts);
  let g = 0; b.puzzle.forEach((x) => { if (x) g++; });
  if (g !== 34) bad.givens++;
  // đáp án là bảng Sudoku hợp lệ
  let valid = true;
  S.UNITS.forEach((u) => { const s = new Set(u.map((i) => b.solution[i])); if (s.size !== 9 || s.has(0)) valid = false; });
  if (!valid) bad.valid++;
  // ô gốc khớp đáp án
  if (!b.puzzle.every((x, i) => x === 0 || x === b.solution[i])) bad.subset++;
  const s = S.solveBySingles(b.puzzle);
  if (!s || !s.every((x, i) => x === b.solution[i])) bad.singles++;
  if (k < 40 && countSolutions(b.puzzle, 2) !== 1) bad.unique++;
  // ứng viên: chứa đáp án thật, không trùng ô gốc cùng nhóm
  b.candidates.forEach((list, i) => {
    if (b.puzzle[i]) { if (list.length) bad.cand++; return; }
    if (list.indexOf(b.solution[i]) < 0) bad.cand++;
    S.PEERS[i].forEach((j) => { if (b.puzzle[j] && list.indexOf(b.puzzle[j]) >= 0) bad.cand++; });
  });
}
check(T + ' đề: luôn đúng 34 ô gốc', bad.givens === 0);
check(T + ' đề: đáp án là bảng Sudoku hợp lệ', bad.valid === 0);
check(T + ' đề: ô gốc khớp đáp án', bad.subset === 0);
check(T + ' đề: giải được bằng quy tắc cơ bản và ra đúng đáp án', bad.singles === 0);
check('40 đề: đếm bằng quay lui cho ĐÚNG 1 nghiệm', bad.unique === 0);
check(T + ' đề: số ứng viên hợp lệ (chứa đáp án, không trùng ô gốc)', bad.cand === 0);
check('Tốc độ tạo đề: chậm nhất < 1500 ms', worst < 1500, 'chậm nhất ' + worst + ' ms, tối đa ' + maxAtt + ' lần làm lại');

// ---- Ván chơi ----
const b = S.generate(), g = new S.Game(b);
const empty = []; for (let i = 0; i < 81; i++) if (!b.puzzle[i]) empty.push(i);
const given = b.puzzle.findIndex((x) => x);
check('Ô gốc không sửa được', g.set(given, (b.puzzle[given] % 9) + 1) === false && g.values[given] === b.puzzle[given]);
const e0 = empty[0], right = b.solution[e0], wrong = (right % 9) + 1;
check('Điền đúng: ghi nhận, wrongCount = 0', g.set(e0, right) && g.wrongCount() === 0);
check('Điền sai: wrongCount tăng', g.set(e0, wrong) && g.wrongCount() === 1);
check('Xóa bằng 0: ô trống lại, wrongCount = 0', g.set(e0, 0) && g.values[e0] === 0 && g.wrongCount() === 0);
check('Điền cùng số lần nữa: không đổi', g.set(e0, right) && !g.set(e0, right));
check('Chưa điền hết: chưa thắng', !g.won());
empty.forEach((i) => g.set(i, b.solution[i]));
check('Điền đủ đáp án: thắng', g.won() && g.wrongCount() === 0);
console.log('Tổng: ' + pass + ' đạt, ' + fail + ' hỏng');
process.exit(fail ? 1 : 0);
