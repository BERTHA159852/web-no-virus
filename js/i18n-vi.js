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
  letter: {
    title: 'Gửi mẹ,',
    paragraphs: [
      'Hôm nay nhân ngày 4/7/2026, ngày mẹ bước qua tuổi 48 thì con chúc mẹ có một ngày sinh nhật thật vui vẻ nhé.',
      'Con đã chuẩn bị xong món quà cho mẹ rồi, nhưng để đến được đó thì mẹ phải giải câu đố trước, mẹ đừng gian lận nhé.',
      'Chìa khóa của chiếc hộp con để nó ở dưới bức thư này, hãy mở chiếc hộp ra và bắt đầu thôi. Con tin mẹ làm được.'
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
