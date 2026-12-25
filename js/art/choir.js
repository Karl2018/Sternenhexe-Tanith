import { FIRE, ICE } from '../config.js';
import { Px, sprite, hash, lerpTable } from './pixel.js';

// The Glass Choir: dead saints rebuilt out of black iron, candle wax and
// broken church windows. Whatever burns behind the glass is what they throw,
// so the colour of an enemy is always its element.
const TAU = Math.PI * 2;
export const INK = '#08060a';
const GLOW = [['#ffc247', '#ff7417', '#7a2408'], ['#f2fcff', '#8fd2ff', '#2b5f8f']];
export const PANE = [['#4a130c', '#80220f', '#b04016', '#d9692a'], ['#12304c', '#1f527c', '#3f86b0', '#7dbcd8'], ['#26222c', '#3a3442', '#524a5c', '#6f667a']];
export const IRON = ['#17151c', '#2d2a35', '#4b4656', '#8a8294'];
export const WAX = ['#6d5f50', '#a59680', '#d6c9ae', '#f0e7d0'];
const DEAD = 2;
// Bosses fill half the screen, so their glass is darker: shots must stay on top.
export const DIM = [['#1c0a0a', '#36120d', '#571f12', '#77301a'], ['#0b141e', '#132a3c', '#1f4560', '#336982'], ['#131118', '#1e1b25', '#2b2733', '#3d3748']];

// Irregular leaded panes. (ox, oy) moves the pattern with the limb it is on.
export function glass(el, size = 5, seed = 1, ox = 0, oy = 0, from = PANE) {
  const pal = from[el ?? DEAD];
  return (x, y) => {
    const u = (x - ox) / size, v = (y - oy) / size, cu = Math.floor(u), cv = Math.floor(v);
    let a = 9, b = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = cu + i, gy = cv + j;
      const d = Math.hypot(gx + 0.15 + hash(gx, gy, seed) * 0.7 - u, gy + 0.15 + hash(gx, gy, seed + 5) * 0.7 - v);
      if (d < a) { b = a; a = d; id = hash(gx, gy, seed + 9); } else if (d < b) b = d;
    }
    if ((b - a) * size < 0.85) return INK;
    return pal[id > 0.82 ? 3 : id > 0.45 ? 2 : id > 0.16 ? 1 : 0];
  };
}
export const iron = cx => (x, y) => { const v = (cx - x) / 22 + hash(x >> 1, y >> 1, 3) * 0.4; return v > 0.55 ? IRON[3] : v > 0.12 ? IRON[2] : IRON[1]; };
export const rod = (p, pts, r = 1, r1 = r) => { p.limb(pts, r + 0.5, r1 + 0.4, IRON[1]); p.limb(pts, r * 0.55, r1 * 0.5, IRON[3]); };

// A cast wax face with its eyes shut, weeping whatever is inside.
function face(p, cx, cy, rx, ry, el, mouth = 0) {
  p.ell(cx, cy, rx, ry, (x, y) => { const k = (x + 0.5 - cx) / rx, j = (y + 0.5 - cy) / ry; return k > 0.45 || j > 0.75 ? WAX[1] : k < -0.35 && j < 0.4 ? WAX[3] : WAX[2]; });
  const e = Math.max(1, Math.round(rx * 0.5)), ey = Math.round(cy - ry * 0.05);
  for (const s of [-1, 1]) {
    const x = Math.round(cx + s * rx * 0.48 - 0.5);
    for (let i = -(e >> 1); i <= e >> 1; i++) p.set(x + i, ey + (i === 0 && e > 1 ? 1 : 0), INK);
    for (let i = 1; i <= ry * 0.75; i++) p.set(x, ey + 1 + i, el === null ? '#5f5268' : GLOW[el][i < 2 ? 0 : 1]);
  }
  if (mouth) p.ell(cx, cy + ry * 0.6, mouth, mouth * 1.3, INK);
  else p.set(cx - 0.5, cy + ry * 0.6, WAX[0]);
}

/* ---------- The Gallowwood ---------- */

// A swallow of splinters round a stub of candle.
function shard(f, el) {
  const p = new Px(30, 20), cx = 15, lift = [-6, -1, 5][f];
  for (const s of [-1, 1]) {
    p.poly([[cx + s, 6], [cx + s * 6, 4 + lift * 0.5], [cx + s * 14.5, 6 + lift], [cx + s * 9, 11 + lift * 0.4], [cx + s, 13]], glass(el, 4.4, s + 3, cx, lift * 0.5));
    p.limb([[cx + s, 6], [cx + s * 6, 4 + lift * 0.5], [cx + s * 14, 6 + lift]], 0.9, 0.5, IRON[3]);
    p.poly([[cx, 6], [cx + s * 5, 0], [cx + s * 1.5, 7]], IRON[2]);
  }
  p.ell(cx, 10, 2.2, 5.5, IRON[1]);
  p.ell(cx, 14.5, 2.7, 3.2, WAX[2]); p.set(cx + 1, 15, WAX[1]); p.set(cx + 1, 13, WAX[1]);
  p.set(cx - 2, 14, INK); p.set(cx + 1, 14, INK);
  p.set(cx - 1, 17, WAX[1]); p.set(cx, 18, IRON[3]); p.set(cx - 1, 18, IRON[3]);
  if (el !== null) { p.ell(cx, 9, 1.4, 2, GLOW[el][1]); p.set(cx - 0.5, 8, GLOW[el][0]); }
  return sprite(p.outline(INK));
}

// Hung by the neck from a chain: a bell of windows with a face for a clapper.
function hanged(el) {
  const p = new Px(34, 56), cx = 17;
  const half = y => lerpTable([[17, 4], [21, 7.5], [28, 9.5], [38, 11], [46, 14], [48, 14.5]], y);
  for (const [i, y] of [[-3, 53], [-1, 55], [1, 52], [3, 54]]) p.limb([[cx + i * 3, 44], [cx + i * 3.2, y]], 1.4, 0.5, WAX[i > 0 ? 1 : 2]);     // wax runs from the hem
  p.area(0, 17, 34, 48, (x, y) => Math.abs(x - cx) < half(y), glass(el, 5.4, 4));
  for (const k of [-1, -0.36, 0.36, 1]) { const pts = []; for (let y = 18; y <= 47; y += 4) pts.push([cx + k * half(y), y]); rod(p, pts, 0.7); }
  for (const y of [27, 46.5]) rod(p, [[cx - half(y), y], [cx, y + 1.5], [cx + half(y), y]], 0.8);
  // hands folded over a lit heart
  p.ell(cx, 33, 3.4, 4.4, INK); p.ell(cx, 33, 2.3, 3.2, GLOW[el][1]); p.ell(cx, 34, 1, 1.5, GLOW[el][0]);
  for (const s of [-1, 1]) { p.limb([[cx + s * 8, 24], [cx + s * 9.5, 33], [cx + s * 3, 38.5]], 2, 1.2, IRON[2]); p.limb([[cx + s * 3.4, 38.5], [cx + s * 0.6, 35.5]], 1.1, 0.7, WAX[2]); }
  // pointed hood
  p.poly([[cx, 2], [cx + 6.5, 11], [cx + 7.5, 21], [cx - 7.5, 21], [cx - 6.5, 11]], iron(cx));
  face(p, cx, 14.5, 4.4, 6, el);
  p.limb([[cx, 0], [cx, 5]], 0.8, 0.8, IRON[3]);
  for (const s of [-1, 1]) p.limb([[cx + s * 6, 11], [cx + s * 9.5, 5]], 1, 0.5, IRON[3]);
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

// Gable for a crown, a gown of tall windows that ripples like cloth.
function widow(f, el) {
  const p = new Px(52, 66), cx = 24, w = f / 4 * TAU;
  const half = y => lerpTable([[20, 5], [25, 10], [32, 7], [44, 11], [64, 18]], y);
  const sway = y => Math.sin(y * 0.13 + w) * Math.max(0, y - 30) * 0.09;
  const hem = x => 53 + Math.sin(x * 0.5 + w) * 2 + (Math.floor((x + 1) / 5) % 2 ? 8 : 0);
  const pane = glass(el, 6, 7);
  p.area(0, 20, 52, 65, (x, y) => Math.abs(x - cx - sway(y)) < half(y) && y < hem(x), (x, y) => {
    const k = (x + 0.5 - cx - sway(y)) / half(y), b = Math.abs(((k + 1) * 2.5) % 1 - 0.5);
    return y > 33 && b > 0.4 ? (k < 0 ? IRON[3] : IRON[2]) : pane(Math.round(k * 12), y);
  });
  p.poly([[cx - 10, 25], [cx, 20], [cx + 10, 25], [cx + 5, 33], [cx, 38], [cx - 5, 33]], iron(cx));       // bodice
  for (let y = 25; y < 36; y += 3) rod(p, [[cx - 4, y], [cx, y + 1.5], [cx + 4, y]], 0.4);
  // spired gable
  for (const s of [-1, 1]) {
    rod(p, [[cx + s * 8, 24], [cx + s * 8, 9], [cx + s * 8, 3]], 1.1, 0.5);
    p.limb([[cx + s * 6, 20], [cx + s * 9.5, 29], [cx + s * 8, 39]], 1.2, 0.5, '#5b4a52');               // lank hair
  }
  p.poly([[cx, 0], [cx + 8, 11], [cx + 8, 14], [cx - 8, 14], [cx - 8, 11]], glass(el, 4, 3));
  rod(p, [[cx - 8, 12], [cx, 1], [cx + 8, 12]], 0.8);
  face(p, cx, 16, 4.6, 6.4, el);
  // one long arm holding out the lamp, the other hand at her throat
  p.limb([[cx + 9, 26], [cx + 15, 23], [cx + 20, 19.5]], 2.4, 1.3, IRON[2]); p.limb([[cx + 9, 25], [cx + 15, 22]], 0.8, 0.6, IRON[3]);
  p.limb([[cx + 20, 19.5], [cx + 23, 18.5]], 1.3, 0.8, WAX[2]); p.set(cx + 23, 20, WAX[2]); p.set(cx + 21, 21, WAX[1]);
  p.limb([[cx - 9, 26], [cx - 13, 33], [cx - 3, 29]], 2.2, 1.2, IRON[2]); p.limb([[cx - 4, 29], [cx - 1, 26]], 1.1, 0.7, WAX[2]);
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

function lamp(el) {
  const p = new Px(16, 22);
  p.poly([[8, 1], [12, 7], [13, 15], [8, 21], [3, 15], [4, 7]], IRON[1]);
  if (el === FIRE) { p.ell(8, 13, 3, 4, GLOW[0][2]); p.ell(8, 13.5, 2.2, 3, GLOW[0][1]); p.poly([[6, 12], [10, 12], [8, 6]], GLOW[0][1]); p.ell(8, 14.5, 1.1, 1.6, GLOW[0][0]); }
  else p.poly([[8, 6], [11, 12], [8, 18], [5, 12]], x => x < 8 ? GLOW[1][0] : GLOW[1][1]);
  for (const s of [-1, 1]) p.limb([[8, 1], [8 + s * 4, 7], [8 + s * 5, 15], [8, 21]], 0.7, 0.6, s < 0 ? IRON[3] : IRON[2]);
  return sprite(p.outline(INK));
}

/* ---------- The Sunken Bastion ---------- */

// A round window for a chest, a steeple for a helm, a blade of one long pane.
function knight(el, swing) {
  const p = new Px(64, 66), cx = 30;
  const [hx, hy, tx, ty] = swing ? [46, 40, 20, 62] : [49, 34, 55, 4];
  for (const [i, y] of [[-2, 58], [-1, 63], [0, 60], [1, 65], [2, 57]])                                  // hanging splinters, no legs
    p.poly([[cx + i * 4 - 3, 41], [cx + i * 4 + 3, 41], [cx + i * 5, y]], i & 1 ? PANE[el][1] : PANE[el][0]);
  p.limb([[hx, hy], [tx, ty]], 3.4, 1.4, IRON[2]); p.limb([[hx, hy], [tx, ty]], 2.3, 0.8, GLOW[el][1]);
  p.limb([[hx, hy], [(hx + tx) / 2, (hy + ty) / 2]], 0.8, 0.6, GLOW[el][0]);
  p.limb(swing ? [[40, 35], [52, 44]] : [[42, 32], [56, 36]], 1.3, 1.3, IRON[3]);
  p.limb([[cx - 11, 26], [cx - 18, 34], [cx - 13, 43]], 4, 2.4, iron(cx)); p.limb([[cx + 11, 26], [cx + 16, 33], [hx, hy]], 4, 2.6, iron(cx + 14));
  p.ell(cx - 13, 43, 2, 2.4, WAX[2]); p.ell(hx, hy, 2.2, 2.2, WAX[2]);
  p.ell(cx, 32, 12.5, 12.5, iron(cx));
  p.ell(cx, 32, 10, 10, (x, y) => {                                                                     // the rose
    const dx = x + 0.5 - cx, dy = y + 0.5 - 32, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) / TAU + 1) * 8 % 1;
    if (r < 2.8) return r < 1.4 ? GLOW[el][0] : GLOW[el][1];
    if (r < 3.9 || (r > 6.6 && r < 7.4)) return INK;
    return Math.abs(a - 0.5) > 0.5 - 0.9 / r ? INK : PANE[el][r < 7 ? 3 : (Math.floor((Math.atan2(dy, dx) / TAU + 1) * 8) & 1) + 1];
  });
  for (const s of [-1, 1]) {                                                                           // buttressed shoulders
    p.poly([[cx + s * 7, 24], [cx + s * 11, 16], [cx + s * 20, 20], [cx + s * 21, 27], [cx + s * 12, 27]], iron(cx + s * 13));
    p.poly([[cx + s * 14, 18], [cx + s * 18, 6], [cx + s * 20, 20]], IRON[2]);
    p.limb([[cx + s * 18, 6], [cx + s * 18, 18]], 0.5, 0.5, IRON[3]);
  }
  p.poly([[cx, 0], [cx + 6, 10], [cx + 7, 21], [cx, 25], [cx - 7, 21], [cx - 6, 10]], iron(cx));
  face(p, cx, 15.5, 4.2, 5.8, el);
  rod(p, [[cx, 0], [cx, 10]], 0.5);
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

// Shut like an altarpiece until it wakes; then the doors are wings.
function altar(el, f) {
  const p = new Px(48, 40), cx = 24, up = f === 1 ? -8 : 6;
  if (f === 0) {
    p.poly([[cx, 1], [cx + 10, 11], [cx + 10, 37], [cx - 10, 37], [cx - 10, 11]], iron(cx));
    for (const s of [-1, 1]) {
      p.poly([[cx + s * 2, 9], [cx + s * 8, 14], [cx + s * 8, 34], [cx + s * 2, 34]], glass(DEAD, 5, s + 4));
      rod(p, [[cx + s * 9.5, 11], [cx + s * 9.5, 37]], 0.6); p.poly([[cx + s * 8, 12], [cx + s * 13, 4], [cx + s * 12, 14]], IRON[2]);
    }
    p.limb([[cx, 6], [cx, 36]], 0.9, 0.9, GLOW[el][2]); p.limb([[cx, 16], [cx, 28]], 0.5, 0.5, GLOW[el][1]);  // light in the crack
  } else {
    for (const s of [-1, 1]) {
      p.poly([[cx + s * 4, 13], [cx + s * 12, 10 + up], [cx + s * 23, 13 + up], [cx + s * 21, 24 + up], [cx + s * 12, 30 + up * 0.4], [cx + s * 4, 28]], glass(el, 5.2, s + 4, 0, up));
      rod(p, [[cx + s * 4, 13], [cx + s * 12, 10 + up], [cx + s * 23, 13 + up]], 0.8, 0.5); rod(p, [[cx + s * 4, 28], [cx + s * 12, 30 + up * 0.4], [cx + s * 21, 24 + up]], 0.5);
      p.limb([[cx + s * 3, 27], [cx + s * 6, 33], [cx + s * 3, 38]], 1.6, 0.6, WAX[1]);
    }
    p.poly([[cx - 6, 14], [cx + 6, 14], [cx + 4, 28], [cx, 35], [cx - 4, 28]], iron(cx));
    p.ell(cx, 25, 1.6, 4, GLOW[el][1]); p.ell(cx, 25, 0.7, 2, GLOW[el][0]);
    p.poly([[cx, 0], [cx + 6, 9], [cx + 5, 16], [cx - 5, 16], [cx - 6, 9]], iron(cx));
    face(p, cx, 12, 4, 5.4, el, 1.4);
  }
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

// A singing face set in a bracket.
function mouth(el) {
  const p = new Px(28, 26), cx = 14;
  p.poly([[2, 0], [26, 0], [23, 7], [5, 7]], iron(cx));
  p.poly([[14, 25], [3, 15], [4, 5], [24, 5], [25, 15]], iron(cx));
  p.poly([[14, 23], [5, 14], [6, 6], [22, 6], [23, 14]], glass(el, 5, 8));
  p.ell(cx, 13, 6.4, 8.6, (x, y) => x > 16 ? WAX[1] : x < 11 ? WAX[3] : WAX[2]);
  p.limb([[9, 10], [12, 11]], 0.7, 0.7, INK); p.limb([[19, 10], [16, 11]], 0.7, 0.7, INK);
  p.ell(cx, 16.5, 3.6, 4.6, INK); p.ell(cx, 17, 2.4, 3.2, GLOW[el][1]); p.ell(cx, 17.5, 1.1, 1.6, GLOW[el][0]);
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

/* ---------- The Weeping Sky ---------- */

// Wings made of long hanging blades of glass.
function seraph(el, f) {
  const p = new Px(76, 58), cx = 38, lift = [11, 2, -9][f];
  for (const s of [-1, 1]) for (let i = 7; i >= 0; i--) {
    const k = i / 7, x = f === 3 ? cx + s * (4 + i * 1.1) : cx + s * (6 + k * 25), y = f === 3 ? 18 + i : 21 - Math.sin(k * 2.4) * 7 - lift * k * k;
    const L = f === 3 ? 34 - i * 3 : 12 + Math.sin(k * 2.6) * 15, lean = f === 3 ? -s * 2 : s * k * 6;
    p.poly([[x - 2.6, y], [x + 2.6, y], [x + 2 + lean * 0.6, y + L * 0.7], [x + lean, y + L], [x - 2 + lean * 0.6, y + L * 0.7]], (px, py) => (py - y | 0) % 9 === 8 ? INK : PANE[el][(i + ((py - y) / 9 | 0)) % 3 + (px < x ? 1 : 0)]);
    p.limb([[x + s * 2.6, y], [x + lean, y + L]], 0.5, 0.4, INK);
  }
  if (f !== 3) for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 7; i++) { const k = i / 7; pts.push([cx + s * (5 + k * 26), 20 - Math.sin(k * 2.4) * 7 - lift * k * k]); } rod(p, pts, 1.5, 0.7); }
  p.poly([[cx - 6, 18], [cx + 6, 18], [cx + 4, 30], [cx + 5, 38], [cx, 56], [cx - 5, 38], [cx - 4, 30]], iron(cx));
  p.poly([[cx - 2, 32], [cx + 2, 32], [cx, 51]], PANE[el][2]);
  p.ell(cx, 25, 2.4, 3.2, INK); p.ell(cx, 25, 1.5, 2.3, GLOW[el][1]); p.set(cx - 0.5, 24, GLOW[el][0]);
  for (const a of [-1, -0.5, 0, 0.5, 1]) rod(p, [[cx + a * 5, 9], [cx + a * 11, 1 + Math.abs(a) * 4]], 0.7, 0.2);     // crown of spikes
  face(p, cx, 12, 4.8, 6.6, el);
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

// A turning wheel window with an open eye at the hub.
function wheel(el, f) {
  const p = new Px(32, 32), a = f / 4 * TAU / 8;
  for (let i = 0; i < 8; i++) { const b = a + i / 8 * TAU; p.limb([[16 + Math.cos(b) * 9, 16 + Math.sin(b) * 9], [16 + Math.cos(b) * 14.5, 16 + Math.sin(b) * 14.5]], 1.5, 0.4, IRON[i & 1 ? 2 : 3]); }
  p.ell(16, 16, 11, 11, IRON[2]);
  p.ell(16, 16, 9.4, 9.4, (x, y) => {
    const dx = x - 15.5, dy = y - 15.5, r = Math.hypot(dx, dy), q = ((Math.atan2(dy, dx) - a) / TAU + 2) * 8, k = q % 1;
    return Math.abs(k - 0.5) > 0.5 - 0.7 / r ? INK : PANE[el][(Math.floor(q) % 3) + 1];
  });
  p.poly([[7.5, 16], [12, 11.6], [20, 11.6], [24.5, 16], [20, 20.4], [12, 20.4]], INK);
  p.poly([[9, 16], [12.5, 12.8], [19.5, 12.8], [23, 16], [19.5, 19.2], [12.5, 19.2]], WAX[2]);
  p.ell(16, 16, 3, 3.2, GLOW[el][1]); p.ell(16, 16, 1.1, 2.4, INK); p.set(14, 14, GLOW[el][0]);
  return sprite(p.outline(INK));
}

// Side view, flying right: a drowned nave, ribs for buttresses, windows for fins.
function nave(el, f) {
  const p = new Px(120, 92), lift = [-12, -4, 12, 2][f];
  const spine = []; for (let i = 0; i <= 12; i++) { const k = i / 12; spine.push([5 + k * 84, 46 + Math.sin(k * 5 + 0.6 + f * 0.4) * 4 * (1 - k) - k * 2]); }
  p.poly([spine[0], [0, 34 + lift * 0.3], [14, 42], [2, 60 - lift * 0.3]], glass(el, 5.5, 2));                             // tail
  p.poly([[72, 42], [52, 22 + lift], [30, 19 + lift * 1.4], [34, 28 + lift], [22, 34 + lift * 0.9], [38, 44 + lift * 0.4], [44, 52]], glass(el, 8, 6, 0, lift));   // great fin
  for (const t of [[30, 19 + lift * 1.4], [22, 34 + lift * 0.9], [44, 52]]) rod(p, [[70, 43], [(70 + t[0]) / 2, (43 + t[1]) / 2 - 3], t], 1.1, 0.4);
  // hull: a row of lancet windows
  p.area(20, 36, 92, 64, (x, y) => { const k = (x - 20) / 72; return y > 43 - k * 2 && y < 46 + Math.sin(Math.min(1, k * 1.1) * Math.PI) * 13 + k * 4; }, (x, y) => {
    const u = (x - 20) % 9, arch = 47 + Math.abs(u - 4) * 0.9;
    if (u === 0) return IRON[3]; if (u === 8 || y < arch) return IRON[2];
    return PANE[el][(((x - 20) / 9 | 0) + (y >> 2)) % 3 + (u < 4 ? 1 : 0)];
  });
  rod(p, spine, 1.1, 2.6);
  for (let i = 2; i < 12; i++) { const [x, y] = spine[i]; p.poly([[x - 2.4, y - 2], [x + 2.4, y - 2], [x - 1.5, y - 8 - (i & 1) * 4]], IRON[i & 1 ? 2 : 1]); }
  // head: a prow with a face on it, jaw hanging open below
  p.poly([[86, 36], [99, 30], [112, 38], [119, 45], [106, 47], [90, 49]], iron(100));
  p.poly([[88, 51], [104, 53], [114, 58], [102, 60], [90, 57]], iron(98));
  for (let i = 0; i < 6; i++) { p.limb([[94 + i * 3.6, 47], [94 + i * 3.6, 50]], 0.6, 0.3, WAX[2]); p.set(94 + i * 3.4, 52, WAX[1]); }
  p.poly([[92, 49], [106, 48], [103, 53], [92, 52]], GLOW[el][2]); p.poly([[92, 50], [101, 49], [99, 52], [92, 51]], GLOW[el][1]);
  face(p, 101, 39.5, 4.6, 5.6, el);
  for (const [x, y] of [[88, 24], [94, 20], [100, 22]]) rod(p, [[97, 32], [x, y]], 0.8, 0.2);
  return p.outline(INK);
}

// Fire glass left of cx, ice glass right of it, with a lead seam between.
export function halves(cx, size, seed, from = DIM) {
  const l = glass(FIRE, size, seed, 0, 0, from), r = glass(ICE, size, seed + 1, 0, 0, from);
  return (x, y) => Math.abs(x + 0.5 - cx) < 1 ? INK : x < cx ? l(x, y) : r(x, y);
}
// A round window: rings and petals, half fire, half ice.
export function rose(p, cx, cy, R, from = PANE, petals = 12) {
  p.ell(cx, cy, R + 3, R + 3, INK); p.ell(cx, cy, R + 2, R + 2, iron(cx)); p.ell(cx, cy, R, R, (x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy) / R, q = (Math.atan2(dy, dx) / TAU + 1) * petals + (r > 0.62 ? 0.5 : 0);
    if (Math.abs(dx) < 0.8 || Math.abs(r - 0.62) < 0.8 / R || Math.abs(r - 0.26) < 0.8 / R) return INK;
    if (r > 0.26 && Math.abs(q % 1 - 0.5) > 0.5 - petals / TAU * 0.75 / (r * R)) return INK;
    return from[dx < 0 ? 0 : 1][r < 0.26 ? 3 : (Math.floor(q) + (r > 0.62 ? 1 : 0)) % 3 + 1];
  });
}
// Big wax masks are shaped by the caller; this is how the wax takes the light.
export const wax = (cx, w, top, h) => (x, y) => {
  const v = (cx - x) / w * 0.7 + 0.62 - Math.max(0, y - top - h * 0.55) / h * 0.7 + (hash(x >> 1, y >> 2, 8) - 0.5) * 0.18;
  return v > 0.8 ? WAX[3] : v > 0.42 ? WAX[2] : v > 0.1 ? WAX[1] : WAX[0];
};

export const CHOIR = {
  crow: () => [null, FIRE, ICE].map(el => [0, 1, 2].map(f => shard(f, el))),
  husk: () => [FIRE, ICE].map(hanged),
  wraith: () => [FIRE, ICE].map(el => [0, 1, 2, 3].map(f => widow(f, el))),
  lantern: () => [FIRE, ICE].map(lamp),
  armour: () => [FIRE, ICE].map(el => [knight(el, false), knight(el, true)]),
  gargoyle: () => [FIRE, ICE].map(el => [0, 1, 2].map(f => altar(el, f))),
  turret: () => [FIRE, ICE].map(mouth),
  harpy: () => [FIRE, ICE].map(el => [0, 1, 2, 3].map(f => seraph(el, f))),
  wisp: () => [FIRE, ICE].map(el => [0, 1, 2, 3].map(f => wheel(el, f))),
  wyvern: () => [FIRE, ICE].map(el => [0, 1, 2, 3].map(f => { const p = nave(el, f); return [sprite(p), sprite(p.mirror())]; })),
};
