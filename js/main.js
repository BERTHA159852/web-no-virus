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

  UI.init();
  Scenes.go('start');
})();
