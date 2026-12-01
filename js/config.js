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
  EN_ACCESS_CODE: 'Mama49',

  // Độ dài tối đa của ô nhập mã (khớp với quy định "tối đa 8 ký tự")
  CODE_MAX_LENGTH: 8,

  // Link "More information" ở màn True ending (bổ sung sau)
  MORE_INFO_URL: '',

  // Thời gian (mili-giây)
  FADE_MS: 300,              // chuyển cảnh mờ dần
  SUBTITLE_MIN_MS: 1000,     // phụ đề hiện tối thiểu
  SUBTITLE_MAX_MS: 3000,     // phụ đề hiện tối đa
  SUBTITLE_MS_PER_CHAR: 45,  // cộng thêm theo độ dài chữ
  SUBTITLE_EXTRA_MS: 1000,   // kéo dài thêm cho mọi phụ đề (cộng sau khi đã giới hạn min/max)
  SUBTITLE_FADE_MS: 600      // thời gian nhạt dần
};
