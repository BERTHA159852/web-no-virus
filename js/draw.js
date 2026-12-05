/* ============================================================
   draw.js  -  Công cụ dựng hình SVG dùng chung:
     Draw.el / Draw.path     - tạo phần tử SVG
     Draw.wobble             - đường nét hơi run như vẽ tay
     Draw.drawIn             - hiệu ứng "từng nét được vẽ ra", nhiều nét song song
     Draw.tween / wait       - chạy hoạt hình theo thời gian
     Camera                  - zoom / dịch chuyển bằng viewBox của SVG
   ============================================================ */

const Draw = {

  NS: 'http://www.w3.org/2000/svg',

  // Mỗi lần hủy (cancelAll) thì mọi hoạt hình đang chạy sẽ dừng lại
  _token: 0,
  cancelAll() { this._token++; },

  el(tag, attrs, parent) {
    const e = document.createElementNS(this.NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  },

  // pathLength=1 giúp hiệu ứng vẽ nét không cần biết độ dài thật của đường
  path(parent, d, cls) {
    return this.el('path', { d: d, pathLength: 1, 'class': cls || '' }, parent);
  },

  // Bộ số ngẫu nhiên có hạt giống: cùng hạt giống thì luôn ra cùng một bản vẽ
  rng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  },

  // Đường đi qua các điểm, mỗi đoạn cong nhẹ ngẫu nhiên (amp = độ run tối đa)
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

  /* ---------- Vẽ nét ----------
     Mọi nét bắt đầu cùng lúc nhưng mỗi nét có độ trễ và tốc độ riêng,
     nên trông như nhiều nét vẽ song song.
     Trả về tổng thời gian (ms) cho đến khi nét cuối cùng xong. */
  drawIn(paths, opts) {
    const o = Object.assign({ minDur: 900, maxDur: 1800, maxDelay: 700, seed: 7 }, opts);
    const rand = this.rng(o.seed);

    paths.forEach((p) => {
      p.style.transition = 'none';
      p.style.strokeDasharray = '1';
      p.style.strokeDashoffset = '1';
    });
    void paths[0].getBoundingClientRect();   // ép trình duyệt ghi nhận trạng thái "chưa vẽ"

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

  // Sau khi vẽ xong: bỏ nét đứt, chuyển sang độ dày cố định 2px (không đổi khi zoom)
  finishDraw(paths) {
    paths.forEach((p) => {
      p.style.transition = '';
      p.style.strokeDasharray = '';
      p.style.strokeDashoffset = '';
      p.style.strokeWidth = '';
      p.classList.add('ns');
    });
  },

  /* ---------- Hoạt hình theo thời gian ---------- */
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },

  // Gọi onUpdate(đã_làm_mượt, thô) mỗi khung hình trong ms mili-giây
  tween(ms, onUpdate, ease) {
    const token = this._token;
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        if (token !== this._token) return;          // đã bị hủy: dừng, không resolve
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


/* ============================================================
   Camera  -  "Máy quay" là viewBox của SVG: thu nhỏ viewBox = zoom vào.
   Vì là vector nên zoom bao nhiêu cũng nét.
   ============================================================ */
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

  // Zoom THẬT SỰ vào điểm (cx, cy) cho tới khi khung nhìn rộng w (đơn vị thế giới), trong ms mili-giây.
  // Độ rộng khung thay đổi theo cấp số nhân (cảm giác zoom đều tay dù zoom rất sâu), và điểm (cx, cy)
  // luôn được giữ nguyên chỗ trên màn hình theo tỉ lệ, nên mọi nét vẽ xung quanh trôi dần ra khỏi màn hình.
  zoomTo(cx, cy, w, ms) {
    const from = { x: this.vb.x, y: this.vb.y, w: this.vb.w, h: this.vb.h };
    const k = from.w / w;                       // tỉ lệ zoom cuối cùng
    return Draw.tween(ms, (e) => {
      const nw = from.w * Math.pow(1 / k, e);   // rộng khung: from.w -> w (theo cấp số nhân)
      const nh = nw * from.h / from.w;
      // Vị trí điểm (cx, cy) trong khung (tính theo tỉ lệ 0..1) chuyển dần từ chỗ cũ tới tâm màn hình
      const u0 = (cx - from.x) / from.w, v0 = (cy - from.y) / from.h;
      const u = u0 + (0.5 - u0) * e, v = v0 + (0.5 - v0) * e;
      this.set({ x: cx - u * nw, y: cy - v * nh, w: nw, h: nh });
    }, Draw.easeInOutCubic);
  },

  // Chuyển từ góc nhìn hiện tại sang target trong ms mili-giây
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
