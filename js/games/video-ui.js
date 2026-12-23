const VideoUI = {
  create(parts, onEnd) {
    const S = { playing: false, locked: false, broken: false, timers: [] };
    const btn = parts.play;
    const later = (fn, ms) => { S.timers.push(setTimeout(fn, ms)); };

    const ready = () => !!(State.solved.mine && State.solved.sudoku && State.solved.nono);

    btn.classList.add('btn-on');

    const flash = () => {
      btn.classList.add('pressed');
      later(() => btn.classList.remove('pressed'), 120);
    };

    const SX = 20, SY = 20, SW = 480, SH = 270;

    const srcOf = () => (State.lang === 'en' ? Config.VIDEO_EN_SRC : Config.VIDEO_VI_SRC) || '';
    let vid = null, fo = null;

    if (srcOf()) {
      vid = document.createElement('video');
      vid.className = 'video-el';
      vid.preload = 'auto';
      vid.playsInline = true;
      vid.disablePictureInPicture = true;
      vid.controls = false;
      vid.src = srcOf();
    }

    const mount = () => {
      fo = Draw.el('foreignObject', { x: SX, y: SY, width: SW, height: SH }, parts.grid);
      fo.appendChild(vid);
      vid.volume = Config.VIDEO_VOLUME;
    };

    const unmount = () => {
      if (!vid) return;
      vid.pause();
      if (fo && fo.parentNode) fo.parentNode.removeChild(fo);
      fo = null;
    };

    const playMedia = (onEnded, onFail) => {
      let done = false;
      const fin = (fn) => { if (done || S.disposed) return; done = true; fn(); };
      if (vid.error) { fin(onFail); return; }
      vid.addEventListener('ended', () => fin(onEnded));
      vid.addEventListener('error', () => fin(onFail));
      const p = vid.play();
      if (p && p.catch) p.catch(() => fin(onFail));
    };

    const showPlaceholder = () => {
      const lines = [];
      const line = (y, size, str) => {
        const t = Draw.el('text', { x: 260, y: y, 'font-size': size, 'text-anchor': 'middle', 'class': 'c-video-text' }, parts.grid);
        t.textContent = str;
        lines.push(t);
      };
      line(150, 22, '<Placeholder>');
      line(182, 16, 'The access code to the English is ' + Config.EN_ACCESS_CODE);
      return lines;
    };

    const startVI = () => {
      S.playing = true;
      State.lock();
      S.locked = true;

      const end = () => { if (onEnd) onEnd(); };
      const fallback = () => {
        showPlaceholder();
        later(end, Config.VIDEO_PLACEHOLDER_MS);
      };

      if (!vid) { fallback(); return; }
      mount();
      playMedia(end, () => { unmount(); fallback(); });
    };

    const glitch = (texts, done) => {
      const g = Draw.el('g', { 'class': 'video-glitch' }, parts.grid);
      const total = Config.EN_VIDEO_GLITCH_MS;
      const t0 = performance.now();
      const rand = (a, b) => a + Math.random() * (b - a);

      const tick = () => {
        if (S.disposed) return;
        const p = Math.min(1, (performance.now() - t0) / total);
        while (g.firstChild) g.removeChild(g.firstChild);

        const bars = Math.floor(2 + p * 9);
        for (let i = 0; i < bars; i++) {
          const h = rand(3, 8 + p * 30);
          const y = SY + rand(0, SH - h);
          const shade = Math.floor(rand(25, 95));
          Draw.el('rect', {
            x: SX, y: y, width: SW, height: h,
            fill: 'rgb(' + shade + ',' + shade + ',' + shade + ')',
            opacity: rand(0.35, 0.8).toFixed(2)
          }, g);
        }

        texts.forEach((t) => {
          t.setAttribute('transform', 'translate(' + rand(-4, 4) * (0.5 + p * 3) + ' ' + rand(-1, 1) * p * 3 + ')');
          t.style.opacity = (1 - p * rand(0.2, 0.9)).toFixed(2);
        });

        if (p < 1) { later(tick, 70); return; }

        texts.forEach((t) => t.remove());
        while (g.firstChild) g.removeChild(g.firstChild);
        Draw.el('rect', { x: SX, y: SY, width: SW, height: SH, fill: '#0a0a0a' }, g);
        done();
      };
      tick();
    };

    const startEN = () => {
      S.playing = true;
      State.lock();
      S.locked = true;

      UI.subtitle(I18N.en.sub.finished);

      const afterGlitch = () => {
        S.broken = true;
        later(() => UI.subtitle(I18N.en.sub.thatAll, { totalMs: Config.EN_THAT_ALL_MS }), Config.EN_THAT_ALL_AT_MS);
        later(() => { if (onEnd) onEnd(); }, Config.EN_BLACK_HOLD_MS);
      };

      const placeholder = () => {
        const texts = showPlaceholder();
        later(() => glitch(texts, afterGlitch), Config.EN_VIDEO_PLAY_MS);
      };

      if (!vid) { placeholder(); return; }

      let glitched = false;
      const go = () => {
        if (glitched || S.disposed) return;
        glitched = true;
        glitch([], () => { unmount(); afterGlitch(); });
      };

      mount();
      playMedia(go, () => {
        if (glitched) return;
        glitched = true;
        unmount();
        placeholder();
      });
      if (typeof Config.EN_VIDEO_GLITCH_AT_MS === 'number') later(go, Config.EN_VIDEO_GLITCH_AT_MS);
    };

    btn.addEventListener('click', () => {
      if (State.isLocked() || S.playing || S.broken) return;
      flash();
      if (!ready()) return;
      if (State.lang === 'en') startEN(); else startVI();
    });

    return {
      state: S,
      ready: ready,
      dispose() {
        S.disposed = true;
        if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
        S.timers.forEach(clearTimeout);
        S.timers = [];
        if (S.locked) { S.locked = false; State.unlock(); }
      }
    };
  }
};
