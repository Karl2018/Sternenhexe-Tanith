import { CFG, FIRE, ICE } from '../config.js';
import { TYPES, BOTH, ring, fan, aim } from '../enemies.js';
import { Branch } from '../obstacles.js';
import { currentAttack, stepAttack, stepPhase, beginDeath, stepDeath } from './core.js';

/* ---------- HOLLOWHORN, the rotting stag ---------- */

const S = CFG.enemies.stag, A = S.attacks;

// One antler, right-hand side, relative to the skull. Shared by the renderer
// and the collision test. The left antler burns, the right one is frozen.
export const ANTLER = [
  [13, -24, 28, -42, 6.5, 6], [28, -42, 50, -51, 6, 5], [50, -51, 75, -49, 5, 4], [75, -49, 97, -37, 4, 2.8],
  [28, -42, 23, -64, 4, 3], [23, -64, 30, -84, 3, 1],
  [50, -51, 51, -74, 3.8, 2.8], [51, -74, 61, -92, 2.8, 1],
  [75, -49, 84, -68, 3.2, 2.2], [84, -68, 80, -86, 2.2, 1],
  [97, -37, 113, -45, 2.6, 1], [18, -30, 35, -27, 3.4, 1.2],
];
const TIPS = [[30, -84], [61, -92], [80, -86], [113, -45]];

const horn = (e, side) => {
  const r = (e.sway + side * 0.02) * 0.6, c = Math.cos(r), s = Math.sin(r);
  return (x, y) => [e.x + side * x * c - y * s, e.y + side * x * s + y * c];
};
export function antler(e, side) {
  const f = horn(e, side);
  return ANTLER.map(q => [...f(q[0], q[1]), ...f(q[2], q[3]), q[4], q[5]]);
}
const tip = (e, side, i) => horn(e, side)(...TIPS[i % TIPS.length]);

// Each attack: tell = element shown first, run(e, game, t) returns true when done.
const ATTACKS = {
  // burning antler only
  cinder: { tell: FIRE, run(e, g, t) {
    if (t % A.cinder.every === 0) {
      const [x, y] = tip(e, -1, t / A.cinder.every);
      fan(g, x, y, aim(g, x, y), A.cinder.count, A.cinder.arc, A.cinder.speed, FIRE);
      g.sfx('enemyShot');
    }
    return t >= A.cinder.duration;
  } },
  // frozen antler only
  rime: { tell: ICE, run(e, g, t) {
    if (t % A.rime.every === 0) {
      const [x, y] = tip(e, 1, t / A.rime.every);
      ring(g, x, y, A.rime.count, A.rime.speed, ICE, t * 0.013);
      g.sfx('enemyShot');
    }
    return t >= A.rime.duration;
  } },
  // rings by turns, fire then ice
  twin: { tell: FIRE, run(e, g, t) {
    const n = Math.floor(t / A.twin.every), k = t % A.twin.every;
    if (k === 0 && t < A.twin.duration) {
      ring(g, e.x, e.y + 6, A.twin.count, A.twin.speed, n % 2 ? ICE : FIRE, n * 0.11);
      g.sfx('enemyShot');
    }
    if (t < A.twin.duration - A.twin.every) e.tell = { el: n % 2 ? FIRE : ICE, k: k / A.twin.every };
    return t >= A.twin.duration;
  } },
  // tears boughs down while spitting one element
  boughs: { tell: ICE, run(e, g, t) {
    if (t === 0) { g.sfx('roar'); g.shake(CFG.fx.shakeRoar); }
    if (t % A.boughs.branchEvery === 0 && t < A.boughs.duration - 60) {
      const n = t / A.boughs.branchEvery;
      g.obstacles.push(new Branch({ side: (n + e.cycle) % 2 ? 1 : -1, len: 152, kind: 'fall', trigger: 50, y: -6, angle: 0.12, seed: 40 + n }));
    }
    if (t % A.boughs.every === 30) {
      fan(g, e.x, e.y + 40, aim(g, e.x, e.y + 40), A.boughs.count, A.boughs.arc, A.boughs.speed, ICE);
      g.sfx('enemyShot');
    }
    return t >= A.boughs.duration;
  } },
  // rears back, plunges, and splits a ring: fire to the left, ice to the right
  lunge: { tell: BOTH, run(e, g, t) {
    const L = A.lunge;
    if (t < L.windup) { e.oy = -22 * Math.sin(t / L.windup * Math.PI / 2); return false; }
    t -= L.windup;
    if (t === 0) g.sfx('roar');
    if (t < L.dash) { const k = t / L.dash; e.oy = -22 + (L.depth + 22) * k * k; return false; }
    t -= L.dash;
    if (t === 0) {
      e.oy = L.depth; g.shake(CFG.fx.shakeRoar); g.sfx('crack');
      const n = Math.round(L.count * g.diff.density);
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * Math.PI * 2;
        g.shots.fire(e.x, e.y + 10, a, L.speed * g.diff.speed, Math.cos(a) < 0 ? FIRE : ICE);
      }
      g.sfx('enemyShot');
    }
    if (t < L.hold) return false;
    const k = Math.min(1, (t - L.hold) / L.back);
    e.oy = L.depth * (1 - k * k * (3 - 2 * k));
    return k >= 1;
  } },
  // three arms of each element, turning
  weave: { tell: BOTH, run(e, g, t) {
    const W = A.weave;
    if (t % Math.max(3, Math.round(W.every / g.diff.density)) === 0) {
      const x = e.x, y = e.y + 6;
      for (let i = 0; i < W.arms; i++)
        g.shots.fire(x, y, Math.PI / 2 + Math.PI / W.arms + (t * W.turn + i * Math.PI * 2 / W.arms) * (e.cycle % 2 ? -1 : 1),
          W.speed * g.diff.speed, i % 2 ? ICE : FIRE);
      g.sfx('enemyShot');
    }
    return t >= W.duration;
  } },
};

const PHASES = [['cinder', 'rime'], ['twin', 'boughs', 'cinder', 'rime'], ['weave', 'lunge', 'twin', 'lunge']];

TYPES.stag = {
  init(e, game) {
    e.name = 'HOLLOWHORN'; e.title = 'THE GALLOW STAG';
    e.phase = 0; e.step = 0; e.cycle = 0; e.atkT = -S.enterTime - S.tell; e.atkName = null;
    e.immune = true; e.sway = 0; e.oy = 0; e.swayT = 0; e.jaw = 0;
    e.limbs = null;
    game.boss = e;
  },
  update(e, game) {
    if (e.dying) return dying(e, game);
    const intro = Math.min(1, e.t / S.enterTime);
    if (e.t === 60) { game.sfx('roar'); game.shake(CFG.fx.shakeRoar); }
    if (e.t === S.enterTime) e.immune = false;

    const next = currentAttack(e, PHASES);
    const still = next === 'lunge' || next === 'weave' || intro < 1;
    if (!still || e.atkT < 0 && next !== 'lunge') e.swayT++;
    e.sway = Math.sin(e.swayT * S.swayRate);
    e.x = CFG.view.w / 2 + e.sway * S.sway * intro;

    stepAttack(e, game, S, PHASES, ATTACKS);
    e.y = S.restY + e.oy + Math.sin(e.t * 0.03) * 3 - (1 - intro) ** 2 * 260;
    e.jaw = e.tell ? e.tell.k * 7 : Math.max(0, e.jaw - 0.4);
    e.limbs = intro < 1 ? null : [...antler(e, -1), ...antler(e, 1)];
    aflame(e, game);

    stepPhase(e, game, S);
  },
  die: beginDeath,
};

// the antlers never stop burning and smoking
function aflame(e, game) {
  if (e.t % 3) return;
  const [x, y] = tip(e, -1, Math.floor(Math.random() * 4));
  game.particles.add(x, y, (Math.random() - 0.5) * 0.8, -1.2 - Math.random(), 24, 'ember', 2);
  const [a, b] = tip(e, 1, Math.floor(Math.random() * 4));
  game.particles.add(a, b, (Math.random() - 0.5) * 0.5, 0.8, 30, 'frost', 1);
}

function dying(e, game) {
  e.y += 0.12; e.jaw = 7;
  stepDeath(e, game, S, t => {
    const side = t % 22 ? 1 : -1, [x, y] = tip(e, side, t);
    game.particles.burst(x, y, 16, 4, 34, side < 0 ? 'ember' : 'frost', 2);
  });
}
