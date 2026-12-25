import { CFG, FIRE, ICE } from '../config.js';
import { Px, sprite, makeCanvas, bayer, hash, lerpTable, stampSegs } from './pixel.js';
import { clouds, drawLightning } from './sky.js';
import { PANE, DIM, IRON, WAX, INK, glass, iron as ironAt, rod, rose, wax } from './choir.js';

const { w: W, h: H } = CFG.view;
const TAU = Math.PI * 2;
const GLOW = [['#ffc247', '#ff7417', '#7a2408'], ['#f2fcff', '#8fd2ff', '#2b5f8f']];
const CHAR = ['#0e0809', '#1f0d0c', '#3c150e', '#642413', '#93401c'];   // the burning half
const RIME = ['#0a0e14', '#101f2c', '#1a3850', '#2d5c7a', '#5a93b0'];   // the frozen half
const STEEL = ['#fbf7ee', '#c9c4bb', '#7d7a78'];

// Every scale is a small leaded pane. `side` < 0 is fire glass, > 0 ice.
function hide(x, y, side, lift = 0, size = 7) {
  const row = Math.floor(y / size), u = ((x + (row & 1) * size / 2) % size + size) % size;
  const v0 = ((y % size) + size) % size, col = Math.floor((x + (row & 1) * size / 2) / size);
  if (u < 1 || v0 > size - 1.2 - Math.abs(u - size / 2) * 0.5 + 0.8) return INK;
  const v = 0.3 + lift + hash(col, row, 6) * 0.42 - v0 / size * 0.22 + (u < size / 2 ? 0.1 : 0);
  const pal = side < 0 ? CHAR : RIME;
  return pal[Math.max(0, Math.min(4, Math.floor(v * 4.2)))];
}

/* ---------- Zwielicht, the dragon ---------- */

const HX = 56, HY = 62;                 // where the boss position sits in the head
function head(open) {
  const p = new Px(112, 124), cx = HX;
  const side = x => (x < cx ? -1 : 1);
  for (const s of [-1, 1]) {
    p.limb([[cx + s * 15, 40], [cx + s * 30, 28], [cx + s * 40, 14], [cx + s * 37, 1]], 6.5, 1, (x, y) => Math.floor(y / 5) % 2 ? IRON[2] : (x - cx) * s < 34 ? IRON[3] : IRON[1]);
    p.limb([[cx + s * 20, 52], [cx + s * 34, 50], [cx + s * 44, 42]], 4, 0.7, IRON[2]);
    p.limb([[cx + s * 19, 62], [cx + s * 30, 66], [cx + s * 37, 62]], 3, 0.6, IRON[1]);
  }
  if (open) {
    p.poly([[cx - 13, 84], [cx + 13, 84], [cx + 10, 112], [cx + 4, 120], [cx - 4, 120], [cx - 10, 112]], (x, y) => hide(x, y, side(x), -0.15, 5));
    p.poly([[cx - 10, 82], [cx + 10, 82], [cx + 6, 112], [cx - 6, 112]], '#1a090b');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.limb([[cx + s * (9 - i), 91 + i * 6], [cx + s * (6.4 - i), 88 + i * 6]], 1.1, 0.4, '#d6cbad');
  }
  p.area(20, 26, 92, 98, (x, y) => Math.abs(x - cx) < lerpTable([[27, 8], [36, 20], [46, 24], [58, 22], [68, 14], [80, 11], [90, 12], [97, 7]], y),
    (x, y) => hide(x, y, side(x), 0.12 - Math.abs(x - cx) / 60 + (Math.abs(x - cx) < 4 ? 0.22 : 0), 6));
  // a mask of poured wax bolted over the skull, split by a lead seam
  p.poly([[cx, 27], [cx + 9, 36], [cx + 19, 41], [cx + 20, 52], [cx + 11, 62], [cx + 8, 78], [cx + 8, 90], [cx, 96], [cx - 8, 90], [cx - 8, 78], [cx - 11, 62], [cx - 20, 52], [cx - 19, 41], [cx - 9, 36]], wax(cx, 34, 27, 70));
  p.limb([[cx, 28], [cx + 1, 46], [cx - 1, 62], [cx, 94]], 0.8, 0.8, INK);
  for (const y of [68, 80]) rod(p, [[cx - 10, y - 3], [cx, y], [cx + 10, y - 3]], 1);
  for (const s of [-1, 1]) {
    p.poly([[cx + s * 5, 53], [cx + s * 20, 43], [cx + s * 21, 49], [cx + s * 9, 58]], INK);
    p.limb([[cx + s * 5, 51], [cx + s * 21, 41]], 1.8, 1.2, ironAt(cx + s * 12));
    const G = GLOW[s < 0 ? FIRE : ICE];
    p.ell(cx + s * 13, 50.5, 3, 2.2, G[1]); p.set(cx + s * 13, 50, G[0]); p.set(cx + s * 13 - 1, 50, G[0]);
    p.limb([[cx + s * 12, 55], [cx + s * 9, 66], [cx + s * 7, 76]], 1.3, 0.5, G[2]); p.limb([[cx + s * 12, 55], [cx + s * 9.6, 64]], 0.6, 0.5, G[1]);
    p.ell(cx + s * 5, 90, 1.7, 1.3, INK);
    for (let i = 0; i < 4; i++) p.limb([[cx + s * (11.5 - i * 1.5), 90 + i * 2], [cx + s * (11 - i * 1.6), 97 + i * 2]], 1.2, 0.4, '#d6cbad');
  }
  p.rim('#6f6a68', -1, 0);
  return sprite(p.outline(INK));
}

const SX = 6, SY = 96;                  // shoulder inside the wing sprite
function dragonWing(s, f) {
  const p = new Px(214, 216), lift = [34, 10, -16][f], pane = glass(s < 0 ? FIRE : ICE, 15, 51, 0, -lift * 0.6, DIM);
  const wrist = [88, 50 - lift * 0.9], elbow = [44, 82 - lift * 0.4];
  const tips = [[206, 60 - lift * 1.3], [192, 128 - lift * 0.5], [146, 172], [92, 184], [38, 158]].map(([x, y]) => [x, Math.max(4, y)]);
  // membrane between fingers, scalloped and full of holes
  const edge = [];
  tips.forEach((t, i) => { edge.push(t); const n = tips[i + 1]; if (n) edge.push([(t[0] + n[0]) / 2 * 0.86 + wrist[0] * 0.14, (t[1] + n[1]) / 2 * 0.86 + wrist[1] * 0.14]); });
  p.poly([[SX, SY - 8], elbow, wrist, ...edge, [SX, SY + 40]], (x, y) => {
    const n = Math.sin(x * 0.19 + y * 0.11 + s) * Math.sin(y * 0.16 - x * 0.09 + s * 2) + (hash(x >> 1, y >> 1, 31) - 0.5) * 0.16, far = Math.hypot(x - wrist[0], y - wrist[1]);
    if (n > 0.9 && far > 55) return null;
    return pane(x, y);
  });
  const bone = [IRON[1], IRON[3]];
  for (const t of tips) {
    const m = [(wrist[0] + t[0]) / 2 + 4, (wrist[1] + t[1]) / 2 - 7];
    p.limb([wrist, m, t], 3.4, 0.8, bone[0]); p.limb([wrist, m, t].map(q => [q[0] - 0.6, q[1] - 1]), 1.2, 0.4, bone[1]);
  }
  p.limb([[SX, SY], elbow, wrist], 10, 5, (x, y) => hide(x, y, s, 0.1, 6));
  p.limb([wrist, [wrist[0] - 4, wrist[1] - 16]], 2.6, 0.6, bone[1]);
  if (s > 0) for (let i = 0; i < 9; i++) { const x = 30 + i * 18, y = lerpTable([[6, 96], [44, 82 - lift * 0.4], [88, 54 - lift * 0.9], [206, 62 - lift * 1.3]], x); p.limb([[x, y + 3], [x, y + 9 + hash(i) * 9]], 1.3, 0.3, '#7f97a4'); }
  return sprite(p.outline(INK));
}

function dragonBody() {
  const p = new Px(132, 150), cx = 66;
  p.area(8, 0, 124, 130, (x, y) => Math.abs(x - cx) < lerpTable([[0, 18], [26, 38], [52, 46], [84, 36], [112, 18], [130, 5]], y) + Math.sin(y * 0.9),
    (x, y) => hide(x, y, x < cx ? -1 : 1, 0.1 - Math.abs(x - cx) / 90, 9));
  for (let i = 0; i < 6; i++) p.limb([[cx - 26 + i * 2, 50 + i * 10], [cx, 56 + i * 10], [cx + 26 - i * 2, 50 + i * 10]], 1.8, 1.8, i & 1 ? IRON[2] : IRON[3]);
  for (const s of [-1, 1]) {
    p.limb([[cx + s * 34, 74], [cx + s * 50, 98], [cx + s * 42, 122]], 9, 5, (x, y) => hide(x, y, s, 0, 7));
    for (const d of [-9, -1, 7]) p.limb([[cx + s * 42, 120], [cx + s * 42 + d, 134], [cx + s * 42 + d * 0.8, 143]], 2.6, 0.7, WAX[1]);
  }
  return sprite(p.outline(INK));
}
function plate(r, s) {
  const p = new Px(r * 2 + 8, r * 2 + 8), c = r + 4;
  p.ell(c, c, r, r * 0.86, (x, y) => hide(x, y, x < c + s ? -1 : 1, 0.18 - Math.abs(x - c) / r * 0.3 - (y - c) / r * 0.15, 6));
  p.poly([[c - 3, c - r * 0.4], [c + 3, c - r * 0.4], [c, c + r * 0.75]], IRON[2]);
  return p.outline(INK).canvas();
}

/* ---------- Aschenveit, the knight ---------- */

const KX = 40, KY = 36;
function knight(f, pose = 'stand') {
  const p = new Px(80, 78), cx = KX, w = f / 4 * TAU, kneel = pose === 'kneel', d = kneel ? 9 : 0;
  const hem = [];
  for (let i = 0; i <= 10; i++) { const k = i / 5 - 1; hem.push([cx + k * (kneel ? 27 : 22) + Math.sin(w + i) * 1.6 + 3, (i % 2 ? 56 : 66 + hash(i, 5) * 6) + Math.sin(w + i * 0.9) * 1.5]); }
  p.poly([[cx - 11, 20 + d], ...hem, [cx + 11, 20 + d]], (x, y) => {
    const v = Math.sin((x - cx) * 0.5 + Math.sin(y * 0.1 + w) * 1.4) * 0.5 + (bayer(x, y) - 0.5) * 0.5;
    return v > 0.35 ? '#3b1b1e' : v > -0.1 ? '#251215' : '#150b0e'; });
  const iron = (x, y) => { const v = (cx - x) / 24 + 0.4 + (hash(x >> 1, y >> 1, 9) - 0.5) * 0.35 + (bayer(x, y) - 0.5) * 0.25; return v > 1 ? '#56545c' : v > 0.7 ? '#34333b' : v > 0.3 ? '#1f1e25' : '#111016'; };
  if (kneel) { p.limb([[cx - 5, 50], [cx - 13, 56], [cx - 12, 68]], 5, 3.6, iron); p.limb([[cx + 5, 50], [cx + 10, 64], [cx + 21, 67]], 5, 3.4, iron); }
  else for (const s of [-1, 1]) { p.limb([[cx + s * 5, 42], [cx + s * 7, 54], [cx + s * 7.5, 65]], 4.6, 3, iron); p.limb([[cx + s * 7.5, 65], [cx + s * 10, 68]], 3, 2.4, iron); p.ell(cx + s * 7, 53, 3.6, 3, iron); }
  p.poly([[cx - 12, 21 + d], [cx + 12, 21 + d], [cx + 9, 36 + d], [cx + 11, 47 + d * 0.6], [cx - 11, 47 + d * 0.6], [cx - 9, 36 + d]], iron);
  for (let i = -2; i <= 2; i++) p.limb([[cx + i * 4.4, 43 + d * 0.6], [cx + i * 5.2, 53 + d * 0.5]], 2.6, 1.6, iron);
  // the oath itself: strips of parchment nailed to the plate
  for (const [x, y, L] of [[-9, 26, 13], [9, 27, 11]]) {
    p.limb([[cx + x, y + d], [cx + x + Math.sin(w + x) * 1.6, y + L + d]], 1.8, 1.5, (px, py) => py % 3 === 0 ? '#6a5a44' : '#b8a98a');
    p.ell(cx + x, y + d, 1.5, 1.5, '#7e2420');
  }
  rose(p, cx, 31 + d, 6, PANE, 6);
  p.ell(cx - 14, 23 + d, 7.5, 6, iron); p.ell(cx + 14, 24 + d, 6.4, 5.2, iron);
  p.limb([[cx - 15, 19 + d], [cx - 22, 10 + d]], 2, 0.5, '#4a484f');             // one pauldron horn is left
  p.poly([[cx - 8, 22 + d], [cx - 9, 13 + d], [cx - 6, 5 + d], [cx, 2 + d], [cx + 6, 5 + d], [cx + 9, 13 + d], [cx + 8, 22 + d], [cx, 25 + d]], iron);
  p.area(cx - 6, 8 + d, cx + 6, 23 + d, (x, y) => Math.abs(x - cx) < 5 - Math.max(0, y - 17 - d) * 0.6, wax(cx, 14, 8 + d, 16));
  p.limb([[cx - 5, 13 + d], [cx + 5, 13 + d]], 1, 1, INK); p.limb([[cx, 8 + d], [cx, 21 + d]], 0.5, 0.5, INK);
  if (!kneel) { p.set(cx - 4, 13, GLOW[0][1]); p.set(cx - 3, 13, GLOW[0][0]); p.set(cx + 3, 13, GLOW[1][1]); p.set(cx + 4, 13, GLOW[1][0]); }
  for (let i = -8; i <= 8; i += 2) p.set(cx + i, 17 + d + Math.abs(i) * 0.3, i % 4 ? '#8b8478' : '#4e4a46');  // chain bound about the helm
  for (const [x, h] of [[-5, 5], [0, 7], [5, 4]]) p.limb([[cx + x, 5 + d], [cx + x, 5 + d - h * 0.8]], 1.1, 0.9, '#a89c80');   // candle stubs
  p.rim('#6a6871', -1, 0);
  return sprite(p.outline(INK));
}

/* ---------- the summit where the dragon falls ---------- */

function summit() {
  const p = new Px(W, 262);
  const side = (x, y) => (x + (bayer(x, y) - 0.5) * 70 < 190 ? -1 : 1);
  const skin = (lift, size) => (x, y) => hide(x, y, side(x, y), lift, size);
  // wings propped up like torn tents
  const tent = (a, b, tips, s) => {
    p.poly([a, b, ...tips], (x, y) => Math.sin(x * 0.23 + y * 0.14) * Math.sin(y * 0.2 - x * 0.1) > 0.86 ? null : glass(s < 0 ? FIRE : ICE, 11, 61, 0, 0, DIM)(x, y));
    p.limb([a, b], 4, 3, skin(0.1, 5));
    for (const t of tips) p.limb([b, t], 1.8, 0.7, IRON[2]);
  };
  tent([84, 118], [48, 34], [[4, 58], [-6, 104], [28, 132]], -1);
  tent([176, 114], [214, 30], [[282, 48], [292, 96], [246, 132]], 1);
  p.ell(128, 128, 82, 36, skin(0.1, 9), -0.06);
  for (let i = 0; i < 7; i++) { const x = 74 + i * 17; p.limb([[x, 100 + Math.abs(i - 3) * 3], [x - 7, 116], [x - 3, 136]], 2.6, 1.4, IRON[3]); }
  for (let i = 0; i < 12; i++) { const x = 58 + i * 13; p.limb([[x, 104 - Math.sin(i / 11 * Math.PI) * 14], [x + 2, 92 - Math.sin(i / 11 * Math.PI) * 15]], 2.4, 0.5, IRON[1]); }
  p.limb([[196, 122], [238, 108], [282, 116], [318, 132]], 17, 9, skin(0.12, 7));
  p.poly([[304, 118], [326, 116], [346, 126], [359, 138], [352, 146], [312, 146]], skin(0.2, 5));
  p.limb([[312, 120], [298, 104], [302, 86]], 4, 0.8, '#66727a'); p.limb([[320, 118], [314, 104], [322, 92]], 3, 0.6, '#52606a');
  p.limb([[322, 127], [332, 129]], 1.6, 0.8, INK);
  // rock: a broken summit, cracked, sinking into cloud
  const top = x => 139 + Math.abs(x - 180) * 0.06 + Math.sin(x * 0.11) * 2.5 + hash(x >> 3, 3) * 4;
  const deep = x => 214 + Math.sin(x * 0.03) * 16 - Math.abs(x - 180) * 0.12;
  for (let x = 0; x < W; x++) for (let y = Math.floor(top(x)); y < 262; y++) {
    const k = (y - top(x)) / (deep(x) - top(x));
    if (k > 0.45 && bayer(x, y) < (k - 0.45) / 0.55) continue;
    const s = side(x, y), n = hash(x >> 2, y >> 2, 8), crag = Math.abs(((x * 0.8 + y * 0.35 + Math.sin(y * 0.12) * 9) % 38) - 19);
    let v = 0.75 - k * 0.9 + (n - 0.5) * 0.35 + (bayer(x, y) - 0.5) * 0.3; if (crag < 1.6) v = -1;
    if (y - top(x) < 2) v += 0.45;
    const c = s < 0 ? ['#0c090a', '#181314', '#282022', '#3b3130', '#51443f'] : ['#0b0d11', '#161b20', '#262e35', '#3c4850', '#667681'];
    p.set(x, y, crag < 1.6 && s < 0 && k < 0.5 && hash(x >> 1, y >> 1) > 0.5 ? '#6e2a12' : c[Math.max(0, Math.min(4, Math.floor(v * 4)))]);
  }
  for (let i = 0; i < 16; i++) { const x = 206 + i * 10, y = top(x) + 2; p.limb([[x, y], [x + 1, y + 7 + hash(i, 4) * 14]], 1.7, 0.4, '#7a909c'); }
  return p.canvas();
}

// Turns a finished sprite into one flat, dithered shadow.
function shade(img, col) {
  const c = makeCanvas(img.width, img.height), g = c.getContext('2d');
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return c;
}

const mod = (a, n) => ((a % n) + n) % n;

export function buildOath() {
  const A = {
    layers: [
      { speed: 0.14, img: clouds(960, ['#100b0d', '#190f10', '#261413', '#351a16', '#46231a'], 23, 0) },
      { speed: 0.5, img: clouds(960, ['#0d0a0c', '#151113', '#1e191a', '#292322'], 31, 0.62) },
      { speed: CFG.scroll * 1.5, img: clouds(960, ['#0a080a', '#100d0f', '#181416'], 41, 0.86) },
    ],
    head: [head(false), head(true)],
    wing: [-1, 1].map(s => [0, 1, 2].map(f => dragonWing(s, f))),
    body: dragonBody(), neck: [21, 20, 19, 18, 17, 16, 16].map((r, i) => plate(r, i & 1 ? 1 : -1)),
    knight: [0, 1, 2, 3].map(f => knight(f)), kneel: [0, 1, 2, 3].map(f => knight(f, 'kneel')),
    summit: summit(),
  };
  A.shadow = [-1, 1].map((s, i) => shade(A.wing[i][1].img, '#0c0809')).concat(shade(A.body.img, '#0c0809'));
  const put = (g, s, flash, x, y) => g.drawImage(flash ? s.flash : s.img, Math.round(x), Math.round(y));

  const wingAt = (g, img, x, y, side, fold) => {
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(side, 1);
    g.drawImage(img, 0, 0, img.width, img.height, -SX, -SY, Math.round(img.width * fold), img.height);
    g.restore();
  };

  // body at (bx, by), head at (x, y); the neck is strung between them
  function dragon(g, bx, by, x, y, t, { flash = false, fold = 1, open = false, glow = null, k = 0, rider = null } = {}) {
    const f = [0, 1, 2, 1][Math.floor(t / 13) % 4];
    [-1, 1].forEach((s, i) => wingAt(g, flash ? A.wing[i][f].flash : A.wing[i][f].img, bx + s * 26, by + 6, s, fold));
    put(g, A.body, flash, bx - 66, by - 46);
    rider?.();
    const n = A.neck.length;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), img = A.neck[i];
      const nx = bx + (x - bx) * q + Math.sin(q * Math.PI + t * 0.02) * 5 * Math.sin(q * Math.PI), ny = by + 24 + (y - 30 - by - 24) * q;
      g.drawImage(img, Math.round(nx - img.width / 2), Math.round(ny - img.height / 2));
      // the breath gathers in the belly and climbs towards the mouth
      if (glow !== null && q <= k * 1.25) {
        const r = Math.round(3 + k * 4 + (Math.floor(t / 3 + i) % 2));
        const one = (el, ox) => { g.fillStyle = GLOW[el][2]; g.fillRect(Math.round(nx + ox - r), Math.round(ny - r / 2), r * 2, r); g.fillStyle = GLOW[el][1]; g.fillRect(Math.round(nx + ox - r / 2), Math.round(ny - r / 4), r, Math.max(1, r >> 1)); };
        if (glow === 2) { one(FIRE, -7); one(ICE, 7); } else one(glow, 0);
      }
    }
    put(g, A.head[open ? 1 : 0], flash, x - HX, y - HY);
  }

  // black iron with fire down one edge and frost down the other
  function sword(g, x, y, a, t, lit = true) {
    const c = Math.cos(a), s = Math.sin(a), L = 50;
    stampSegs(g, [[x - c * 9, y - s * 9, x, y, 1.6, 1.6], [x - s * 8, y + c * 8, x + s * 8, y - c * 8, 1.8, 1.8], [x + c * 3, y + s * 3, x + c * L, y + s * L, 4, 2]], [INK, '#2a2930', '#4c4a52', '#77757c'], false);
    if (!lit) return;
    for (let i = 6; i < L; i += 2) for (const [el, e] of [[FIRE, -1], [ICE, 1]]) {
      const r = 4 - i / L * 1.6 + hash(i, t >> 2, el) * 1.8;
      g.fillStyle = GLOW[el][hash(i, t >> 2, 7 + el) > 0.4 ? 1 : 0];
      g.fillRect(Math.round(x + c * i - s * r * e), Math.round(y + s * i + c * r * e), 2, 2);
    }
  }
  function onFoot(g, e) {
    const x = Math.round(e.x), y = Math.round(e.y), t = e.t, f = Math.floor(t / 7) % 4;
    if (e.dying && e.dyT > 50) {
      // kneels, held up only by his sword; the flames on it go out
      sword(g, x + 17, y - 14, Math.PI / 2, t, e.dyT < 170 && t % 14 < 9);
      const s = A.kneel[f], gone = Math.max(0, (e.dyT - 230) / 100), h = Math.round(s.h * (1 - gone));
      if (h > 0) g.drawImage(s.img, 0, s.h - h, s.w, h, x - KX, y - KY + s.h - h, s.w, h);
      return;
    }
    let a = 1.05 + Math.sin(t * 0.05) * 0.06, hx = x + 14;
    if (e.spin) a = t * 0.34;
    else if (e.swing > 0) { const k = 1 - e.swing / 16; a = Math.PI / 2 - e.swingSide * (1.9 - 3.8 * Math.min(1, k * 1.5)); hx = x + e.swingSide * 8; }
    else if (e.tell) a = 1.05 - 2.4 * e.tell.k;                          // raises the blade before a cut
    const behind = Math.sin(a) < 0;
    if (behind) sword(g, hx, y + 2, a, t);
    put(g, A.knight[f], false, x - KX, y - KY);
    if (!behind) sword(g, hx, y + 2, a, t);
    if (e.swing > 9) {                                                    // the cut hangs in the air
      g.fillStyle = STEEL[1];
      for (let q = 0; q < 26; q++) { const b = Math.PI / 2 + (q / 25 - 0.5) * 2.6; g.fillRect(Math.round(x + Math.cos(b) * 52), Math.round(y + Math.sin(b) * 44), 2, 2); }
    }
  }

  const line = (g, x0, y0, x1, y1, w, col, on = 1, off = 0, shift = 0) => {
    const L = Math.hypot(x1 - x0, y1 - y0), step = Math.max(1, w / 2);
    g.fillStyle = col;
    for (let d = 0; d <= L; d += step) if (!off || (d + shift) % (on + off) < on)
      g.fillRect(Math.round(x0 + (x1 - x0) * d / L - w / 2), Math.round(y0 + (y1 - y0) * d / L - w / 2), w, w);
  };

  return {
    backdrop(g, scroll, game) {
      A.layers.forEach((L, i) => {
        const h = L.img.height, y = mod(Math.floor(scroll * L.speed / CFG.scroll), h);
        for (let o = y - h; o < H; o += h) if (o + h > 0) g.drawImage(L.img, 0, o);
        // the first sight of him: a shape too large, under the clouds
        const q = game.stage.shadowT == null ? -1 : game.t - game.stage.shadowT;
        if (i === 1 && q >= 0 && q < 300) {
          const sy = Math.round(H + 130 - q * 2.6), sx = 180 + Math.round(Math.sin(q * 0.012) * 30);
          [-1, 1].forEach((s, j) => wingAt(g, A.shadow[j], sx + s * 26, sy, s, 0.95));
          g.drawImage(A.shadow[2], sx - 66, sy - 52);
        }
      });
      const b = game.stage.bossRef;
      if (!b?.onFoot) return;
      const y = Math.round(b.peak ?? 0);
      g.drawImage(A.summit, 0, y);
      if (!b.alive) sword(g, Math.round(b.x) + 17, 98, Math.PI / 2, game.t, false);     // all that stays standing
    },
    motes(g, game) {
      const t = game.t, cold = game.boss?.phase > 0 || game.stage.bossRef?.onFoot;
      for (let i = 0; i < CFG.fx.ashMotes; i++) {
        const v = 0.5 + (i * 37 % 10) / 9, x = mod(i * 83.7 + Math.sin(t * 0.012 + i) * 16, W), frost = cold && x > W / 2;
        const y = mod(i * 131.3 + (frost ? 1 : -1) * t * v, H);
        g.fillStyle = frost ? (i % 2 ? '#3d4b55' : '#56666f') : i % 3 === 0 ? ((t + i * 9) % 50 < 30 ? '#6b2c1c' : '#421d18') : '#38312f';
        g.fillRect(Math.floor(x), Math.floor(y), v > 1.2 ? 2 : 1, 1);
      }
    },
    wall() {},
    obstacle(g, o, r) {
      if (o.spear) {
        if (!o.shown) return;
        const [x0, y0, x1, y1] = o.segs[0], c = Math.cos(o.a), s = Math.sin(o.a);
        if (!o.live(o.age)) {
          const last = o.age - o.delay > CFG.spear.warn - 10;
          line(g, o.x, o.y, o.x + c * 620, o.y + s * 620, 3, INK);
          line(g, o.x, o.y, o.x + c * 620, o.y + s * 620, last ? 2 : 1, last ? STEEL[0] : STEEL[1], 9, last ? 0 : 5, 1e4 - o.age * 2);
          return;
        }
        stampSegs(g, [[x0, y0, x1 - c * 12, y1 - s * 12, 2, 2], [x1 - c * 13, y1 - s * 13, x1, y1, 5, 0.6]], [INK, '#8d8980', STEEL[1], STEEL[0]], false);
        return;
      }
      if (o.slash == null) return drawLightning(g, o, r.calm);
      const [x0, y0, x1, y1] = o.segs[0], t = o.age - o.delay;
      if (t < o.warn) {
        const last = t > o.warn - 10;
        line(g, x0, y0, x1, y1, 3, INK);
        line(g, x0, y0, x1, y1, last ? 2 : 1, last ? STEEL[0] : STEEL[1], 12, last ? 0 : 4, t * 2);
      } else { line(g, x0, y0, x1, y1, 15, INK); line(g, x0, y0, x1, y1, 11, STEEL[2]); line(g, x0, y0, x1, y1, 7, STEEL[1]); line(g, x0, y0, x1, y1, 3, STEEL[0]); }
    },
    enemies: {
      oath(g, e, r) {
        const t = e.t, flash = false;          // far too large to flash
        if (e.onFoot) { onFoot(g, e); if (e.tell && !e.dying) r.tell(g, e.x, e.y - 48, e.tell); return; }
        const rider = () => {
          const x = Math.round(e.kx), y = Math.round(e.ky), s = A.knight[Math.floor(t / 7) % 4];
          g.drawImage(flash ? s.flash : s.img, 0, 0, s.w, 54, x - KX, y - KY, s.w, 54);
          if (e.throwT <= 6) stampSegs(g, [[x + 17, y + 24, x + 17, y - 32, 1.4, 1.4], [x + 17, y - 32, x + 17, y - 44, 3.4, 0.6]], [INK, '#6f6b66', '#a7a197', STEEL[1]], false);
        };
        if (e.away < 1) {
          dragon(g, e.bx, e.by, e.x, e.y, e.falling ? t * 2 : t, {
            flash, rider, fold: e.falling ? 0.62 : 1, open: e.breathing !== null || e.falling || (e.t > 100 && e.t < 190),
            glow: e.tell ? e.tell.el : e.breathing, k: e.tell ? e.tell.k : 1,
          });
          if (e.tell) r.tell(g, e.x, e.y + 36, e.tell);
        }
        if (e.passTell) r.tell(g, e.passTell.x, e.passTell.y, e.passTell);
        if (e.fly) {                                 // quarter turns keep every pixel square
          g.save(); g.translate(Math.round(e.fly.x), Math.round(e.fly.y)); g.rotate(-e.fly.side * Math.PI / 2);
          dragon(g, 0, -96, 0, 0, t * 2, { fold: 0.42, open: true, glow: e.lane.el, k: 1 });
          g.restore();
        }
      },
    },
    sword, summit: A.summit,
  };
}
