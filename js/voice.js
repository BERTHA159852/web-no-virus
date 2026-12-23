const Voice = {
  _ids: null,
  _byText: null,
  _audio: {},
  _ms: {},
  _bad: {},
  _cur: null,
  _timer: 0,

  _build() {
    if (this._ids) return;
    const S = I18N.en.sub;
    const L = {
      intro: S.intro,
      boxLocked: S.boxLocked,
      letterLang: S.letterLang,
      keyFound: S.keyFound,
      uselessWhy: S.uselessWhy,
      finished: S.finished,
      leave: S.leave,
      thatAll: S.thatAll
    };
    S.easy.forEach((t, i) => { L['easy' + (i + 1)] = t; });
    Object.keys(S.item).forEach((k) => { L['item_' + k] = S.item[k]; });
    this._ids = L;
    this._byText = {};
    Object.keys(L).forEach((id) => { this._byText[L[id]] = id; });
  },

  idOf(text) {
    this._build();
    return this._byText[text] || null;
  },

  _file(id) {
    const c = Config;
    return c.VOICE_DIR + id + '.' + c.VOICE_EXT;
  },

  _get(id) {
    if (this._audio[id]) return this._audio[id];
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('loadedmetadata', () => {
      if (isFinite(a.duration) && a.duration > 0) this._ms[id] = Math.round(a.duration * 1000);
    });
    let tries = 0;
    a.addEventListener('error', () => {
      if (tries < Config.VOICE_RETRIES) {
        tries++;
        setTimeout(() => { a.src = this._file(id) + '?r=' + tries; }, 700 * tries);
      } else {
        this._bad[id] = true;
      }
    });
    a.src = this._file(id);
    this._audio[id] = a;
    return a;
  },

  preload() {
    if (!Config.VOICE_ENABLED) return;
    this._build();
    Object.keys(this._ids).forEach((id, i) => {
      setTimeout(() => this._get(id), i * Config.VOICE_PRELOAD_GAP_MS);
    });
  },

  voiceMs(text) {
    if (!Config.VOICE_ENABLED || State.lang !== 'en') return null;
    const id = this.idOf(text);
    if (!id || this._bad[id] || !this._ms[id]) return null;
    return Config.VOICE_DELAY_MS + this._ms[id] + Config.SUBTITLE_VOICE_PAD_MS;
  },

  totalOverrideMs(text) {
    if (State.lang !== 'en') return null;
    const id = this.idOf(text);
    const v = id ? Config.SUBTITLE_MS_BY_ID[id] : null;
    return typeof v === 'number' ? v : null;
  },

  stop() {
    clearTimeout(this._timer);
    this._timer = 0;
    if (this._cur) {
      this._cur.pause();
      this._cur = null;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  },

  say(text) {
    this.stop();
    if (!Config.VOICE_ENABLED || State.lang !== 'en') return;
    const id = this.idOf(text);
    if (!id) return;

    const a = this._get(id);
    const run = () => {
      this._timer = 0;
      if (this._bad[id] || a.error) { this._speak(text); return; }
      a.volume = Config.VOICE_VOLUME;
      try { a.currentTime = 0; } catch (e) {}
      this._cur = a;
      const p = a.play();
      if (p && p.catch) {
        p.catch((err) => {
          if (err && err.name === 'NotAllowedError') return;
          this._bad[id] = true;
          if (this._cur === a) this._cur = null;
          this._speak(text);
        });
      }
    };

    if (Config.VOICE_DELAY_MS > 0) this._timer = setTimeout(run, Config.VOICE_DELAY_MS);
    else run();
  },

  _speak(text) {
    const synth = window.speechSynthesis;
    if (!Config.VOICE_TTS_FALLBACK || !synth || !window.SpeechSynthesisUtterance) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = Config.VOICE_TTS_RATE;
    u.pitch = Config.VOICE_TTS_PITCH;
    u.volume = Config.VOICE_VOLUME;
    const voices = synth.getVoices() || [];
    const want = (Config.VOICE_TTS_VOICE || '').toLowerCase();
    let v = null;
    if (want) v = voices.find((x) => x.name.toLowerCase().indexOf(want) >= 0);
    if (!v) v = voices.find((x) => /^en[-_]/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; }
    synth.cancel();
    synth.speak(u);
  }
};
