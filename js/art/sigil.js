import { Px, hash } from './pixel.js';

// Tanith's witch-mark: a waking eye in a thorned moon, nailed through by a
// broom. One side was burned into her, the other frozen.
const SW = 104, SH = 104, CX = 52, CY = 46;
const TONE = { l: ['#5a1a0c', '#b8431a', '#f08a3c'], r: ['#17405e', '#4a94c0', '#b4e2f4'], c: ['#3d2168', '#8148c8', '#c9a2ff'] };
let img = null;

function build() {
  const p = new Px(SW, SH), arcs = [];
  const tone = (x, y) => { const t = Math.abs(x + 0.5 - CX) < 3.2 ? TONE.c : x < CX ? TONE.l : TONE.r, h = hash(x >> 1, y >> 1, 4); return t[h > 0.72 ? 2 : h > 0.12 ? 1 : 0]; };
  // the moon, horns upward
  p.area(8, 4, 96, 92, (x, y) => Math.hypot(x - CX, y - CY) < 40 && Math.hypot(x - CX, y - CY + 11) > 38, tone);
  for (let i = -4; i <= 4; i++) if (i) {                     // thorns
    const a = Math.PI / 2 - i * 0.29, r = 38 - Math.abs(i) * 0.4;
    p.limb([[CX + Math.cos(a) * r, CY + Math.sin(a) * r], [CX + Math.cos(a - i * 0.02) * (r + 9), CY + Math.sin(a) * (r + 9)]], 2.2, 0.4, tone);
  }
  // the eye
  for (const s of [-1, 1]) for (let i = 0; i <= 12; i++) { const k = i / 12 * 2 - 1; arcs.push([s, [CX + k * 26, CY + 2 + s * 12 * (1 - k * k)]]); }
  for (const s of [-1, 1]) p.limb(arcs.filter(q => q[0] === s).map(q => q[1]), 1.5, 1.5, tone);
  for (const s of [-1, 1]) p.limb([[CX + s * 25, CY + 2], [CX + s * 33, CY - 3]], 1.4, 0.4, tone);
  // broom driven down through it
  p.limb([[CX + 1, 2], [CX - 0.5, 18], [CX + 0.6, 32], [CX, CY + 1], [CX, 74]], 1.2, 1.9, tone);
  p.limb([[CX - 7, 12], [CX, 16], [CX + 7, 12]], 1.1, 1.1, tone);
  for (const s of [-1, 0, 1]) p.limb([[CX + s, 74], [CX + s * 6, 85], [CX + s * 8, 98 - Math.abs(s) * 4]], 2, 0.5, tone);
  // star pupil
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i & 1 ? 4.5 : 9.5; p.limb([[CX, CY + 2], [CX + Math.cos(a) * r, CY + 2 + Math.sin(a) * r]], 1.8, 0.4, i & 1 ? TONE.c[1] : TONE.c[2]); }
  p.ell(CX, CY + 2, 1.8, 1.8, '#0a0710');
  // scarring: nicks taken out of every stroke
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (p.get(x, y) && hash(x >> 1, y, 12) > 0.955) p.b[y * SW + x] = null;
  return p.outline('#0b070d').canvas();
}

// Slow drops run from the thorns and dry before they reach the title.
const DRIPS = [[-32, 23, 0], [-20, 36, 90], [21, 35, 45], [33, 22, 150], [-8, 43, 200], [9, 43, 120]];
export function drawSigil(g, x, y, t) {
  img ??= build();
  g.drawImage(img, x - CX, y - CY);
  for (const [dx, dy, o] of DRIPS) {
    const k = ((t * 0.5 + o) % 260) / 260, len = Math.round(Math.min(1, k * 2.2) * 13), c = TONE[Math.abs(dx) < 10 ? 'c' : dx < 0 ? 'l' : 'r'];
    if (k > 0.85) continue;
    g.fillStyle = c[0]; g.fillRect(x + dx, y + dy + 8, 1, len);
    g.fillStyle = c[1]; g.fillRect(x + dx, y + dy + 8 + Math.max(0, len - 3), 1, 3);
  }
}
