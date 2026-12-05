const NonoUI = {
  CELL: 24,
  SLOT: 15,
  OX: 117, OY: 117,

  create(parts, onWin) {
    const CELL = this.CELL, SLOT = this.SLOT, OX = this.OX, OY = this.OY;
    const NG = Nonogram, W = NG.W;
    const grid = parts.grid, btn = parts.buttons;

    const S = {
      board: null, game: null,
      xMode: false,
      over: false,
      busy: false,
      resetCount: 0,
      everSolved: false,
      drag: null,
      locks: 0, timers: []
    };

    const clueLayer = Draw.el('g', null, grid);
    const drawClues = () => {
      while (clueLayer.firstChild) clueLayer.removeChild(clueLayer.firstChild);
      S.board.rowClues.forEach((cl, r) => {
        cl.forEach((n, k) => {
          const t = Draw.el('text', {
            x: OX - SLOT / 2 - 2 - (cl.length - 1 - k) * SLOT, y: OY + r * CELL + 16,
            'font-size': 13, 'text-anchor': 'middle', 'class': 'ng-clue'
          }, clueLayer);
          t.textContent = String(n);
        });
      });
      S.board.colClues.forEach((cl, c) => {
        cl.forEach((n, k) => {
          const t = Draw.el('text', {
            x: OX + c * CELL + CELL / 2, y: OY - 5 - (cl.length - 1 - k) * SLOT,
            'font-size': 13, 'text-anchor': 'middle', 'class': 'ng-clue'
          }, clueLayer);
          t.textContent = String(n);
        });
      });
    };

    const cells = [];
    for (let i = 0; i < NG.N; i++) {
      const x = OX + (i % W) * CELL, y = OY + Math.floor(i / W) * CELL;
      const g = Draw.el('g', null, grid);
      const rect = Draw.el('rect', { x: x, y: y, width: CELL, height: CELL, 'class': 'ng-cell', 'data-i': i }, g);
      const mark = Draw.el('path', {
        d: 'M' + (x + 6) + ' ' + (y + 6) + 'L' + (x + CELL - 6) + ' ' + (y + CELL - 6) +
           'M' + (x + CELL - 6) + ' ' + (y + 6) + 'L' + (x + 6) + ' ' + (y + CELL - 6),
        'class': 'ng-x'
      }, g);
      mark.style.display = 'none';
      cells.push({ rect: rect, mark: mark });
    }

    [0, 5, 10].forEach((k) => {
      Draw.el('path', { d: 'M' + (OX + k * CELL) + ' ' + OY + 'V' + (OY + 10 * CELL), 'class': 'ng-guide' }, grid);
      Draw.el('path', { d: 'M' + OX + ' ' + (OY + k * CELL) + 'H' + (OX + 10 * CELL), 'class': 'ng-guide' }, grid);
    });

    const paint = () => {
      const g = S.game;
      for (let i = 0; i < NG.N; i++) {
        const v = g.cells[i];
        cells[i].rect.setAttribute('class', 'ng-cell' + (v === 1 ? ' black' : ''));
        cells[i].mark.style.display = (v === 2) ? '' : 'none';
      }
    };

    const refresh = () => {
      const vi = State.lang !== 'en';
      const live = !S.over && !S.busy;
      grid.classList.toggle('active', live);
      btn.reset.classList.toggle('btn-on', !S.busy && !(S.over && vi));
      btn.black.classList.toggle('btn-on', live);
      btn.cross.classList.toggle('btn-on', live);
      btn.cross.classList.toggle('pressed', S.xMode);
    };

    const lock = () => { S.locks++; State.lock(); };
    const unlock = () => { if (S.locks > 0) { S.locks--; State.unlock(); } };

    const newGame = () => {
      S.game = new NG.Game(S.board);
      S.xMode = false;
      S.over = false;
      S.drag = null;
      drawClues(); paint(); refresh();
    };

    const doReset = () => {
      S.resetCount++;
      if (State.lang === 'en') S.board = NG.generate();
      newGame();
    };

    const lose = () => {
      S.busy = true; S.drag = null; lock(); refresh();
      parts.screen.classList.add('flash');
      S.timers.push(setTimeout(() => {
        parts.screen.classList.remove('flash');
        S.busy = false;
        unlock();
        doReset();
      }, 700));
    };

    const win = () => {
      S.over = true; S.drag = null;
      paint(); refresh();
      State.solved.nono = true;
      const first = !S.everSolved;
      S.everSolved = true;

      const noReset = State.lang === 'en' || S.resetCount === 0;
      if (first && S.game.xPlaced === 0 && noReset) {
        const list = I18N[State.lang === 'en' ? 'en' : 'vi'].sub.easy;
        UI.subtitle(list[Math.floor(Math.random() * list.length)]);
      }
      if (onWin) S.timers.push(setTimeout(onWin, 900));
    };

    const afterChange = () => {
      paint();
      if (S.game.wrongCount() > 3) { lose(); return true; }
      if (S.game.won()) { win(); return true; }
      return false;
    };

    const idxOf = (el) => (el && el.getAttribute && el.classList && el.classList.contains('ng-cell'))
      ? Number(el.getAttribute('data-i')) : -1;
    const canAct = () => !S.over && !S.busy && !State.isLocked();

    const typeOf = (button) => {
      const leftIsBlack = !S.xMode;
      return ((button === 0) === leftIsBlack) ? 1 : 2;
    };

    const applyTo = (i, type, value) => {
      const cur = S.game.cells[i];
      if (value !== 0 && cur !== 0) return false;
      if (value === 0 && cur !== type) return false;
      return S.game.set(i, value);
    };

    grid.addEventListener('mousedown', (e) => {
      const i = idxOf(e.target);
      if (i < 0 || (e.button !== 0 && e.button !== 2) || !canAct() || S.drag) return;
      e.preventDefault();
      const type = typeOf(e.button);
      const cur = S.game.cells[i];

      let value = (cur === type) ? 0 : type;
      if (value !== 0 && cur !== 0) S.game.cells[i] = 0;
      S.drag = { type: type, value: value };
      applyTo(i, type, value);
      afterChange();
    });
    grid.addEventListener('mouseover', (e) => {
      if (!S.drag || !canAct()) return;
      const i = idxOf(e.target);
      if (i < 0) return;
      if (applyTo(i, S.drag.type, S.drag.value)) afterChange();
    });
    const onUp = () => { S.drag = null; };
    window.addEventListener('mouseup', onUp);
    window.addEventListener('blur', onUp);

    btn.reset.addEventListener('click', () => {
      if (S.busy || State.isLocked()) return;
      if (S.over && State.lang !== 'en') return;
      doReset();
    });
    btn.cross.addEventListener('click', () => {
      if (S.over || S.busy || State.isLocked()) return;
      S.xMode = !S.xMode; refresh();
    });
    btn.black.addEventListener('click', () => {
      if (S.over || S.busy || State.isLocked()) return;
      S.xMode = false; refresh();
    });

    return {
      state: S,
      paint: paint,

      ensure() {
        if (!S.board) { S.board = NG.generate(); newGame(); }
      },
      dispose() {
        S.timers.forEach(clearTimeout);
        while (S.locks > 0) unlock();
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('blur', onUp);
      }
    };
  }
};
