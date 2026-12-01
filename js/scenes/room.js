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

   Mỗi bước chuyển đều khóa tương tác, và chỉ chạy được từ đúng trạng thái
   của nó, nên không thể kích hoạt một hoạt hình hai lần.
   Giai đoạn 3 sẽ thêm hộp / thư / chìa khóa vào bước "table".
   ============================================================ */

Scenes.register('room', {

  enter(stage) {
    this._alive = true;
    this._locks = 0;
    this._timers = [];
    this._revealed = false;
    this._state = 'drawing';

    stage.innerHTML =
      '<div class="world" id="world">' +
      '<svg id="art" class="art" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg>' +
      '</div>';

    const world = stage.querySelector('#world');
    const svg = stage.querySelector('#art');
    Camera.init(svg, Art.WALL_VIEW);
    const refs = this._refs = Art.build(svg);

    refs.doorHit.addEventListener('click', () => this._openDoor());
    refs.tableHit.addEventListener('click', () => this._openTable());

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
    while (this._locks > 0) this._unlock();
  },

  /* ---------- Công cụ nhỏ ---------- */
  _lock() { this._locks++; State.lock(); },
  _unlock() { if (this._locks > 0) { this._locks--; State.unlock(); } },
  _later(fn, ms) { this._timers.push(setTimeout(fn, ms)); },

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
    this._unlock();
  },

  /* ---------- Back: lùi ra khỏi bàn ---------- */
  async _closeTable() {
    if (this._state !== 'table') return;
    const refs = this._refs;
    this._state = 'zoomingRoom';
    UI.setBack(null);
    this._lock();

    await Camera.to(Art.ROOM_VIEW, 900);
    if (!this._alive) return;

    this._state = 'room';
    refs.tableHit.classList.add('on');
    this._unlock();
  }
});
