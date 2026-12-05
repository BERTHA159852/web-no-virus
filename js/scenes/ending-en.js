/* ============================================================
   scenes/ending-en.js  -  Kết thúc tuyến EN: màn "True ending" (đích cuối của game).

   Hiện sau khi camera đã rời khỏi phòng (xem room.js: _enEnding). Nền trắng, chữ đen, tối giản.
   Ba phần lần lượt hiện dần (cách nhau Config.END_EN_STEP_MS):
       True ending
       How was this space created? ...
       More information: (link)

   - Không có nút Back, không có gì để bấm ngoài link. Muốn chơi lại chỉ có thể tải lại trang.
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

    // Link: có URL thì bấm được (mở tab mới); chưa có thì hiện chữ tạm
    const url = Config.MORE_INFO_URL;
    if (url) {
      const a = document.createElement('a');
      a.className = 'ee-link';
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = Config.MORE_INFO_LABEL || url;
      more.appendChild(a);
    } else {
      const span = document.createElement('span');
      span.className = 'ee-link ee-link-empty';
      span.textContent = E.linkEmpty;
      more.appendChild(span);
    }

    stage.appendChild(wrap);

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
