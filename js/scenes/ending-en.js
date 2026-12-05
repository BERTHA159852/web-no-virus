/* ============================================================
   scenes/ending-en.js  -  Kết thúc tuyến EN: màn "True ending" (đích cuối của game).

   Hiện sau khi camera đã rời khỏi phòng (xem room.js: _enEnding). Nền trắng, chữ đen, tối giản.
   Ba phần lần lượt hiện dần (cách nhau Config.END_EN_STEP_MS):
       True ending
       How was this space created? ...
       More information: (link)

   - Không có nút Back, không có gì để bấm ngoài dòng link (cả dòng là vùng bấm). Muốn chơi lại chỉ có thể tải lại trang.
   - Chữ nằm trong I18N.en.ending (i18n-en.js). Link lấy từ Config.MORE_INFO_URL + chữ hiển thị
     Config.MORE_INFO_LABEL (config.js): để URL rỗng thì hiện tạm "(link)" (không bấm được).
   ============================================================ */

Scenes.register('endingEN', {

  enter(stage) {
    this._alive = true;
    this._timers = [];
    const E = I18N.en.ending;

    const wrap = document.createElement('div');
    wrap.className = 'end-en';
    const box = document.createElement('div');
    box.className = 'end-en-box';
    wrap.appendChild(box);

    const mk = (tag, cls, text, parent) => {
      const el = document.createElement(tag);
      el.className = 'ee-part ' + cls;
      if (text) el.textContent = text;
      (parent || box).appendChild(el);
      return el;
    };

    const title = mk('h1', 'ee-title', E.title);
    const quote = mk('p', 'ee-quote', E.quote);
    const more = mk('p', 'ee-more', E.more + ' ');

    // Link: có URL thì CẢ DÒNG "More information: ..." là một vùng bấm được (trang chặn bôi đen/chuột phải
    // nên không thể trông chờ người chơi bấm trúng đúng chữ). Bấm (hoặc Enter) -> mở tab mới.
    const url = Config.MORE_INFO_URL;
    const span = document.createElement('span');
    span.className = 'ee-link' + (url ? '' : ' ee-link-empty');
    span.textContent = url ? (Config.MORE_INFO_LABEL || url) : E.linkEmpty;
    more.appendChild(span);
    if (url) {
      const open = () => window.open(url, '_blank', 'noopener,noreferrer');
      more.classList.add('ee-clickable');
      more.setAttribute('role', 'link');
      more.setAttribute('tabindex', '0');
      more.dataset.href = url;
      more.addEventListener('click', open);
      more.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    }

    stage.appendChild(wrap);

    // Màn cuối: dọn mọi khóa tương tác còn sót (nếu có) để chắc chắn bấm được dòng link
    State._locks = 0;
    State._syncBlocker();

    // Hiện lần lượt từng phần
    [title, quote, more].forEach((el, i) => {
      this._timers.push(setTimeout(() => el.classList.add('show'), 500 + i * Config.END_EN_STEP_MS));
    });
  },

  exit() {
    this._alive = false;
    this._timers.forEach(clearTimeout);
  }
});
