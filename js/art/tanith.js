import { Px, hash } from './pixel.js';

// Tanith from behind and above, hunched along a gnarled broom. Every frame is
// posed by numbers, so hair and cloak swing against the way she is moving.
export const TW = 60, TH = 66, CHEST_X = 30, CHEST_Y = 26;
export const FLUTTER = 4;             // wind frames per pose
export const BANKS = [-1, -0.5, 0, 0.5, 1];

const C = {
  ink: '#08060c', cloak: '#0f0c14', cloakM: '#1a1623', cloakL: '#2c2539', rim: '#6d6088',
  star: '#b9b2dc', hatD: '#15111d', hat: '#241d32', hatL: '#43375c', band: '#7e4cc0', buckle: '#c9b27a',
  skin: '#d2a07c', skinD: '#96664c', skinL: '#edc6a0',
  hair: ['#4f2a22', '#74402f', '#966049', '#61332a', '#b3a79c'],
  wood: '#6b4a2e', woodL: '#a27a4c', woodD: '#3f2a1c', straw: '#a98f5e', strawD: '#6e5a38', strawL: '#d6bf88',
};

function frame({ bank = 0, ph = 0, pose = 'fly', dissolve = 0 }) {
  const p = new Px(TW, TH), cx = CHEST_X, w = ph / FLUTTER * Math.PI * 2;
  const flare = pose === 'switch', hurt = pose === 'hit';
  // body axis: the head tips into the turn, everything behind trails
  const X = y => cx + (y < CHEST_Y ? bank * (CHEST_Y - y) * 0.2
    : -bank * (y - CHEST_Y) * 0.36 + Math.sin(w + y * 0.16) * (y - CHEST_Y) * 0.035);
  const at = (dx, y) => [X(y) + dx, y];

  // broom
  p.limb([at(1, 1), at(-0.5, 8), at(0.8, 16), at(-0.4, 30), at(0.6, 48)], 1.5, 1.7, C.wood);
  p.limb([at(0.6, 2), at(-1, 8), at(0.3, 16), at(-0.9, 30), at(0, 48)], 0.6, 0.6, C.woodL);
  p.limb([at(1, 5), at(4, 2.5)], 1, 0.5, C.woodD);
  for (let i = -4; i <= 4; i++) {
    const tip = 62 + (i & 1) * 2 - Math.abs(i) + Math.sin(w + i) * 0.8;
    p.limb([at(i * 0.4, 49), at(i * 1.1, 55), at(i * 1.5, tip)], 1.4, 0.6, [C.strawD, C.straw, C.strawL][(i + 6) % 3]);
  }
  p.limb([at(-2, 49.5), at(2.4, 49.5)], 0.9, 0.9, C.band);

  // bare legs and feet trailing behind
  for (const s of [-1, 1]) {
    const kick = Math.sin(w + s) * 0.8, sp = hurt ? 4 : 0;
    const knee = at(s * (4 + sp * 0.5), 41), ankle = at(s * (6.4 + sp) + kick, 50), toe = at(s * (7.4 + sp) + kick, 55.5);
    p.limb([knee, ankle], 2.4, 1.5, C.skinD);
    p.limb([[knee[0] - 0.5, knee[1]], [ankle[0] - 0.5, ankle[1]]], 1.6, 0.9, C.skin);
    p.limb([ankle, toe], 1.8, 2, C.skin);
    p.set(ankle[0] - 1, ankle[1], C.skinL);
    p.set(toe[0] - 1, toe[1] + 1, C.skinL); p.set(toe[0] + 1, toe[1] + 1, C.skinD);
  }

  // cloak with a torn hem
  const wide = flare ? 1.5 : hurt ? 1.2 : 1;
  const half = y => (y < 18 ? 5 : y < 26 ? 5 + (y - 18) * 0.75 : 11 + (y - 26) * 0.22) * (y > 24 ? 1 + (wide - 1) * Math.min(1, (y - 24) / 10) : 1);
  const edge = [];
  for (let y = 17; y <= 38; y += 3) edge.push([X(y) - half(y) - (y > 30 ? hash(y, 1) * 2 : 0), y]);
  const hem = [];
  for (let i = 0; i <= 10; i++) {
    const k = i / 5 - 1, tear = i % 2 ? 0 : 5 + hash(i, 7) * 6;
    const y = 38 + tear + (1 - k * k) * 3 + Math.sin(w + i * 1.3) * 1.2;
    hem.push([X(y) + k * half(38) * 1.05, y]);
  }
  const right = [];
  for (let y = 38; y >= 17; y -= 3) right.push([X(y) + half(y) + (y > 30 ? hash(y, 2) * 2 : 0), y]);
  p.poly([...edge, ...hem, ...right], (x, y) => {
    const k = (x - X(y)) / half(y);
    const fold = Math.sin(k * 9 + y * 0.12 + Math.sin(w) * 0.5);
    return fold > 0.55 ? C.cloakL : fold > -0.35 ? C.cloakM : C.cloak;
  });
  for (const [sx, sy] of [[-7, 27], [5, 30], [-3, 35], [9, 36], [-10, 37], [2, 40], [7, 24]]) {
    const x = X(sy) + sx * wide, c = (sx + ph) % 3 ? C.star : '#7d76a4';
    p.set(x, sy, c);
    if (sx % 2 === 0) { p.set(x - 1, sy, '#5c5480'); p.set(x + 1, sy, '#5c5480'); p.set(x, sy - 1, '#5c5480'); p.set(x, sy + 1, '#5c5480'); }
  }

  // arms: gripping the broom, or flung wide to turn the shield
  for (const s of [-1, 1]) {
    const pts = flare ? [at(s * 6, 20), at(s * 13, 18), at(s * 18, 11)] : hurt ? [at(s * 6, 20), at(s * 14, 23), at(s * 17, 30)]
      : [at(s * 6, 20), at(s * 11, 15), at(s * 5, 7)];
    p.limb(pts, 2.8, 1.8, C.cloakM);
    p.limb([pts[1], [pts[1][0] + (pts[2][0] - pts[1][0]) * 0.6, pts[1][1] + (pts[2][1] - pts[1][1]) * 0.6]], 1, 0.8, C.cloakL);
    p.ell(pts[2][0], pts[2][1], 1.9, 1.9, C.skin);
    p.set(pts[2][0] - 1, pts[2][1] - 1, C.skinL);
  }

  // long hair, thrown by the wind
  for (let i = 0; i < 9; i++) {
    const s = i - 4, len = 17 + hash(i, 3) * 10, lift = flare ? 7 : hurt ? 5 : 0;
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      const k = j / 5, y = 16 + len * k - lift * k * k;
      pts.push([X(y) + s * (0.95 + k * (0.55 + lift * 0.14)) - bank * k * k * 5 + Math.sin(w - k * 4 + i * 0.8) * 1.9 * k, y]);
    }
    p.limb(pts, 1.5, 0.5, C.hair[[0, 3, 1, 2, 4, 1, 2, 3, 0][i]]);
  }

  // wide crooked hat; when she banks, a hard profile shows under the brim
  const hy = 14 + (hurt ? 2 : 0), hx = X(hy) + (hurt ? 3 : 0), tilt = bank * 0.22 + (hurt ? 0.35 : -0.06);
  if (Math.abs(bank) > 0.6 && !hurt) {
    const s = Math.sign(bank);
    p.ell(hx + s * 5, hy + 3, 3, 2.8, C.skinD);
    p.ell(hx + s * 5.5, hy + 2.8, 2.3, 2.1, C.skin);
    p.set(hx + s * 8.2, hy + 3, C.skin);
    p.set(hx + s * 6.4, hy + 2.6, '#efe6ff');
  }
  p.ell(hx, hy + 0.8, 13.5, 4.9, C.hatD, tilt);
  p.ell(hx, hy, 13.5, 4.3, C.hat, tilt);
  p.ell(hx - 2, hy - 1, 9.5, 2.4, C.hatL, tilt);
  const lean = bank * 1.5 + Math.sin(w) * 0.6;
  p.limb([[hx, hy - 1], [hx + 0.6, hy - 5], [hx + 2.6 + lean, hy - 9], [hx + 7 + lean * 2, hy - 11], [hx + 10.5 + lean * 2, hy - 8.4]], 6.6, 0.8, C.hatD);
  p.limb([[hx - 0.8, hy - 1], [hx - 0.4, hy - 5], [hx + 1.7 + lean, hy - 9.2], [hx + 6 + lean * 2, hy - 11.4]], 5.2, 0.7, C.hat);
  p.limb([[hx - 3, hy - 2.5], [hx - 1.6, hy - 6], [hx + 1 + lean, hy - 9.8]], 1.5, 0.6, C.hatL);
  p.limb([[hx - 6, hy - 1.8], [hx, hy - 0.8], [hx + 6, hy - 2]], 1.1, 1.1, C.band);
  p.set(hx, hy - 1.6, C.buckle); p.set(hx + 1, hy - 1.6, C.buckle); p.set(hx, hy - 0.6, C.buckle);

  // cold rim light so the black cloak never sinks into the background
  const keep = new Set([...C.hair, C.skin, C.skinL, C.skinD, C.straw, C.strawL, C.strawD]);
  const lit = (x, y) => keep.has(p.get(x, y)) ? null : C.rim;
  p.rim(lit, -1, 0);
  p.outline(C.ink);

  // death: she comes apart into ash from the broom upward
  if (dissolve > 0) {
    const q = new Px(TW, TH);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const c = p.get(x, y), n = hash(x >> 1, y >> 1, 5) * 0.55 + (1 - y / TH) * 0.45;
      if (c && n > dissolve) q.set(x, y - (n < dissolve + 0.12 ? 3 : 0), n < dissolve + 0.1 ? '#8d857c' : c);
    }
    return q;
  }
  return p;
}

export function buildTanith() {
  const T = { fly: [], sw: [], hit: null, hitFlash: null, death: [] };
  for (const bank of BANKS) {
    const row = [];
    for (let ph = 0; ph < FLUTTER; ph++) row.push(frame({ bank, ph }).canvas());
    T.fly.push(row);
  }
  for (let ph = 0; ph < FLUTTER; ph++) T.sw.push(frame({ ph, pose: 'switch' }).canvas());
  const h = frame({ pose: 'hit' });
  T.hit = h.canvas(); T.hitFlash = h.canvas('#efe4c8');
  for (let i = 0; i < 8; i++) T.death.push(frame({ pose: 'hit', dissolve: i / 8 }).canvas());
  return T;
}
