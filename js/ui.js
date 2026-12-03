/* ============================================================
   ui.js  -  Các công cụ giao diện dùng chung:
     UI.isMobileDevice()  - có phải điện thoại/máy tính bảng không
     UI.subtitle(text)    - hiện phụ đề
     UI.setBack(fn)       - bật/tắt nút Back (và phím Esc)
     UI.blockBrowserMenus() - chặn menu chuột phải của trình duyệt
     Scenes               - đăng ký và chuyển cảnh
   ============================================================ */

const UI = {

  _backHandler: null,
  _subTimers: [],
  _subLocked: false,

  /* ---------- Phát hiện điện thoại ---------- */
  // Mẹo kiểm thử: thêm ?device=mobile hoặc ?device=pc vào cuối địa chỉ trang
  // để ép trang coi mình là điện thoại / máy tính.
  isMobileDevice() {
    const forced = new URLSearchParams(window.location.search).get('device');
    if (forced === 'mobile') return true;
    if (forced === 'pc') return false;

    const ua = navigator.userAgent || '';
    const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua);
    // iPad mới tự xưng là Macintosh, nhưng có màn hình cảm ứng (Mac thật thì không)
    const iPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
    // Thiết bị chỉ có cảm ứng, không có chuột
    const touchOnly = window.matchMedia &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;

    return uaMobile || iPadOS || touchOnly;
  },

  /* ---------- Nút Back + phím Esc ---------- */
  // fn = hàm chạy khi bấm Back/Esc. Truyền null để ẩn nút Back.
  setBack(fn) {
    this._backHandler = fn || null;
    const btn = document.getElementById('back-btn');
    btn.hidden = !this._backHandler;
  },

  _triggerBack() {
    if (State.isLocked()) return;          // đang khóa tương tác thì bỏ qua
    if (this._backHandler) this._backHandler();
  },

  /* ---------- Phụ đề ----------
     Hiện trong 2-4 giây tùy độ dài chữ (đã gồm 1 giây kéo dài thêm), rồi nhạt dần.
     opts.lock: có khóa mọi tương tác (kể cả Back) trong lúc hiện không.
                Mặc định: khóa ở tuyến EN, không khóa ở tuyến VI. */
  subtitle(text, opts) {
    const o = opts || {};
    const lock = (o.lock !== undefined) ? o.lock : (State.lang === 'en');
    const el = document.getElementById('subtitle');

    // Nếu đang có phụ đề cũ: dọn sạch trước (và trả lại khóa của nó)
    this._clearSubtitle();

    el.textContent = text;
    el.style.transitionDuration = '250ms';
    void el.offsetWidth;                   // ép trình duyệt cập nhật để hiệu ứng chạy
    el.classList.add('show');

    if (lock) {
      State.lock();
      this._subLocked = true;
    }

    const hold = Config.SUBTITLE_EXTRA_MS + Math.min(
      Config.SUBTITLE_MAX_MS,
      Math.max(Config.SUBTITLE_MIN_MS, 700 + text.length * Config.SUBTITLE_MS_PER_CHAR)
    );

    this._subTimers.push(setTimeout(() => {
      el.style.transitionDuration = Config.SUBTITLE_FADE_MS + 'ms';
      el.classList.remove('show');
    }, hold));

    this._subTimers.push(setTimeout(() => {
      this._clearSubtitle();
    }, hold + Config.SUBTITLE_FADE_MS));
  },

  _clearSubtitle() {
    this._subTimers.forEach(clearTimeout);
    this._subTimers = [];
    const el = document.getElementById('subtitle');
    el.classList.remove('show');
    el.textContent = '';
    if (this._subLocked) {
      this._subLocked = false;
      State.unlock();
    }
  },

  /* ---------- Chặn menu chuột phải và các thao tác chuột "linh tinh" ----------
     Trình duyệt hiện menu (Back, Reload, Save as...) khi bấm chuột phải vào chỗ trống,
     rất dễ bật ra khi spam chuột phải trong dò mìn. Ta chặn ở MỌI nơi trên trang.
     Lưu ý: dò mìn vẫn cắm cờ bằng chuột phải được, vì nó đọc sự kiện mousedown chứ
     không đọc sự kiện contextmenu. */
  blockBrowserMenus() {
    if (this._menusBlocked) return;
    this._menusBlocked = true;
    const stop = (e) => e.preventDefault();

    // 1) Menu chuột phải (bắt ở giai đoạn "capture" nên chạy trước mọi thứ khác)
    document.addEventListener('contextmenu', stop, true);
    window.addEventListener('contextmenu', stop, true);

    // 2) Phím mở menu: phím ContextMenu và Shift+F10
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) e.preventDefault();
    }, true);

    // 3) Chuột giữa (cuộn tự động / mở link), kéo thả ảnh/chữ, bôi đen chữ bằng chuột
    document.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }, true);
    document.addEventListener('auxclick', stop, true);
    document.addEventListener('dragstart', stop, true);
    document.addEventListener('selectstart', (e) => {
      const t = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
      if (t && t.closest && t.closest('input')) return;     // ô nhập mã vẫn bôi đen được
      e.preventDefault();
    }, true);
  },

  /* ---------- Khởi tạo (gắn sự kiện một lần duy nhất) ---------- */
  init() {
    document.getElementById('back-btn')
      .addEventListener('click', () => this._triggerBack());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this._triggerBack();
    });
  }
};


/* ============================================================
   Scenes  -  Quản lý cảnh.
   Mỗi cảnh là một object có enter(stage, ctx) và (tùy chọn) exit().
   Scenes.go('tên') mờ dần cảnh cũ, đổi sang cảnh mới, rồi hiện dần.
   Trong lúc chuyển, mọi tương tác bị khóa và lệnh go() thứ hai bị bỏ qua,
   nên không thể chạy chuyển cảnh hai lần ngoài ý muốn.
   ============================================================ */

const Scenes = {

  _registry: {},
  current: null,
  busy: false,

  register(name, scene) {
    this._registry[name] = scene;
  },

  go(name, ctx) {
    if (this.busy) return;
    const next = this._registry[name];
    if (!next) {
      console.error('Không có cảnh tên: ' + name);
      // Báo ngay trên màn hình, kèm file nào đã không nạp được / bị lỗi cú pháp
      const stage = document.getElementById('stage');
      const box = document.createElement('pre');
      box.style.cssText = 'padding:2rem;white-space:pre-wrap;font:14px monospace;color:#b00;position:relative;z-index:99;background:#fff';
      box.textContent = 'Không có cảnh tên: ' + name + '\n\n' +
        ((window.__loadProblems && window.__loadProblems.length) ? window.__loadProblems.join('\n') :
          '(Không ghi nhận lỗi nạp file. Thử Ctrl+Shift+R để xóa cache; kiểm tra F12 > Network xem js/scenes/' + name + '.js có trạng thái 200 không.)');
      stage.appendChild(box);
      return;
    }

    this.busy = true;
    State.lock();
    const stage = document.getElementById('stage');
    stage.classList.add('fading');

    setTimeout(() => {
      if (this.current && this.current.exit) this.current.exit();
      UI.setBack(null);
      stage.innerHTML = '';
      this.current = next;
      try {
        next.enter(stage, ctx);
      } catch (err) {
        // Cảnh bị lỗi (thường do thiếu file .js): báo rõ trên màn hình thay vì đứng im
        console.error('Lỗi khi vào cảnh "' + name + '":', err);
        const box = document.createElement('pre');
        box.style.cssText = 'padding:2rem;white-space:pre-wrap;font:14px monospace;color:#b00';
        box.textContent = 'Lỗi khi vào cảnh "' + name + '":\n' + (err && err.message) +
          '\n\n(Thường do thiếu file .js hoặc index.html/JS lệch phiên bản. Bấm F12 > Console để xem chi tiết.)';
        stage.innerHTML = '';
        stage.appendChild(box);
      }
      stage.classList.remove('fading');

      setTimeout(() => {
        this.busy = false;
        State.unlock();
      }, Config.FADE_MS);
    }, Config.FADE_MS);
  }
};
