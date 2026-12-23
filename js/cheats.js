(function () {
  const room = () => (Scenes.current === Scenes._registry.room ? Scenes._registry.room : null);
  const click = (el, button) => {
    const o = { bubbles: true, cancelable: true, button: button || 0 };
    el.dispatchEvent(new MouseEvent('mousedown', o));
    el.dispatchEvent(new MouseEvent('mouseup', o));
  };
  const press = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  const cell = (parts, i) => parts.grid.querySelector('[data-i="' + i + '"]');
  const solveMine = (R) => {
    const S = R._mine.state, parts = R._dev.items.mine.parts;
    if (!S.game || S.over || S.busy) return;
    press(parts.buttons.open);                              
    const g = S.game, mines = S.board.mines;
    if (!g.started) click(cell(parts, S.board.start));      
    for (let i = 0; i < Minesweeper.N; i++) {
      if (mines[i] || g.revealed[i]) continue;
      if (g.flagged[i]) click(cell(parts, i), 2);           
      click(cell(parts, i));
    }
  };
  const solveSudoku = (R) => {
    const S = R._sudoku.state, parts = R._dev.items.sudoku.parts;
    if (!S.game || S.over || S.busy) return;
    const sol = S.board.solution;
    for (let i = 0; i < Sudoku.N; i++) {
      if (S.game.isGiven(i) || S.game.values[i] === sol[i]) continue;
      click(cell(parts, i));                                // chọn ô
      press(parts.buttons.nums[sol[i]]);                    // bấm nút số
    }
  };

  const solveNono = (R) => {
    const S = R._nono.state, parts = R._dev.items.nono.parts;
    if (!S.game || S.over || S.busy) return;
    const sol = S.board.solution, cells = S.game.cells;
    press(parts.buttons.black);                             
    for (let i = 0; i < sol.length; i++) {                  
      if (!sol[i] && cells[i] === 1) click(cell(parts, i));
    }
    for (let i = 0; i < sol.length; i++) {                  
      if (sol[i] && cells[i] !== 1) click(cell(parts, i));
    }
  };

  const solvers = { mine: solveMine, sudoku: solveSudoku, nono: solveNono };

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' && e.key !== 'F3') return;
    const R = room();
    if (!R) return;
    e.preventDefault();
    if (State.isLocked()) return;                           

    if (e.key === 'F2') {
      if (R._state === 'item' && solvers[R._item]) solvers[R._item](R);
    } else {
      State.solved.mine = State.solved.sudoku = State.solved.nono = true;
      R._syncLamps();
    }
  }, true);
})();
