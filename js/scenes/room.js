/* ============================================================
   scenes/room.js  -  Luồng của cảnh phòng (cả hai tuyến dùng chung):

     drawing  : các nét vẽ tường + cửa (tuyến EN hiện phụ đề mở đầu)
        v
     wall     : chỉ cánh cửa nhận click
        v  (click cửa)
     opening  : cửa mở, rồi máy quay zoom vào căn phòng
        v
     room     : chỉ cái bàn nhận click
        v  (click bàn)
     table    : zoom sát cái bàn. Back / Esc để lùi ra lại phòng
        v  (Back)
     room

   Trên bàn (giai đoạn 3):
     table --(bấm thư)---> reading --(Back)--> table  (thư biến mất, lộ chìa khóa)
     table --(bấm chìa)--> chìa biến mất, hộp được mở khóa
     table --(bấm hộp)---> hộp còn khóa: chỉ hiện phụ đề "đã bị khóa"
                            hộp đã mở  : openingBox -> box (5 món nằm trong khay)
     box   --(bấm món)---> item (góc nhìn chi tiết của món) --(Back)--> box
     box   --(Back)------> closingBox -> table

   Mỗi bước chuyển đều khóa tương tác, và chỉ chạy được từ đúng trạng thái
   của nó, nên không thể kích hoạt một hoạt hình hai lần.
   ============================================================ */

Scenes.register('room', {

  enter(stage) {
    this._alive = true;
    this._locks = 0;
    this._timers = [];
    this._revealed = false;
    this._state = 'drawing';
    this._letterRead = false;   // đã đọc thư (thư biến mất, lộ chìa khóa)
    this._keyShown = false;     // chìa khóa đang nằm trên bàn
    this._keyTaken = false;     // đã nhặt chìa => hộp được mở khóa
    this._seen = {};            // món nào trong hộp đã bấm lần đầu (cho phụ đề EN)

    // Bức thư luôn bằng tiếng Việt, kể cả ở tuyến EN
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
    this._turn = Art.buildTurn(svg);   // phòng nhìn từ phía cánh cửa (ẩn; chỉ dùng ở kết thúc EN)
    this._mine = MineUI.create(dev.items.mine.parts, () => {
      if (this._state === 'item' && this._item === 'mine') this._closeItem();   // thắng: tự thoát
    });   // máy dò mìn (giai đoạn 4)
    this._sudoku = SudokuUI.create(dev.items.sudoku.parts, () => {
      if (this._state === 'item' && this._item === 'sudoku') this._closeItem();   // thắng: tự thoát
    }, () => this._state === 'item' && this._item === 'sudoku');                   // máy Sudoku (giai đoạn 5)
    this._nono = NonoUI.create(dev.items.nono.parts, () => {
      if (this._state === 'item' && this._item === 'nono') this._closeItem();       // thắng: tự thoát
    });   // máy Nonogram (giai đoạn 6)
    this._button = UselessUI.create(dev.items.button.parts, dev.setDigits);   // nút vô dụng (giai đoạn 7)
    // Máy video (giai đoạn 8): nút PHÁT chỉ chạy khi đủ 3 game.
    //   VI: hết 7s chữ giữ chỗ -> màn nhiễu + 404.
    //   EN: video chạy vài giây, máy rè hỏng -> camera lùi ra khỏi phòng -> True ending (xem _enEnding)
    this._video = VideoUI.create(dev.items.video.parts, () => {
      if (State.lang === 'en') this._enEnding();
      else Scenes.go('endingVI', null, { instant: true });
    });
<<<<<<< HEAD

=======
    // Máy video (giai đoạn 8): nút PHÁT chỉ chạy khi đủ 3 game; hết 7s chữ giữ chỗ -> màn nhiễu + 404 (VI)
    this._video = VideoUI.create(dev.items.video.parts, () => Scenes.go('endingVI', null, { instant: true }));
>>>>>>> 2f5d114b3c04975d1878f11a6ef529d4c12e39f8
    refs.doorHit.addEventListener('click', () => this._openDoor());
    refs.tableHit.addEventListener('click', () => this._openTable());
    refs.boxHit.addEventListener('click', () => this._clickBox());
    refs.letterHit.addEventListener('click', () => this._readLetter());
    refs.keyHit.addEventListener('click', () => this._takeKey());
    Devices.ORDER.forEach((name) => {
      dev.items[name].hit.addEventListener('click', () => this._openItem(name));
    });

    /* ----- Vẽ tường + cửa ----- */
    // Trong lúc đang vẽ, độ dày nét tính theo đơn vị thế giới để ra đúng 2px trên màn hình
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

  /* ---------- Công cụ nhỏ ---------- */
  _lock() { this._locks++; State.lock(); },
  _unlock() { if (this._locks > 0) { this._locks--; State.unlock(); } },
  _later(fn, ms) { this._timers.push(setTimeout(fn, ms)); },

  // Cắt sang góc nhìn khác (không zoom): mờ đi -> đổi viewBox -> hiện lại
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

  // Bật/tắt vùng nhấn của những thứ đang nhìn thấy trên bàn
  _setTableHits(on) {
    const r = this._refs;
    r.boxHit.classList.toggle('on', on);
    r.letterHit.classList.toggle('on', on && !this._letterRead);
    r.keyHit.classList.toggle('on', on && this._keyShown && !this._keyTaken);
  },

  // Bật/tắt vùng nhấn của 5 món trong khay (nút vô dụng đã khóa vĩnh viễn thì không bật lại)
  _setItemHits(on) {
    Devices.ORDER.forEach((n) => {
      const usable = n !== 'button' || this._button.canEnter();
      this._dev.items[n].hit.classList.toggle('on', on && usable);
    });
  },

  // Đèn trên máy video: X đỏ -> O xanh cho mỗi mini game đã giải (thứ tự: dò mìn, Sudoku, Nonogram)
  _syncLamps() {
    ['mine', 'sudoku', 'nono'].forEach((k, i) => this._dev.setLamp(i, State.solved[k]));
  },

  /* ---------- Click cửa: mở cửa rồi zoom vào phòng ---------- */
  async _openDoor() {
    if (this._state !== 'wall' || State.isLocked()) return;
    const refs = this._refs;
    this._state = 'opening';
    refs.doorHit.classList.remove('on');
    this._lock();

    // Hé lộ căn phòng sau cánh cửa
    refs.room.style.transition = 'opacity 300ms';
    refs.room.style.opacity = '1';

    // Cánh cửa xoay vào trong: co bề ngang về phía bản lề (x = 740)
    await Draw.tween(900, (e) => {
      const sx = 1 - 0.85 * e;
      refs.leaf.setAttribute('transform', 'translate(740 0) scale(' + sx + ' 1) translate(-740 0)');
    }, Draw.easeInOutCubic);
    if (!this._alive) return;
    await Draw.wait(250);
    if (!this._alive) return;

    // Máy quay zoom vào phòng. Gần cuối: bỏ vùng cắt ô cửa và mờ bức tường đi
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

  /* ---------- Click bàn: zoom sát cái bàn ---------- */
  async _openTable() {
    if (this._state !== 'room' || State.isLocked()) return;
    const refs = this._refs;
    this._state = 'zoomingTable';
    refs.tableHit.classList.remove('on');
    this._lock();

    await Camera.to(Art.TABLE_VIEW, 1100);
    if (!this._alive) return;

    this._state = 'table';
    UI.setBack(() => this._closeTable());   // Back / Esc: lùi ra khỏi bàn
    this._setTableHits(true);               // hộp, thư (và chìa nếu có) nhận click
    this._unlock();
  },

  /* ---------- Back: lùi ra khỏi bàn ---------- */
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

  /* ============================================================
     TRÊN BÀN
     ============================================================ */

  /* ---------- Bức thư ---------- */
  _readLetter() {
    if (this._state !== 'table' || State.isLocked()) return;
    this._state = 'reading';
    this._setTableHits(false);
    UI.setBack(() => this._closeLetter());   // Back / Esc: gấp thư lại

    const el = this._letterEl;
    el.hidden = false;
    void el.offsetWidth;                     // ép trình duyệt cập nhật để hiệu ứng mờ chạy
    el.classList.add('show');

    // Tuyến EN: khóa mọi tương tác 0,5 giây, rồi hiện phụ đề "WTF is this language".
    // (Phụ đề EN tự khóa tiếp trong lúc hiện; ta chỉ nhả khóa 0,5s SAU KHI phụ đề đã giữ khóa.)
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

    // Thư biến mất, để lộ chiếc chìa khóa nằm bên dưới
    const el = this._letterEl;
    el.classList.remove('show');
    this._later(() => { el.hidden = true; }, 260);
    this._refs.letterG.style.display = 'none';
    this._refs.keyG.style.display = '';

    UI.setBack(() => this._closeTable());
    this._setTableHits(true);
    if (State.lang === 'en') UI.subtitle(I18N.en.sub.keyFound);
  },

  /* ---------- Chìa khóa ---------- */
  _takeKey() {
    if (this._state !== 'table' || State.isLocked() || !this._keyShown || this._keyTaken) return;
    const refs = this._refs;
    this._keyTaken = true;                   // chiếc hộp từ giờ không còn bị khóa
    refs.keyHit.classList.remove('on');
    refs.keyG.style.transition = 'opacity 250ms';
    refs.keyG.style.opacity = '0';
    this._later(() => { refs.keyG.style.display = 'none'; }, 270);
  },

  /* ---------- Chiếc hộp ---------- */
  _clickBox() {
    if (this._state !== 'table' || State.isLocked()) return;
    if (!this._keyTaken) {
      UI.subtitle(State.lang === 'en' ? I18N.en.sub.boxLocked : I18N.vi.sub.boxLocked);
      return;
    }
    this._openBox();
  },

  // Zoom sát chiếc hộp, rồi cắt sang cảnh bên trong hộp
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

  // Back từ trong hộp: cắt về cảnh zoom hộp rồi lùi ra góc nhìn bàn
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

  /* ---------- Từng món trong hộp ---------- */
  async _openItem(name) {
    if (this._state !== 'box' || State.isLocked()) return;
    if (name === 'button' && !this._button.canEnter()) return;   // nút vô dụng đã bị khóa vĩnh viễn
    this._state = 'item';
    this._item = name;
    this._setItemHits(false);
    this._lock();

    if (name === 'mine') this._mine.ensure();   // lần đầu: tạo bảng dò mìn
    if (name === 'sudoku') this._sudoku.ensure();   // lần đầu: tạo đề Sudoku
    if (name === 'nono') this._nono.ensure();       // lần đầu: tạo đề Nonogram
    await this._cut(this._dev.items[name].view);
    if (!this._alive) return;

    UI.setBack(() => this._closeItem());
    this._unlock();

    // Tuyến EN: phụ đề chỉ hiện ở LẦN ĐẦU bấm vào món đó
    if (State.lang === 'en' && !this._seen[name]) {
      this._seen[name] = true;
      UI.subtitle(I18N.en.sub.item[name]);
    }
  },

  /* ---------- Kết thúc tuyến EN: chuyển cảnh cuối ----------
     Gọi khi máy video EN đã rè xong, đen màn hình và đứng yên 5s (xem video-ui.js).
       0) phụ đề "What a useless room. Let's get rid of it." hiện ngay lúc bắt đầu
       1) cắt về cảnh chiếc hộp (5 món), ở lại EN_BOX_HOLD_MS (1s)
       2) cắt về góc bao quát căn phòng
       3) xoay người về phía cánh cửa (trượt ngang qua bức tường hông sang "phòng phía đối diện", trống rỗng,
          đối xứng với căn phòng ban đầu, ở giữa là cánh cửa VẪN ĐANG MỞ)
       4) zoom thật sâu vào ô cửa cho tới khi mọi nét vẽ trôi ra khỏi màn hình, chỉ còn nền trắng; đợi EN_LEAVE_HOLD_MS (1s)
       5) màn True ending (scenes/ending-en.js)
     Tương tác vẫn bị khóa suốt quá trình (máy video giữ khóa cho đến khi rời cảnh). Không có Back. */
  async _enEnding() {
    if (this._state !== 'item') return;
    this._state = 'leaving';
    this._item = null;
    UI.setBack(null);
    this._lock();

    UI.subtitle(I18N.en.sub.leave);                   // phụ đề hiện ngay khi bắt đầu chuyển cảnh
    await this._cut(this._dev.interiorView);          // 1) cảnh chiếc hộp
    if (!this._alive) return;
    await Draw.wait(Config.EN_BOX_HOLD_MS);
    if (!this._alive) return;

    this._turn.style.display = '';                    // hiện phần phòng phía đối diện (nằm ngoài tầm nhìn)
    await this._cut(Art.ROOM_VIEW);                   // 2) góc bao quát căn phòng
    if (!this._alive) return;

    await Camera.to(Art.TURN_END_VIEW, Config.EN_TURN_MS);       // 3) xoay về phía cánh cửa
    if (!this._alive) return;
    const dz = Art.DOOR_ZOOM_VIEW, zc = Art.DOOR_ZOOM_CENTER;     // 4) zoom thật sâu vào ô cửa: nét vẽ trôi ra khỏi màn hình
    await Camera.zoomTo(zc[0], zc[1], dz.w, Config.EN_DOOR_ZOOM_MS);
    if (!this._alive) return;

    await Draw.wait(Config.EN_LEAVE_HOLD_MS);
    if (!this._alive) return;
    Scenes.go('endingEN');                            // 5) True ending
  },

  async _closeItem() {
    if (this._state !== 'item') return;
    this._state = 'closingItem';
    const name = this._item;
    this._lock();

    this._syncLamps();   // lúc này đang ở cảnh chi tiết nên đổi đèn không bị thấy; ra khay là đã thấy O xanh
    await this._cut(this._dev.interiorView);
    if (!this._alive) return;

    this._state = 'box';
    this._item = null;
    // Thoát khỏi nút vô dụng (EN) sau khi đã vượt 99: máy bị khóa vĩnh viễn + phụ đề
    const nowLocked = name === 'button' && this._button.onExit();
    this._setItemHits(true);
    UI.setBack(() => this._closeBox());
    this._unlock();
    if (nowLocked) UI.subtitle(I18N.en.sub.uselessWhy);
  }
});
