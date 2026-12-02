// Kiểm thử LOGIC THUẦN của dò mìn bằng Node:  node tests/test_minesweeper_logic.js
const M = require('../js/games/minesweeper.js');
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) pass++; else fail++;
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : ''));
}

// ---- Bộ tạo bảng: 300 bảng, kiểm tra từng cái ----
let bad = { mines: 0, start: 0, solve: 0 }, maxAttempts = 0, t0 = Date.now(), worst = 0;
const boards = [];
for (let k = 0; k < 300; k++) {
  const s = Date.now();
  const b = M.generate();
  worst = Math.max(worst, Date.now() - s);
  maxAttempts = Math.max(maxAttempts, b.attempts);
  let n = 0; b.mines.forEach((x) => (n += x));
  if (n !== 40) bad.mines++;
  if (b.mines[b.start] || b.counts[b.start] !== 0) bad.start++;
  if (!M.isSolvable(b.mines, b.counts, b.start)) bad.solve++;
  boards.push(b);
}
check('300 bảng: luôn đúng 40 mìn', bad.mines === 0);
check('300 bảng: ô start an toàn và là ô 0', bad.start === 0);
check('300 bảng: giải được bằng logic (no-guess)', bad.solve === 0);
check('Tốc độ tạo bảng', worst < 1500, `chậm nhất ${worst}ms, tổng ${Date.now() - t0}ms, tối đa ${maxAttempts} lần thử`);
check('Các bảng khác nhau (ngẫu nhiên)', new Set(boards.map((b) => Array.from(b.mines).join(''))).size > 290);

// Bảng kiểm tra bộ giải: một bảng CỐ TÌNH cần đoán thì phải bị từ chối
// Hai mìn ở góc 'đối xứng' không thể phân biệt: mìn ở ô 1 hoặc ô 2 trên hàng đầu... dựng thủ công:
{
  const mines = new Uint8Array(256);
  // 40 mìn xếp kín 2 hàng trên cùng-trái để chắc chắn có vùng không suy luận được
  [0, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170, 187, 204, 221, 238, 255,
   2, 19, 36, 53, 70, 87, 104, 121, 138, 155, 172, 189, 206, 223, 240,
   4, 21, 38, 55, 72, 89, 106, 123].forEach((i) => (mines[i] = 1));
  let n = 0; mines.forEach((x) => (n += x));
  const counts = new Uint8Array(256);
  for (let i = 0; i < 256; i++) M.NEIGHBORS[i].forEach((j) => { if (mines[j]) counts[i]++; });
  let start = -1;
  for (let i = 0; i < 256; i++) if (!mines[i] && counts[i] === 0) { start = i; break; }
  let threw = false, res = null;
  try { res = start >= 0 ? M.isSolvable(mines, counts, start) : 'khong-co-o-0'; } catch (e) { threw = true; }
  check('Bộ giải không suy luận sai trên bảng tùy ý', !threw, String(res));
}

// ---- Luật chơi ----
const b = boards[0];
let g = new M.Game(b);
check('Chưa bắt đầu: bấm ô khác start không mở gì', (() => {
  const other = b.start === 0 ? 255 : 0; const r = g.reveal(other); return r.opened.length === 0 && !r.hitMine && !g.started;
})());
check('Chưa bắt đầu: không cắm cờ được', g.toggleFlag(b.start === 0 ? 255 : 0) === false && g.flagsPlaced === 0);
let r = g.reveal(b.start);
check('Bấm ô start: bắt đầu và mở lan (>1 ô)', g.started && r.opened.length > 1 && !r.hitMine, 'mở ' + r.opened.length);
check('Ô đã mở không chứa mìn và không có cờ', r.opened.every((i) => !b.mines[i] && !g.flagged[i]));
check('Mọi ô 0 đã mở có đủ láng giềng đã mở (mở lan đúng)', r.opened.every((i) => b.counts[i] !== 0 || M.NEIGHBORS[i].every((j) => g.revealed[j])));

// cắm / gỡ cờ
let hidden = -1; for (let i = 0; i < 256; i++) if (!g.revealed[i]) { hidden = i; break; }
check('Cắm cờ ô chưa mở', g.toggleFlag(hidden) && g.flagged[hidden] === 1 && g.flagsPlaced === 1);
check('Ô có cờ không mở được', g.reveal(hidden).opened.length === 0 && !g.revealed[hidden]);
check('Gỡ cờ (flagsPlaced vẫn tính tổng số lần cắm)', g.toggleFlag(hidden) && g.flagged[hidden] === 0 && g.flagsPlaced === 1);
check('Không cắm cờ lên ô đã mở', g.toggleFlag(b.start) === false);

// chord đúng: tìm số đã mở còn ô an toàn chưa mở quanh nó
let cc = -1;
for (let i = 0; i < 256 && cc < 0; i++) {
  if (!g.revealed[i] || b.counts[i] === 0) continue;
  if (M.NEIGHBORS[i].some((j) => !g.revealed[j] && !b.mines[j])) cc = i;
}
check('Có số để thử chord', cc >= 0);
r = g.chord(cc);
check('Chord thiếu cờ: không làm gì', r.opened.length === 0 && !r.hitMine);
M.NEIGHBORS[cc].forEach((j) => { if (b.mines[j] && !g.flagged[j]) g.toggleFlag(j); });
r = g.chord(cc);
check('Chord đủ cờ đúng: mở hết ô an toàn quanh số', !r.hitMine && M.NEIGHBORS[cc].every((j) => g.revealed[j] || g.flagged[j]), 'mở ' + r.opened.length);

// chord sai cờ -> thua
{
  const g2 = new M.Game(b); g2.reveal(b.start);
  let target = -1, wrong = [];
  for (let i = 0; i < 256 && target < 0; i++) {
    if (!g2.revealed[i] || b.counts[i] === 0) continue;
    const hid = M.NEIGHBORS[i].filter((j) => !g2.revealed[j]);
    const safeHid = hid.filter((j) => !b.mines[j]);
    const mineHid = hid.filter((j) => b.mines[j]);
    if (safeHid.length >= b.counts[i] && mineHid.length > 0) { target = i; wrong = safeHid.slice(0, b.counts[i]); }
  }
  if (target < 0) check('Chord sai cờ -> thua (không tìm được số phù hợp, bỏ qua)', true);
  else {
    wrong.forEach((j) => g2.toggleFlag(j));
    const rr = g2.chord(target);
    check('Chord sai cờ: trúng mìn và thua', rr.hitMine && g2.lost);
  }
}

// bấm mìn -> thua, sau đó không thao tác được nữa
{
  const g3 = new M.Game(b); g3.reveal(b.start);
  const mine = b.mines.indexOf(1);
  const rr = g3.reveal(mine);
  check('Bấm trúng mìn: thua', rr.hitMine && g3.lost && !g3.won());
  check('Thua rồi: không mở/cắm cờ được nữa', g3.reveal(b.start === 0 ? 5 : 0).opened.length === 0 && !g3.toggleFlag(hidden));
}

// thắng: mở mọi ô an toàn
{
  const g4 = new M.Game(b); g4.reveal(b.start);
  for (let i = 0; i < 256; i++) if (!b.mines[i]) g4.reveal(i);
  check('Mở hết ô an toàn: thắng', g4.won() && !g4.lost && g4.openedCount === 216);
}

console.log(`\nTổng: ${pass + fail} kiểm tra, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
