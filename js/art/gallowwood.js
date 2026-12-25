import { CFG, FIRE, ICE } from '../config.js';
import { Px, sprite, makeCanvas, bayer, hash, lerpTable, stampSegs } from './pixel.js';
import { CHOIR, PANE, IRON, WAX, INK, glass, iron, rod, halves, wax } from './choir.js';
import { antler } from '../bosses/stag.js';

const { w: W, h: H } = CFG.view;
const TAU = Math.PI * 2;
export const GLOW = [['#ffc247', '#ff7417', '#7a2408'], ['#f2fcff', '#8fd2ff', '#2b5f8f']];

/* ---------- Hollowhorn ---------- */

export const STAG_AX = 48, STAG_AY = 42;   // skull anchor inside its sprite

function stagHead() {
  const p = new Px(96, 124), cx = STAG_AX;
  const half = y => lerpTable([[8, 8], [16, 19], [28, 25], [40, 27], [50, 23], [62, 17], [78, 13], [90, 13.5], [100, 14], [108, 11], [114, 5]], y);
  for (const s of [-1, 1]) {                              // ears of leaded glass
    p.poly([[cx + s * 20, 24], [cx + s * 34, 13], [cx + s * 47, 18], [cx + s * 38, 31], [cx + s * 24, 36]], glass(s < 0 ? FIRE : ICE, 6, 3, 0, 0, PANE));
    rod(p, [[cx + s * 20, 24], [cx + s * 34, 13], [cx + s * 47, 18]], 1, 0.5);
  }
  p.area(0, 8, 96, 114, (x, y) => Math.abs(x - cx) < half(y), wax(cx, 30, 8, 106));
  // a tall window let into the brow, one light each side
  p.poly([[cx, 6], [cx + 12, 20], [cx + 11, 36], [cx, 48], [cx - 11, 36], [cx - 12, 20]], IRON[1]);
  p.poly([[cx, 9], [cx + 10, 21], [cx + 9, 35], [cx, 45], [cx - 9, 35], [cx - 10, 21]], halves(cx, 6, 5, PANE));
  for (const s of [-1, 1]) {
    rod(p, [[cx, 7], [cx + s * 11, 20], [cx + s * 10, 36], [cx, 47]], 0.9);
    p.limb([[cx + s * 8, 30], [cx + s * 16, 28], [cx + s * 26, 34]], 3, 1.8, iron(cx + s * 10));                    // brow band
    p.ell(cx + s * 14, 38, 7.4, 6, '#070506', s * 0.3);
    p.ell(cx + s * 5, 94, 3, 5.4, '#0d0909', s * -0.3);
    const [hi, mid, lo] = GLOW[s < 0 ? FIRE : ICE];                                                              // tears run the length of the face
    p.limb([[cx + s * 14, 43], [cx + s * 12.5, 58], [cx + s * 10, 74]], 1.7, 0.7, lo); p.limb([[cx + s * 14, 43], [cx + s * 12.5, 57], [cx + s * 11, 66]], 0.8, 0.5, mid); p.set(cx + s * 14, 45, hi);
    p.limb([[cx + s * 22, 47], [cx + s * 15, 66], [cx + s * 13, 88], [cx + s * 13.5, 102]], 1.6, 1, IRON[2]);         // iron cage of the mask
  }
  for (const y of [70, 84]) rod(p, [[cx - half(y), y - 2], [cx, y + 2], [cx + half(y), y - 2]], 1);
  p.limb([[cx - 1, 48], [cx + 2, 58], [cx - 1, 68]], 0.7, 0.5, INK);
  for (let i = -4; i <= 4; i++) p.poly([[cx + i * 2.6 - 1.2, 108], [cx + i * 2.6 + 1.2, 108], [cx + i * 2.6, 114 - Math.abs(i) * 0.6]], IRON[3]);
  p.rim(WAX[3], -1, 0);
  return sprite(p.outline(INK));
}

function stagJaw() {
  const p = new Px(40, 40), cx = 20;
  p.poly([[8, 0], [32, 0], [29, 22], [24, 33], [16, 33], [11, 22]], (x, y) => x < 14 || x > 26 || y > 28 ? iron(cx)(x, y) : '#170a10');
  for (let i = -3; i <= 3; i++) p.poly([[cx + i * 2.7 - 1.2, 28], [cx + i * 2.7 + 1.2, 28], [cx + i * 2.7, 20]], WAX[2]);
  for (let i = 0; i < 6; i++) p.limb([[11 + i * 3.6, 31], [11 + i * 3.6, 35 + hash(i, 2) * 5]], 1.2, 0.5, WAX[i & 1 ? 1 : 2]);   // wax drips for a beard
  return sprite(p.outline(INK));
}

// neck, mane and shoulders: a hillside of wet fur and exposed ribs
const BODY_UP = 110;     // spare height, seen only when he lunges
function stagBody() {
  const w = 300, up = BODY_UP, p = new Px(w, 210 + up), cx = w / 2;
  const half = y => lerpTable([[0, 149], [56, 147], [84, 132], [104, 100], [122, 66], [150, 47], [180, 31], [208, 6]], y - up);
  const pane = halves(cx, 13, 21);
  p.area(0, 0, w, 210 + up, (x, y) => Math.abs(x - cx) < half(y), (x, y) => y - up > 176 + (hash(x >> 2, 3) - 0.5) * 26 ? null : pane(x, y));
  // a choir's worth of iron ribs arching off one spine
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const y = i * 38 - 30, reach = Math.min(148, half(y + 60));
      rod(p, [[cx + s * 4, y], [cx + s * reach * 0.45, y + 8], [cx + s * reach * 0.82, y + 34], [cx + s * reach * 0.98, y + 74]], 2.4, 1.2);
    }
    const rim = []; for (let y = 0; y <= 180 + up; y += 12) rim.push([cx + s * (half(y) - 1), y]);
    rod(p, rim, 2.2, 1.4);
    for (let i = 0; i < 6; i++) { const y = up + 62 + i * 20, x = cx + s * (half(y - up + up) - 1); p.limb([[x, y], [x + s * 3, y - 14 - (i & 1) * 6]], 2.2, 0.5, IRON[2]); }
  }
  rod(p, [[cx, 0], [cx, 170 + up]], 3.4, 2);
  // stubs of candle burned down along the shoulders, long since cold
  for (let i = 0; i < 14; i++) { const x = 26 + i * 19, y = up + 26 + Math.abs(i - 6.5) * 3; if (Math.abs(x - cx) > 40) { p.limb([[x, y], [x, y - 7 - hash(i, 6) * 6]], 2, 1.7, WAX[1]); p.limb([[x - 1, y], [x - 1, y - 6]], 0.6, 0.6, WAX[2]); p.limb([[x + 1, y], [x + 1, y + 5 + hash(i, 9) * 7]], 1, 0.5, WAX[0]); } }
  return sprite(p.outline(INK));
}

const CHAR = [INK, '#5a1a10', '#a03a16', '#e88a40'];
const RIME = [INK, '#1f4c70', '#4a90b8', '#cfeefa'];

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
    crow: CHOIR.crow(), husk: CHOIR.husk(), wraith: CHOIR.wraith(), lantern: CHOIR.lantern(),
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
        put(g, A.wraith[e.el][Math.floor(e.t / 9) % 4], e.flash, e.x - 26, e.y - 30);
        g.fillStyle = '#8d8069'; g.fillRect(Math.round(e.lx), Math.round(e.y) - 10, 1, Math.max(1, Math.round(e.ly - e.y)));
        put(g, A.lantern[e.el], 0, e.lx - 8, e.ly - 10);
        if (e.tell) r.tell(g, e.lx, e.ly + 3, e.tell);
      },
      stag(g, e, r) {
        const breathe = Math.sin(e.t * 0.03) * 2, x = Math.round(e.x), y = Math.round(e.y);
        // the body lags behind the head so its weight shows
        g.drawImage(A.body.img, Math.round(180 + (e.x - 180) * 0.55) - 150, Math.round(y - e.oy * 0.55 - 112 - BODY_UP + breathe));
        // offerings still swinging from the antlers
        for (const [s, ox, oy, len] of [[-1, 62, -48, 34], [1, 88, -40, 26], [1, 48, -50, 44]]) {
          const hx = x + s * ox, sw = Math.sin(e.t * 0.04 + ox) * 4;
          for (let k = 0; k < len; k += 2) { g.fillStyle = '#5f533f'; g.fillRect(Math.round(hx + sw * k / len), y + oy + k, 1, 2); }
          g.fillStyle = '#0a080c'; g.fillRect(Math.round(hx + sw) - 3, y + oy + len, 7, 12);
          g.fillStyle = '#36303f'; g.fillRect(Math.round(hx + sw) - 2, y + oy + len + 1, 5, 10);
          g.fillStyle = '#8a8294'; g.fillRect(Math.round(hx + sw) - 2, y + oy + len + 1, 2, 10);
        }
        const hot = e.tell && e.tell.el !== ICE, cold = e.tell && e.tell.el !== FIRE;
        stampSegs(g, antler(e, -1), hot && e.t % 8 < 4 ? ['#0a0607', '#6b2a16', '#a8431a', '#ff9a3c'] : CHAR);
        stampSegs(g, antler(e, 1), cold && e.t % 8 < 4 ? ['#0a1018', '#6b8ea6', '#a9cfe2', '#ffffff'] : RIME);
        put(g, A.jaw, false, x - 20, y + 48 + e.jaw * 1.6);
        put(g, A.head, false, x - STAG_AX, y - STAG_AY);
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
