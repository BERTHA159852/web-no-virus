const MineUI = {
  CELL: 20,
  OX: 40, OY: 40,

  create(parts, onWin) {
    const CELL = this.CELL, OX = this.OX, OY = this.OY;
    const M = Minesweeper;
    const grid = parts.grid, btn = parts.buttons;

    const S = {
      board: null, game: null,
      flagMode: false,
      over: false,
      busy: false,
      resetCount: 0,
      everSolved: false,
      mask: 0, downCell: -1,
      locks: 0, timers: []
    };

    const cells = [];
    for (let i = 0; i < M.N; i++) {
      const x = OX + (i % M.W) * CELL, y = OY + Math.floor(i / M.W) * CELL;
      const g = Draw.el('g', null, grid);
      const rect = Draw.el('rect', { x: x, y: y, width: CELL, height: CELL, 'class': 'mg-cell', 'data-i': i }, g);
      const txt = Draw.el('text', { x: x + CELL / 2, y: y + 15, 'font-size': 13, 'text-anchor': 'middle', 'class': 'mg-num' }, g);
      const flag = Draw.el('path', {
        d: 'M' + (x + 7) + ' ' + (y + 4) + 'L' + (x + 15) + ' ' + (y + 8) + 'L' + (x + 7) + ' ' + (y + 12) + 'Z' +
           'M' + (x + 7) + ' ' + (y + 4) + 'V' + (y + 16),
        'class': 'mg-flag'
      }, g);
      flag.style.display = 'none';
      cells.push({ rect: rect, txt: txt, flag: flag });
    }

    const startMark = Draw.el('text', { 'font-size': 16, 'text-anchor': 'middle', 'class': 'mg-start' }, grid);
    startMark.textContent = 'X';

    const paint = () => {
      const g = S.game, b = S.board;
      for (let i = 0; i < M.N; i++) {
        const c = cells[i];
        const open = !!g.revealed[i];
        c.rect.setAttribute('class', 'mg-cell' + (open ? ' open' : ''));
        const n = open ? b.counts[i] : 0;
        c.txt.textContent = n ? String(n) : '';
        c.txt.setAttribute('class', 'mg-num n' + n);

        c.flag.style.display = (g.flagged[i] || (S.over && b.mines[i])) ? '' : 'none';
      }
      const s = b.start;
      startMark.setAttribute('x', OX + (s % M.W) * CELL + CELL / 2);
      startMark.setAttribute('y', OY + Math.floor(s / M.W) * CELL + 16);
      startMark.style.display = g.started ? 'none' : '';
    };

    const refresh = () => {
      const vi = State.lang !== 'en';
      const live = !S.over && !S.busy;
      grid.classList.toggle('active', live);
      btn.reset.classList.toggle('btn-on', !S.busy && !(S.over && vi));
      btn.flag.classList.toggle('btn-on', live);
      btn.open.classList.toggle('btn-on', live);
      btn.flag.classList.toggle('pressed', S.flagMode);
    };

    const lock = () => { S.locks++; State.lock(); };
    const unlock = () => { if (S.locks > 0) { S.locks--; State.unlock(); } };

    const newGame = () => {
      S.game = new M.Game(S.board);
      S.flagMode = false;
      S.over = false;
      paint(); refresh();
    };

    const doReset = () => {
      S.resetCount++;
      if (State.lang === 'en') S.board = M.generate();
      newGame();
    };

    const lose = () => {
      S.busy = true; lock(); refresh();
      parts.screen.classList.add('flash');
      S.timers.push(setTimeout(() => {
        parts.screen.classList.remove('flash');
        S.busy = false;
        unlock();
        doReset();
      }, 700));
    };

    const win = () => {
      S.over = true;
      paint(); refresh();
      State.solved.mine = true;
      const first = !S.everSolved;
      S.everSolved = true;

      const noReset = State.lang === 'en' || S.resetCount === 0;
      if (first && S.game.flagsPlaced === 0 && noReset) {
        const list = I18N[State.lang === 'en' ? 'en' : 'vi'].sub.easy;
        UI.subtitle(list[Math.floor(Math.random() * list.length)]);
      }
      if (onWin) S.timers.push(setTimeout(onWin, 900));
    };

    const afterOpen = (r) => {
      if (r.hitMine) { lose(); return; }
      paint();
      if (S.game.won()) win();
    };

    const idxOf = (el) => (el && el.getAttribute && el.classList && el.classList.contains('mg-cell'))
      ? Number(el.getAttribute('data-i')) : -1;

    const act = (mask, i) => {
      if (S.over || S.busy || State.isLocked()) return;
      const g = S.game;
      if (mask === 3) { afterOpen(g.chord(i)); return; }
      const leftIsReveal = !S.flagMode;
      const wantReveal = (mask === 1) ? leftIsReveal : !leftIsReveal;
      if (wantReveal) afterOpen(g.reveal(i));
      else if (g.toggleFlag(i)) paint();
    };

    grid.addEventListener('contextmenu', (e) => e.preventDefault());
    grid.addEventListener('mousedown', (e) => {
      const i = idxOf(e.target);
      if (i < 0 || (e.button !== 0 && e.button !== 2)) return;
      e.preventDefault();
      if (S.mask === 0) S.downCell = i;
      S.mask |= (e.button === 0) ? 1 : 2;
    });
    const onUp = (e) => {
      if (!S.mask || e.buttons !== 0) return;
      const mask = S.mask, down = S.downCell;
      S.mask = 0; S.downCell = -1;
      if (idxOf(e.target) === down) act(mask, down);
    };
    const onBlur = () => { S.mask = 0; S.downCell = -1; };
    window.addEventListener('mouseup', onUp);
    window.addEventListener('blur', onBlur);

    btn.reset.addEventListener('click', () => {
      if (S.busy || State.isLocked()) return;
      if (S.over && State.lang !== 'en') return;
      doReset();
    });
    btn.flag.addEventListener('click', () => {
      if (S.over || S.busy || State.isLocked()) return;
      S.flagMode = !S.flagMode; refresh();
    });
    btn.open.addEventListener('click', () => {
      if (S.over || S.busy || State.isLocked()) return;
      S.flagMode = false; refresh();
    });

    return {
      state: S,
      paint: paint,

      ensure() {
        if (!S.board) { S.board = M.generate(); newGame(); }
      },
      dispose() {
        S.timers.forEach(clearTimeout);
        while (S.locks > 0) unlock();
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('blur', onBlur);
      }
    };
  }
};
