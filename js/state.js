const State = {
  lang: 'vi',
  enUnlocked: false,
  solved: { mine: false, sudoku: false, nono: false },

  _locks: 0,

  isLocked() {
    return this._locks > 0;
  },

  lock() {
    this._locks++;
    this._syncBlocker();
  },

  unlock() {
    if (this._locks > 0) this._locks--;
    this._syncBlocker();
  },

  _syncBlocker() {
    const blocker = document.getElementById('blocker');
    if (blocker) blocker.hidden = this._locks === 0;
  }
};
