const Draw = {
  NS: 'http://www.w3.org/2000/svg',

  _token: 0,
  cancelAll() { this._token++; },

  el(tag, attrs, parent) {
    const e = document.createElementNS(this.NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  },

  path(parent, d, cls) {
    return this.el('path', { d: d, pathLength: 1, 'class': cls || '' }, parent);
  },

  rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  },

  wobble(points, amp, rand) {
    let d = 'M' + points[0][0].toFixed(2) + ' ' + points[0][1].toFixed(2);
    for (let i = 1; i < points.length; i++) {
      const x1 = points[i - 1][0], y1 = points[i - 1][1];
      const x2 = points[i][0], y2 = points[i][1];
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const off = (rand() - 0.5) * 2 * amp * Math.min(1, len / 150);
      const cx = (x1 + x2) / 2 - (dy / len) * off;
      const cy = (y1 + y2) / 2 + (dx / len) * off;
      d += ' Q' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ' ' + x2.toFixed(2) + ' ' + y2.toFixed(2);
    }
    return d;
  },

  circle(cx, cy, r) {
    return 'M' + (cx + r) + ' ' + cy +
      'A' + r + ' ' + r + ' 0 1 0 ' + (cx - r) + ' ' + cy +
      'A' + r + ' ' + r + ' 0 1 0 ' + (cx + r) + ' ' + cy;
  },

  drawIn(paths, opts) {
    const o = Object.assign({ minDur: 900, maxDur: 1800, maxDelay: 700, seed: 7 }, opts);
    const rand = this.rng(o.seed);

    paths.forEach((p) => {
      p.style.transition = 'none';
      p.style.strokeDasharray = '1';
      p.style.strokeDashoffset = '1';
    });
    void paths[0].getBoundingClientRect();

    let total = 0;
    paths.forEach((p) => {
      const dur = o.minDur + rand() * (o.maxDur - o.minDur);
      const delay = rand() * o.maxDelay;
      p.style.transition = 'stroke-dashoffset ' + dur.toFixed(0) + 'ms ease-in-out ' + delay.toFixed(0) + 'ms';
      p.style.strokeDashoffset = '0';
      total = Math.max(total, dur + delay);
    });
    return total;
  },

  finishDraw(paths) {
    paths.forEach((p) => {
      p.style.transition = '';
      p.style.strokeDasharray = '';
      p.style.strokeDashoffset = '';
      p.style.strokeWidth = '';
      p.classList.add('ns');
    });
  },

  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },

  tween(ms, onUpdate, ease) {
    const token = this._token;
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        if (token !== this._token) return;
        const t = Math.min(1, (now - t0) / ms);
        onUpdate(ease ? ease(t) : t, t);
        if (t < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  },

  wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
};

const Camera = {
  svg: null,
  vb: null,

  init(svg, vb) {
    this.svg = svg;
    this.set(vb);
  },

  set(vb) {
    this.vb = { x: vb.x, y: vb.y, w: vb.w, h: vb.h };
    this.svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h);
  },

  zoomTo(cx, cy, w, ms) {
    const from = { x: this.vb.x, y: this.vb.y, w: this.vb.w, h: this.vb.h };
    const k = from.w / w;
    return Draw.tween(ms, (e) => {
      const nw = from.w * Math.pow(1 / k, e);
      const nh = nw * from.h / from.w;

      const u0 = (cx - from.x) / from.w, v0 = (cy - from.y) / from.h;
      const u = u0 + (0.5 - u0) * e, v = v0 + (0.5 - v0) * e;
      this.set({ x: cx - u * nw, y: cy - v * nh, w: nw, h: nh });
    }, Draw.easeInOutCubic);
  },

  to(target, ms, onUpdate) {
    const from = { x: this.vb.x, y: this.vb.y, w: this.vb.w, h: this.vb.h };
    return Draw.tween(ms, (e, raw) => {
      this.set({
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
        w: from.w + (target.w - from.w) * e,
        h: from.h + (target.h - from.h) * e
      });
      if (onUpdate) onUpdate(raw);
    }, Draw.easeInOutCubic);
  }
};
