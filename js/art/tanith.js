import { Px, hash } from './pixel.js';

// Tanith from behind and above, hunched along a gnarled broom. Every frame is
// posed by numbers, so hair and cloak swing against the way she is moving.
export const TW = 68, TH = 90, CHEST_X = 34, CHEST_Y = 39;
const OY = 13, MID = CHEST_Y - OY;     // poses are drawn on their own ruler, chest at MID
export const FLUTTER = 4;             // wind frames per pose
export const BANKS = [-1, -0.5, 0, 0.5, 1];

// One sole, heel first, big toe on the inner side. Mirrored for the other foot.
const SOLE = [
  '..slsd...', '.slppsd..', '.sppppd..', '.sppppd..', '.ssppsd..', '..sllsd..', '..sllsd..', '..sllssd.',
  '.ssllssd.', '.sppppsd.', 'sppppppsd', 'sppppppsd', 'ssppppssd', 'ddddddsll', 'll.l.l.ls', 'll.l.s...', 'ls.......',
];

const C = {
  ink: '#08060c', cloak: '#0f0c14', cloakM: '#1a1623', cloakL: '#2c2539', rim: '#6d6088',
  star: '#b9b2dc', hatD: '#15111d', hat: '#241d32', hatL: '#43375c', band: '#7e4cc0', buckle: '#c9b27a',
  skin: '#d2a07c', skinD: '#96664c', skinL: '#edc6a0', sole: '#c27a62',
  robeD: '#24172c', robe: '#38253f', robeL: '#553a5e', trim: '#8a744c', trimD: '#5c4b34',
  hair: ['#4f2a22', '#74402f', '#966049', '#61332a', '#b3a79c'],
  wood: '#6b4a2e', woodL: '#a27a4c', woodD: '#3f2a1c', straw: '#8a6f42', strawD: '#5a4529', strawL: '#b0945c',
};

const SOLE_TONES = { s: C.skin, l: C.skinL, d: C.skinD, p: C.sole };

function frame({ bank = 0, ph = 0, pose = 'fly', dissolve = 0 }) {
  const p = new Px(TW, TH), cx = CHEST_X, w = ph / FLUTTER * Math.PI * 2;
  const flare = pose === 'switch', hurt = pose === 'hit';
  // body axis: the head tips into the turn, everything behind trails
  const X = y => cx + (y < MID ? bank * (MID - y) * 0.2
    : -bank * (y - MID) * 0.36 + Math.sin(w + y * 0.16) * (y - MID) * 0.035);
  const at = (dx, y) => [X(y) + dx, y + OY];

  // the broom: a long crooked shaft reaching well past her hat
  p.limb([at(2.6, -11), at(0.2, -5), at(-1.2, 4), at(0.8, 16), at(-0.4, 30), at(0.6, 48)], 1.7, 2, C.wood);
  p.limb([at(2, -10), at(-0.4, -5), at(-1.8, 4), at(0.2, 16), at(-1, 30), at(0, 48)], 0.7, 0.7, C.woodL);
  p.limb([at(0.2, -4), at(-3.8, -7.6)], 1.1, 0.5, C.woodD);
  for (let i = -5; i <= 5; i++) {
    const tip = 72 + (i & 1) * 2.4 - Math.abs(i) * 1.3 + Math.sin(w + i) * 0.9;
    p.limb([at(i * 0.4, 51), at(i * 0.8, 58), at(i * 0.85, tip)], 1.4, 0.6, [C.strawD, C.straw, C.strawL][(i + 6) % 3]);
  }
  for (const y of [50.5, 53.5]) p.limb([at(-2.8, y), at(3.2, y)], 1, 1, y < 52 ? C.band : C.woodD);

  // the soles of her bare feet, trailing either side of the bristles
  for (const sd of [-1, 1]) {
    const kick = Math.sin(w + sd * 1.4) * 1.1, sp = hurt ? 3 : flare ? 1 : 0;
    const [fx, fy] = at(sd * (9.6 + sp) + kick * 0.4, 51 + kick * 0.6).map(Math.round);
    const px = [];
    SOLE.forEach((row, r) => {
      const slip = Math.round(-bank * r * 0.2);
      for (let c = 0; c < row.length; c++) if (row[c] !== '.') px.push([fx + sd * (c - 4) + slip, fy + r, SOLE_TONES[row[c]]]);
    });
    // inked all round, so skin and toes stay clear of the straw
    for (const [x, y] of px) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.set(x + dx, y + dy, C.ink);
    for (const [x, y, tone] of px) p.set(x, y, tone);
  }

  // long robe, gathered over the broom and falling to her ankles
  const rw = flare ? 1.15 : hurt ? 1.1 : 1;
  const rHalf = y => (8.5 + (y - 28) * 0.21) * (1 + (rw - 1) * Math.min(1, (y - 28) / 20));
  const rl = [], rr = [], rh = [];
  for (let y = 28; y <= 49; y += 3) { rl.push(at(-rHalf(y), y)); rr.unshift(at(rHalf(y), y)); }
  for (let n = 0; n <= 12; n++) {
    const k = n / 6 - 1;
    rh.push(at(k * rHalf(50), 51 + Math.sin(w + n * 1.1) * 0.9 + (n % 3 === 1 ? 2 : 0) + (1 - Math.abs(k)) * 1.5));
  }
  p.poly([...rl, ...rh, ...rr], (x, py) => {
    const y = py - OY, k = (x - X(y)) / rHalf(y);
    const fold = Math.sin(k * 7.5 + Math.sin(w + y * 0.1) * 0.35) - Math.abs(k) * 0.25;
    if (y > 48.8 + (1 - Math.abs(k)) * 1.5 && y < 50 + (1 - Math.abs(k)) * 1.5) return fold > -0.4 ? C.trim : C.trimD;
    return Math.abs(k) < 0.1 ? C.robeD : fold > 0.5 ? C.robeL : fold > -0.4 ? C.robe : C.robeD;
  });

  // cloak with a torn hem
  const wide = flare ? 1.5 : hurt ? 1.2 : 1;
  const half = y => (y < 18 ? 5 : y < 26 ? 5 + (y - 18) * 0.75 : 11 + (y - 26) * 0.22) * (y > 24 ? 1 + (wide - 1) * Math.min(1, (y - 24) / 10) : 1);
  const edge = [];
  for (let y = 17; y <= 38; y += 3) edge.push(at(-half(y) - (y > 30 ? hash(y, 1) * 2 : 0), y));
  const hem = [];
  for (let i = 0; i <= 10; i++) {
    const k = i / 5 - 1, tear = i % 2 ? 0 : 5 + hash(i, 7) * 6;
    const y = 35 + tear * 0.7 + k * k * 4 + Math.sin(w + i * 1.3) * 1.3;
    hem.push(at(k * half(38) * (0.98 + 0.1 * Math.sin(w + i)), y));
  }
  const right = [];
  for (let y = 38; y >= 17; y -= 3) right.push(at(half(y) + (y > 30 ? hash(y, 2) * 2 : 0), y));
  p.poly([...edge, ...hem, ...right], (x, py) => {
    const y = py - OY, k = (x - X(y)) / half(y);
    const fold = Math.sin(k * 9 + y * 0.12 + Math.sin(w) * 0.5);
    return fold > 0.55 ? C.cloakL : fold > -0.35 ? C.cloakM : C.cloak;
  });
  for (const [sx, sy] of [[-7, 27], [6, 29], [-9, 33], [9, 34], [-4, 31], [7, 24]]) {
    const [x, y] = at(sx * wide, sy), c = (sx + ph) % 3 ? C.star : '#7d76a4';
    p.set(x, y, c);
    if (sx % 2 === 0) { p.set(x - 1, y, '#5c5480'); p.set(x + 1, y, '#5c5480'); p.set(x, y - 1, '#5c5480'); p.set(x, y + 1, '#5c5480'); }
  }

  // arms: gripping the broom, or flung wide to turn the shield
  for (const s of [-1, 1]) {
    const pts = flare ? [at(s * 6, 20), at(s * 13, 18), at(s * 18, 11)] : hurt ? [at(s * 6, 20), at(s * 14, 23), at(s * 17, 30)]
      : [at(s * 6, 20), at(s * 11.5, 11), at(s * 1.8, s < 0 ? -0.5 : -3)];
    p.limb(pts, 2.8, 1.8, C.cloakM);
    p.limb([pts[1], [pts[1][0] + (pts[2][0] - pts[1][0]) * 0.6, pts[1][1] + (pts[2][1] - pts[1][1]) * 0.6]], 1, 0.8, C.cloakL);
    p.ell(pts[2][0], pts[2][1], 1.9, 1.9, C.skin);
    p.set(pts[2][0] - 1, pts[2][1] - 1, C.skinL);
  }

  // long hair, thrown by the wind
  for (let i = 0; i < 9; i++) {
    const s = i - 4, len = 14 + hash(i, 3) * 9, lift = flare ? 7 : hurt ? 5 : 0;
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      const k = j / 5, y = 16 + len * k - lift * k * k;
      pts.push([X(y) + s * (0.95 + k * (0.55 + lift * 0.14)) - bank * k * k * 5 + Math.sin(w - k * 4 + i * 0.8) * 1.9 * k, y + OY]);
    }
    p.limb(pts, 1.5, 0.5, C.hair[[0, 3, 1, 2, 4, 1, 2, 3, 0][i]]);
  }

  // wide crooked hat; when she banks, a hard profile shows under the brim
  const hy = 14 + OY + (hurt ? 2 : 0), hx = X(14) + (hurt ? 3 : 0), tilt = bank * 0.22 + (hurt ? 0.35 : -0.06);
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
  const keep = new Set([...C.hair, C.skin, C.skinL, C.skinD, C.straw, C.strawL, C.strawD, C.trim, C.sole]);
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
