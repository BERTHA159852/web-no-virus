const SudokuUI = {
  CELL: 36,
  OX: 38, OY: 38,

  create(parts, onWin, isActive) {
    const CELL = this.CELL, OX = this.OX, OY = this.OY;
    const SU = Sudoku;
    const grid = parts.grid, btn = parts.buttons;

    const S = {
      board: null, game: null,
      sel: -1,
      pencil: null,
      pencilEver: false,
      pencilBoard: false,
      over: false,
      busy: false,
      everSolved: false,
      locks: 0, timers: []
    };

    const cells = [];
    for (let i = 0; i < SU.N; i++) {
      const x = OX + (i % 9) * CELL, y = OY + Math.floor(i / 9) * CELL;
      const g = Draw.el('g', null, grid);
      const rect = Draw.el('rect', { x: x, y: y, width: CELL, height: CELL, 'class': 'sg-cell', 'data-i': i }, g);

      const cands = [];
      for (let d = 1; d <= 9; d++) {
        const t = Draw.el('text', {
          x: x + 6 + ((d - 1) % 3) * 12, y: y + 9 + Math.floor((d - 1) / 3) * 12,
          'font-size': 9, 'text-anchor': 'middle', 'class': 'sg-cand'
        }, g);
        cands.push(t);
      }
      const num = Draw.el('text', { x: x + CELL / 2, y: y + 27, 'font-size': 24, 'text-anchor': 'middle', 'class': 'sg-num' }, g);
      cells.push({ rect: rect, cands: cands, num: num });
    }

    for (let k = 0; k <= 3; k++) {
      const p = k * 3 * CELL, len = 9 * CELL;
      Draw.el('path', { d: 'M' + (OX + p) + ' ' + OY + 'V' + (OY + len), 'class': 'sg-box' }, grid);
      Draw.el('path', { d: 'M' + OX + ' ' + (OY + p) + 'H' + (OX + len), 'class': 'sg-box' }, grid);
    }

    const paint = () => {
      const g = S.game, b = S.board;
      for (let i = 0; i < SU.N; i++) {
        const c = cells[i], v = g.values[i], given = g.isGiven(i);
        c.rect.setAttribute('class', 'sg-cell' + (i === S.sel ? ' sel' : ''));
        c.num.textContent = v ? String(v) : '';
        c.num.setAttribute('class', 'sg-num' + (given ? ' given' : ''));

        const list = (S.pencil && !v) ? b.candidates[i] : [];
        for (let d = 1; d <= 9; d++) cells[i].cands[d - 1].textContent = list.indexOf(d) >= 0 ? String(d) : '';
      }
    };

    const refresh = () => {
      const vi = State.lang !== 'en';
      const live = !S.over && !S.busy;
      grid.classList.toggle('active', live);
      btn.reset.classList.toggle('btn-on', !S.busy && !(S.over && vi));
      btn.pencil.classList.toggle('btn-on', live);
      btn.pencil.classList.toggle('pressed', S.pencil);
      btn.nums.forEach((n) => n.classList.toggle('btn-on', live));
    };

    const lock = () => { S.locks++; State.lock(); };
    const unlock = () => { if (S.locks > 0) { S.locks--; State.unlock(); } };

    const newGame = () => {
      S.game = new SU.Game(S.board);
      S.sel = -1;
      S.over = false;
      if (State.lang === 'en') {
        if (S.pencil === null) S.pencil = true;
        S.pencilBoard = S.pencil;
      } else {
        S.pencil = false;
      }
      paint(); refresh();
    };

    const doReset = () => {
      if (State.lang === 'en') S.board = SU.generate();
      newGame();
    };

    const lose = () => {
      S.busy = true; S.sel = -1; lock(); paint(); refresh();
      parts.screen.classList.add('flash');
      S.timers.push(setTimeout(() => {
        parts.screen.classList.remove('flash');
        S.busy = false;
        unlock();
        doReset();
      }, 700));
    };

    const win = () => {
      S.over = true; S.sel = -1;
      paint(); refresh();
      State.solved.sudoku = true;
      const first = !S.everSolved;
      S.everSolved = true;

      const noPencil = State.lang === 'en' ? !S.pencilBoard : !S.pencilEver;
      if (first && noPencil) {
        const list = I18N[State.lang === 'en' ? 'en' : 'vi'].sub.easy;
        UI.subtitle(list[Math.floor(Math.random() * list.length)]);
      }
      if (onWin) S.timers.push(setTimeout(onWin, 900));
    };

    const canAct = () => !S.over && !S.busy && !State.isLocked();

    const input = (d) => {
      if (!canAct() || S.sel < 0) return;
      if (!S.game.set(S.sel, d)) return;
      paint();
      if (S.game.wrongCount() > 3) { lose(); return; }
      if (S.game.won()) win();
    };

    grid.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !canAct()) return;
      const t = e.target;
      if (!t || !t.classList || !t.classList.contains('sg-cell')) return;
      e.preventDefault();
      S.sel = Number(t.getAttribute('data-i'));
      paint();
    });

    const onKey = (e) => {
      if (!isActive || !isActive() || !canAct()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      let handled = true;
      if (e.key >= '0' && e.key <= '9') input(Number(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete') input(0);
      else if (e.key.indexOf('Arrow') === 0) {
        let s = S.sel < 0 ? 40 : S.sel;
        let r = Math.floor(s / 9), c = s % 9;
        if (S.sel >= 0) {
          if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
          if (e.key === 'ArrowDown') r = Math.min(8, r + 1);

          if (e.key === 'ArrowLeft') { s = (s + SU.N - 1) % SU.N; r = Math.floor(s / 9); c = s % 9; }
          if (e.key === 'ArrowRight') { s = (s + 1) % SU.N; r = Math.floor(s / 9); c = s % 9; }
        }
        S.sel = r * 9 + c; paint();
      } else handled = false;
      if (handled) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);

    btn.reset.addEventListener('click', () => {
      if (S.busy || State.isLocked()) return;
      if (S.over && State.lang !== 'en') return;
      doReset();
    });
    btn.nums.forEach((n, d) => n.addEventListener('click', () => input(d)));
    btn.pencil.addEventListener('click', () => {
      if (!canAct()) return;
      if (State.lang === 'en') {
        if (S.pencil) {
          S.pencil = false;
          doReset();
        } else {
          S.pencil = true; S.pencilBoard = true;
          paint(); refresh();
        }
        return;
      }
      S.pencil = !S.pencil;
      if (S.pencil) S.pencilEver = true;
      paint(); refresh();
    });

    return {
      state: S,
      paint: paint,

      ensure() {
        if (!S.board) { S.board = SU.generate(); newGame(); }
      },
      dispose() {
        S.timers.forEach(clearTimeout);
        while (S.locks > 0) unlock();
        document.removeEventListener('keydown', onKey);
      }
    };
  }
};
