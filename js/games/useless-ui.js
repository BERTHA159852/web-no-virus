/* ============================================================
   games/useless-ui.js  -  Máy "Useless button" (giai đoạn 7).
   Không phải mini game: chỉ là một cái nút bấm làm số đếm tăng lên.

   Luật:
     VI: số bắt đầu từ 00, mỗi lần bấm +1. Đến 19 thì nút kẹt: lần bấm kế tiếp hiện phụ đề
         "(chiếc nút bấm đã bị kẹt)" và từ đó KHÔNG tương tác với nút được nữa.
         (Không thể chạm 99 ở VI vì giới hạn đã là 19.)
     EN: số bắt đầu từ 48, bấm không giới hạn. Đang ở 99 mà bấm thì quay về 00.
         Sau khi đã quay về 00 ít nhất một lần, hễ người chơi THOÁT khỏi giao diện nút
         thì hiện phụ đề "It's such a useless button..." và máy này bị khóa vĩnh viễn
         (không vào lại được nữa). Trước đó vào/ra bấm tiếp bình thường, số được giữ nguyên.

   Cùng mẫu với MineUI/SudokuUI/NonoUI: create(parts) -> { state, paint, ... }.
   ============================================================ */

const UselessUI = {

  // parts = Devices...items.button.parts: { digits (thẻ <text>), button (hình tròn đỏ) }
  // setDigits (không bắt buộc): hàm cập nhật cả bản thu nhỏ trong khay (Devices.build().setDigits)
  create(parts, setDigits) {
    const en = () => State.lang === 'en';
    const S = {
      n: en() ? Config.USELESS_EN_START : Config.USELESS_VI_START,   // số đang hiển thị
      jammed: false,      // VI: nút đã kẹt, không bấm được nữa
      wrapped: false,     // EN: đã từng vượt 99 (quay về 00)
      locked: false,      // EN: máy bị khóa vĩnh viễn (không còn vào được)
      timers: []
    };
    const btn = parts.button;

    const paint = () => {
      const str = (S.n < 10 ? '0' : '') + S.n;                      // luôn đủ 2 chữ số
      parts.digits.textContent = str;
      if (setDigits) setDigits(str);
      btn.classList.toggle('btn-on', !S.jammed && !S.locked);       // chỉ nhận click khi còn bấm được
    };

    // Hiệu ứng nút lún xuống một chút
    const flash = () => {
      btn.classList.add('pressed');
      S.timers.push(setTimeout(() => btn.classList.remove('pressed'), 120));
    };

    btn.addEventListener('click', () => {
      if (S.jammed || S.locked || State.isLocked()) return;

      if (!en()) {
        // ----- Tuyến VI -----
        if (S.n >= Config.USELESS_VI_JAM) {
          // Đã ở 19 mà còn bấm tiếp: kẹt hẳn, báo bằng phụ đề (VI không khóa tương tác)
          S.jammed = true;
          paint();
          UI.subtitle(I18N.vi.sub.uselessJam);
          return;
        }
        S.n++;
      } else {
        // ----- Tuyến EN -----
        if (S.n >= Config.USELESS_EN_WRAP) { S.n = 0; S.wrapped = true; }   // 99 -> 00
        else S.n++;
      }
      flash();
      paint();
    });

    paint();

    return {
      state: S,
      paint: paint,   // (cho kiểm thử) vẽ lại sau khi chỉnh trạng thái trực tiếp
      // Máy này còn cho vào được không? (room.js hỏi trước khi mở, và khi bật vùng nhấn trong khay)
      canEnter() { return !S.locked; },
      // Gọi khi người chơi THOÁT khỏi giao diện nút. Trả về true nếu máy vừa bị khóa vĩnh viễn
      // (room.js sẽ hiện phụ đề tương ứng)
      onExit() {
        if (en() && S.wrapped && !S.locked) {
          S.locked = true;
          paint();
          return true;
        }
        return false;
      },
      dispose() { S.timers.forEach(clearTimeout); }
    };
  }
};
