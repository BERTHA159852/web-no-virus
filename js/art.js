/* ============================================================
   art.js  -  Toàn bộ hình vẽ của cảnh phòng, bằng SVG.
   Thế giới rộng 1600 x 900 đơn vị. Có hai lớp hình:
     - Lớp TƯỜNG + CỬA: vẽ ở cỡ lớn, là thứ người chơi thấy đầu tiên.
     - Lớp PHÒNG + BÀN: nằm "sau cánh cửa", rất nhỏ (1/3 cỡ thật).
       Khi máy quay zoom vào ô cửa, căn phòng lớn dần lên đến khi vừa khít màn hình.
   Muốn đổi hình dạng, vị trí đồ vật: sửa các tọa độ trong file này.
   ============================================================ */

const Art = {

  // Căn phòng được thu nhỏ còn 1/3 và đặt vừa khít vào ô cửa
  S: 1 / 3,
  RX: 800 - 1600 / 6,   // góc trái của căn phòng thu nhỏ (trong thế giới)
  RY: 420,              // góc trên

  // Chuyển tọa độ căn phòng (1600 x 900) sang tọa độ thế giới
  R(x, y) {
    return [this.RX + x * this.S, this.RY + y * this.S];
  },

  // Các góc nhìn của máy quay: { x, y, w, h } (luôn tỉ lệ 16:9)
  WALL_VIEW: { x: 0, y: 0, w: 1600, h: 900 },
  ROOM_VIEW: { x: 800 - 1600 / 6, y: 420, w: 1600 / 3, h: 300 },
  TABLE_VIEW: null,   // tính ngay bên dưới

  build(svg) {

    /* ---------- Vùng cắt: chỉ cho thấy phần căn phòng nằm trong ô cửa ---------- */
    const defs = Draw.el('defs', null, svg);
    const clip = Draw.el('clipPath', { id: 'doorClip' }, defs);
    Draw.el('rect', { x: 740, y: 420, width: 120, height: 300 }, clip);

    /* ============================================================
       LỚP PHÒNG + BÀN (vẽ trước để nằm phía sau tường)
       ============================================================ */
    const room = Draw.el('g', { 'class': 'room-art', 'clip-path': 'url(#doorClip)', opacity: 0 }, svg);
    const randR = Draw.rng(21);

    // Vẽ đường qua các điểm tọa độ PHÒNG
    const rp = (pts, parent) => {
      const world = pts.map((p) => this.R(p[0], p[1]));
      return Draw.path(parent, Draw.wobble(world, 0.5, randR), 'ns');
    };
    const rpClass = (pts, parent, cls) => {
      const p = rp(pts, parent);
      p.setAttribute('class', 'ns ' + cls);
      return p;
    };

    // Tường cuối phòng + bốn đường góc phòng kéo ra mép màn hình
    rp([[400, 140], [1200, 140], [1200, 680], [400, 680], [400, 140]], room);
    rp([[400, 140], [0, 0]], room);
    rp([[1200, 140], [1600, 0]], room);
    rp([[400, 680], [0, 900]], room);
    rp([[1200, 680], [1600, 900]], room);

    // Cái bàn: nhóm riêng, vùng nhấn (hit) đặt đầu tiên để hiệu ứng rê chuột hoạt động
    const tableG = Draw.el('g', { 'class': 'table' }, room);
    const a = this.R(490, 440), b = this.R(1110, 780);
    const tableHit = Draw.el('path', {
      d: 'M' + a[0] + ' ' + a[1] + 'H' + b[0] + 'V' + b[1] + 'H' + a[0] + 'Z',
      'class': 'hit'
    }, tableG);

    // Mỗi hình của vật thể mang một class màu (c-...), màu định nghĩa trong scenes.css
    const t = (pts, color) => rpClass(pts, tableG, 'hl' + (color ? ' ' + color : ''));

    // Chân sau (vẽ trước để nằm sau): dài bằng chân trước và chạm sàn ngay phía trước chân tường
    t([[578, 610], [578, 705], [598, 705], [598, 610]], 'c-wood-leg-back');
    t([[1002, 610], [1002, 705], [1022, 705], [1022, 610]], 'c-wood-leg-back');

    // Mặt bàn, thành bàn, chân trước
    t([[560, 520], [1040, 520], [1100, 585], [500, 585], [560, 520]], 'c-wood-top');
    t([[500, 585], [500, 610], [1100, 610], [1100, 585]], 'c-wood-front');
    t([[515, 610], [515, 770], [540, 770], [540, 610]], 'c-wood-leg');
    t([[1060, 610], [1060, 770], [1085, 770], [1085, 610]], 'c-wood-leg');

    // Chiếc hộp (mặt trước, mặt trên, mặt bên), nắp hộp, ổ khóa
    t([[650, 495], [810, 495], [810, 565], [650, 565], [650, 495]], 'c-box-front');
    t([[650, 495], [675, 472], [835, 472], [810, 495]], 'c-box-top');
    t([[810, 495], [835, 472], [835, 542], [810, 565]], 'c-box-side');
    t([[650, 512], [810, 512], [835, 489]]);
    t([[722, 505], [738, 505], [738, 527], [722, 527], [722, 505]], 'c-gold');
    const keyhole = this.R(730, 514);
    Draw.path(tableG, Draw.circle(keyhole[0], keyhole[1], 0.9), 'ns hl c-keyhole');
    t([[730, 517], [730, 523]]);

    // Bức thư nằm trên mặt bàn (phong bì nhìn từ trên xuống) + con dấu sáp
    t([[900, 560], [1010, 560], [1034, 535], [924, 535], [900, 560]], 'c-paper');
    t([[924, 535], [979, 551], [1034, 535]], 'c-paper-flap');
    const seal = this.R(979, 549);
    Draw.path(tableG, Draw.circle(seal[0], seal[1], 1.3), 'ns hl c-seal');

    // Góc nhìn zoom vào bàn: vùng (480,380)-(1120,740) trong tọa độ phòng
    const tv = this.R(480, 380);
    this.TABLE_VIEW = { x: tv[0], y: tv[1], w: 640 * this.S, h: 360 * this.S };

    /* ============================================================
       LỚP TƯỜNG + CỬA
       ============================================================ */
    const wall = Draw.el('g', { 'class': 'wall-art' }, svg);
    const wallPaths = [];
    const randW = Draw.rng(5);

    const wp = (pts, amp, parent, cls) => {
      const p = Draw.path(parent || wall, Draw.wobble(pts, amp, randW), cls || '');
      wallPaths.push(p);
      return p;
    };

    // Bức tường (vẽ hai lượt hơi lệch nhau cho giống nét phác) + sàn + chân tường
    const wallOutline = [[260, 90], [1340, 90], [1340, 720], [260, 720], [260, 90]];
    wp(wallOutline, 3);
    wp(wallOutline, 5);
    wp([[120, 720], [1480, 720]], 2);
    wp([[260, 690], [728, 690]], 2);
    wp([[872, 690], [1340, 690]], 2);

    // Cánh cửa: vùng nhấn + khung cửa
    const doorG = Draw.el('g', { 'class': 'door' }, wall);
    const doorHit = Draw.el('path', { d: 'M728 408H872V720H728Z', 'class': 'hit' }, doorG);
    const frame = [[728, 720], [728, 408], [872, 408], [872, 720]];
    wp(frame, 1.2, doorG, 'hl');
    wp(frame, 1.8, doorG, 'hl');

    // Cánh cửa (nhóm riêng để xoay mở): thân, hai ô panel, tay nắm
    const leaf = Draw.el('g', { 'class': 'leaf' }, doorG);
    wp([[740, 720], [740, 420], [860, 420], [860, 720], [740, 720]], 0.8, leaf, 'leaf-body');
    wp([[752, 436], [848, 436], [848, 540], [752, 540], [752, 436]], 0.8, leaf);
    wp([[752, 566], [848, 566], [848, 690], [752, 690], [752, 566]], 0.8, leaf);
    const knob = Draw.path(leaf, Draw.circle(840, 585, 5), '');
    wallPaths.push(knob);

    return {
      svg: svg,
      wall: wall,
      wallPaths: wallPaths,
      doorHit: doorHit,
      leaf: leaf,
      room: room,
      tableHit: tableHit
    };
  }
};
