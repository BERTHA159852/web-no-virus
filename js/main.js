(function boot() {
  const stage = document.getElementById('stage');

  UI.blockBrowserMenus();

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
