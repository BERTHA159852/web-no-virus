/* ============================================================
   games/video-ui.js  -  Máy phát video (giai đoạn 8).
   Không phải mini game: chỉ có nút PHÁT.

   Luật:
     - Nút PHÁT chỉ có tác dụng khi CẢ 3 mini game đã giải (State.solved.mine/sudoku/nono
       đều true). Chưa đủ thì bấm vào nút chỉ lún xuống chơi chứ không có gì xảy ra.
     - Tuyến VI: bấm PHÁT -> khóa mọi tương tác, màn hình hiện chữ giữ chỗ (VIDEO_PLACEHOLDER_MS = 7 giây).
       Hết giờ gọi onEnd() (room.js chuyển sang màn nhiễu + trang 404, xem scenes/ending-vi.js).
     - Tuyến EN: video của tuyến EN làm ở giai đoạn 9/10, nên hiện tại bấm PHÁT chưa làm gì.

   >>> Khi bạn quay xong video: thay phần "chữ giữ chỗ" trong start() bằng thẻ video thật
       (ví dụ <foreignObject><video src="assets/video/...">) và gọi onEnd() khi video kết thúc. <<<

   Cùng mẫu với các UI khác: create(parts, onEnd) -> { state, ready, dispose }.
   ============================================================ */

const VideoUI = {

  // parts = Devices...items.video.parts: { screen, play (nút tròn), grid (nhóm trống trên màn hình), lamps }
  // onEnd = hàm chạy khi phần "video" kết thúc
  create(parts, onEnd) {
    const S = { playing: false, locked: false, timers: [] };
    const btn = parts.play;

    // Cả 3 mini game đã giải chưa?
    const ready = () => !!(State.solved.mine && State.solved.sudoku && State.solved.nono);

    // Nút luôn trông như bấm được (hover đậm viền); chỉ là chưa đủ điều kiện thì bấm không có tác dụng
    btn.classList.add('btn-on');

    // Hiệu ứng nút lún xuống một chút
    const flash = () => {
      btn.classList.add('pressed');
      S.timers.push(setTimeout(() => btn.classList.remove('pressed'), 120));
    };

    // Chữ giữ chỗ trên màn hình (màn hình rộng 480 x 270 từ (20,20), tâm (260,155))
    const showPlaceholder = () => {
      const line = (y, size, str) => {
        const t = Draw.el('text', { x: 260, y: y, 'font-size': size, 'text-anchor': 'middle', 'class': 'c-video-text' }, parts.grid);
        t.textContent = str;
      };
      line(150, 22, '<Placeholder>');
      line(182, 16, 'The access code to the English is ' + Config.EN_ACCESS_CODE);
    };

    const start = () => {
      S.playing = true;
      State.lock();            // khóa mọi tương tác (kể cả Back/Esc) cho đến hết đoạn video
      S.locked = true;
      showPlaceholder();
      S.timers.push(setTimeout(() => { if (onEnd) onEnd(); }, Config.VIDEO_PLACEHOLDER_MS));
    };

    btn.addEventListener('click', () => {
      if (State.isLocked() || S.playing) return;
      flash();
      if (!ready()) return;                    // chưa giải đủ 3 game: không có tác dụng
      if (State.lang === 'en') return;         // video EN: giai đoạn 9/10
      start();
    });

    return {
      state: S,
      ready: ready,
      dispose() {
        S.timers.forEach(clearTimeout);
        S.timers = [];
        if (S.locked) { S.locked = false; State.unlock(); }
      }
    };
  }
};
