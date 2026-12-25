import { CFG, FIRE, ICE } from '../config.js';
import { Px, sprite, makeCanvas, bayer, hash, lerpTable } from './pixel.js';
import { CHOIR, PANE, DIM, IRON, WAX, glass, iron, rod, halves, rose, wax } from './choir.js';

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
  const half = y => lerpTable([[40, 84], [90, 80], [130, 62], [170, 44], [205, 20], [225, 4]], y);
  const pane = halves(cx, 10, 41), S = ['#131218', '#211f28', '#2f2c38', '#474252'];
  const stone = (x, y) => S[Math.min(3, brick(x, y, 16, 9, 17, -Math.abs(x - cx) / 420))];
  // a church front with nothing behind it, hanging in shards below
  p.area(0, 40, w, h, (x, y) => Math.abs(x - cx) < half(y) && (y < 176 || (x + Math.floor(y / 9) * 5) % 17 > (y - 176) / 4), (x, y) => {
    const u = ((x - cx) % 20 + 20) % 20, arch = 62 + Math.abs(u - 10) * 1.2;
    if (y > 150) return pane(x, y);
    return y > arch && y < 142 && u > 3 && u < 17 ? pane(x, y) : stone(x, y);
  });
  for (let i = -3; i <= 3; i++) { const x = cx + i * 20; rod(p, [[x, 46], [x, lerpTable([[0, 196], [3, 140]], Math.abs(i))]], 1.5, 0.8); }
  for (const y of [58, 144]) rod(p, [[cx - half(y), y], [cx + half(y), y]], 1.6);
  // shoulders are two spires, one snapped
  for (const s of [-1, 1]) {
    const tx = cx + s * 94, snap = (x, y) => s > 0 && y < 30 + Math.sin(x * 0.7) * 5 + (x - tx) * 0.5;
    p.area(tx - 40, 0, tx + 40, 128, (x, y) => !snap(x, y) && Math.abs(x - tx) < (y < 44 ? 3 + (y - 2) * 0.66 : 31 - Math.max(0, y - 104) * 1.1), stone);
    p.poly([[tx, 54], [tx + 15, 74], [tx + 15, 104], [tx - 15, 104], [tx - 15, 74]], IRON[1]);
    p.poly([[tx, 58], [tx + 12, 75], [tx + 12, 101], [tx - 12, 101], [tx - 12, 75]], glass(s < 0 ? FIRE : ICE, 8, 12, 0, 0, DIM));
    rod(p, [[tx, 56], [tx, 103]], 1); rod(p, [[tx - 14, 82], [tx + 14, 82]], 0.8);
    for (const e of [-1, 1]) { rod(p, [[tx + e * 30, 108], [tx + e * 30, 46]], 1.6, 1.2); if (s < 0) p.poly([[tx + e * 30 - 4, 46], [tx + e * 30 + 4, 46], [tx + e * 30, 24]], IRON[2]); }
    for (let y = 10; y < 44; y += 8) for (const e of [-1, 1]) { const x = tx + e * (3 + (y - 2) * 0.66); if (!snap(x, y)) p.limb([[x, y], [x + e * 4, y - 3]], 1.2, 0.5, IRON[2]); }
  }
  rose(p, cx, 112, 27, DIM, 14);
  p.rim(IRON[3], -1, 0); p.rim(IRON[3], 0, -1);
  return sprite(p.outline(INK));
}

const HX = 40, HY = 42;
function head() {
  const p = new Px(80, 84), cx = HX;
  // mitre of iron and glass, cracked on one side
  p.poly([[cx, 0], [cx + 20, 13], [cx + 28, 26], [cx + 26, 58], [cx + 15, 72], [cx - 15, 72], [cx - 26, 58], [cx - 28, 26], [cx - 20, 13]], iron(cx));
  p.poly([[cx, 4], [cx + 15, 15], [cx + 19, 26], [cx - 19, 26], [cx - 15, 15]], halves(cx, 6, 9, PANE));
  for (const s of [-1, 1]) {
    rod(p, [[cx, 3], [cx + s * 17, 15], [cx + s * 22, 27]], 1);
    p.poly([[cx + s * 25, 30], [cx + s * 37, 12], [cx + s * 34, 40], [cx + s * 26, 56]], IRON[2]); p.limb([[cx + s * 27, 34], [cx + s * 36, 15]], 0.7, 0.4, IRON[3]);
  }
  // the face: a great death mask, its eyes long since cut out
  p.area(16, 24, 64, 84, (x, y) => Math.abs(x - cx) < lerpTable([[25, 18], [34, 21], [50, 20], [62, 15], [74, 10], [81, 5]], y), wax(cx, 26, 24, 60));
  rod(p, [[cx - 21, 28], [cx, 25], [cx + 21, 28]], 1.5);
  for (const s of [-1, 1]) {
    p.poly([[cx + s * 4, 38], [cx + s * 18, 34], [cx + s * 19, 43], [cx + s * 8, 46]], INK);
    p.limb([[cx + s * 4, 36], [cx + s * 19, 32]], 1.2, 0.8, WAX[0]);
    const G = GLOW[s < 0 ? FIRE : ICE]; p.limb([[cx + s * 12, 46], [cx + s * 12, 62]], 1.5, 0.7, G[2]); p.limb([[cx + s * 12, 46], [cx + s * 12, 56]], 0.7, 0.5, G[1]);
  }
  p.poly([[cx - 1.6, 40], [cx + 1.6, 40], [cx + 3.4, 55], [cx - 3.4, 55]], (x) => x < cx ? WAX[3] : WAX[0]);
  p.ell(cx, 66, 6, 7, INK); for (let i = -2; i <= 2; i++) p.limb([[cx + i * 2.6, 59], [cx + i * 2.6, 74]], 0.5, 0.5, IRON[3]);     // mouth barred shut
  p.limb([[cx + 7, 26], [cx + 10, 33], [cx + 6, 37]], 0.7, 0.6, INK); p.limb([[cx + 14, 48], [cx + 17, 58]], 0.6, 0.5, INK);
  for (let i = -3; i <= 3; i++) if (i) p.limb([[cx + i * 3, 76], [cx + i * 3, 79 + hash(i + 9) * 4]], 1.1, 0.5, WAX[1]);
  p.rim(IRON[3], -1, 0);
  return sprite(p.outline(INK));
}

function fist() {
  const p = new Px(56, 54), cx = 28;
  p.poly([[13, 0], [43, 0], [47, 16], [9, 16]], iron(cx)); rod(p, [[10, 14], [46, 14]], 1.6);
  p.poly([[8, 17], [48, 17], [51, 34], [44, 46], [12, 46], [5, 34]], wax(cx, 40, 10, 44));
  for (let i = 0; i < 4; i++) {                              // four folded wax fingers, ringed in iron
    const x = 13 + i * 10;
    p.limb([[x, 26], [x, 44]], 4.8, 4.2, wax(x + 2, 12, 20, 34)); rod(p, [[x - 4, 33], [x + 4, 33]], 1); p.limb([[x + 5, 24], [x + 5, 46]], 0.6, 0.6, INK);
  }
  p.ell(cx, 22, 6.5, 5, IRON[1]); p.ell(cx, 22, 4.8, 3.6, halves(cx, 4, 3, PANE));                    // relic set in the back of the hand
  p.rim(WAX[3], -1, 0);
  return sprite(p.outline(INK));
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
    armour: CHOIR.armour(), gargoyle: CHOIR.gargoyle(), turret: CHOIR.turret(),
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
            g.fillStyle = k & 1 ? '#2d2a35' : '#8a8294';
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
