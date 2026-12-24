import { FIRE } from './config.js';
import { SHOT_ANGLES } from './bullets.js';

// Everything is rasterised pixel by pixel at load: no smoothing, no assets.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/* ---------- fire and ice shots ---------- */

export const SHOT_CELL = 26;
export const SHOT_FLICKER = 3;

// (u, v) = position along / across the direction of travel, grow = outline size
function inFire(u, v, frame, grow) {
  const head = 1.5, r = 4.4 + grow, tail = [11, 9, 12.5][frame] + grow;
  if ((u - head) ** 2 + v * v < r * r && u > head - 1) return true;
  if (u > head || u < head - tail) return false;
  const k = (head - u) / tail;
  const sway = Math.sin(k * 5 + frame * 2.1) * 1.3 * k;
  return Math.abs(v - sway) < r * (1 - k) ** 0.75;
}
function inIce(u, v, grow) {
  const tip = 9 + grow * 1.6, back = 8 + grow * 1.6, half = 3.9 + grow;
  const w = u > 1 ? half * (tip - u) / (tip - 1) : half * (u + back) / (back + 1);
  return Math.abs(v) < w;
}

export function buildShots() {
  const S = SHOT_CELL, c = canvas(S * SHOT_ANGLES, S * SHOT_FLICKER * 2);
  const g = c.getContext('2d');
  const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let a = 0; a < SHOT_ANGLES; a++) {
    const co = Math.cos(a / SHOT_ANGLES * Math.PI * 2), si = Math.sin(a / SHOT_ANGLES * Math.PI * 2);
    for (let f = 0; f < SHOT_FLICKER; f++)
      for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
        const dx = px + 0.5 - S / 2, dy = py + 0.5 - S / 2;
        const u = dx * co + dy * si, v = dy * co - dx * si;
        const X = a * S + px, Y = f * S + py;
        if (inFire(u, v, f, -2.6)) put(X, Y, '#fff3c0');
        else if (inFire(u, v, f, -1.3)) put(X, Y, '#ffc247');
        else if (inFire(u, v, f, 0)) put(X, Y, '#ff7417');
        else if (inFire(u, v, f, 1.5)) put(X, Y, '#2a0803');
        const YI = Y + SHOT_FLICKER * S;
        if (inIce(u, v, 0)) {
          // two flat facets with a hard ridge; a glint slides along it
          const glint = Math.abs(u - (f * 4 - 3)) < 1.4;
          put(X, YI, Math.abs(v) < 0.6 ? '#3d8fd6' : v < 0 ? '#f2fcff' : glint ? '#f2fcff' : '#8fd2ff');
        } else if (inIce(u, v, 1.5)) put(X, YI, '#06182f');
      }
  }
  return c;
}

/* ---------- shield auras: flame ring / crystal hexagon ---------- */

export const AURA_FRAMES = 12;
export const AURA_CELL = 54;

export function buildAura(el) {
  const S = AURA_CELL, c = canvas(S * AURA_FRAMES, S), g = c.getContext('2d');
  for (let f = 0; f < AURA_FRAMES; f++)
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const dx = px + 0.5 - S / 2, dy = py + 0.5 - S / 2;
      const r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      let col = null;
      if (el === FIRE) {
        // eight licks of flame leaning round the ring
        const seg = Math.PI / 4;
        const p = ((((th + (r - 17) * 0.05 - f / AURA_FRAMES * seg) % seg) + seg) % seg) / seg;
        const lick = 17.5 + 7 * Math.max(0, 1 - Math.abs(p - 0.5) * 2.6) ** 1.2;
        if (r > 16 && r < lick) col = r < 17.6 ? '#ffc247' : r < 20 ? '#ff7417' : '#b8380c';
      } else {
        // hexagon with a spike on each corner
        const seg = Math.PI / 3;
        const p = ((((th - f / AURA_FRAMES * seg) % seg) + seg) % seg) - seg / 2;
        const flat = r * Math.cos(p), edge = seg / 2 - Math.abs(p);
        if (flat > 16 && flat < 17.4) col = '#8fd2ff';
        else if (edge * r < 2.2 - (r - 18) * 0.32 && r > 17 && r < 25) col = r < 21 ? '#f2fcff' : '#8fd2ff';
      }
      if (col) { g.fillStyle = col; g.fillRect(f * S + px, py, 1, 1); }
    }
  return c;
}

/* ---------- placeholder Tanith (real sprites come in step 2) ---------- */

const PAL = {
  h: '#453858', H: '#7a6896', s: '#d9ab88', r: '#a05a30', k: '#332a42', K: '#5a4a70',
  b: '#7a5a38', B: '#a07c4e', w: '#cdb98a', x: '#0a080c', '*': '#c9c4e6',
};
const TANITH = [
  '.........bB.........',
  '.........bB.........',
  '........xhHx........',
  '........hhHH........',
  '.......xhhHHx.......',
  '.....xhhhhHHHHx.....',
  '....hhhhhhhHHHHH....',
  '......rrsssssr......',
  '.....rrrsssssrr.....',
  '.....rrxsssssxrr....',
  '....rrkkkkKKKkkr....',
  '...rrkkkkkKKKKkkr...',
  '...skkkk*kKKKKkks...',
  '...sskkkkbBKK*kss...',
  '....kkkkkbBKKKkk....',
  '....kk*kkbBKKKKk....',
  '...kkkkkkbBK*KKkk...',
  '...kkkkkkbBKKKKkk...',
  '..kkkk*kkbBKKKKKkk..',
  '..kk.kkkkbBKKK.Kkk..',
  '..k..kkk.bB.KK..Kk..',
  '.....kk.sbBs.K...k..',
  '.....k..sbBs........',
  '........wwww........',
  '.......wwwwww.......',
  '.......wBwwBw.......',
  '......wwBwwBww......',
  '......w.ww.ww.......',
];
export const TANITH_W = TANITH[0].length;
export const TANITH_H = TANITH.length;
export const TANITH_CHEST = 12;     // row that sits on the hitbox

export function buildTanith(flat = null) {
  const c = canvas(TANITH_W, TANITH_H), g = c.getContext('2d');
  TANITH.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') { g.fillStyle = flat ?? PAL[ch]; g.fillRect(x, y, 1, 1); }
  }));
  return c;
}

/* ---------- placeholder effigy ---------- */

export function buildEffigy(flat = null) {
  const S = 48, c = canvas(S, S), g = c.getContext('2d');
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - S / 2, dy = y + 0.5 - S / 2;
    const d = Math.abs(dx) * 1.1 + Math.abs(dy) * 0.9;
    const arm = Math.abs(dy + 5) < 2.5 && Math.abs(dx) < 23;
    if (d > 21 && !arm) continue;
    const edge = d > 18.5 && !arm;
    g.fillStyle = flat ?? (Math.hypot(dx, dy) < 9 ? '#120e12' : edge ? '#0a080c' : arm && d > 18 ? '#4b3f36' : dx + dy < 0 ? '#6e6355' : '#453c36');
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

/* ---------- placeholder parallax, seeded so it tiles the same every time ---------- */

export function buildBackdrop(w, h) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layers = [
    { speed: 0.35, n: 46, min: 24, max: 80, cols: ['#15131a', '#18161c', '#131217'], base: '#110f14' },
    { speed: 0.8, n: 20, min: 14, max: 46, cols: ['#1f1c20', '#221c1e', '#1c1f1c'] },
    { speed: 1.7, n: 9, min: 6, max: 20, cols: ['#2b2627', '#262a24'] },
  ];
  for (const L of layers) {
    const c = L.img = canvas(w, h), g = c.getContext('2d');
    if (L.base) { g.fillStyle = L.base; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < L.n; i++) {
      const r = L.min + rnd() * (L.max - L.min), x = rnd() * w, y = rnd() * h;
      g.fillStyle = L.cols[Math.floor(rnd() * L.cols.length)];
      for (let j = -r / 2; j < r / 2; j += 2) {
        const half = Math.round((r / 2 - Math.abs(j)) * (0.8 + rnd() * 0.3));
        const yy = Math.round(((y + j) % h + h) % h);
        g.fillRect(Math.round(x - half), yy, half * 2, 2);
        if (yy === h - 1) g.fillRect(Math.round(x - half), 0, half * 2, 1);
      }
    }
  }
  return layers;
}
