const Art = {
  S: 1 / 3,
  RX: 800 - 1600 / 6,
  RY: 420,

  R(x, y) {
    return [this.RX + x * this.S, this.RY + y * this.S];
  },

  WALL_VIEW: { x: 0, y: 0, w: 1600, h: 900 },
  ROOM_VIEW: { x: 800 - 1600 / 6, y: 420, w: 1600 / 3, h: 300 },
  TURN_END_VIEW: null,
  DOOR_ZOOM_VIEW: null,
  DOOR_ZOOM_CENTER: null,
  TABLE_VIEW: null,
  BOX_VIEW: null,

  RT(k, x, y) {
    return this.R(x + 1600 * k, y);
  },

  buildTurn(svg) {
    const g = Draw.el('g', { 'class': 'turn-art', style: 'display:none' }, svg);
    const rand = Draw.rng(33);
    const line = (pts) => {
      const world = pts.map((p) => this.RT(2, p[0], p[1]));
      return Draw.path(g, Draw.wobble(world, 0.5, rand), 'ns');
    };

    line([[400, 140], [1200, 140], [1200, 680], [400, 680], [400, 140]]);
    line([[400, 140], [0, 0]]);
    line([[1200, 140], [1600, 0]]);
    line([[400, 680], [0, 900]]);
    line([[1200, 680], [1600, 900]]);

    line([[735, 680], [735, 350], [865, 350], [865, 680]]);
    const leaf = line([[865, 350], [838, 374], [838, 656], [865, 680], [865, 350]]);
    leaf.setAttribute('class', 'ns door-leaf');
    line([[858, 388], [845, 398], [845, 470], [858, 478]]);
    line([[858, 504], [845, 512], [845, 640], [858, 650]]);
    const knob = this.RT(2, 841, 560);
    Draw.path(g, Draw.circle(knob[0], knob[1], 1.2), 'ns');

    const e = this.RT(2, 0, 0);
    this.TURN_END_VIEW = { x: e[0], y: e[1], w: 1600 * this.S, h: 900 * this.S };

    const DZ_W = 24;
    const zc = this.RT(2, 786, 515);
    this.DOOR_ZOOM_CENTER = zc;
    this.DOOR_ZOOM_VIEW = { x: zc[0] - DZ_W * this.S / 2, y: zc[1] - DZ_W * this.S * 9 / 32, w: DZ_W * this.S, h: DZ_W * this.S * 9 / 16 };
    return g;
  },

  build(svg) {
    const defs = Draw.el('defs', null, svg);
    const clip = Draw.el('clipPath', { id: 'doorClip' }, defs);
    Draw.el('rect', { x: 740, y: 420, width: 120, height: 300 }, clip);

    const room = Draw.el('g', { 'class': 'room-art', 'clip-path': 'url(#doorClip)', opacity: 0 }, svg);
    const randR = Draw.rng(21);

    const rp = (pts, parent) => {
      const world = pts.map((p) => this.R(p[0], p[1]));
      return Draw.path(parent, Draw.wobble(world, 0.5, randR), 'ns');
    };
    const rpClass = (pts, parent, cls) => {
      const p = rp(pts, parent);
      p.setAttribute('class', 'ns ' + cls);
      return p;
    };

    rp([[400, 140], [1200, 140], [1200, 680], [400, 680], [400, 140]], room);
    rp([[400, 140], [0, 0]], room);
    rp([[1200, 140], [1600, 0]], room);
    rp([[400, 680], [0, 900]], room);
    rp([[1200, 680], [1600, 900]], room);

    const tableG = Draw.el('g', { 'class': 'table' }, room);
    const a = this.R(490, 440), b = this.R(1110, 780);
    const tableHit = Draw.el('path', {
      d: 'M' + a[0] + ' ' + a[1] + 'H' + b[0] + 'V' + b[1] + 'H' + a[0] + 'Z',
      'class': 'hit'
    }, tableG);

    const t = (pts, color) => rpClass(pts, tableG, 'hl' + (color ? ' ' + color : ''));

    t([[578, 610], [578, 705], [598, 705], [598, 610]], 'c-wood-leg-back');
    t([[1002, 610], [1002, 705], [1022, 705], [1022, 610]], 'c-wood-leg-back');

    t([[560, 520], [1040, 520], [1100, 585], [500, 585], [560, 520]], 'c-wood-top');
    t([[500, 585], [500, 610], [1100, 610], [1100, 585]], 'c-wood-front');
    t([[515, 610], [515, 770], [540, 770], [540, 610]], 'c-wood-leg');
    t([[1060, 610], [1060, 770], [1085, 770], [1085, 610]], 'c-wood-leg');

    const rectD = (p1, p2) => 'M' + p1[0] + ' ' + p1[1] + 'H' + p2[0] + 'V' + p2[1] + 'H' + p1[0] + 'Z';

    const boxG = Draw.el('g', { 'class': 'box' }, room);
    const boxHit = Draw.el('path', { d: rectD(this.R(640, 462), this.R(845, 575)), 'class': 'hit' }, boxG);
    const tb = (pts, color) => rpClass(pts, boxG, 'hl' + (color ? ' ' + color : ''));
    tb([[650, 495], [810, 495], [810, 565], [650, 565], [650, 495]], 'c-box-front');
    tb([[650, 495], [675, 472], [835, 472], [810, 495]], 'c-box-top');
    tb([[810, 495], [835, 472], [835, 542], [810, 565]], 'c-box-side');
    tb([[650, 512], [810, 512], [835, 489]]);
    tb([[722, 505], [738, 505], [738, 527], [722, 527], [722, 505]], 'c-gold');
    const keyhole = this.R(730, 514);
    Draw.path(boxG, Draw.circle(keyhole[0], keyhole[1], 0.9), 'ns hl c-keyhole');
    tb([[730, 517], [730, 523]]);

    const keyG = Draw.el('g', { 'class': 'key', style: 'display:none' }, room);
    const keyHit = Draw.el('path', { d: rectD(this.R(915, 528), this.R(1022, 570)), 'class': 'hit' }, keyG);
    const tk = (pts, color) => rpClass(pts, keyG, 'hl' + (color ? ' ' + color : ''));
    const bow = this.R(936, 549);
    Draw.path(keyG, Draw.circle(bow[0], bow[1], 3.2), 'ns hl c-gold');
    tk([[946, 547], [1012, 547], [1012, 551], [946, 551], [946, 547]], 'c-gold');
    tk([[990, 551], [990, 560], [996, 560], [996, 551]], 'c-gold');
    tk([[1002, 551], [1002, 558], [1008, 558], [1008, 551]], 'c-gold');

    const letterG = Draw.el('g', { 'class': 'letter-art' }, room);
    const letterHit = Draw.el('path', { d: rectD(this.R(895, 530), this.R(1040, 565)), 'class': 'hit' }, letterG);
    const tl = (pts, color) => rpClass(pts, letterG, 'hl' + (color ? ' ' + color : ''));
    tl([[900, 560], [1010, 560], [1034, 535], [924, 535], [900, 560]], 'c-paper');
    tl([[924, 535], [979, 551], [1034, 535]], 'c-paper-flap');
    const seal = this.R(979, 549);
    Draw.path(letterG, Draw.circle(seal[0], seal[1], 1.3), 'ns hl c-seal');

    const tv = this.R(480, 380);
    this.TABLE_VIEW = { x: tv[0], y: tv[1], w: 640 * this.S, h: 360 * this.S };

    const bv = this.R(627, 453.3);
    this.BOX_VIEW = { x: bv[0], y: bv[1], w: 230 * this.S, h: 129.375 * this.S };

    const wall = Draw.el('g', { 'class': 'wall-art' }, svg);
    const wallPaths = [];
    const randW = Draw.rng(5);

    const wp = (pts, amp, parent, cls) => {
      const p = Draw.path(parent || wall, Draw.wobble(pts, amp, randW), cls || '');
      wallPaths.push(p);
      return p;
    };

    const wallOutline = [[260, 90], [1340, 90], [1340, 720], [260, 720], [260, 90]];
    wp(wallOutline, 3);
    wp(wallOutline, 5);
    wp([[120, 720], [1480, 720]], 2);
    wp([[260, 690], [728, 690]], 2);
    wp([[872, 690], [1340, 690]], 2);

    const doorG = Draw.el('g', { 'class': 'door' }, wall);
    const doorHit = Draw.el('path', { d: 'M728 408H872V720H728Z', 'class': 'hit' }, doorG);
    const frame = [[728, 720], [728, 408], [872, 408], [872, 720]];
    wp(frame, 1.2, doorG, 'hl');
    wp(frame, 1.8, doorG, 'hl');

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
      tableHit: tableHit,
      boxHit: boxHit,
      boxG: boxG,
      keyHit: keyHit,
      keyG: keyG,
      letterHit: letterHit,
      letterG: letterG
    };
  }
};
