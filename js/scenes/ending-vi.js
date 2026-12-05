Scenes.register('endingVI', {
  HIDDEN_LINE: 'How did you manage to read this line?',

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
    const n = 6 + Math.floor(Math.random() * 16);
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

    const rows = Math.ceil(window.innerHeight / 16) + 1;
    const lines = [];
    for (let i = 0; i < rows; i++) lines.push(this._randomLine());

    const LPS = Config.JUMPSCARE_LINES_PER_SEC;

    const hiddenRow = Math.min(rows - 2, Math.floor(LPS * 0.4));
    let hiddenDone = false;

    let start = 0, last = 0, acc = 0, lastNoise = 0;
    const frame = (now) => {
      if (!this._alive) return;
      if (!start) { start = last = now; }
      const elapsed = now - start;

      if (elapsed >= Config.JUMPSCARE_MS) { this._show404(stage); return; }

      acc += (now - last) * LPS / 1000;
      last = now;
      const n = Math.min(Math.floor(acc), 12);
      acc -= Math.floor(acc);
      for (let i = 0; i < n; i++) { lines.shift(); lines.push(this._randomLine()); }

      if (!hiddenDone && elapsed >= Config.JUMPSCARE_LINE_AT_MS) {
        hiddenDone = true;
        lines[hiddenRow] = this.HIDDEN_LINE;
      }
      pre.textContent = lines.join('\n');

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

  _show404(stage) {
    document.title = '404 Not Found';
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
