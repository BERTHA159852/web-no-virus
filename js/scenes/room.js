/* ============================================================
   scenes/room.js  -  CẢNH TẠM của giai đoạn 1.
   Giai đoạn 2 sẽ viết lại hoàn toàn file này thành cảnh vẽ nét
   tường + cánh cửa. Hiện tại nó chỉ để thử phụ đề, nút Back và Esc.
   ============================================================ */

Scenes.register('room', {

  enter(stage) {
    const lang = State.lang;
    const S = I18N[lang].sub;
    // Hai câu phụ đề mẫu: một câu ngắn, một câu dài (để thử thời gian 1-3 giây)
    const samples = (lang === 'vi')
      ? [S.boxLocked, S.uselessJam]
      : [S.intro, S.uselessWhy];

    stage.innerHTML = `
      <div class="stub">
        <p>[Giai đoạn 1] Đây là cảnh tạm. Ngôn ngữ đang chọn: <strong>${lang.toUpperCase()}</strong></p>
        <p>Dùng các nút dưới để thử phụ đề. Nút Back (hoặc Esc) quay về màn bắt đầu.</p>
        <button class="btn" id="stub-short" type="button">Thử phụ đề ngắn</button>
        <button class="btn" id="stub-long" type="button">Thử phụ đề dài</button>
      </div>
    `;

    stage.querySelector('#stub-short').addEventListener('click', () => UI.subtitle(samples[0]));
    stage.querySelector('#stub-long').addEventListener('click', () => UI.subtitle(samples[1]));

    UI.setBack(() => Scenes.go('start'));
  }
});
