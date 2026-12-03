/* ============================================================
   i18n-vi.js  -  Toàn bộ chữ của tuyến tiếng Việt.
   Phụ đề tuyến VI luôn nằm trong ngoặc đơn (vì là suy nghĩ trong đầu).
   ============================================================ */

window.I18N = window.I18N || {};

I18N.vi = {

  // Màn hình hiện khi truy cập bằng điện thoại / máy tính bảng
  mobileBlock: {
    title: 'Vui lòng truy cập bằng máy tính',
    body: 'Trang này chỉ dùng được trên PC. Hãy mở lại bằng máy tính nhé.'
  },

  // Bức thư trên bàn (cả tuyến EN cũng hiện bức thư tiếng Việt này).
  // >>> NỘI DUNG TẠM do Claude viết. Hãy sửa lại bằng lời của chính bạn. <<<
  letter: {
    title: 'Gửi mẹ,',
    paragraphs: [
      'Con là lập trình viên, vậy mà đến ngày sinh nhật của mẹ con vẫn không biết nên tặng mẹ món quà gì.',
      'Nên con làm một trang web. Rồi con để mặc nó ở đó, giống như nhiều thứ con đã làm dở.',
      'Nhưng con vẫn không nỡ xoá. Dù gì đây cũng là thứ con đã tạo ra.',
      'Chúc mừng sinh nhật mẹ. Mẹ cứ khoẻ, cứ vui, và đừng lo cho con quá nhé.'
    ],
    sign: 'Con của mẹ'
  },

  // Phụ đề
  sub: {
    boxLocked: '(Nó đã bị khoá)',
    // Giải xong dò mìn / Nonogram mà không cắm cờ / không đánh dấu: hiện ngẫu nhiên một câu
    easy: ['(Game là dễ)', '(Trò trẻ con)', '(Trò vặt vãnh)'],
    uselessJam: '(chiếc nút bấm đã bị kẹt)'
  }
};
