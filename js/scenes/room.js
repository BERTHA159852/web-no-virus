Scenes.register('room', {
  enter(stage) {
    this._alive = true;
    this._locks = 0;
    this._timers = [];
    this._revealed = false;
    this._state = 'drawing';
    this._letterRead = false;
    this._keyShown = false;
    this._keyTaken = false;
    this._seen = {};

    const L = I18N.vi.letter;
    const paras = L.paragraphs.map((t) => '<p>' + t + '</p>').join('');

    stage.innerHTML =
      '<div class="world" id="world">' +
      '<svg id="art" class="art" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg>' +
      '</div>' +
      '<div class="letter-overlay" id="letter" hidden>' +
      '<div class="letter-paper">' +
      '<p class="letter-title">' + L.title + '</p>' + paras +
      '<p class="letter-sign">' + L.sign + '</p>' +
      '</div></div>';

    const world = stage.querySelector('#world');
    const svg = this._svg = stage.querySelector('#art');
    this._letterEl = stage.querySelector('#letter');
    Camera.init(svg, Art.WALL_VIEW);
    const refs = this._refs = Art.build(svg);
    const dev = this._dev = Devices.build(svg);
    this._turn = Art.buildTurn(svg);
    this._mine = MineUI.create(dev.items.mine.parts, () => {
      if (this._state === 'item' && this._item === 'mine') this._closeItem();
    });
    this._sudoku = SudokuUI.create(dev.items.sudoku.parts, () => {
      if (this._state === 'item' && this._item === 'sudoku') this._closeItem();
    }, () => this._state === 'item' && this._item === 'sudoku');
    this._nono = NonoUI.create(dev.items.nono.parts, () => {
      if (this._state === 'item' && this._item === 'nono') this._closeItem();
    });
    this._button = UselessUI.create(dev.items.button.parts, dev.setDigits);

    this._video = VideoUI.create(dev.items.video.parts, () => {
      if (State.lang === 'en') this._enEnding();
      else Scenes.go('endingVI', null, { instant: true });
    });

    refs.doorHit.addEventListener('click', () => this._openDoor());
    refs.tableHit.addEventListener('click', () => this._openTable());
    refs.boxHit.addEventListener('click', () => this._clickBox());
    refs.letterHit.addEventListener('click', () => this._readLetter());
    refs.keyHit.addEventListener('click', () => this._takeKey());
    Devices.ORDER.forEach((name) => {
      dev.items[name].hit.addEventListener('click', () => this._openItem(name));
    });

    const k = (world.clientWidth || 1280) / 1600;
    refs.wallPaths.forEach((p) => { p.style.strokeWidth = (2 / k).toFixed(3); });

    this._lock();
    if (State.lang === 'en') UI.subtitle(I18N.en.sub.intro);

    const ms = Draw.drawIn(refs.wallPaths);
    this._later(() => {
      Draw.finishDraw(refs.wallPaths);
      this._state = 'wall';
      refs.doorHit.classList.add('on');
      this._unlock();
    }, ms + 80);
  },

  exit() {
    this._alive = false;
    Draw.cancelAll();
    this._timers.forEach(clearTimeout);
    if (this._mine) this._mine.dispose();
    if (this._sudoku) this._sudoku.dispose();
    if (this._nono) this._nono.dispose();
    if (this._button) this._button.dispose();
    if (this._video) this._video.dispose();
    while (this._locks > 0) this._unlock();
  },

  _lock() { this._locks++; State.lock(); },
  _unlock() { if (this._locks > 0) { this._locks--; State.unlock(); } },
  _later(fn, ms) { this._timers.push(setTimeout(fn, ms)); },

  async _cut(view) {
    const svg = this._svg;
    svg.style.transition = 'opacity 150ms';
    svg.style.opacity = '0';
    await Draw.wait(170);
    if (!this._alive) return;
    Camera.set(view);
    void svg.getBoundingClientRect();
    svg.style.opacity = '1';
    await Draw.wait(170);
  },

  _setTableHits(on) {
    const r = this._refs;
    r.boxHit.classList.toggle('on', on);
    r.letterHit.classList.toggle('on', on && !this._letterRead);
    r.keyHit.classList.toggle('on', on && this._keyShown && !this._keyTaken);
  },

  _setItemHits(on) {
    Devices.ORDER.forEach((n) => {
      const usable = n !== 'button' || this._button.canEnter();
      this._dev.items[n].hit.classList.toggle('on', on && usable);
    });
  },

  _syncLamps() {
    ['mine', 'sudoku', 'nono'].forEach((k, i) => this._dev.setLamp(i, State.solved[k]));
  },

  async _openDoor() {
    if (this._state !== 'wall' || State.isLocked()) return;
    const refs = this._refs;
    this._state = 'opening';
    refs.doorHit.classList.remove('on');
    this._lock();

    refs.room.style.transition = 'opacity 300ms';
    refs.room.style.opacity = '1';

    await Draw.tween(900, (e) => {
      const sx = 1 - 0.85 * e;
      refs.leaf.setAttribute('transform', 'translate(740 0) scale(' + sx + ' 1) translate(-740 0)');
    }, Draw.easeInOutCubic);
    if (!this._alive) return;
    await Draw.wait(250);
    if (!this._alive) return;

    await Camera.to(Art.ROOM_VIEW, 1600, (t) => {
      if (t >= 0.6 && !this._revealed) {
        this._revealed = true;
        refs.room.removeAttribute('clip-path');
        refs.wall.style.transition = 'opacity 500ms';
        refs.wall.style.opacity = '0';
      }
    });
    if (!this._alive) return;

    this._state = 'room';
    refs.tableHit.classList.add('on');
    this._unlock();
  },

  async _openTable() {
    if (this._state !== 'room' || State.isLocked()) return;
    const refs = this._refs;
    this._state = 'zoomingTable';
    refs.tableHit.classList.remove('on');
    this._lock();

    await Camera.to(Art.TABLE_VIEW, 1100);
    if (!this._alive) return;

    this._state = 'table';
    UI.setBack(() => this._closeTable());
    this._setTableHits(true);
    this._unlock();
  },

  async _closeTable() {
    if (this._state !== 'table') return;
    const refs = this._refs;
    this._state = 'zoomingRoom';
    UI.setBack(null);
    this._setTableHits(false);
    this._lock();

    await Camera.to(Art.ROOM_VIEW, 900);
    if (!this._alive) return;

    this._state = 'room';
    refs.tableHit.classList.add('on');
    this._unlock();
  },

  _readLetter() {
    if (this._state !== 'table' || State.isLocked()) return;
    this._state = 'reading';
    this._setTableHits(false);
    UI.setBack(() => this._closeLetter());

    const el = this._letterEl;
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add('show');

    if (State.lang === 'en') {
      this._lock();
      this._later(() => {
        UI.subtitle(I18N.en.sub.letterLang);
        this._unlock();
      }, 500);
    }
  },

  _closeLetter() {
    if (this._state !== 'reading') return;
    this._state = 'table';
    this._letterRead = true;
    this._keyShown = true;

    const el = this._letterEl;
    el.classList.remove('show');
    this._later(() => { el.hidden = true; }, 260);
    this._refs.letterG.style.display = 'none';
    this._refs.keyG.style.display = '';

    UI.setBack(() => this._closeTable());
    this._setTableHits(true);
    if (State.lang === 'en') UI.subtitle(I18N.en.sub.keyFound);
  },

  _takeKey() {
    if (this._state !== 'table' || State.isLocked() || !this._keyShown || this._keyTaken) return;
    const refs = this._refs;
    this._keyTaken = true;
    refs.keyHit.classList.remove('on');
    refs.keyG.style.transition = 'opacity 250ms';
    refs.keyG.style.opacity = '0';
    this._later(() => { refs.keyG.style.display = 'none'; }, 270);
  },

  _clickBox() {
    if (this._state !== 'table' || State.isLocked()) return;
    if (!this._keyTaken) {
      UI.subtitle(State.lang === 'en' ? I18N.en.sub.boxLocked : I18N.vi.sub.boxLocked);
      return;
    }
    this._openBox();
  },

  async _openBox() {
    this._state = 'openingBox';
    this._setTableHits(false);
    this._lock();

    await Camera.to(Art.BOX_VIEW, 500);
    if (!this._alive) return;
    await this._cut(this._dev.interiorView);
    if (!this._alive) return;

    this._state = 'box';
    this._setItemHits(true);
    UI.setBack(() => this._closeBox());
    this._unlock();
  },

  async _closeBox() {
    if (this._state !== 'box') return;
    this._state = 'closingBox';
    this._setItemHits(false);
    this._lock();

    await this._cut(Art.BOX_VIEW);
    if (!this._alive) return;
    await Camera.to(Art.TABLE_VIEW, 500);
    if (!this._alive) return;

    this._state = 'table';
    UI.setBack(() => this._closeTable());
    this._setTableHits(true);
    this._unlock();
  },

  async _openItem(name) {
    if (this._state !== 'box' || State.isLocked()) return;
    if (name === 'button' && !this._button.canEnter()) return;
    this._state = 'item';
    this._item = name;
    this._setItemHits(false);
    this._lock();

    if (name === 'mine') this._mine.ensure();
    if (name === 'sudoku') this._sudoku.ensure();
    if (name === 'nono') this._nono.ensure();
    await this._cut(this._dev.items[name].view);
    if (!this._alive) return;

    UI.setBack(() => this._closeItem());
    this._unlock();

    if (State.lang === 'en' && !this._seen[name]) {
      this._seen[name] = true;
      UI.subtitle(I18N.en.sub.item[name]);
    }
  },

  async _enEnding() {
    if (this._state !== 'item') return;
    this._state = 'leaving';
    this._item = null;
    UI.setBack(null);
    this._lock();

    UI.subtitle(I18N.en.sub.leave);
    await this._cut(this._dev.interiorView);
    if (!this._alive) return;
    await Draw.wait(Config.EN_BOX_HOLD_MS);
    if (!this._alive) return;

    this._turn.style.display = '';
    await this._cut(Art.ROOM_VIEW);
    if (!this._alive) return;

    await Camera.to(Art.TURN_END_VIEW, Config.EN_TURN_MS);
    if (!this._alive) return;
    const dz = Art.DOOR_ZOOM_VIEW, zc = Art.DOOR_ZOOM_CENTER;
    await Camera.zoomTo(zc[0], zc[1], dz.w, Config.EN_DOOR_ZOOM_MS);
    if (!this._alive) return;

    await Draw.wait(Config.EN_LEAVE_HOLD_MS);
    if (!this._alive) return;
    Scenes.go('endingEN');
  },

  async _closeItem() {
    if (this._state !== 'item') return;
    this._state = 'closingItem';
    const name = this._item;
    this._lock();

    this._syncLamps();
    await this._cut(this._dev.interiorView);
    if (!this._alive) return;

    this._state = 'box';
    this._item = null;

    const nowLocked = name === 'button' && this._button.onExit();
    this._setItemHits(true);
    UI.setBack(() => this._closeBox());
    this._unlock();
    if (nowLocked) UI.subtitle(I18N.en.sub.uselessWhy);
  }
});
