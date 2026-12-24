import { CFG, FIRE, ICE } from '../config.js';
import { Px, sprite, makeCanvas, bayer, hash, lerpTable, stampSegs } from './pixel.js';
import { antler } from '../bosses/stag.js';

const { w: W, h: H } = CFG.view;
const TAU = Math.PI * 2;
export const GLOW = [['#ffc247', '#ff7417', '#7a2408'], ['#f2fcff', '#8fd2ff', '#2b5f8f']];

/* ---------- crow ---------- */

function crow(f, el) {
  const p = new Px(30, 20), cx = 15, lift = [-6, -1, 5][f];
  for (const s of [-1, 1]) {
    p.poly([[cx + s * 1, 7], [cx + s * 7, 6 + lift * 0.6], [cx + s * 14, 8 + lift], [cx + s * 11, 11 + lift * 0.8], [cx + s * 10, 10 + lift * 0.6],
      [cx + s * 8, 13 + lift * 0.4], [cx + s * 6, 11], [cx + s * 4, 14], [cx + s * 1, 13]], '#2c2830');
    p.limb([[cx + s * 2, 7.5], [cx + s * 7, 6.8 + lift * 0.6], [cx + s * 13, 8.4 + lift]], 0.9, 0.5, '#6d6673');
  }
  p.ell(cx, 10, 3, 6, '#3a3540');
  p.poly([[cx - 2, 3], [cx - 4, 0], [cx, 2], [cx + 4, 0], [cx + 2, 3]], '#2c2830');
  p.ell(cx, 15, 2.4, 2.4, '#4c4652');
  p.poly([[cx - 1.4, 17], [cx + 1.4, 17], [cx, 20]], '#b5a88c');
  const eye = el === null ? '#c23b32' : GLOW[el][0];
  p.set(cx - 2, 15, eye); p.set(cx + 1, 15, eye);
  if (el !== null) { p.ell(cx, 9.5, 1.9, 2.4, GLOW[el][1]); p.set(cx - 0.5, 9, GLOW[el][0]); }
  return sprite(p.outline('#08060a'));
}

/* ---------- husk: a bark-wrapped bundle with something alight inside ---------- */

function husk(el) {
  const p = new Px(34, 56), cx = 17;
  const half = y => lerpTable([[0, 1], [6, 2], [9, 5.5], [15, 6], [18, 5], [23, 10], [32, 11], [42, 7], [50, 3], [55, 1]], y);
  for (const [s, y0, y1] of [[-1, 40, 55], [1, 43, 54], [-1, 34, 47], [1, 36, 49]])
    p.limb([[cx + s * 4, y0], [cx + s * 8, y0 + 6], [cx + s * 6, y1]], 1.2, 0.5, '#3a302a');
  p.area(0, 4, 34, 55, (x, y) => Math.abs(x - cx - Math.sin(y * 0.2) * 0.8) < half(y) + hash(x, y) * 0.8, (x, y) => {
    const k = (x - cx) / half(y), wrap = (y * 1.3 + x * 0.55 + Math.sin(y * 0.5) * 2) % 7;
    if (wrap < 1.2) return '#16110f';
    const lit = -k * 0.8 + hash(x >> 1, y >> 2, 3) * 0.7 - 0.1;
    return lit > 0.55 ? '#93836a' : lit > 0.1 ? '#695b4b' : lit > -0.35 ? '#463b33' : '#2c2521';
  });
  // slumped, faceless head and the noose of root it hangs by
  p.limb([[cx - 4, 17.5], [cx, 19], [cx + 4, 17.5]], 1.2, 1.2, '#a89572');
  p.limb([[cx, 0], [cx, 8]], 1, 1, '#a89572');
  p.ell(cx - 1.5, 13, 1.1, 1.8, '#0a0708'); p.ell(cx + 2.5, 13.5, 1, 1.7, '#0a0708');
  // hollow chest
  p.ell(cx, 29, 5.6, 7, '#0a0708');
  p.ell(cx, 30, 3.6, 4.6, GLOW[el][2]); p.ell(cx, 31, 2, 2.8, GLOW[el][1]);
  for (const y of [25, 29, 33]) p.limb([[cx - 5.5, y - 1], [cx, y + 0.5], [cx + 5.5, y - 1]], 0.7, 0.7, '#5a4d40');
  return sprite(p.outline('#08060a'));
}

/* ---------- wraith: hooded, carrying a lantern ---------- */

function wraith(f) {
  const p = new Px(52, 66), cx = 24, w = f / 4 * TAU;
  const half = y => lerpTable([[2, 1], [6, 6], [14, 9], [20, 10], [24, 15], [36, 15], [60, 19]], y);
  const hem = x => 50 + Math.sin(x * 0.55 + w) * 3 + (Math.floor(x / 4) % 2 ? 9 : 0) - Math.abs(x - cx) * 0.25;
  p.area(0, 2, 52, 65, (x, y) => {
    const s = Math.sin(y * 0.13 + w) * Math.max(0, y - 26) * 0.09;
    return Math.abs(x - cx - s) < half(y) && y < hem(x);
  }, (x, y) => {
    const k = (x - cx) / half(y), fold = Math.sin(x * 0.75 + Math.sin(y * 0.11 + w) * 1.6);
    const lit = fold * 0.6 - k * 0.5 - (y > 44 ? (y - 44) * 0.05 : 0) + bayer(x, y) * 0.4 - 0.2;
    return lit > 0.45 ? '#7d8a7e' : lit > 0 ? '#535f57' : lit > -0.45 ? '#343d39' : '#1f2524';
  });
  p.ell(cx, 14, 6, 7.5, '#070607');                      // empty hood
  p.limb([[cx - 6.5, 8], [cx - 7.5, 15], [cx - 5, 22]], 1, 1, '#8f9c8d');
  p.set(cx - 3, 14, '#e9e2c4'); p.set(cx + 2, 14, '#e9e2c4'); p.set(cx - 3, 15, '#8a8468'); p.set(cx + 2, 15, '#8a8468');
  p.limb([[cx + 9, 26], [cx + 15, 23], [cx + 19, 20]], 3.4, 2.4, '#465049');   // sleeve
  p.limb([[cx + 18, 20], [cx + 22, 18.5]], 1.2, 1, '#cfc3a4');               // bone hand
  p.set(cx + 23, 20, '#cfc3a4'); p.set(cx + 21, 21, '#cfc3a4');
  return sprite(p.outline('#08060a'));
}

function lantern(el) {
  const p = new Px(16, 22);
  p.limb([[8, 0], [8, 4]], 0.7, 0.7, '#8d8069');
  p.poly([[8, 3], [13, 8], [3, 8]], '#5b5044');
  p.poly([[3, 8], [13, 8], [12, 18], [4, 18]], GLOW[el][2]);
  if (el === FIRE) { p.ell(8, 14, 2.8, 3.6, GLOW[0][1]); p.ell(8, 11.5, 1.4, 3, GLOW[0][1]); p.ell(8, 15, 1.4, 2, GLOW[0][0]); }
  else p.poly([[8, 8.5], [10.8, 13], [8, 17.6], [5.2, 13]], (x) => x < 8 ? GLOW[1][0] : GLOW[1][1]);
  p.limb([[4, 8], [4.5, 18]], 0.7, 0.7, '#8d8069'); p.limb([[12, 8], [11.5, 18]], 0.7, 0.7, '#5b5044');
  p.poly([[3, 18], [13, 18], [11, 21], [5, 21]], '#5b5044');
  return sprite(p.outline('#08060a'));
}

/* ---------- Hollowhorn ---------- */

export const STAG_AX = 48, STAG_AY = 42;   // skull anchor inside its sprite

function stagHead() {
  const p = new Px(96, 124), cx = STAG_AX;
  const half = y => lerpTable([[8, 8], [16, 19], [28, 25], [40, 27], [50, 23], [62, 17], [78, 13], [90, 13.5], [100, 14], [108, 11], [114, 5]], y);
  for (const s of [-1, 1]) {                              // torn ears
    p.poly([[cx + s * 20, 24], [cx + s * 34, 14], [cx + s * 46, 20], [cx + s * 40, 25], [cx + s * 43, 30], [cx + s * 34, 31], [cx + s * 24, 36]], '#3d322b');
    p.poly([[cx + s * 24, 27], [cx + s * 34, 19], [cx + s * 40, 22], [cx + s * 30, 29]], '#6a4a40');
  }
  const flesh = (x, y) => (hash(x >> 2, y >> 2, 1) * 0.6 + hash(x >> 1, y >> 1, 2) * 0.4) + (x - cx) / 70 + (y < 34 ? 0.12 : 0) - (y > 70 ? 0.18 : 0) > 0.56;
  p.area(0, 8, 96, 114, (x, y) => Math.abs(x - cx) < half(y) + (hash(y, x > cx ? 1 : 2) - 0.5) * 1.6, (x, y) => {
    const k = (x - cx) / half(y), d = bayer(x, y) - 0.5;
    if (flesh(x, y)) {                                    // hide still clinging on
      const v = 0.55 - Math.abs(k) * 0.8 - (k > 0 ? 0.12 : 0) + d * 0.5 + hash(x, y >> 2) * 0.25;
      return v > 0.45 ? '#6b5444' : v > 0.12 ? '#4b3a31' : v > -0.2 ? '#33372a' : '#211c1a';
    }
    const ridge = 1 - Math.min(1, Math.abs(k + 0.12) * 1.25);
    const v = ridge - (k > 0.45 ? 0.25 : 0) - Math.max(0, y - 88) * 0.012 + d * 0.3;
    return v > 0.72 ? '#e4d8b8' : v > 0.42 ? '#bfae8c' : v > 0.12 ? '#8f7e65' : '#5c4e42';
  });
  for (const s of [-1, 1]) {
    p.limb([[cx + s * 5, 26], [cx + s * 14, 28], [cx + s * 25, 34]], 3.2, 2, s < 0 ? '#d3c4a0' : '#8f7e65');  // brow
    p.ell(cx + s * 14, 38, 7.4, 6, '#070506', s * 0.3);
    p.ell(cx + s * 5, 94, 3, 5.4, '#0d0909', s * -0.3);
    p.limb([[cx + s * 17, 50], [cx + s * 12, 62], [cx + s * 10, 78]], 1.1, 0.6, '#3b3029');
  }
  p.limb([[cx - 3, 12], [cx - 6, 24], [cx - 2, 33], [cx - 5, 46], [cx - 1, 58]], 0.9, 0.5, '#2a211d');        // cracked skull
  p.limb([[cx - 6, 24], [cx - 12, 22]], 0.6, 0.5, '#2a211d');
  for (let i = -4; i <= 4; i++) p.poly([[cx + i * 2.6 - 1.2, 108], [cx + i * 2.6 + 1.2, 108], [cx + i * 2.6, 114 - Math.abs(i) * 0.6]], '#d8cba8');
  p.rim('#f1e7c8', -1, 0);
  return sprite(p.outline('#08060a'), '#cbb9dc');
}

function stagJaw() {
  const p = new Px(40, 40), cx = 20;
  p.poly([[8, 0], [32, 0], [29, 22], [24, 33], [16, 33], [11, 22]], (x, y) => x < 14 ? '#8f7e65' : x > 26 ? '#4a3e35' : y > 28 ? '#6f604f' : '#2a100f');
  for (let i = -3; i <= 3; i++) p.poly([[cx + i * 2.7 - 1.2, 27], [cx + i * 2.7 + 1.2, 27], [cx + i * 2.7, 20]], '#cfc1a0');
  for (let i = 0; i < 6; i++) p.limb([[11 + i * 3.6, 30], [10 + i * 3.8 + hash(i) * 3, 38 + hash(i, 2) * 3]], 1.1, 0.5, '#3b372a');
  return sprite(p.outline('#08060a'));
}

// neck, mane and shoulders: a hillside of wet fur and exposed ribs
const BODY_UP = 110;     // spare height, seen only when he lunges
function stagBody() {
  const w = 300, up = BODY_UP, p = new Px(w, 210 + up), cx = w / 2;
  const half = y => lerpTable([[0, 149], [56, 147], [84, 132], [104, 100], [122, 66], [150, 47], [180, 31], [208, 6]], y - up);
  p.area(0, 0, w, 210 + up, (x, y) => Math.abs(x - cx) < half(y) + Math.sin(x * 0.9 + y * 0.35) * 3 + hash(x >> 1, y >> 3) * 9 - 4, (x, y) => {
    const strand = Math.sin((x - cx) * 0.34 + Math.sin(y * 0.09) * 2 + (x - cx) * y * 0.0007);
    const v = strand * 0.5 - Math.abs(x - cx) / 260 + (hash(x >> 1, y >> 3, 4) - 0.5) * 0.7 + (bayer(x, y) - 0.5) * 0.3 - (y - up) / 700;
    return v > 0.42 ? '#3a342c' : v > 0.08 ? '#28241f' : v > -0.3 ? '#1b1917' : '#121011';
  });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {   // ribs through the hide
    const y = up + 18 + i * 15;
    p.limb([[cx + s * (62 + i * 1), y], [cx + s * (90 - i * 4), y + 4], [cx + s * (112 - i * 9), y + 17]], 3, 1.4, '#0e0c0d');
    p.limb([[cx + s * (62 + i * 1), y - 1], [cx + s * (90 - i * 4), y + 3], [cx + s * (111 - i * 9), y + 15]], 1.6, 0.8, '#77694f');
  }
  p.rim('#4d4538', -1, 0);
  return sprite(p.outline('#08060a'));
}

const CHAR = ['#0a0607', '#3a201a', '#5b2f20', '#c4501c'];
const RIME = ['#0a1018', '#44596a', '#7c97a8', '#d5e6ee'];
const HURT = ['#0a080c', '#d9c9f2', '#d9c9f2', '#ffffff'];

/* ---------- scenery ---------- */

function sky() {
  const c = makeCanvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H);
  const pal = [[14, 15, 17], [19, 21, 22], [25, 28, 27], [32, 34, 31], [41, 41, 35], [52, 49, 41]];
  const mx = 244, my = 118, R = 50;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - mx, (y - my)), smoke = Math.sin(x * 0.02 + Math.sin(y * 0.03) * 2) * 0.35 + Math.sin(y * 0.045 + x * 0.008) * 0.35;
    let v = 3.5 * Math.exp(-d / 150) + 1.1 - y / H * 0.9 + smoke + bayer(x, y);
    let rgb = pal[Math.max(0, Math.min(5, Math.floor(v)))];
    if (d < R) {                                          // a cracked, dying moon
      const pit = hash((x + y * 0.4) >> 3, y >> 3, 8) * 0.5 + hash(x >> 2, y >> 2, 6) * 0.5;
      const crack = Math.abs(x - mx - 8 - Math.sin(y * 0.16) * 7 - (y - my) * 0.35) < 1.5 + (d / R) * 1.6;
      const shade = (x - mx + (y - my) * 0.6) / R + pit * 0.9 + bayer(x, y) * 0.35;
      rgb = crack ? pal[1] : shade > 0.75 ? pal[4] : shade > 0.1 ? [66, 61, 50] : [80, 74, 60];
    }
    const i = (y * W + x) * 4;
    im.data[i] = rgb[0]; im.data[i + 1] = rgb[1]; im.data[i + 2] = rgb[2]; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

// A strip that repeats vertically. Every wobble is a whole number of waves
// per tile, so there is no seam.
function trunks(th, list, pal, seed) {
  const c = makeCanvas(W, th), g = c.getContext('2d');
  const put = (x, y, w, h, col) => { g.fillStyle = col; y = ((y % th) + th) % th; g.fillRect(x, y, w, h); };
  const wrapSegs = (segs, p) => { for (const o of [-th, 0, th]) stampSegs(g, segs.map(s => [s[0], s[1] + o, s[2], s[3] + o, s[4], s[5]]), p); };
  const branchPal = [pal[0], pal[1], pal[2], pal[3]];
  for (const t of list) {
    (t.boughs ?? []).forEach((b, i) => {
      const s = b.side, segs = [];
      let x = t.x + s * t.w * 0.3, y = b.y, r = b.r ?? 6;
      for (let j = 0; j < 6; j++) {
        const nx = x + s * b.len / 6, ny = y - 5 + (hash(i, j, seed) - 0.6) * 20;
        segs.push([x, y, nx, ny, r, r * 0.8]);
        if (j > 1) segs.push([nx, ny, nx + s * 10, ny - 14 + hash(j, i, seed) * 30, r * 0.4, 0.6]);
        x = nx; y = ny; r *= 0.8;
      }
      wrapSegs(segs, branchPal);
      (b.hang ?? []).forEach(h => {
        const q = segs.filter(z => z[4] > 1)[h.at], hx = Math.round(q[0]), hy = Math.round(q[1]);
        put(hx, hy, 1, 1, pal[3]);
        for (let k = 0; k < h.len; k++) put(hx, hy + k, 1, 1, pal[3]);
        const by = hy + h.len;
        if (h.cage) {
          for (let k = 0; k < 22; k++) {
            const hw = k < 5 ? k + 2 : 7;
            for (let xx = -hw; xx <= hw; xx++)
              if (k === 5 || k === 21 || Math.abs(xx) === hw || xx % 4 === 0) put(hx + xx, by + k, 1, 1, pal[3]);
              else if (k > 13) put(hx + xx, by + k, 1, 1, pal[0]);
          }
        } else for (let k = 0; k < 26; k++) {
          const hw = Math.round(lerpTable([[0, 1], [3, 3], [8, 2], [12, 5], [20, 4], [26, 1]], k));
          put(hx - hw, by + k, hw * 2 + 1, 1, pal[0]); put(hx - hw, by + k, 1, 1, pal[3]);
          if (k % 5 === 0) put(hx - hw, by + k, hw * 2, 1, pal[2]);
        }
      });
    });
    for (let y = 0; y < th; y++) {
      const a = y / th * TAU;
      const mid = t.x + Math.sin(a * 2 + t.x) * t.w * 0.1 + Math.sin(a * 5 + t.x * 2) * t.w * 0.04;
      const half = t.w / 2 * (1 + Math.sin(a * 3 + t.w) * 0.1 + Math.sin(a * 11 + t.x) * 0.04);
      const l = Math.round(mid - half), r = Math.round(mid + half);
      for (let x = l; x < r; x++) {
        const k = (x - l) / (r - l);
        const groove = Math.sin(k * t.w * 0.85 + Math.sin(a * 6 + k * 5) * 2.2 + Math.sin(a * 17) * 0.8);
        const v = groove * 0.45 + 0.35 - k * 0.8 + (hash(x, y >> 2, seed) - 0.5) * 0.5;
        put(x, y, 1, 1, x === l ? pal[3] : v > 0.42 ? pal[2] : v > -0.15 ? pal[1] : pal[0]);
      }
    }
    for (const n of t.knots ?? []) for (let yy = -9; yy <= 9; yy++) {
      const hw = Math.sqrt(1 - (yy / 9.5) ** 2) * t.w * 0.14;
      put(Math.round(t.x - hw), n + yy, Math.round(hw * 2), 1, '#080708');
      put(Math.round(t.x - hw) - 1, n + yy, 1, 1, pal[3]);
    }
  }
  return c;
}

function mist() {
  const c = makeCanvas(W, 480), g = c.getContext('2d');
  for (let y = 0; y < 480; y++) for (let x = 0; x < W; x++) {
    const a = y / 480 * TAU;
    const v = Math.sin(a * 2 + Math.sin(x / W * TAU) * 1.4) * 0.5 + Math.sin(a * 5 + x * 0.018) * 0.3 + Math.sin(x * 0.035 + a) * 0.15;
    if (v > 0.38 + bayer(x, y) * 0.75) { g.fillStyle = '#2a2d2a'; g.fillRect(x, y, 1, 1); }
  }
  return c;
}

function buildScene() {
  return {
    sky: sky(),
    layers: [
      { speed: 0.22, img: trunks(960, [
        { x: 40, w: 34, boughs: [{ y: 200, side: 1, len: 60 }] }, { x: 118, w: 22 },
        { x: 196, w: 40, boughs: [{ y: 520, side: -1, len: 60, hang: [{ at: 4, len: 26 }] }, { y: 760, side: 1, len: 70 }] },
        { x: 282, w: 26, boughs: [{ y: 360, side: 1, len: 50 }] }, { x: 338, w: 30 },
      ], ['#141716', '#191d1b', '#1f2320', '#292d28'], 11) },
      { speed: 0.4, img: mist() },
      { speed: 0.62, img: trunks(960, [
        { x: 84, w: 56, knots: [610], boughs: [{ y: 150, side: 1, len: 120, r: 8, hang: [{ at: 4, len: 44 }, { at: 8, len: 20, cage: true }] }, { y: 700, side: -1, len: 80 }] },
        { x: 306, w: 46, knots: [220], boughs: [{ y: 440, side: -1, len: 120, r: 7, hang: [{ at: 6, len: 34, cage: true }] }, { y: 860, side: -1, len: 90, hang: [{ at: 4, len: 30 }] }] },
      ], ['#0d0e0e', '#131514', '#191b19', '#2b2c26'], 23) },
      { speed: CFG.scroll, img: trunks(960, [
        { x: -4, w: 34, knots: [300] }, { x: W + 6, w: 38, knots: [740] },
      ], ['#080708', '#100e0f', '#1b1817', '#3a332b'], 37) },
    ],
  };
}

/* ---------- theme object used by the renderer ---------- */

export function buildGallowwood() {
  const A = {
    crow: [null, FIRE, ICE].map(el => [0, 1, 2].map(f => crow(f, el))),
    husk: [husk(FIRE), husk(ICE)],
    wraith: [0, 1, 2, 3].map(wraith),
    lantern: [lantern(FIRE), lantern(ICE)],
    head: stagHead(), jaw: stagJaw(), body: stagBody(),
    scene: buildScene(),
  };
  const put = (g, s, flash, x, y) => g.drawImage(flash ? s.flash : s.img, Math.round(x), Math.round(y));

  return {
    backdrop(g, scroll) {
      g.drawImage(A.scene.sky, 0, 0);
      for (const L of A.scene.layers) {
        const h = L.img.height, y = Math.floor(scroll * L.speed / CFG.scroll) % h;
        for (let o = y - h; o < H; o += h) g.drawImage(L.img, 0, o);
      }
    },
    enemies: {
      crow(g, e) {
        const row = A.crow[e.el === null ? 0 : e.el + 1], s = row[[0, 1, 2, 1][Math.floor(e.t / 5) % 4]];
        put(g, s, e.flash, e.x - 15, e.y - 10);
      },
      husk(g, e, r) {
        g.fillStyle = '#5f533f'; g.fillRect(Math.round(e.x), -2, 1, Math.max(0, Math.round(e.y) - 24));
        g.fillStyle = '#2c2620'; g.fillRect(Math.round(e.x) + 1, -2, 1, Math.max(0, Math.round(e.y) - 24));
        put(g, A.husk[e.el], e.flash, e.x - 17, e.y - 28);
        if (e.tell) r.tell(g, e.x, e.y + 2, e.tell);
      },
      wraith(g, e, r) {
        put(g, A.wraith[Math.floor(e.t / 9) % 4], e.flash, e.x - 26, e.y - 30);
        g.fillStyle = '#8d8069'; g.fillRect(Math.round(e.lx), Math.round(e.y) - 10, 1, Math.max(1, Math.round(e.ly - e.y)));
        put(g, A.lantern[e.el], 0, e.lx - 8, e.ly - 10);
        if (e.tell) r.tell(g, e.lx, e.ly + 3, e.tell);
      },
      stag(g, e, r) {
        const breathe = Math.sin(e.t * 0.03) * 2, x = Math.round(e.x), y = Math.round(e.y);
        const flash = e.flash && e.t % 4 < 2;
        // the body lags behind the head so its weight shows
        g.drawImage(A.body.img, Math.round(180 + (e.x - 180) * 0.55) - 150, Math.round(y - e.oy * 0.55 - 112 - BODY_UP + breathe));
        // offerings still swinging from the antlers
        for (const [s, ox, oy, len] of [[-1, 62, -48, 34], [1, 88, -40, 26], [1, 48, -50, 44]]) {
          const hx = x + s * ox, sw = Math.sin(e.t * 0.04 + ox) * 4;
          for (let k = 0; k < len; k += 2) { g.fillStyle = '#5f533f'; g.fillRect(Math.round(hx + sw * k / len), y + oy + k, 1, 2); }
          g.fillStyle = '#0a080c'; g.fillRect(Math.round(hx + sw) - 3, y + oy + len, 7, 12);
          g.fillStyle = '#4a4036'; g.fillRect(Math.round(hx + sw) - 2, y + oy + len + 1, 5, 10);
          g.fillStyle = '#7a6a54'; g.fillRect(Math.round(hx + sw) - 2, y + oy + len + 1, 2, 10);
        }
        const hot = e.tell && e.tell.el !== ICE, cold = e.tell && e.tell.el !== FIRE;
        stampSegs(g, antler(e, -1), flash ? HURT : hot && e.t % 8 < 4 ? ['#0a0607', '#6b2a16', '#a8431a', '#ff9a3c'] : CHAR);
        stampSegs(g, antler(e, 1), flash ? HURT : cold && e.t % 8 < 4 ? ['#0a1018', '#6b8ea6', '#a9cfe2', '#ffffff'] : RIME);
        put(g, A.jaw, flash, x - 20, y + 48 + e.jaw * 1.6);
        put(g, A.head, flash, x - STAG_AX, y - STAG_AY);
        // eyes: ember and frost
        const eye = (ox, c, hot2) => {
          g.fillStyle = c[1]; g.fillRect(x + ox - 2, y - 5, 4, 3);
          g.fillStyle = c[0]; g.fillRect(x + ox - 1, y - 5, 2, 2);
          if (hot2) { g.fillStyle = c[1]; g.fillRect(x + ox - 4, y - 4, 8, 1); g.fillRect(x + ox - 1, y - 8, 2, 8); }
        };
        if (!e.dying || e.dyT % 10 < 5) { eye(-14, GLOW[0], hot); eye(14, GLOW[1], cold); }
        if (e.tell) {
          if (e.tell.el !== ICE) r.tell(g, x - 50, y - 51, { el: FIRE, k: e.tell.k });
          if (e.tell.el !== FIRE) r.tell(g, x + 50, y - 51, { el: ICE, k: e.tell.k });
        }
      },
    },
  };
}
