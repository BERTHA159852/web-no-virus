/* ============================================================
   config.js  -  Mọi thứ bạn có thể muốn chỉnh nằm ở đây.
   ============================================================ */

const Config = {

  /*
    ------------------------------------------------------------
    Ê, đang lục mã nguồn để tìm mã truy cập à? Giỏi đấy.
    Đây, mã nằm ngay bên dưới, khỏi mất công.

    Nhưng nếu bạn phải đi cheat mới vào được thì chắc bạn đã
    bỏ lỡ phần quan trọng nhất của chuyện này rồi. Thôi thì
    tôi dâng luôn đích đến cho bạn ở MORE_INFO_URL bên dưới.
    Chúc ngon miệng.
    ------------------------------------------------------------
  */

  // Mã mở khóa tuyến tiếng Anh: chỉ gồm chữ thường, chữ hoa, số; tối đa 8 ký tự;
  // PHÂN BIỆT hoa/thường.
  // >>> ĐÂY LÀ MÃ TẠM. Hãy đổi thành mã thật có trong món quà của bạn. <<<
  EN_ACCESS_CODE: 'xxLyraxx',

  // Độ dài tối đa của ô nhập mã (khớp với quy định "tối đa 8 ký tự")
  CODE_MAX_LENGTH: 8,

  // Link "More information" ở màn True ending (bổ sung sau)
  MORE_INFO_URL: '',

  // Nút vô dụng (giai đoạn 7)
  USELESS_VI_START: 0,       // VI: bắt đầu từ 00
  USELESS_VI_JAM: 19,        // VI: đến 19 thì kẹt; bấm thêm một lần nữa mới hiện phụ đề "bị kẹt"
  USELESS_EN_START: 48,      // EN: bắt đầu từ 48
  USELESS_EN_WRAP: 99,       // EN: bấm khi đang ở 99 thì quay về 00 (bấm không giới hạn)

  // Video + kết thúc VI (giai đoạn 8)
  VIDEO_PLACEHOLDER_MS: 7000,   // thời gian chữ giữ chỗ hiện trên máy video (khi bạn quay xong video thì thay bằng video thật)
  JUMPSCARE_MS: 2600,           // thời gian màn nhiễu + code chạy nhanh trước khi hiện trang 404
  JUMPSCARE_LINE_AT_MS: 1000,   // dòng code ẩn xuất hiện ở mili-giây thứ mấy của màn nhiễu
  JUMPSCARE_LINES_PER_SEC: 120, // tốc độ code chạy (dòng/giây); cao hơn = nhanh hơn, dòng ẩn hiện ngắn hơn (hiện ~0,3 giây)

  // Kết thúc tuyến EN (video tạm -> máy rè -> rời phòng -> True ending)
  EN_VIDEO_PLAY_MS: 4000,       // video EN chạy bao lâu thì máy bắt đầu rè (khi có video thật: xem video-ui.js)
  EN_VIDEO_GLITCH_MS: 1600,     // máy rè, lỗi trong bao lâu
  EN_VIDEO_DEAD_MS: 700,        // màn hình tắt hẳn bao lâu trước khi camera trở lại góc bao quát phòng
  EN_LEAVE_DELAY_MS: 600,       // từ lúc hiện phụ đề "What a useless room..." đến lúc camera bắt đầu lùi ra
  EN_LEAVE_MS: 2800,            // camera lùi từ căn phòng ra phía cánh cửa mất bao lâu
  EN_LEAVE_HOLD_MS: 900,        // dừng lại ở góc nhìn cánh cửa bao lâu rồi mới hiện True ending
  END_EN_STEP_MS: 1800,         // màn True ending: khoảng cách giữa lúc hiện từng dòng (tiêu đề -> câu chữ -> More information)

  // Thời gian (mili-giây)
  FADE_MS: 300,              // chuyển cảnh mờ dần
  SUBTITLE_MIN_MS: 1000,     // phụ đề hiện tối thiểu
  SUBTITLE_MAX_MS: 3000,     // phụ đề hiện tối đa
  SUBTITLE_MS_PER_CHAR: 45,  // cộng thêm theo độ dài chữ
  SUBTITLE_EXTRA_MS: 1000,   // kéo dài thêm cho mọi phụ đề (cộng sau khi đã giới hạn min/max)
  SUBTITLE_FADE_MS: 600      // thời gian nhạt dần
};
