import { CFG, FIRE, ICE } from '../config.js';
import { Px, sprite, makeCanvas, bayer, hash, lerpTable } from './pixel.js';

const { w: W, h: H } = CFG.view;
const TAU = Math.PI * 2;
const GLOW = [['#ffc247', '#ff7417', '#7a2408'], ['#f2fcff', '#8fd2ff', '#2b5f8f']];
const INK = '#08060a';

// Which tone of `pal` (dark to light) a piece of masonry gets. Rows are offset
// like real courses; mortar is always pal[0].
function brick(x, y, bw, bh, seed, light = 0) {
  const row = Math.floor(y / bh), shift = (row & 1) * bw / 2 + hash(row, 1, seed) * bw * 0.3;
  const col = Math.floor((x + shift) / bw), u = ((x + shift) % bw + bw) % bw, v = ((y % bh) + bh) % bh;
  if (u < 1 || v < 1) return 0;
  const tone = hash(col, row, seed) * 0.9 + (hash(x >> 1, y >> 1, seed) - 0.5) * 0.5 + (v < 2 ? 0.35 : 0) + (v > bh - 2 ? -0.3 : 0) + light;
  return tone > 0.85 ? 3 : tone > 0.4 ? 2 : 1;
}

/* ---------- hollow armour ---------- */

function armour(el, swing) {
  const p = new Px(64, 66), cx = 30;
  const steel = (x, y) => { const v = (cx - x) / 26 + hash(x >> 1, y >> 2, 5) * 0.5 - (y - 30) / 90 + (bayer(x, y) - 0.5) * 0.3; return v > 0.5 ? '#a39c8b' : v > 0.12 ? '#6c6a65' : v > -0.25 ? '#46464a' : '#2b2a31'; };
  const rust = (x, y) => hash(x >> 1, y >> 1, 9) > 0.8 ? '#6a3a28' : steel(x, y);
  // rags where legs should be
  for (let i = -3; i <= 3; i++) p.limb([[cx + i * 3, 40], [cx + i * 4, 52], [cx + i * 3.4 + 2, 58 + hash(i, 4) * 6]], 2.6, 0.6, i & 1 ? '#3b1c1c' : '#542726');
  // greatsword, glowing with the coming element
  const [hx, hy, tx, ty] = swing ? [46, 40, 20, 62] : [49, 34, 55, 4];
  p.limb([[hx, hy], [tx, ty]], 3, 1.2, GLOW[el][2]);
  p.limb([[hx, hy], [tx, ty]], 1.8, 0.7, GLOW[el][1]);
  p.limb([[hx, hy], [(hx + tx) / 2, (hy + ty) / 2]], 0.7, 0.6, GLOW[el][0]);
  p.limb(swing ? [[41, 36], [51, 43]] : [[43, 33], [55, 35]], 1.2, 1.2, '#a39c8b');
  p.poly([[cx - 12, 22], [cx + 12, 22], [cx + 10, 34], [cx + 7, 43], [cx - 7, 43], [cx - 10, 34]], rust);          // cuirass
  p.limb([[cx, 23], [cx, 42]], 0.7, 0.7, '#b9b09a');
  p.poly([[cx - 4, 30], [cx + 3, 29], [cx + 1, 37], [cx - 2, 38]], INK);                                           // a hole, and nothing in it
  p.limb([[cx - 11, 25], [cx - 17, 34], [cx - 12, 42]], 4, 3, steel);
  p.limb([[cx + 11, 25], [cx + 16, 32], [hx, hy]], 4, 3, steel);
  p.ell(cx - 13, 23, 7.5, 6, rust); p.ell(cx + 13, 23, 7.5, 6, rust);
  for (const s of [-1, 1]) p.poly([[cx + s * 14, 18], [cx + s * 22, 10], [cx + s * 19, 21]], '#6c6a65');            // spiked shoulders
  p.poly([[cx - 7, 8], [cx, 3], [cx + 7, 8], [cx + 7, 18], [cx + 3, 22], [cx - 3, 22], [cx - 7, 18]], steel);        // great helm
  p.poly([[cx - 6, 12], [cx + 6, 12], [cx + 6, 14.5], [cx - 6, 14.5]], INK);
  p.limb([[cx, 4], [cx, 21]], 0.7, 0.7, '#b9b09a');
  p.set(cx - 4, 13, GLOW[el][1]); p.set(cx - 3, 13, GLOW[el][0]); p.set(cx + 3, 13, GLOW[el][0]); p.set(cx + 4, 13, GLOW[el][1]);
  p.limb([[cx - 1, 3], [cx - 5, -1]], 1, 0.5, '#542726');
  p.rim('#c9c0a8', -1, 0);
  return sprite(p.outline(INK));
}

/* ---------- gargoyle ---------- */

function gargoyle(el, f) {               // f: 0 perched, 1 and 2 flying
  const p = new Px(48, 40), cx = 24, fly = f > 0;
  const stone = (x, y) => { const v = (24 - x) / 40 + hash(x >> 1, y >> 1, 3) * 0.7 - (y - 18) / 60; return v > 0.62 ? '#9a978a' : v > 0.2 ? '#6b6b66' : v > -0.1 ? '#494b4b' : '#303235'; };
  const up = f === 1 ? -9 : 7;
  for (const s of [-1, 1]) {
    if (fly) p.poly([[cx + s * 4, 14], [cx + s * 13, 13 + up], [cx + s * 23, 16 + up], [cx + s * 19, 21 + up * 0.5], [cx + s * 17, 19 + up * 0.4], [cx + s * 12, 25], [cx + s * 9, 21], [cx + s * 4, 25]], stone);
    else p.poly([[cx + s * 4, 12], [cx + s * 9, 3], [cx + s * 14, 8], [cx + s * 13, 24], [cx + s * 9, 30], [cx + s * 6, 22]], stone);
    p.limb([[cx + s * 5, 26], [cx + s * 9, 31], [cx + s * 6, 36]], 3, 1.6, stone);
    p.limb([[cx + s * 4, 10], [cx + s * 8, 5], [cx + s * 7, 1]], 1.6, 0.6, '#9a978a');
  }
  p.ell(cx, 22, 7.5, 9, stone);
  p.ell(cx, 13, 6.4, 5.8, stone);
  p.poly([[cx - 4, 16], [cx + 4, 16], [cx, 21]], '#303235');
  p.set(cx - 2, 18, '#d8cba8'); p.set(cx + 1, 18, '#d8cba8');
  if (fly) for (const s of [-1, 1]) { p.ell(cx + s * 3, 12.5, 1.6, 1.3, GLOW[el][1]); p.set(cx + s * 3 - 0.5, 12, GLOW[el][0]); }
  p.limb([[cx - 2, 18], [cx + 1, 22], [cx - 2, 26], [cx + 1, 30]], fly ? 1.1 : 0.6, 0.5, GLOW[el][fly ? 1 : 2]);     // the crack it opens along
  p.rim('#b7b3a2', -1, 0);
  return sprite(p.outline(INK));
}

function turret(el) {
  const p = new Px(28, 26), cx = 14;
  p.poly([[4, 0], [24, 0], [22, 7], [6, 7]], '#4a443c');
  p.ell(cx, 12, 9.5, 9.5, (x, y) => (14 - x) / 18 + hash(x >> 1, y >> 1) * 0.4 - (y - 12) / 30 > 0.2 ? '#8f8672' : '#5a5348');
  // a bronze face with something burning in its mouth
  p.limb([[7, 9], [12, 10.5]], 1.2, 0.8, INK); p.limb([[21, 9], [16, 10.5]], 1.2, 0.8, INK);
  if (el === FIRE) p.ell(cx, 16, 4.6, 5, INK); else p.poly([[14, 10], [19, 16], [14, 22], [9, 16]], INK);
  if (el === FIRE) { p.ell(cx, 16.5, 3.2, 3.6, GLOW[0][1]); p.ell(cx, 17, 1.6, 2, GLOW[0][0]); }
  else p.poly([[14, 12], [17.4, 16], [14, 20.4], [10.6, 16]], x => x < 14 ? GLOW[1][0] : GLOW[1][1]);
  p.rim('#b9ac8c', -1, 0);
  return sprite(p.outline(INK));
}

/* ---------- walls ---------- */

const STONE = ['#1b191b', '#5b574f', '#7a7466', '#999179'];
const cache = new Map();
function slab(w, h, kind) {
  const key = `${w}x${h}${kind}`;
  if (cache.has(key)) return cache.get(key);
  const p = new Px(w, h);
  if (kind === 'pillar') {
    // fluted drum lying on its side, iron ram at both ends
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y / h, flute = Math.sin(y * 0.9), end = Math.min(x, w - 1 - x);
      let v = 0.75 - k * 1.1 + flute * 0.28 + (hash(x >> 2, y, 6) - 0.5) * 0.35;
      if (end < 20) { v = 0.55 - k + (hash(x, y, 2) - 0.5) * 0.3; p.set(x, y, end % 7 === 0 ? '#0e0c0e' : v > 0.35 ? '#7c7a78' : v > 0 ? '#4d4b4f' : '#302e34'); continue; }
      if ((x + 11) % 46 < 2) v -= 0.8;
      p.set(x, y, v > 0.7 ? STONE[3] : v > 0.25 ? STONE[2] : v > -0.15 ? STONE[1] : '#37342f');
    }
    for (const x of [10, w - 11]) for (let y = 6; y < h - 3; y += 9) { p.set(x, y, '#c4bba2'); p.set(x + 1, y + 1, '#0e0c0e'); }
  } else {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let c = STONE[brick(x, y, 22, 11, 41, 0.12 - y / h * 0.3)];
      const drip = 3 + hash(x >> 1, 0, 8) * 9;               // moss hangs from the top course
      if (y < drip && hash(x, y, 3) > 0.35) c = y < drip * 0.5 ? '#5a6241' : '#3d4530';
      p.set(x, y, c);
    }
  }
  for (let x = 0; x < w; x++) { p.set(x, 0, '#c9bf9f'); p.set(x, h - 1, INK); p.set(x, h - 2, '#2b2826'); }
  for (let y = 0; y < h; y++) { p.set(0, y, '#b3a98b'); p.set(w - 1, y, '#2b2826'); }
  const s = p.canvas();
  cache.set(key, s);
  return s;
}

function drawWall(g, o) {
  const shake = o.warning ? Math.round(Math.sin(o.age * 1.9)) : 0;
  const x = Math.round(o.rect[0]) + shake, y = Math.round(o.rect[1]);
  g.fillStyle = INK; g.fillRect(x - 2, y - 2, o.w + 4, o.h + 5);
  g.drawImage(slab(o.w, o.h, o.kind), x, y);
  const m = o.warning;
  if (!m) return;
  // about to move: chevrons on the stone, and a dashed outline where it will stop
  const dx = m.dx ?? 0, dy = m.dy ?? 0, on = o.age % 12 < 7;
  const x0 = Math.max(4, x), x1 = Math.min(W - 4, x + o.w);
  g.fillStyle = on ? '#f1e2b8' : '#8c7a52';
  if (Math.abs(dx) >= Math.abs(dy)) {
    const s = Math.sign(dx), my = y + (o.h >> 1);
    const lead = o.kind === 'pillar' ? null : (x0 + x1) / 2;
    if (lead !== null && x1 - x0 > 20)
      for (let c = -1; c <= 1; c++) for (let k = -4; k <= 4; k++) g.fillRect(Math.round(lead + c * 9 - s * Math.abs(k)), my + k, 2, 1);
  } else {
    const s = Math.sign(dy), mx = Math.round((x0 + x1) / 2);
    for (let c = -1; c <= 1; c++) for (let k = -4; k <= 4; k++) g.fillRect(mx + k, Math.round(y + o.h / 2 + c * 7 - s * Math.abs(k)), 1, 2);
  }
  const X = Math.round(o.rect[0] + dx), Y = Math.round(o.rect[1] + dy), ph = o.age >> 2;
  for (let i = 0; i < o.w; i += 2) if ((i + ph) % 8 < 4) { g.fillRect(X + i, Y, 2, 1); g.fillRect(X + i, Y + o.h - 1, 2, 1); }
  for (let i = 0; i < o.h; i += 2) if ((i + ph) % 8 < 4) { g.fillRect(X, Y + i, 1, 2); g.fillRect(X + o.w - 1, Y + i, 1, 2); }
}

/* ---------- Grauwacht ---------- */

function body() {
  const w = 280, h = 230, p = new Px(w, h), cx = w / 2;
  const S = ['#141416', '#2c2e30', '#3d3f3e', '#535349'];
  const tone = (x, y, seed, l = 0) => S[brick(x, y, 24, 12, seed, l - Math.abs(x - cx) / 420 - y / 700)];
  // torso, crumbling away below the ribs
  p.area(0, 40, w, h, (x, y) => Math.abs(x - cx) < lerpTable([[40, 84], [90, 80], [130, 62], [170, 44], [205, 20], [225, 4]], y) + (hash(x >> 3, y >> 3, 2) - 0.5) * 16, (x, y) => tone(x, y, 17));
  // shoulders are two broken watchtowers
  for (const s of [-1, 1]) {
    const tx = cx + s * 94;
    p.area(tx - 40, 6, tx + 40, 124, (x, y) => {
      const u = Math.abs(x - tx), broken = s > 0 && y < 30 + Math.sin(x * 0.4) * 6 + (x - tx) * 0.5;
      if (y < 26) return !broken && u < 37 && (y > 16 || Math.floor((x - tx + 40) / 10) % 2 === 0);
      return !broken && u < 31 + (y > 108 ? -(y - 108) * 0.9 : 0);
    }, (x, y) => y > 24 && y < 28 ? S[3] : tone(x, y, 23 + s, (tx - x) / 90));
    for (const wy of [50, 82]) p.poly([[tx - 3, wy], [tx, wy - 6], [tx + 3, wy], [tx + 3, wy + 13], [tx - 3, wy + 13]], INK);
  }
  // breastplate arch with a rusted portcullis, water behind it
  p.area(cx - 32, 92, cx + 32, 178, (x, y) => Math.abs(x - cx) < 28 && (y > 118 || (x - cx) ** 2 + (y - 118) ** 2 < 784) && y < 170 - Math.abs(x - cx) * 0.5, (x, y) => {
    if ((x - cx + 100) % 10 < 2 || y % 14 < 2) return hash(x >> 1, y >> 1) > 0.6 ? '#6a3a28' : '#4a3a30';
    return bayer(x, y) < (y - 110) / 90 ? '#16262b' : '#0b1013';
  });
  for (let i = 0; i < 26; i++) {                               // weed and moss
    const x = cx - 120 + hash(i, 5) * 240, y = 30 + hash(i, 6) * 100;
    if (p.get(Math.floor(x), Math.floor(y))) p.limb([[x, y], [x + 1, y + 8 + hash(i, 7) * 16]], 1.6, 0.6, i % 3 ? '#38402c' : '#4c5638');
  }
  p.rim('#6f6e60', -1, 0); p.rim('#6f6e60', 0, -1);
  return sprite(p.outline(INK));
}

const HX = 40, HY = 42;
function head() {
  const p = new Px(80, 84), cx = HX;
  const st = (x, y) => { const v = (cx - x) / 60 + hash(x >> 2, y >> 2, 12) * 0.5 + (hash(x, y) - 0.5) * 0.25 - (y - 40) / 130; return v > 0.5 ? '#bdb69f' : v > 0.18 ? '#8d8877' : v > -0.12 ? '#625f57' : '#403e3e'; };
  // a keep for a helm: crenellated crown, slit visor, iron jaw
  p.area(6, 0, 74, 80, (x, y) => {
    const u = Math.abs(x - cx), chipped = x > 54 && y < 14 + (x - 54) * 0.6;
    if (chipped) return false;
    if (y < 10) return u < 27 && Math.floor((x + 3) / 9) % 2 === 0;
    return u < lerpTable([[10, 27], [18, 27], [20, 24], [48, 25], [62, 20], [78, 11]], y);
  }, st);
  p.limb([[14, 19], [66, 19]], 1.4, 1.4, '#d4ccb2');
  p.poly([[cx - 22, 30], [cx - 4, 34], [cx + 4, 34], [cx + 22, 30], [cx + 20, 45], [cx + 5, 50], [cx - 5, 50], [cx - 20, 45]], INK);
  p.poly([[cx - 3, 26], [cx + 3, 26], [cx + 2, 64], [cx - 2, 64]], '#a49d88');
  for (let i = -3; i <= 3; i++) p.limb([[cx + i * 4.4, 57], [cx + i * 3.6, 74 - Math.abs(i) * 1.5]], 0.9, 0.9, INK);
  p.limb([[cx + 10, 11], [cx + 13, 20], [cx + 9, 28]], 0.9, 0.6, INK);
  p.limb([[12, 50], [15, 62]], 2, 0.8, '#4c5638'); p.limb([[17, 22], [18, 32]], 1.6, 0.6, '#4c5638');
  p.rim('#d9d1b6', -1, 0);
  return sprite(p.outline(INK), '#cbb9dc');
}

function fist() {
  const p = new Px(56, 54);
  const st = (x, y) => { const v = (28 - x) / 50 + hash(x >> 2, y >> 2, 31) * 0.55 - (y - 26) / 70; return v > 0.55 ? '#aaa38d' : v > 0.18 ? '#7a7568' : v > -0.1 ? '#55534d' : '#383737'; };
  p.poly([[14, 0], [42, 0], [46, 16], [10, 16]], st);
  p.poly([[8, 14], [48, 14], [51, 34], [44, 44], [12, 44], [5, 34]], st);
  for (let i = 0; i < 4; i++) p.ell(12 + i * 10.6, 41, 5.6, 7.5, st);
  for (let i = 1; i < 4; i++) p.limb([[6.6 + i * 10.6, 28], [6.6 + i * 10.6, 47]], 0.9, 0.9, INK);
  p.limb([[9, 17], [47, 17]], 1.4, 1.4, '#4a3a30');
  p.rim('#c4bca3', -1, 0);
  return sprite(p.outline(INK), '#cbb9dc');
}

/* ---------- scenery: climbing inside a drowned keep ---------- */

function far() {
  // the inner wall, with tall broken windows onto a sick sky
  const th = 960, c = makeCanvas(W, th), g = c.getContext('2d');
  const wall = ['#0e1012', '#15181a', '#1a1e1f', '#212524'], light = ['#23282a', '#2e3433', '#3a3f3a', '#474a40'];
  const windows = [[96, 130, 34, 200], [264, 130, 34, 200], [180, 560, 62, 290]];
  for (let y = 0; y < th; y++) for (let x = 0; x < W; x++) {
    let col = null;
    for (const [wx, wy, hw, wh] of windows) {
      const u = Math.abs(x - wx), top = wy + (u / hw) ** 2 * hw * 1.2;
      if (u < hw + 5 && y > top - 6 && y < wy + wh + 5) {
        col = wall[u > hw || y < top || y > wy + wh ? 3 : 0];
        if (u < hw && y > top && y < wy + wh) {
          const bar = u < 2 || (hw > 40 && Math.abs(u - hw / 2) < 1.5) || (y - wy) % 58 < 2;
          const broken = hash(Math.floor((x - wx + 200) / (hw / 2)), Math.floor((y - wy) / 58), 4) > 0.55;
          const v = 1.6 + Math.sin(y * 0.03 + x * 0.02) * 0.8 - u / hw + (wy + wh - y) / wh * 1.2 + bayer(x, y);
          col = bar && !broken ? wall[0] : light[Math.max(0, Math.min(3, Math.floor(v)))];
        }
      }
    }
    if (!col) {
      const stain = Math.max(0, Math.sin(x * 0.11 + Math.sin(x * 0.03) * 3)) * 0.35 * (0.5 + 0.5 * Math.sin(y / th * TAU * 2 + x * 0.05));
      col = wall[brick(x, y, 30, 15, 7, -stain)];
    }
    g.fillStyle = col; g.fillRect(x, y, 1, 1);
  }
  return c;
}

function columns() {
  // free-standing piers, chains, and banners the colour of old blood
  const th = 960, c = makeCanvas(W, th), g = c.getContext('2d');
  const pal = ['#090a0c', '#101214', '#161919', '#20231f', '#2c2d26'];
  const put = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, ((y % th) + th) % th, w, h); };
  for (const [cx, hw] of [[52, 24], [308, 24]])
    for (let y = 0; y < th; y++) {
      const m = y % 320, cap = m < 26 ? 8 - Math.abs(m - 13) * 0.5 : 0, h2 = Math.round(hw + cap);
      for (let x = -h2; x < h2; x++) {
        const k = (x + h2) / (h2 * 2);
        const v = cap ? 0.6 - k * 0.8 : 0.5 - k * 0.75 + Math.sin(k * 22) * 0.24 + (hash(x, y >> 3, 3) - 0.5) * 0.25;
        put(cx + x, y, 1, 1, x === -h2 ? pal[4] : (m === 0 || m === 26) ? pal[0] : v > 0.45 ? pal[3] : v > 0.12 ? pal[2] : v > -0.15 ? pal[1] : pal[0]);
      }
    }
  for (const [bx, by, bh, bw] of [[104, 80, 170, 34], [226, 420, 200, 38], [112, 700, 130, 30]]) {
    put(bx - 3, by - 3, bw + 6, 3, pal[4]);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const tear = bh - 26 - hash(x >> 2, by, 2) * 46 + Math.abs(x - bw / 2) * 0.8;
      if (y > tear || (hash(x >> 2, y >> 3, by) > 0.95 && y > 40)) continue;
      const fold = Math.sin(x * 0.5 + Math.sin(y * 0.04) * 1.5), d = Math.hypot(x - bw / 2, (y - 56) * 0.8);
      const sign = (d < 11 && d > 8) || (Math.abs(x - bw / 2) < 1.2 && y > 40 && y < 82);
      put(bx + x, by + y, 1, 1, sign ? '#4a4132' : fold > 0.4 ? '#371919' : fold > -0.4 ? '#281214' : '#1a0c0f');
    }
  }
  for (const [x, y0, len] of [[160, 40, 230], [206, 700, 220], [150, 480, 120]])
    for (let y = 0; y < len; y += 6) { put(x, y0 + y, 1, 5, pal[4]); put(x + 2, y0 + y, 1, 5, pal[3]); put(x + 1, y0 + y, 1, 1, pal[4]); }
  return c;
}

function sides() {
  const th = 480, c = makeCanvas(W, th), g = c.getContext('2d'), pal = ['#080809', '#131213', '#1c1b1a', '#28251f'];
  for (let y = 0; y < th; y++) for (const s of [0, 1]) {
    const w = 13 + Math.round(Math.sin(y / th * TAU * 3 + s * 2) * 2 + (hash(y >> 4, s, 1) - 0.5) * 5);
    for (let x = 0; x < w; x++) {
      const X = s ? W - 1 - x : x;
      g.fillStyle = x === w - 1 ? '#3d382d' : pal[brick(X, y, 18, 12, 9 + s)];
      g.fillRect(X, y, 1, 1);
    }
  }
  return c;
}

export function buildBastion() {
  const A = {
    armour: [FIRE, ICE].map(el => [armour(el, false), armour(el, true)]),
    gargoyle: [FIRE, ICE].map(el => [0, 1, 2].map(f => gargoyle(el, f))),
    turret: [turret(FIRE), turret(ICE)],
    body: body(), head: head(), fist: fist(),
    layers: [{ speed: 0.3, img: far() }, { speed: 0.68, img: columns() }, { speed: CFG.scroll, img: sides() }],
  };
  const put = (g, s, flash, x, y) => g.drawImage(flash ? s.flash : s.img, Math.round(x), Math.round(y));
  return {
    backdrop(g, scroll) {
      for (const L of A.layers) {
        const h = L.img.height, y = Math.floor(scroll * L.speed / CFG.scroll) % h;
        for (let o = y - h; o < H; o += h) g.drawImage(L.img, 0, o);
      }
    },
    // water never stops falling here
    motes(g, game) {
      const t = game.t;
      for (let i = 0; i < CFG.fx.ashMotes; i++) {
        const v = 3 + (i * 37 % 10) / 4, x = (i * 83.7) % W, y = (i * 131.3 + t * v) % (H + 20) - 10;
        g.fillStyle = i % 3 ? '#262d30' : '#364044';
        g.fillRect(Math.floor(x), Math.floor(y), 1, 3 + (i & 3));
      }
    },
    wall: drawWall,
    enemies: {
      armour(g, e, r) {
        put(g, A.armour[e.el][e.swing ? 1 : 0], e.flash, e.x - 30, e.y - 31);
        if (e.tell) r.tell(g, e.x + 23, e.y - 20, e.tell);
      },
      gargoyle(g, e, r) {
        const f = e.awake ? 1 + (e.t >> 3) % 2 : 0, sh = e.tell ? Math.round(Math.sin(e.t * 1.9)) : 0;
        put(g, A.gargoyle[e.el][f], e.flash, e.x - 24 + sh, e.y - 20);
        if (e.tell) r.tell(g, e.x, e.y, e.tell);
      },
      turret(g, e, r) {
        put(g, A.turret[e.el], e.flash, e.x - 14, e.y - 9);
        if (e.tell) r.tell(g, e.x, e.y + 5, e.tell);
      },
      sentinel(g, e, r) {
        const x = Math.round(e.x), y = Math.round(e.y), flash = false;    // far too large to flash
        const bx = Math.round(W / 2 + (e.x - W / 2) * 0.45);
        g.drawImage(A.body.img, bx - 140, y - 66);
        // chains haul the loose blocks about
        if (!e.dying) e.hands.forEach(([hx, hy], i) => {
          const b = e.blocks[i], tx = (b.rect[0] + b.rect[2]) / 2, ty = b.rect[1];
          if (tx < 0 || tx > W) return;
          const n = Math.ceil(Math.hypot(tx - hx, ty - hy) / 6);
          for (let k = 0; k < n; k++) {
            const q = k / n, sag = Math.sin(q * Math.PI) * 8;
            g.fillStyle = k & 1 ? '#5c5547' : '#8a7f68';
            g.fillRect(Math.round(hx + (tx - hx) * q) - 1, Math.round(hy + 14 + (ty - hy - 14) * q + sag), 2, 4);
          }
        });
        e.hands.forEach(([hx, hy], i) => {
          put(g, A.fist, flash, hx - 28, hy - 26);
          if (e.handTell?.i === i) r.tell(g, hx, hy + 4, e.handTell);
        });
        put(g, A.head, flash, x - HX, y - HY);
        // eyes burn behind the visor in the colour that comes next
        const el = e.tell?.el ?? e.handTell?.el ?? 2, on = !e.dying || e.dyT % 10 < 5;
        if (on) for (const s of [-1, 1]) {
          const c = GLOW[el === 2 ? (s < 0 ? FIRE : ICE) : el];
          g.fillStyle = c[2]; g.fillRect(x + s * 12 - 5, y - 5, 10, 6);
          g.fillStyle = c[1]; g.fillRect(x + s * 12 - 3, y - 4, 6, 4);
          g.fillStyle = c[0]; g.fillRect(x + s * 12 - 1, y - 3, 2, 2);
        }
        if (e.tell) r.tell(g, x, y + 4, e.tell);
      },
    },
  };
}
