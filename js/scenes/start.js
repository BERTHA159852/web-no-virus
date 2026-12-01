/* ============================================================
   scenes/start.js  -  Màn hình bắt đầu.
   Hai lựa chọn: START và LANGUAGE (VI/EN).
   Chọn EN mà chưa mở khóa thì hiện ô nhập mã.
   ============================================================ */

Scenes.register('start', {

  enter(stage) {
    const gate = I18N.en.gate;   // ô nhập mã luôn bằng tiếng Anh

    stage.innerHTML = `
      <div class="start">
        <div class="start-menu">

          <div class="menu" id="menu">
            <button class="btn" id="btn-start" type="button">START</button>
            <button class="btn" id="btn-lang" type="button" aria-expanded="false">
              LANGUAGE: <span id="lang-current">VI</span>
            </button>
            <div class="lang-options" id="lang-options" hidden>
              <button class="btn btn-small" type="button" data-lang="vi">VI</button>
              <button class="btn btn-small" type="button" data-lang="en">EN</button>
            </div>
          </div>

          <div class="gate" id="gate" hidden>
            <label for="gate-input">${gate.label}</label>
            <div class="gate-row">
              <input id="gate-input" type="text" autocomplete="off" autocapitalize="off"
                     spellcheck="false" maxlength="${Config.CODE_MAX_LENGTH}">
              <button class="btn" id="gate-ok" type="button">${gate.ok}</button>
            </div>
            <p class="gate-msg" id="gate-msg"></p>
          </div>

        </div>
      </div>
    `;

    const $ = (id) => stage.querySelector('#' + id);
    const menu = $('menu');
    const langBtn = $('btn-lang');
    const langOptions = $('lang-options');
    const langCurrent = $('lang-current');
    const gateBox = $('gate');
    const gateInput = $('gate-input');
    const gateMsg = $('gate-msg');

    const refreshLangLabel = () => {
      langCurrent.textContent = State.lang.toUpperCase();
      langOptions.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.lang === State.lang));
      });
    };

    const closeLangMenu = () => {
      langOptions.hidden = true;
      langBtn.setAttribute('aria-expanded', 'false');
    };

    /* ----- Ô nhập mã ----- */
    const openGate = () => {
      menu.hidden = true;
      gateBox.hidden = false;
      gateMsg.textContent = '';
      gateInput.value = '';
      gateInput.focus();
      UI.setBack(closeGate);            // Back / Esc để đóng ô nhập mã
    };

    function closeGate() {
      gateBox.hidden = true;
      menu.hidden = false;
      closeLangMenu();
      UI.setBack(null);
      refreshLangLabel();
    }

    const submitCode = () => {
      if (gateInput.value === Config.EN_ACCESS_CODE) {
        State.enUnlocked = true;
        State.lang = 'en';
        closeGate();
      } else {
        gateMsg.textContent = gate.wrong;   // nhập sai: báo lỗi, vẫn ở tuyến VI
        gateInput.select();
      }
    };

    // Chỉ cho gõ chữ cái a-z, A-Z và số 0-9
    gateInput.addEventListener('input', () => {
      gateInput.value = gateInput.value.replace(/[^A-Za-z0-9]/g, '');
    });
    gateInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitCode();
    });
    $('gate-ok').addEventListener('click', submitCode);

    /* ----- Menu chính ----- */
    $('btn-start').addEventListener('click', () => Scenes.go('room'));

    langBtn.addEventListener('click', () => {
      const willOpen = langOptions.hidden;
      langOptions.hidden = !willOpen;
      langBtn.setAttribute('aria-expanded', String(willOpen));
    });

    langOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-lang]');
      if (!btn) return;

      if (btn.dataset.lang === 'vi') {
        State.lang = 'vi';
        closeLangMenu();
        refreshLangLabel();
      } else if (State.enUnlocked) {
        State.lang = 'en';
        closeLangMenu();
        refreshLangLabel();
      } else {
        openGate();
      }
    });

    refreshLangLabel();
  },

  exit() {
    UI.setBack(null);
  }
});
