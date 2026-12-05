const Devices = {
  INTERIOR_X: 3200,
  DETAIL_X: 4900,
  DETAIL_STEP: 1700,
  ORDER: ['video', 'mine', 'sudoku', 'nono', 'button'],

  build(svg) {
    const rand = Draw.rng(33);

    const group = (parent, cls, attrs) => Draw.el('g', Object.assign({ 'class': cls || '' }, attrs), parent);

    const shape = (parent, pts, cls) => Draw.path(parent, Draw.wobble(pts, 0.8, rand), 'ns hl ' + (cls || ''));
    const rect = (parent, x, y, w, h, cls) =>
      shape(parent, [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], cls);
    const circ = (parent, x, y, r, cls) => Draw.path(parent, Draw.circle(x, y, r), 'ns hl ' + (cls || ''));

    const glyph = (parent, d, cls) => Draw.path(parent, d, 'ns ' + (cls || ''));
    const text = (parent, x, y, str, size, cls) => {
      const t = Draw.el('text', { x: x, y: y, 'font-size': size, 'text-anchor': 'middle', 'class': cls || '' }, parent);
      t.textContent = str;
      return t;
    };
    const rectD = (x, y, w, h) => 'M' + x + ' ' + y + 'H' + (x + w) + 'V' + (y + h) + 'H' + x + 'Z';

    const place = (parent, ox, oy, s, draw) =>
      draw(group(parent, '', { transform: 'translate(' + ox + ' ' + oy + ') scale(' + s + ')' }));

    const allDigits = [];
    const videoLamps = [];

    const drawVideo = (gg, detail) => {
      const CX = 570;
      rect(gg, 0, 0, 640, 310, 'c-metal');
      const screen = rect(gg, 20, 20, 480, 270, 'c-screen');
      shape(gg, [[40, 40], [150, 40], [40, 120], [40, 40]], 'c-glare');
      const lamps = [55, 110, 165].map((y) => {
        const lamp = circ(gg, CX, y, 24, 'c-lamp');
        const x1 = shape(gg, [[CX - 13, y - 13], [CX + 13, y + 13]], 'c-x-red');
        const x2 = shape(gg, [[CX + 13, y - 13], [CX - 13, y + 13]], 'c-x-red');

        const o = Draw.path(gg, Draw.circle(CX, y, 13), 'ns c-o-green');
        o.style.display = 'none';
        return { cx: CX, cy: y, lamp: lamp, x1: x1, x2: x2, o: o };
      });
      videoLamps.push(lamps);

      const play = circ(gg, CX, 245, 30, 'c-btn');
      shape(gg, [[CX - 8, 230], [CX + 14, 245], [CX - 8, 260], [CX - 8, 230]], 'c-ink-fill');

      const grid = detail ? group(gg, 'game-grid') : null;
      return { screen: screen, lamps: lamps, play: play, grid: grid };
    };

    const drawConsole = (gg, kind, detail) => {
      rect(gg, 0, 0, 520, 400, 'c-metal');
      const screen = rect(gg, 30, 30, 340, 340, 'c-screen');

      const names = { mine: 'MINESWEEPER', sudoku: 'SUDOKU', nono: 'NONOGRAM' };
      if (!detail) text(gg, 200, 205, names[kind], 24, 'c-screen-text');

      const press = (x, y, r) => circ(gg, x, y, r, 'c-btn');
      const btn = {};
      const resetGlyph = (x, y) => {
        glyph(gg, 'M' + (x + 9) + ' ' + (y - 4) + 'A10 10 0 1 0 ' + (x + 10) + ' ' + (y + 4), 'c-glyph');
        glyph(gg, 'M' + (x + 9) + ' ' + (y - 4) + 'V' + (y - 12) + 'M' + (x + 9) + ' ' + (y - 4) + 'H' + (x + 1), 'c-glyph');
      };
      const X = 450;

      if (kind === 'mine') {
        btn.reset = press(X, 90, 28);   resetGlyph(X, 90);
        btn.flag = press(X, 200, 28);
        glyph(gg, 'M' + (X - 4) + ' 215V185', 'c-glyph');
        shape(gg, [[X - 4, 185], [X + 14, 193], [X - 4, 201], [X - 4, 185]], 'c-flag');
        btn.open = press(X, 310, 28);
        glyph(gg, 'M' + (X - 10) + ' 300H' + (X + 10) + 'V320H' + (X - 10) + 'Z', 'c-glyph');
      } else if (kind === 'nono') {
        btn.reset = press(X, 90, 28);   resetGlyph(X, 90);
        btn.black = press(X, 200, 28);
        shape(gg, [[X - 11, 189], [X + 11, 189], [X + 11, 211], [X - 11, 211], [X - 11, 189]], 'c-ink-fill');
        btn.cross = press(X, 310, 28);
        glyph(gg, 'M' + (X - 11) + ' 299L' + (X + 11) + ' 321M' + (X + 11) + ' 299L' + (X - 11) + ' 321', 'c-glyph');
      } else {
        btn.reset = press(420, 50, 22);   resetGlyph(420, 50);
        btn.pencil = press(480, 50, 22);

        glyph(gg, 'M472 59L474 52L486 40L491 45L479 57Z', 'c-glyph');
        glyph(gg, 'M474 52L479 57', 'c-glyph');
        btn.nums = [];
        for (let i = 0; i < 10; i++) {
          const x = 420 + Math.floor(i / 5) * 60;
          const y = 120 + (i % 5) * 55;
          btn.nums.push(press(x, y, 19));
          text(gg, x, y + 6, String(i), 18, 'c-btn-text');
        }
      }

      const grid = detail ? group(gg, 'game-grid') : null;
      return { screen: screen, buttons: btn, grid: grid };
    };

    const drawPress = (gg) => {
      rect(gg, 0, 0, 300, 340, 'c-metal');
      rect(gg, 40, 30, 220, 90, 'c-screen');

      const start = State.lang === 'en' ? Config.USELESS_EN_START : Config.USELESS_VI_START;
      const digits = text(gg, 150, 100, (start < 10 ? '0' : '') + start, 64, 'c-led');
      text(gg, 150, 160, 'Useless button', 20, 'c-engrave');
      circ(gg, 150, 250, 56, 'c-btn-ring');
      const button = circ(gg, 150, 250, 44, 'c-btn-red');
      allDigits.push(digits);
      return { digits: digits, button: button };
    };

    const ox = this.INTERIOR_X;
    const interior = group(svg, 'interior');
    rect(interior, ox + 140, 110, 1320, 680, 'c-tray');
    rect(interior, ox + 170, 140, 1260, 620, 'c-tray-in');

    [[640, 403], [800, 692], [960, 981]].forEach((c) => {
      glyph(interior, 'M' + (ox + c[0]) + ' 361V396H' + (ox + c[1]) + 'V430', 'c-cable');
    });

    const items = {};
    const layout = {
      video:  { x: 608,  y: 175, s: 0.6, w: 384, h: 186, draw: (g, d) => drawVideo(g, d) },
      mine:   { x: 284,  y: 430, s: 0.46, w: 239, h: 184, draw: (g, d) => drawConsole(g, 'mine', d) },
      sudoku: { x: 573,  y: 430, s: 0.46, w: 239, h: 184, draw: (g, d) => drawConsole(g, 'sudoku', d) },
      nono:   { x: 862,  y: 430, s: 0.46, w: 239, h: 184, draw: (g, d) => drawConsole(g, 'nono', d) },
      button: { x: 1151, y: 430, s: 0.55, w: 165, h: 187, draw: drawPress }
    };

    const detail = {
      video:  { s: 2.2, w: 640, h: 310 },
      mine:   { s: 2.1, w: 520, h: 400 },
      sudoku: { s: 2.1, w: 520, h: 400 },
      nono:   { s: 2.1, w: 520, h: 400 },
      button: { s: 2.0, w: 300, h: 340 }
    };

    this.ORDER.forEach((name, i) => {
      const L = layout[name];

      const g = group(interior, 'item item-' + name);
      const hit = Draw.el('path', { d: rectD(ox + L.x, L.y, L.w, L.h), 'class': 'hit' }, g);
      place(g, ox + L.x, L.y, L.s, (gg) => L.draw(gg, false));

      const dx = this.DETAIL_X + i * this.DETAIL_STEP;
      const D = detail[name];
      const dg = group(svg, 'detail detail-' + name);
      const refs = place(dg,
        dx + (1600 - D.w * D.s) / 2, (900 - D.h * D.s) / 2, D.s, (gg) => L.draw(gg, true)) || {};

      items[name] = {
        hit: hit,
        view: { x: dx, y: 0, w: 1600, h: 900 },

        parts: refs,

        box: { x: dx + (1600 - D.w * D.s) / 2, y: (900 - D.h * D.s) / 2, w: D.w * D.s, h: D.h * D.s }
      };
    });

    return {
      interior: interior,
      interiorView: { x: ox, y: 0, w: 1600, h: 900 },
      items: items,

      setDigits(str) { allDigits.forEach((t) => { t.textContent = str; }); },
      setLamp(i, solved) {
        videoLamps.forEach((set) => {
          const l = set[i];
          l.x1.style.display = l.x2.style.display = solved ? 'none' : '';
          l.o.style.display = solved ? '' : 'none';
        });
      }
    };
  }
};
