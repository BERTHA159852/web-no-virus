/* ============================================================
   i18n-en.js  -  Toàn bộ chữ của tuyến tiếng Anh.
   ============================================================ */

window.I18N = window.I18N || {};

I18N.en = {

  // Màn nhập mã truy cập. Luôn hiển thị bằng tiếng Anh,
  // vì người bấm chọn EN là người chỉ hiểu tiếng Anh.
  gate: {
    label: 'Enter access code',
    ok: 'OK',
    wrong: 'Wrong code.'
  },

  // Phụ đề (các câu còn lại sẽ được thêm ở giai đoạn 9)
  sub: {
    intro: 'Where am I, and who am I?',
    boxLocked: 'This box is locked',
    easy: ['This game so easy', 'Good game', 'Not really hard'],
    letterLang: 'WTF is this language',
    keyFound: 'Oh, the key to the box is here',
    // Phụ đề hiện ở LẦN ĐẦU bấm vào từng món trong hộp
    item: {
      video: 'A video player, linked to three other gaming consoles?',
      mine: 'Minesweeper game console?',
      sudoku: 'Sudoku game console?',
      nono: 'Nonogram game console?',
      button: 'A... useless button?'
    },
    uselessWhy: "It's such a useless button, why am I wasting my time on it?"
  }
};
