import { CFG, FIRE, ICE } from '../config.js';
import { Px, sprite, makeCanvas, bayer, hash, lerpTable } from './pixel.js';

const { w: W, h: H } = CFG.view;
const TAU = Math.PI * 2;
const GLOW = [['#ffc247', '#ff7417', '#7a2408'], ['#f2fcff', '#8fd2ff', '#2b5f8f']];
const INK = '#08060a';

/* ---------- feathered wing, shared by harpies and their mother ---------- */

// Shoulder at (ax, ay), reaching right. lift > 0 raises the wing.
function wing(p, ax, ay, span, lift, len, pal, n) {
  const arm = k => [ax + span * k, ay - Math.sin(k * 2.2) * span * 0.2 - lift * k * k + (k > 0.75 ? (k - 0.75) * span * 0.5 : 0)];
  for (let i = n; i >= 0; i--) {
    const k = 0.08 + i / n * 0.92, [x, y] = arm(k);
    const L = len * (0.45 + 0.55 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.62)) * (0.9 + hash(i, 3) * 0.2);
    const a = Math.PI / 2 - k * 0.85 + lift * 0.004;
    const tip = [x + Math.cos(a) * L, y + Math.sin(a) * L];
    p.limb([[x, y], [(x + tip[0]) / 2 + 1, (y + tip[1]) / 2], tip], 3.2, 0.7, i % 3 === 0 ? pal[2] : i % 3 === 1 ? pal[1] : pal[0]);
    p.limb([[x, y], tip], 0.5, 0.4, pal[3]);
  }
  const pts = [0, 0.25, 0.5, 0.75, 1].map(arm);
  p.limb(pts, 4, 1.6, pal[1]);
  p.limb(pts.map(q => [q[0], q[1] - 1.2]), 1.6, 0.8, pal[3]);
}
function wings(p, cx, y, span, lift, len, pal, n) {
  const half = new Px(p.w, p.h);
  wing(half, cx, y, span, lift, len, pal, n);
  for (let yy = 0; yy < p.h; yy++) for (let x = Math.floor(cx); x < p.w; x++) {
    const c = half.get(x, yy);
    if (c) { p.set(x, yy, c); p.set(2 * cx - 1 - x, yy, c); }
  }
}

const PLUME = ['#17181d', '#272a32', '#393e48', '#626a76'];

function harpy(el, f) {
  const p = new Px(76, 58), cx = 38;
  if (f === 3) {                                         // folded, falling
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.limb([[cx + s * (4 + i), 16 + i * 2], [cx + s * (8 + i * 0.6), 30], [cx + s * 3, 52 - i * 3]], 2.4, 0.6, PLUME[i % 3]);
  } else wings(p, cx, 22, 33, [15, 3, -9][f], 22, PLUME, 9);
  p.poly([[cx - 6, 16], [cx + 6, 16], [cx + 7, 27], [cx + 3, 40], [cx, 46], [cx - 3, 40], [cx - 7, 27]], (x, y) => {
    const v = (cx - x) / 16 + hash(x >> 1, y >> 1, 4) * 0.7; return v > 0.62 ? '#5d5a58' : v > 0.2 ? '#3d3b3f' : '#26252b'; });
  for (const s of [-1, 1]) {
    p.limb([[cx + s * 3, 40], [cx + s * 6, 47], [cx + s * 5, 52]], 1.2, 0.9, '#a08c62');
    for (const d of [-2, 0, 2]) p.limb([[cx + s * 5, 51], [cx + s * 5 + d, 55]], 0.7, 0.4, '#d8cba8');
  }
  for (let i = -3; i <= 3; i++) p.limb([[cx + i * 1.4, 9], [cx + i * 3 + 1, 3 + Math.abs(i)], [cx + i * 4 + 3, 0 + Math.abs(i) * 2]], 1.4, 0.5, i & 1 ? '#2a2025' : '#46343a');
  p.ell(cx, 12, 5, 5.6, '#cbbf9e');                      // bone mask with a hooked beak
  p.poly([[cx - 2.6, 13], [cx + 2.6, 13], [cx + 0.6, 21], [cx - 0.6, 21]], '#94815a');
  for (const s of [-1, 1]) { p.ell(cx + s * 2.6, 11, 1.7, 1.5, INK); p.set(cx + s * 2.6 - 0.5, 11, GLOW[el][1]); }
  p.ell(cx, 28, 2.2, 3.2, GLOW[el][2]); p.ell(cx, 28, 1.3, 2.1, GLOW[el][1]);
  p.rim('#7d838c', -1, 0);
  return sprite(p.outline(INK));
}

function wisp(el, f) {
  const p = new Px(32, 32), a = f / 4 * TAU;
  for (let i = 0; i < 5; i++) {
    const b = a / 5 * 2 + i / 5 * TAU, r = 10 + hash(i, f) * 4;
    p.limb([[16 + Math.cos(b) * 5, 16 + Math.sin(b) * 5], [16 + Math.cos(b + 0.4) * 8, 16 + Math.sin(b + 0.4) * 8], [16 + Math.cos(b + 0.1) * r, 16 + Math.sin(b + 0.1) * r]], 0.9, 0.5, '#8a8f86');
  }
  p.ell(16, 16, 7, 7, '#30343a'); p.ell(15.4, 15.4, 5.6, 5.6, '#4c5258');
  if (el === FIRE) { p.ell(16, 17, 3, 3.4, GLOW[0][1]); p.poly([[13.5, 16], [18.5, 16], [16 + Math.sin(a), 10]], GLOW[0][1]); p.ell(16, 18, 1.4, 1.6, GLOW[0][0]); }
  else p.poly([[16, 10.5], [19.4, 16], [16, 21.5], [12.6, 16]], x => x < 16 ? GLOW[1][0] : GLOW[1][1]);
  return sprite(p.outline(INK));
}

// Side view, flying right.
function wyvern(f) {
  const p = new Px(120, 92), lift = [-26, -6, 18, -4][f], B = ['#4d463c', '#8d8069', '#c4b793', '#e4dab8'];
  const spine = []; for (let i = 0; i <= 10; i++) { const k = i / 10; spine.push([6 + k * 86, 48 + Math.sin(k * 5 + 0.6) * 5 * (1 - k * 0.5) - k * 2]); }
  // tattered membrane, then the bones that hold it
  const root = [66, 44], wrist = [50, 30 + lift], tips = [[10, 30 + lift * 1.5], [22, 52 + lift * 0.8], [38, 62 + lift * 0.4]];
  p.poly([root, wrist, tips[0], [19, 42 + lift], tips[1], [32, 52 + lift * 0.5], tips[2], [50, 52]], (x, y) => hash(x >> 2, y >> 2, 6) > 0.86 ? null : bayer(x, y) > 0.55 ? '#3a2526' : '#2a1b1e');
  p.limb([root, wrist], 2.4, 1.8, B[2]);
  for (const t of tips) p.limb([wrist, [(wrist[0] + t[0]) / 2, (wrist[1] + t[1]) / 2 - 3], t], 1.5, 0.6, B[1]);
  p.limb([root, wrist], 0.8, 0.6, B[3]);
  p.limb(spine, 1.2, 3.2, B[1]);
  spine.forEach(([x, y], i) => { p.ell(x, y, 1.6 + i * 0.22, 1.8 + i * 0.22, B[2]); p.set(x - 1, y - 2, B[3]); if (i > 1 && i < 9) p.limb([[x, y - 2], [x - 2, y - 6]], 0.8, 0.4, B[1]); });
  for (let i = 0; i < 6; i++) { const x = 48 + i * 6; p.limb([[x, 46], [x + 3, 54], [x - 1, 61 - Math.abs(i - 2) * 2]], 1.1, 0.7, i & 1 ? B[1] : B[2]); }
  p.limb([[58, 56], [54, 66], [60, 70]], 1.4, 0.8, B[1]);
  // skull
  p.poly([[88, 38], [98, 34], [106, 38], [117, 44], [116, 48], [104, 49], [94, 50], [88, 46]], (x, y) => y < 40 ? B[3] : y < 46 ? B[2] : B[1]);
  p.poly([[94, 51], [106, 52], [114, 55], [104, 57], [94, 55]], B[1]);
  for (let i = 0; i < 5; i++) { p.set(101 + i * 3, 49, B[3]); p.set(101 + i * 3, 50, B[3]); }
  p.ell(99, 41, 2.6, 2.2, INK); p.set(99, 41, '#f6f2c8');
  p.limb([[90, 37], [82, 30], [76, 29]], 1.7, 0.6, B[2]); p.limb([[92, 36], [87, 28]], 1.3, 0.5, B[1]);
  return p.outline(INK);
}

/* ---------- Windsbraut ---------- */

const MCX = 58, MCY = 46;
function matriarchBody() {
  const p = new Px(116, 150), cx = MCX;
  // trailing plumes, then a body like a wet thundercloud
  for (let i = -5; i <= 5; i++) p.limb([[cx + i * 2.4, 88], [cx + i * 5, 118], [cx + i * 6.4, 134 + hash(i, 2) * 14 - Math.abs(i) * 4]], 4, 0.8, PLUME[(i + 6) % 3]);
  for (const s of [-1, 1]) {
    p.limb([[cx + s * 12, 98], [cx + s * 20, 112], [cx + s * 17, 124]], 3, 2, '#8a774f');
    for (const d of [-6, -1, 4]) p.limb([[cx + s * 17, 123], [cx + s * 17 + d, 131], [cx + s * 17 + d * 0.8, 136]], 1.5, 0.6, '#d8cba8');
  }
  p.area(0, 48, 116, 112, (x, y) => Math.abs(x - cx) < lerpTable([[48, 16], [60, 27], [78, 25], [96, 17], [112, 7]], y) + Math.sin(y * 1.1) * 1.4, (x, y) => {
    const row = Math.floor(y / 6), u = (x + (row & 1) * 4) % 8, scale = ((y % 6) / 6) + Math.abs(u - 4) / 9;
    const v = 0.62 - scale * 0.55 - Math.abs(x - cx + 6) / 70 + (hash(x >> 1, y >> 1) - 0.5) * 0.25;
    return v > 0.38 ? '#6b717c' : v > 0.12 ? '#464b56' : v > -0.12 ? '#2d3039' : '#1b1c22';
  });
  // ruff of pale feathers
  for (let i = -8; i <= 8; i++) p.limb([[cx + i * 1.6, 50], [cx + i * 3.6, 58 + Math.abs(i) * 0.4], [cx + i * 4.4, 68 - Math.abs(i) * 1.1]], 2.5, 0.7, i & 1 ? '#9c9684' : '#c8bfa4');
  // crown of driven nails
  for (let i = -4; i <= 4; i++) { p.limb([[cx + i * 3.6, 30], [cx + i * 6.2, 12 + Math.abs(i) * 3.4]], 1.4, 0.7, '#5b5550'); p.limb([[cx + i * 6.2 - 2, 12 + Math.abs(i) * 3.4], [cx + i * 6.2 + 2, 12 + Math.abs(i) * 3.4]], 1, 1, '#9a917c'); }
  // long bone mask with a cruel beak and wept-black cheeks
  p.poly([[cx - 14, 30], [cx - 9, 25], [cx + 9, 25], [cx + 14, 30], [cx + 13, 44], [cx + 6, 54], [cx + 1, 72], [cx - 1, 72], [cx - 6, 54], [cx - 13, 44]], (x, y) => {
    const v = (cx - x) / 26 + 0.45 + (hash(x >> 1, y >> 1, 8) - 0.5) * 0.25 - Math.max(0, y - 50) / 60 + (bayer(x, y) - 0.5) * 0.2;
    return v > 0.62 ? '#ece2c4' : v > 0.28 ? '#c9bd9b' : v > 0 ? '#988b6f' : '#6b5f4e'; });
  p.limb([[cx, 48], [cx + 1, 60], [cx, 71]], 0.7, 0.6, '#5b4f3f');
  for (const s of [-1, 1]) {
    p.poly([[cx + s * 3, 38], [cx + s * 11, 33], [cx + s * 12, 40], [cx + s * 6, 43]], INK);
    p.limb([[cx + s * 7, 42], [cx + s * 7.6, 50], [cx + s * 5, 58]], 1, 0.5, '#1d181a');
    p.set(cx + s * 5, 47, '#6b5f4e');
  }
  p.rim('#8d939c', -1, 0);
  return sprite(p.outline(INK), '#cbb9dc');
}
function matriarchWing(lift) {
  const p = new Px(178, 170);
  wing(p, 8, 84, 158, lift, 78, ['#14151a', '#23262e', '#363b46', '#6d7684'], 19);
  p.rim('#7d858f', 0, -1);
  return sprite(p.outline(INK), '#cbb9dc');
}

function cloudSprite(seed) {
  const p = new Px(96, 46);
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 8.5, y = 25 + Math.sin(i * 1.7 + seed) * 5, r = 10 + hash(i, seed) * 6;
    p.ell(x, y, r, r * 0.8, (px, py) => { const v = (y - py) / r + (x - px) / r * 0.4 + bayer(px, py) * 0.5; return v > 0.75 ? '#5d6066' : v > 0.3 ? '#44474d' : v > -0.2 ? '#2f3237' : '#202227'; });
  }
  return p.outline('#0c0c10').canvas();
}

/* ---------- scenery ---------- */

// value noise that wraps vertically every `th` pixels
function vnoise(x, y, sx, sy, th, seed) {
  const n = Math.round(th / sy), X = Math.floor(x / sx), Y = Math.floor(y / sy);
  let u = x / sx - X, v = y / sy - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const h = (i, j) => hash(i, ((j % n) + n) % n, seed);
  return (h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v;
}
const billow = (x, y, th, s) => vnoise(x, y, 90, 48, th, s) * 0.55 + vnoise(x, y, 40, 24, th, s + 1) * 0.3 + vnoise(x, y, 16, 12, th, s + 2) * 0.15;

export function clouds(th, pal, seed, cut) {
  const c = makeCanvas(W, th), g = c.getContext('2d');
  for (let y = 0; y < th; y++) for (let x = 0; x < W; x++) {
    const n = billow(x, y, th, seed), lit = (n - billow(x + 5, y - 7, th, seed)) * 5;
    const edge = cut ? Math.abs(x - W / 2) / (W / 2) * 0.42 : 0;
    if (cut && n + edge < cut + (bayer(x, y) - 0.5) * 0.06) continue;
    const v = n * 2.2 + lit + bayer(x, y) * 0.8 - 0.55;
    g.fillStyle = pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length / 2)))];
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

// Saints the size of mountains, faces worn smooth, rain running from the eyes.
function saints() {
  const th = 1200, c = makeCanvas(W, th), g = c.getContext('2d');
  const pal = ['#0f1013', '#17191c', '#202326', '#2b2e2f', '#3a3b38'];
  const statue = (cx, top, s) => {
    const hood = y => lerpTable([[0, 4], [14, 34], [40, 54], [90, 60], [140, 66], [180, 92], [300, 120]], y / s) * s;
    const face = y => lerpTable([[44, 0], [50, 22], [70, 31], [100, 30], [125, 21], [140, 8], [144, 0]], y / s) * s;
    for (let y = 0; y < 300 * s; y++) for (let x = -Math.ceil(hood(y)); x <= hood(y); x++) {
      const X = cx + x; if (X < 0 || X >= W) continue;
      const fade = y / s > 190 ? (y / s - 190) / 100 : 0;
      if (bayer(X, y) < fade) continue;
      const inFace = Math.abs(x) < face(y);
      const k = x / hood(y), a = Math.abs(x) / s, yy = y / s;
      let v;
      if (inFace) {
        v = 2.9 - (x / s) / 22 + (hash(X >> 1, y >> 1, 5) - 0.5) * 0.7;
        if (yy > 74 && yy < 86 && a > 6 && a < 20) v = yy < 78 ? 1.2 : 0;                 // closed, hollow eyes
        if (a > 11 && a < 14.5 && yy >= 86) v = 0.7;                                       // tear channels
        if (a < 3.5 && yy > 80 && yy < 106) v += x < 0 ? 0.9 : -1.2;                       // nose
        if (Math.abs(yy - 120) < 1.6 && a < 9) v = 0.4;
      } else {
        v = 1.6 - k * 1.1 + Math.sin(x / s * 0.35 + Math.sin(yy * 0.03) * 2) * 0.8 + (hash(X >> 1, y >> 2, 7) - 0.5) * 0.7;
        if (Math.abs(Math.abs(x) - face(y)) < 5 * s && yy > 44 && yy < 144) v = 0;
      }
      if ((X * 0.7 + y * 0.31 + Math.sin(y * 0.05) * 6) % 61 < 0.9) v = 0;                 // cracks
      g.fillStyle = pal[Math.max(0, Math.min(4, Math.floor(v + bayer(X, y) * 0.8)))];
      g.fillRect(X, top + y, 1, 1);
    }
    for (const e of [-1, 1]) for (let y = 86; y < 300; y++) if (hash(y, e, 3) > y / 420) {
      g.fillStyle = '#4b5254'; g.fillRect(Math.round(cx + e * 12.6 * s), top + Math.round(y * s), 1, 1);
    }
  };
  statue(96, 60, 1.05); statue(276, 640, 1.2);
  // a broken spire or two between them
  for (const [x, top, len, w] of [[322, 250, 260, 30], [40, 860, 250, 34], [200, 430, 170, 22]])
    for (let y = 0; y < len; y++) {
      const h = Math.min(w / 2, 1 + y * 0.16) + (y % 60 < 5 && y > 50 ? 3 : 0), fade = (y - len * 0.55) / (len * 0.45);
      for (let q = -Math.round(h); q < h; q++) {
        if (bayer(x + q, y) < fade) continue;
        const win = y % 60 > 22 && y % 60 < 42 && Math.abs(q) < 2.5 && y > 60;
        g.fillStyle = win ? pal[0] : pal[Math.max(0, Math.min(3, Math.floor(2.1 - q / h + (hash(x + q, y >> 1) - 0.5) * 1.2)))];
        g.fillRect(x + q, top + y, 1, 1);
      }
    }
  return c;
}

/* ---------- lightning ---------- */

const STORM = ['#fffdf0', '#f3ecb4', '#8d8656'];   // sickly pale yellow: never fire, never ice
export function drawLightning(g, o, calm = false) {
  if (!o.shown) return;
  const [x0, y0, x1, y1] = o.segs[0], t = o.age - o.delay, L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(L / 15));
  const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, live = t >= o.warn, pts = [];
  // reduced flashing: the same warning and bolt, but holding still
  const jag = live ? 4.5 : 3, beat = calm ? 0 : live ? o.age >> 1 : o.age >> 2;
  for (let i = 0; i <= n; i++) {
    const d = i === 0 || i === n ? 0 : (hash(i, beat, 21) - 0.5) * 2 * jag;
    pts.push([x0 + (x1 - x0) * i / n + nx * d, y0 + (y1 - y0) * i / n + ny * d]);
  }
  const line = (col, w) => {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], m = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / Math.max(1, w / 2)));
      for (let j = 0; j <= m; j++) g.fillRect(Math.round(ax + (bx - ax) * j / m - w / 2), Math.round(ay + (by - ay) * j / m - w / 2), w, w);
    }
  };
  if (o.wake) {                                    // the matriarch's path: a wide dashed lane
    if (live) return;
    for (const s of [-1, 1]) for (let i = 0; i < L; i += 3) if ((i + o.age * 2) % 18 < 10) {
      g.fillStyle = calm || o.age % 8 < 5 ? STORM[1] : STORM[2];
      g.fillRect(Math.round(x0 + (x1 - x0) * i / L + nx * s * o.r), Math.round(y0 + (y1 - y0) * i / L + ny * s * o.r), 2, 2);
    }
    return;
  }
  if (live && calm) { line('#1b1a14', 9); line(STORM[2], 7); line(STORM[1], 4); return; }
  if (live) { line('#1b1a14', 11); line(STORM[2], 8); line(STORM[1], 5); line(STORM[0], 3); return; }
  // the warning is always visible, it only flickers between dim and bright
  line('#0c0b0c', 3);
  line(calm || o.age % 7 < 4 || t > o.warn - 10 ? STORM[1] : '#b9b07a', t > o.warn - 10 ? 2 : 1);
}

export function buildSky() {
  const A = {
    harpy: [FIRE, ICE].map(el => [0, 1, 2, 3].map(f => harpy(el, f))),
    wisp: [FIRE, ICE].map(el => [0, 1, 2, 3].map(f => wisp(el, f))),
    wyvern: [0, 1, 2, 3].map(f => { const p = wyvern(f); return [sprite(p), sprite(p.mirror())]; }),
    body: matriarchBody(), wing: [46, 18, -14, -34].map(matriarchWing),
    cloud: [cloudSprite(1), cloudSprite(4)],
    layers: [
      { speed: 0.18, img: clouds(960, ['#121417', '#181b1e', '#1f2325', '#282c2c', '#33362f'], 3, 0) },
      { speed: 0.4, img: saints() },
      { speed: 0.75, img: clouds(960, ['#0e0f12', '#14161a', '#1b1e22', '#24282b'], 11, 0.72) },
      { speed: CFG.scroll * 1.5, img: clouds(960, ['#0b0b0e', '#101115', '#17181d'], 19, 0.86) },
    ],
  };
  const put = (g, s, flash, x, y) => g.drawImage(flash ? s.flash : s.img, Math.round(x), Math.round(y));
  // draws a wing sprite on one side, folding it by squeezing towards the shoulder
  const bossWing = (g, s, flash, x, y, side, fold) => {
    const w = Math.round(s.w * fold);
    g.save(); g.translate(x, y); g.scale(side, 1);
    g.drawImage(flash ? s.flash : s.img, 0, 0, s.w, s.h, 4, -84, w, s.h);
    g.restore();
  };
  const matriarch = (g, x, y, t, flash, fold) => {
    const f = [0, 1, 2, 3, 2, 1][Math.floor(t / 8) % 6];
    for (const s of [-1, 1]) bossWing(g, A.wing[f], flash, x, y + 6, s, fold);
    // hair torn upward by the wind
    for (let i = -6; i <= 6; i++) {
      let px = x + i * 1.8, py = y - 14;
      g.fillStyle = i & 1 ? '#3b3037' : '#574850';
      for (let k = 0; k < 16; k++) { px += i * 0.16 + Math.sin(t * 0.1 - k * 0.45 + i) * 1.1; py -= 2; g.fillRect(Math.round(px), Math.round(py), k < 9 ? 2 : 1, 2); }
    }
    put(g, A.body, flash, x - MCX, y - MCY);
  };
  return {
    backdrop(g, scroll, game, r) {
      A.layers.forEach((L, i) => {
        const h = L.img.height, y = Math.floor(scroll * L.speed / CFG.scroll) % h;
        for (let o = y - h; o < H; o += h) if (o + h > 0) g.drawImage(L.img, 0, o);
        // distant sheet lightning sits behind the saints
        if (i === 0 && game.flash > 0 && !r.calm) { g.fillStyle = `rgba(150,150,120,${0.05 * game.flash})`; g.fillRect(0, 0, W, H); }
      });
    },
    // rain leans before the wind pushes
    motes(g, game) {
      const t = game.t, lean = game.rain * 5 + 0.4;
      for (let i = 0; i < 80; i++) {
        const v = 7 + (i * 37 % 10) / 2, y = (i * 131.3 + t * v) % (H + 30) - 15;
        const x = ((i * 83.7 + y * lean / v + (game.rainX ?? 0)) % W + W) % W, len = 3 + (i & 3);
        g.fillStyle = Math.abs(game.rain) > 0.25 ? (i % 3 ? '#4a5258' : '#6d767b') : i % 3 ? '#2e3439' : '#444c51';
        for (let k = 0; k < len; k++) g.fillRect(Math.floor(x + k * lean / v * 2), Math.floor(y + k * 2), 1, 2);
      }
    },
    wall() {},
    obstacle(g, o, r) {
      if (o.cloud) { g.drawImage(A.cloud[o.x1 < W / 2 ? 0 : 1], Math.round(o.x) - 48, Math.round(o.y) - 23); return; }
      drawLightning(g, o, r.calm);
    },
    enemies: {
      harpy(g, e, r) {
        const f = e.dx !== undefined || e.folding ? 3 : [0, 1, 2, 1][Math.floor(e.t / 6) % 4];
        const sh = e.folding && e.dx === undefined ? Math.round(Math.sin(e.t * 1.9)) : 0;
        put(g, A.harpy[e.el][f], e.flash, e.x - 38 + sh, e.y - 24);
        if (e.tell) r.tell(g, e.x, e.y + 4, e.tell);
      },
      wisp(g, e, r) {
        put(g, A.wisp[e.el][Math.floor(e.t / 5) % 4], e.flash, e.x - 16, e.y - 16);
        if (e.tell) r.tell(g, e.x, e.y, e.tell);
      },
      wyvern(g, e, r) {
        const s = A.wyvern[Math.floor(e.t / 10) % 4][e.dir > 0 ? 0 : 1];
        put(g, s, e.flash && e.t % 4 < 2, e.x - (e.dir > 0 ? 66 : 54), e.y - 46);
        if (e.tell) r.tell(g, e.mx + e.dir * 6, e.my, e.tell);
      },
      matriarch(g, e, r) {
        const x = Math.round(e.x), y = Math.round(e.y), flash = false;    // far too large to flash
        if (e.away < 1) {
          matriarch(g, x, y, e.dying ? e.t * 0.4 : e.t, flash, e.dying ? 0.7 : 1);
          if (!e.dying || e.dyT % 10 < 5) {
            const el = e.tell?.el;
            for (const s of [-1, 1]) {
              const c = el === undefined || el === null ? STORM : GLOW[el];
              g.fillStyle = c[1]; g.fillRect(x + s * 8 - 2, y - 9, 4, 3);
              g.fillStyle = c[0]; g.fillRect(x + s * 8 - 1, y - 9, 2, 2);
            }
          }
          if (e.tell) r.tell(g, x, y + 32, e.tell);
        }
        if (e.passTell) r.tell(g, e.passTell.x, e.passTell.y, e.passTell);
        if (e.fly) matriarch(g, Math.round(e.fly.x), Math.round(e.fly.y) - 20, e.t * 2, false, 0.55);
      },
    },
  };
}
