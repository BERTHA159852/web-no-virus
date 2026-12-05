const UselessUI = {
  create(parts, setDigits) {
    const en = () => State.lang === 'en';
    const S = {
      n: en() ? Config.USELESS_EN_START : Config.USELESS_VI_START,
      jammed: false,
      wrapped: false,
      locked: false,
      timers: []
    };
    const btn = parts.button;

    const paint = () => {
      const str = (S.n < 10 ? '0' : '') + S.n;
      parts.digits.textContent = str;
      if (setDigits) setDigits(str);
      btn.classList.toggle('btn-on', !S.jammed && !S.locked);
    };

    const flash = () => {
      btn.classList.add('pressed');
      S.timers.push(setTimeout(() => btn.classList.remove('pressed'), 120));
    };

    btn.addEventListener('click', () => {
      if (S.jammed || S.locked || State.isLocked()) return;

      if (!en()) {
        if (S.n >= Config.USELESS_VI_JAM) {
          S.jammed = true;
          paint();
          UI.subtitle(I18N.vi.sub.uselessJam);
          return;
        }
        S.n++;
      } else {
        if (S.n >= Config.USELESS_EN_WRAP) { S.n = 0; S.wrapped = true; }
        else S.n++;
      }
      flash();
      paint();
    });

    paint();

    return {
      state: S,
      paint: paint,

      canEnter() { return !S.locked; },

      onExit() {
        if (en() && S.wrapped && !S.locked) {
          S.locked = true;
          paint();
          return true;
        }
        return false;
      },
      dispose() { S.timers.forEach(clearTimeout); }
    };
  }
};
