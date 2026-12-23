const UI = {
  _backHandler: null,
  _subTimers: [],
  _subLocked: false,

  isMobileDevice() {
    const forced = new URLSearchParams(window.location.search).get('device');
    if (forced === 'mobile') return true;
    if (forced === 'pc') return false;

    const ua = navigator.userAgent || '';
    const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua);

    const iPadOS = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;

    const touchOnly = window.matchMedia &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;

    return uaMobile || iPadOS || touchOnly;
  },

  setBack(fn) {
    this._backHandler = fn || null;
    const btn = document.getElementById('back-btn');
    btn.hidden = !this._backHandler;
  },

  _triggerBack() {
    if (State.isLocked()) return;
    if (this._backHandler) this._backHandler();
  },

  subtitle(text, opts) {
    const o = opts || {};
    const lock = (o.lock !== undefined) ? o.lock : (State.lang === 'en');
    const el = document.getElementById('subtitle');

    this._clearSubtitle();

    el.textContent = text;
    Voice.say(text);
    el.style.transitionDuration = '250ms';
    void el.offsetWidth;
    el.classList.add('show');

    if (lock) {
      State.lock();
      this._subLocked = true;
    }

    const hold = this._subtitleHold(text, o);

    this._subTimers.push(setTimeout(() => {
      el.style.transitionDuration = Config.SUBTITLE_FADE_MS + 'ms';
      el.classList.remove('show');
    }, hold));

    this._subTimers.push(setTimeout(() => {
      this._clearSubtitle();
    }, hold + Config.SUBTITLE_FADE_MS));
  },

  _subtitleHold(text, opts) {
    if (opts && opts.totalMs) return Math.max(0, opts.totalMs - Config.SUBTITLE_FADE_MS);
    const forced = Voice.totalOverrideMs(text);
    if (forced !== null) return Math.max(0, forced - Config.SUBTITLE_FADE_MS);
    const voiced = Voice.voiceMs(text);
    if (voiced !== null) return Math.max(Config.SUBTITLE_MIN_MS, voiced);
    return Config.SUBTITLE_EXTRA_MS + Math.min(
      Config.SUBTITLE_MAX_MS,
      Math.max(Config.SUBTITLE_MIN_MS, 700 + text.length * Config.SUBTITLE_MS_PER_CHAR)
    );
  },

  subtitleDuration(text) {
    return this._subtitleHold(text) + Config.SUBTITLE_FADE_MS;
  },

  _clearSubtitle() {
    this._subTimers.forEach(clearTimeout);
    this._subTimers = [];
    const el = document.getElementById('subtitle');
    el.classList.remove('show');
    el.textContent = '';
    if (this._subLocked) {
      this._subLocked = false;
      State.unlock();
    }
  },

  blockBrowserMenus() {
    if (this._menusBlocked) return;
    this._menusBlocked = true;
    const stop = (e) => e.preventDefault();

    document.addEventListener('contextmenu', stop, true);
    window.addEventListener('contextmenu', stop, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) e.preventDefault();
    }, true);

    document.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }, true);
    document.addEventListener('auxclick', stop, true);
    document.addEventListener('dragstart', stop, true);
    document.addEventListener('selectstart', (e) => {
      const t = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
      if (t && t.closest && t.closest('input')) return;
      e.preventDefault();
    }, true);
  },

  init() {
    document.getElementById('back-btn')
      .addEventListener('click', () => this._triggerBack());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this._triggerBack();
    });
  }
};

const Scenes = {
  _registry: {},
  current: null,
  busy: false,

  register(name, scene) {
    this._registry[name] = scene;
  },

  go(name, ctx, opts) {
    if (this.busy) return;
    const next = this._registry[name];
    if (!next) {
      console.error('Không có cảnh tên: ' + name);
      return;
    }
    const stage = document.getElementById('stage');

    if (opts && opts.instant) {
      if (this.current && this.current.exit) this.current.exit();
      UI.setBack(null);
      stage.innerHTML = '';
      this.current = next;
      next.enter(stage, ctx);
      return;
    }

    this.busy = true;
    State.lock();
    stage.classList.add('fading');

    setTimeout(() => {
      if (this.current && this.current.exit) this.current.exit();
      UI.setBack(null);
      stage.innerHTML = '';
      this.current = next;
      next.enter(stage, ctx);
      stage.classList.remove('fading');

      setTimeout(() => {
        this.busy = false;
        State.unlock();
      }, Config.FADE_MS);
    }, Config.FADE_MS);
  }
};
