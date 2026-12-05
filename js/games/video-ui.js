/* ============================================================
   games/video-ui.js  -  Máy phát video (giai đoạn 8 + kết thúc EN).
   Không phải mini game: chỉ có nút PHÁT.

   Luật:
     - Nút PHÁT chỉ có tác dụng khi CẢ 3 mini game đã giải (State.solved.mine/sudoku/nono
       đều true). Chưa đủ thì bấm vào nút chỉ lún xuống chơi chứ không có gì xảy ra.
     - Tuyến VI: bấm PHÁT -> khóa mọi tương tác (kể cả Back/Esc), màn hình hiện chữ giữ chỗ
       (VIDEO_PLACEHOLDER_MS = 7 giây). Hết giờ gọi onEnd() (room.js chuyển sang màn nhiễu + 404,
       xem scenes/ending-vi.js).
     - Tuyến EN: bấm PHÁT -> phụ đề "It seems like I've finished it." -> phát video (tạm: cũng là chữ
       giữ chỗ) EN_VIDEO_PLAY_MS giây -> máy RÈ, LỖI (EN_VIDEO_GLITCH_MS) -> màn hình đen, máy hỏng
       vĩnh viễn -> đứng yên EN_BLACK_HOLD_MS (5s); ở giây thứ EN_THAT_ALL_AT_MS (3s) hiện phụ đề
       "That all?..." trong EN_THAT_ALL_MS (2s) -> gọi onEnd() (room.js lo phần chuyển cảnh: hộp ->
       phòng -> xoay về cửa -> zoom -> True ending, xem room.js: _enEnding và scenes/ending-en.js).

   >>> Khi bạn quay xong video: thay phần "chữ giữ chỗ" bằng thẻ video thật
       (ví dụ <foreignObject><video src="assets/video/...">). Các chỗ cần thay đều có chú thích
       "THAY VIDEO THẬT" bên dưới (một chỗ cho VI, một chỗ cho EN). <<<

   Cùng mẫu với các UI khác: create(parts, onEnd) -> { state, ready, dispose }.
   ============================================================ */

const VideoUI = {

  // parts = Devices...items.video.parts: { screen, play (nút tròn), grid (nhóm trống trên màn hình), lamps }
  // onEnd = hàm chạy khi phần "video" kết thúc (VI: hết chữ giữ chỗ; EN: máy đã rè xong và tắt hẳn)
  create(parts, onEnd) {
    const S = { playing: false, locked: false, broken: false, timers: [] };
    const btn = parts.play;
    const later = (fn, ms) => { S.timers.push(setTimeout(fn, ms)); };

    // Cả 3 mini game đã giải chưa?
    const ready = () => !!(State.solved.mine && State.solved.sudoku && State.solved.nono);

    // Nút luôn trông như bấm được (hover đậm viền); chỉ là chưa đủ điều kiện thì bấm không có tác dụng
    btn.classList.add('btn-on');

    // Hiệu ứng nút lún xuống một chút
    const flash = () => {
      btn.classList.add('pressed');
      later(() => btn.classList.remove('pressed'), 120);
    };

    // Màn hình rộng 480 x 270 từ (20,20) -> tâm (260,155). Mọi thứ vẽ vào parts.grid (tọa độ máy).
    const SX = 20, SY = 20, SW = 480, SH = 270;

    // ----- THAY VIDEO THẬT (chữ giữ chỗ): trả về danh sách các dòng chữ đã vẽ -----
    const showPlaceholder = () => {
      const lines = [];
      const line = (y, size, str) => {
        const t = Draw.el('text', { x: 260, y: y, 'font-size': size, 'text-anchor': 'middle', 'class': 'c-video-text' }, parts.grid);
        t.textContent = str;
        lines.push(t);
      };
      line(150, 22, '<Placeholder>');
      line(182, 16, 'The access code to the English is ' + Config.EN_ACCESS_CODE);
      return lines;
    };

    /* ---------- Tuyến VI ---------- */
    const startVI = () => {
      S.playing = true;
      State.lock();            // khóa mọi tương tác (kể cả Back/Esc) cho đến hết đoạn video
      S.locked = true;
      showPlaceholder();       // <-- THAY VIDEO THẬT (VI): bỏ dòng này, chèn video và gọi onEnd() khi nó kết thúc
      later(() => { if (onEnd) onEnd(); }, Config.VIDEO_PLACEHOLDER_MS);
    };

    /* ---------- Tuyến EN: video chạy được vài giây rồi máy rè và hỏng ---------- */

    // Hiệu ứng rè: chữ rung ngang + các vệt xám chạy ngang màn hình, mạnh dần.
    // Chỉ dùng xám tối, không nháy toàn màn hình (tránh chói mắt). Kết thúc: màn hình tối hẳn.
    const glitch = (texts, done) => {
      const g = Draw.el('g', { 'class': 'video-glitch' }, parts.grid);
      const total = Config.EN_VIDEO_GLITCH_MS;
      const t0 = performance.now();
      const rand = (a, b) => a + Math.random() * (b - a);

      const tick = () => {
        if (S.disposed) return;
        const p = Math.min(1, (performance.now() - t0) / total);   // 0 -> 1: rè nặng dần
        while (g.firstChild) g.removeChild(g.firstChild);

        // Vệt xám ngang: càng về cuối càng nhiều và dày
        const bars = Math.floor(2 + p * 9);
        for (let i = 0; i < bars; i++) {
          const h = rand(3, 8 + p * 30);
          const y = SY + rand(0, SH - h);
          const shade = Math.floor(rand(25, 95));
          Draw.el('rect', {
            x: SX, y: y, width: SW, height: h,
            fill: 'rgb(' + shade + ',' + shade + ',' + shade + ')',
            opacity: rand(0.35, 0.8).toFixed(2)
          }, g);
        }
        // Chữ rung ngang, rung mạnh dần
        texts.forEach((t) => {
          t.setAttribute('transform', 'translate(' + rand(-4, 4) * (0.5 + p * 3) + ' ' + rand(-1, 1) * p * 3 + ')');
          t.style.opacity = (1 - p * rand(0.2, 0.9)).toFixed(2);
        });

        if (p < 1) { later(tick, 70); return; }

        // Hết rè: bỏ chữ, màn hình tối hẳn
        texts.forEach((t) => t.remove());
        while (g.firstChild) g.removeChild(g.firstChild);
        Draw.el('rect', { x: SX, y: SY, width: SW, height: SH, fill: '#0a0a0a' }, g);
        done();
      };
      tick();
    };

    const startEN = () => {
      S.playing = true;
      State.lock();            // khóa mọi tương tác cho đến khi cả đoạn kết thúc
      S.locked = true;

      // 1) Phụ đề (tự khóa tương tác ở tuyến EN), đợi nó nhạt hẳn rồi mới phát video
      UI.subtitle(I18N.en.sub.finished);
      later(() => {
        // 2) Phát video. <-- THAY VIDEO THẬT (EN): thay dòng showPlaceholder() bằng thẻ video,
        //    và thay later(...EN_VIDEO_PLAY_MS) bằng sự kiện "sau ~4 giây phát thì gọi glitch(...)".
        //    (glitch(texts, done) nhận danh sách phần tử chữ để rung; với video thật có thể truyền [].)
        const texts = showPlaceholder();
        later(() => {
          // 3) Máy rè rồi hỏng; 4) màn hình tối hẳn một lúc; 5) báo cho room.js để lùi camera ra
          glitch(texts, () => {
            S.broken = true;   // máy hỏng vĩnh viễn: nút PHÁT không chạy nữa
            // Màn hình đen: đứng yên 5s, giây thứ 3 hiện phụ đề "That all?..." (2s), hết 5s thì chuyển cảnh
            later(() => UI.subtitle(I18N.en.sub.thatAll, { totalMs: Config.EN_THAT_ALL_MS }), Config.EN_THAT_ALL_AT_MS);
            later(() => { if (onEnd) onEnd(); }, Config.EN_BLACK_HOLD_MS);
          });
        }, Config.EN_VIDEO_PLAY_MS);
      }, UI.subtitleDuration(I18N.en.sub.finished));
    };

    btn.addEventListener('click', () => {
      if (State.isLocked() || S.playing || S.broken) return;
      flash();
      if (!ready()) return;                    // chưa giải đủ 3 game: không có tác dụng
      if (State.lang === 'en') startEN(); else startVI();
    });

    return {
      state: S,
      ready: ready,
      dispose() {
        S.disposed = true;
        S.timers.forEach(clearTimeout);
        S.timers = [];
        if (S.locked) { S.locked = false; State.unlock(); }
      }
    };
  }
};
