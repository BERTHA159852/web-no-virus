/* ============================================================
   scenes/ending-vi.js  -  Kết thúc tuyến VI (giai đoạn 8):
     màn nhiễu + code chạy cực nhanh (JUMPSCARE_MS)  ->  trang 404

   - Chuyển cảnh TỨC THÌ (không mờ dần) để giật mình: Scenes.go('endingVI', null, { instant: true }).
   - Nền đen, hạt nhiễu mờ + các dòng code chạy rất nhanh. Không nhấp nháy toàn màn hình.
   - Giữa đống code có DUY NHẤT một dòng "How did you manage to read this line?",
     chỉ hiện chưa đầy nửa giây (tối đa ~0,4 giây).
   - Trang 404 giống hệt trang lỗi mặc định của máy chủ LiteSpeed (theo ảnh người dùng gửi). Không có nút nào:
     muốn chơi lại chỉ có thể tải lại trang.
   ============================================================ */

Scenes.register('endingVI', {

  HIDDEN_LINE: 'How did you manage to read this line?',

  // Mảnh ghép để sinh ra những dòng "code" ngẫu nhiên
  TOKENS: [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'await', 'new',
    'this', 'null', 'true', 'false', '=>', '===', '!==', '&&', '||', '+=', '{', '}', '(', ')',
    '[', ']', ';', ',', '.', '0x1f', '404', 'NaN', 'undefined', 'State.lang', 'Scenes.go(',
    'Camera.to(', 'Draw.wait(', 'el.style', 'svg', 'path', 'cell', 'grid', 'lock()', 'unlock()',
    'i++', 'len', 'tmp', 'buf', 'idx', 'seed', 'rand()', 'data', 'node', 'ctx', 'ptr', 'err',
    'throw', 'catch', 'try', 'case', 'break', 'void', 'typeof', 'delete', 'while(1)', '/*', '*/', '//'
  ],

  _randomLine() {
    const T = this.TOKENS;
    const n = 6 + Math.floor(Math.random() * 16);   // dòng dài ngắn khác nhau, nhiều dòng trải rộng gần hết bề ngang
    let s = ' '.repeat(Math.floor(Math.random() * 4) * 2);
    for (let i = 0; i < n; i++) s += T[Math.floor(Math.random() * T.length)] + ' ';
    return s;
  },

  enter(stage) {
    this._alive = true;
    this._raf = 0;

    stage.innerHTML =
      '<div class="jumpscare" id="jumpscare">' +
      '<canvas class="js-noise" id="js-noise" width="192" height="108"></canvas>' +
      '<pre class="js-code" id="js-code"></pre>' +
      '</div>';

    const pre = stage.querySelector('#js-code');
    const canvas = stage.querySelector('#js-noise');
    const g = canvas.getContext('2d');
    const img = g.createImageData(canvas.width, canvas.height);

    // Số dòng vừa đủ phủ kín màn hình (mỗi dòng cao 16px, khớp với CSS .js-code)
    const rows = Math.ceil(window.innerHeight / 16) + 1;
    const lines = [];
    for (let i = 0; i < rows; i++) lines.push(this._randomLine());

    const LPS = Config.JUMPSCARE_LINES_PER_SEC;
    // Dòng ẩn chèn ở hàng sao cho ~0,4 giây sau là trôi khỏi mép trên (nhanh nhất vẫn dưới nửa giây,
    // kể cả màn hình rất cao)
    const hiddenRow = Math.min(rows - 2, Math.floor(LPS * 0.4));
    let hiddenDone = false;

    let start = 0, last = 0, acc = 0, lastNoise = 0;
    const frame = (now) => {
      if (!this._alive) return;
      if (!start) { start = last = now; }
      const elapsed = now - start;

      if (elapsed >= Config.JUMPSCARE_MS) { this._show404(stage); return; }

      // Cuộn code: cộng dồn theo thời gian để tốc độ không phụ thuộc tần số quét màn hình
      acc += (now - last) * LPS / 1000;
      last = now;
      const n = Math.min(Math.floor(acc), 12);
      acc -= Math.floor(acc);
      for (let i = 0; i < n; i++) { lines.shift(); lines.push(this._randomLine()); }

      // Chèn dòng ẩn đúng một lần
      if (!hiddenDone && elapsed >= Config.JUMPSCARE_LINE_AT_MS) {
        hiddenDone = true;
        lines[hiddenRow] = this.HIDDEN_LINE;
      }
      pre.textContent = lines.join('\n');

      // Hạt nhiễu: đổi khoảng 20 lần/giây, độ sáng thấp (xám tối) nên không chói
      if (now - lastNoise > 50) {
        lastNoise = now;
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = Math.random() * 70;
          d[i] = d[i + 1] = d[i + 2] = v;
          d[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      }
      this._raf = requestAnimationFrame(frame);
    };
    this._raf = requestAnimationFrame(frame);
  },

  // Trang 404 giống trang lỗi mặc định của máy chủ LiteSpeed (theo ảnh mẫu của người dùng)
  _show404(stage) {
    document.title = '404 Not Found';   // tiêu đề tab giống trang lỗi thật
    stage.innerHTML =
      '<div class="e404">' +
      '<div class="e404-main">' +
      '<h1>404</h1>' +
      '<h2>Not Found</h2>' +
      '<p>The resource requested could not be found on this server!</p>' +
      '</div>' +
      '<div class="e404-foot">' +
      '<p>Proudly powered by <a>LiteSpeed Web Server</a></p>' +
      '<p>Please be advised that LiteSpeed Technologies Inc. is not a web hosting company and, as such, has no control over content found on this site.</p>' +
      '</div>' +
      '</div>';
  },

  exit() {
    this._alive = false;
    cancelAnimationFrame(this._raf);
  }
});
