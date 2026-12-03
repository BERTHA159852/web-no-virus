/* ============================================================
   main.js  -  Điểm khởi động. Chạy sau khi mọi file khác đã nạp xong.
   ============================================================ */

(function boot() {
  const stage = document.getElementById('stage');

  UI.blockBrowserMenus();   // chặn menu chuột phải của trình duyệt (kể cả ở màn chặn điện thoại)

  // Điện thoại / máy tính bảng: chỉ hiện màn yêu cầu dùng PC, không chạy gì thêm
  if (UI.isMobileDevice()) {
    const t = I18N.vi.mobileBlock;
    stage.innerHTML = `
      <div class="mobile-block">
        <h1>${t.title}</h1>
        <p>${t.body}</p>
      </div>
    `;
    return;
  }

  // Kiểm tra đủ file JS đã nạp (thiếu file là lỗi hay gặp khi chép/đẩy lên thiếu)
  const need = ['Config', 'State', 'I18N', 'UI', 'Draw', 'Camera', 'Art', 'Devices', 'Minesweeper', 'MineUI',
                'Sudoku', 'SudokuUI', 'Nonogram', 'NonoUI', 'UselessUI'];
  const missing = need.filter((n) => { try { return typeof eval(n) === 'undefined'; } catch (e) { return true; } });
  if (missing.length) console.error('THIẾU file JS, chưa nạp được: ' + missing.join(', '));

  UI.init();
  Scenes.go('start');
})();
