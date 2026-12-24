import { CFG, FIRE, ICE } from '../config.js';
import { TYPES, BOTH, ring, fan, aim } from '../enemies.js';
import { Lightning, Spear } from '../obstacles.js';
import { stepAttack, stepPhase, beginDeath, stepDeath } from './core.js';

/* ---------- ASCHENVEIT, keeper of the last oath, and ZWIELICHT his dragon ---------- */
// Phases 1 and 2: (e.x, e.y) is the dragon's head; the knight rides behind it.
// Phase 3: (e.x, e.y) is the knight himself, standing on the fallen dragon.

const S = CFG.enemies.oath, A = S.attacks, { w: W, h: H } = CFG.view;
const FOOT = { ...S, tell: S.onFoot.tell, rest: S.onFoot.rest };
const DOWN = Math.PI / 2;
const other = el => (el === FIRE ? ICE : FIRE);

const spear = (e, g, a, delay = 0) => g.obstacles.push(new Spear({ x: e.kx, y: e.ky, a, delay }));

const ATTACKS = {
  /* ----- phase 1 ----- */
  // one element, swept side to side like a hose; fire and ice take turns
  breath: { tell: e => e.breathEl, run(e, g, t) {
    const B = A.breath;
    if (t % B.every === 0) {
      const a = DOWN + Math.sin(t * B.rate + e.breathPhase) * B.swing;
      fan(g, e.x, e.y + 30, a, B.count, B.arc, B.speed, e.breathEl);
      if (t % 10 === 0) g.sfx('breath');
    }
    if (t % B.spearEvery === 40) spear(e, g, aim(g, e.kx, e.ky));
    e.breathing = t < B.duration ? e.breathEl : null;
    return t >= B.duration;
  }, end(e) { e.breathing = null; e.breathEl = other(e.breathEl); e.breathPhase += Math.PI; } },
  // three spears at a time, with a slow ring between throws
  spears: { tell: e => e.breathEl, run(e, g, t) {
    const P = A.spears, k = t % P.every;
    if (k === 0 && t < P.duration - 40) {
      const a = aim(g, e.kx, e.ky);
      for (const d of [-1, 0, 1]) spear(e, g, a + d * P.spread, Math.abs(d) * 6);
      e.throwT = CFG.spear.warn;
    }
    if (k === 41 && t < P.duration - 40) { ring(g, e.x, e.y + 20, P.count, P.speed, e.breathEl, t * 0.01); g.sfx('enemyShot'); }
    return t >= P.duration;
  } },

  /* ----- phase 2 ----- */
  // alternating rays of fire and ice; every ray changes element after a pause
  lanes: { tell: BOTH, run(e, g, t) {
    const L = A.lanes, len = L.hold + L.gap, n = Math.floor(t / len), k = t % len;
    if (t >= L.duration) { e.breathing = null; return true; }
    if (k < L.hold) {
      e.breathing = BOTH;
      if (t % L.every === 0) {
        const mid = DOWN + Math.sin(t * 0.0085) * L.drift;
        for (let i = 0; i < L.rays; i++)
          g.shots.fire(e.x, e.y + 26, mid + (i / (L.rays - 1) - 0.5) * L.arc, L.speed * g.diff.speed, (i + n) % 2 ? ICE : FIRE);
        g.sfx('enemyShot');
      }
    } else { e.breathing = null; e.tell = { el: BOTH, k: (k - L.hold) / L.gap }; }
    return false;
  }, end(e) { e.breathing = null; } },
  // two streams that cross and part again
  scissors: { tell: BOTH, run(e, g, t) {
    const C = A.scissors;
    if (t % Math.max(4, Math.round(C.every / g.diff.density)) === 0) {
      const s = Math.sin(DOWN + t * C.rate) * C.swing;
      g.shots.fire(e.x - 7, e.y + 28, DOWN + s, C.speed * g.diff.speed, FIRE);
      g.shots.fire(e.x + 7, e.y + 28, DOWN - s, C.speed * g.diff.speed, ICE);
      if (t % 12 === 0) g.sfx('breath');
    }
    if (t % 110 === 50) spear(e, g, aim(g, e.kx, e.ky));
    e.breathing = t < C.duration ? BOTH : null;
    return t >= C.duration;
  } },
  // climbs away, then crosses the whole screen along a marked lane
  sweep: { tell: BOTH, run(e, g, t) {
    const P = A.sweep, n = Math.floor(t / P.pass), k = t % P.pass, up = 36;
    e.fly = null; e.passTell = null;
    if (t >= P.duration) { e.away = 0; return true; }
    if (n >= 2) { e.away = Math.max(0, 1 - (t - 2 * P.pass) / 44); return false; }
    e.away = n === 0 && k < up ? k / up : 1;
    if (k < up) return false;
    if (k === up) {
      const side = (n + e.cycle) % 2 ? 1 : -1, y = Math.max(210, Math.min(400, g.player.y));
      e.lane = { side, y, el: (n + e.cycle) % 2 ? ICE : FIRE };
      g.obstacles.push(new Lightning({ x0: W / 2 - side * 290, y0: y, x1: W / 2 + side * 290, y1: y, warn: P.warn, strike: P.cross - 7, r: P.radius, wake: true }));
      g.sfx('roar');
    }
    const { side, y, el } = e.lane, f = k - up - P.warn;
    if (f < 0) e.passTell = { el, k: (k - up) / P.warn, x: side > 0 ? 24 : W - 24, y };
    else if (f <= P.cross) {
      const x = W / 2 + side * (-290 + 580 * f / P.cross);
      e.fly = { x, y, side };
      if (f === 4) { g.sfx('gust'); g.shake(CFG.fx.shakeRoar); }
      if (f % 3 === 0 && x > 6 && x < W - 6) g.shots.fire(x, 100, DOWN, P.fall * g.diff.speed, el);
    }
    return false;
  }, end(e) { e.away = 0; e.fly = null; e.passTell = null; } },

  /* ----- phase 3: the knight ----- */
  // wide cuts, one element after the other
  cleave: { tell: e => e.breathEl, begin: stride, run(e, g, t) {
    const C = A.cleave, n = Math.floor(t / C.every), k = t % C.every, last = C.duration - C.every;
    const el = n % 2 ? other(e.breathEl) : e.breathEl;
    if (k === 0 && t < last + 1) {
      fan(g, e.x, e.y + 10, aim(g, e.x, e.y), C.count, C.arc, C.speed, el);
      e.swing = 16; e.swingSide = n % 2 ? 1 : -1;
      g.sfx('slash');
    }
    if (t < last) e.tell = { el: other(el), k: k / C.every };
    return t >= C.duration;
  }, end(e) { e.breathEl = other(e.breathEl); } },
  // a ring cut into quarters, turning an eighth each time
  cross: { tell: BOTH, begin: stride, run(e, g, t) {
    const C = A.cross;
    if (t % C.every === 0 && t < C.duration - 30) {
      const n = Math.round(C.count * g.diff.density), turn = t / C.every;
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * Math.PI * 2;
        g.shots.fire(e.x, e.y + 6, a + turn * Math.PI / 4, C.speed * g.diff.speed, Math.floor(a / (Math.PI / 2)) % 2 ? ICE : FIRE);
      }
      e.swing = 16; e.swingSide = turn % 2 ? 1 : -1;
      g.sfx('slash');
    }
    return t >= C.duration;
  } },
  // cuts drawn in the air first, then made; the last ones cross
  slashes: { tell: e => e.breathEl, begin: stride, run(e, g, t) {
    const C = A.slashes;
    if (t % C.every === 0 && t < C.duration - 90) {
      const n = t / C.every, a = [0.35, -0.35, 0.9, -0.9, 0, 1.25, -1.25][(n + e.cycle) % 7], p = g.player;
      const c = Math.cos(a) * C.reach, s = Math.sin(a) * C.reach;
      g.obstacles.push(new Lightning({ x0: p.x - c, y0: p.y - s, x1: p.x + c, y1: p.y + s, warn: C.warn, strike: C.strike, r: C.radius, slash: n % 2 }));
      e.swing = 16; e.swingSide = n % 2 ? 1 : -1;
    }
    if (t % 60 === 30 && t < C.duration - 60) { fan(g, e.x, e.y + 10, aim(g, e.x, e.y), 5, 1.2, 2, e.breathEl); g.sfx('enemyShot'); }
    return t >= C.duration;
  }, end(e) { e.breathEl = other(e.breathEl); } },
  // everything he has left
  storm: { tell: BOTH, begin(e) { e.goalX = W / 2; }, run(e, g, t) {
    const V = A.storm;
    if (t % Math.max(4, Math.round(V.every / g.diff.density)) === 0) {
      for (let i = 0; i < V.arms; i++)
        g.shots.fire(e.x, e.y + 6, DOWN + Math.PI / V.arms + (t * V.turn + i * Math.PI * 2 / V.arms) * (e.cycle % 2 ? -1 : 1), V.speed * g.diff.speed, i % 2 ? ICE : FIRE);
      g.sfx('enemyShot');
    }
    e.spin = true;
    return t >= V.duration;
  }, end(e) { e.spin = false; } },
};
function stride(e) { e.goalX = W / 2 + [-82, 74, 0, 90, -60][e.cycle % 5]; }

const PHASES = [
  ['breath', 'spears'],
  ['lanes', 'sweep', 'scissors', 'spears'],
  ['cleave', 'slashes', 'cross', 'storm'],
];

TYPES.oath = {
  init(e, game) {
    e.name = 'ASCHENVEIT'; e.title = 'KEEPER OF THE LAST OATH';
    e.phase = 0; e.step = 0; e.cycle = 0; e.atkT = -S.enterTime - S.tell; e.atkName = null;
    e.immune = true; e.oy = 0; e.away = 0; e.swayT = 0; e.limbs = null; e.fly = null; e.passTell = null;
    e.breathEl = FIRE; e.breathPhase = 0; e.breathing = null; e.throwT = 0; e.swing = 0; e.swingSide = 1; e.spin = false;
    e.onFoot = false; e.falling = false; e.fallT = 0; e.goalX = W / 2;
    e.bx = W / 2; e.by = -200; e.kx = W / 2; e.ky = -100;
    game.boss = e;
  },
  update(e, game) {
    if (e.dying) return dying(e, game);
    if (e.throwT > 0) e.throwT--;
    if (e.swing > 0) e.swing--;
    if (e.falling) return fall(e, game);
    if (e.onFoot) return onFoot(e, game);

    const intro = Math.min(1, e.t / S.enterTime), rise = (1 - intro) ** 2;
    if (e.t === 30) game.sfx('gust');
    if (e.t === 110) { game.sfx('roar'); game.shake(CFG.fx.shakeRoar); }
    if (!e.away) e.swayT++;
    const sw = Math.sin(e.swayT * S.swayRate) * intro, gone = e.away * e.away * 330;
    e.bx = W / 2 + sw * S.sway * 0.35;
    e.by = 78 + Math.sin(e.t * 0.035) * 5 - rise * 300 - gone;
    e.x = W / 2 + sw * S.sway;
    e.y = S.headY + Math.sin(e.t * 0.035 + 0.8) * 6 - rise * 340 - gone;
    e.kx = e.bx + 2; e.ky = e.by - 18;
    e.immune = intro < 1 || e.away > 0.2;
    stepAttack(e, game, S, PHASES, ATTACKS);
    e.limbs = intro < 1 || e.away ? null : [[e.bx, e.by + 10, e.x, e.y - 20, 34, 14]];
    if (intro >= 1 && stepPhase(e, game, S)) {
      game.obstacles.length = 0;
      e.away = 0; e.fly = null; e.passTell = null; e.breathing = null;
      game.checkpoint = 1 + e.phase;          // a continue resumes at this phase
      if (e.phase === 2) {
        e.falling = true; e.fallT = 0; e.immune = true; e.harmless = true; e.limbs = null; e.tell = null;
        e.fromY = e.y; game.music = null; game.sfx('kill');
      }
    }
  },
  die(e, game) { beginDeath(e, game); game.say('THE KING IS DEAD, KNIGHT. HE HAS BEEN DEAD A HUNDRED YEARS.', 300); },
};

// The dragon drops past Tanith; she follows it down to a broken summit.
export const PEAK_RISE = 560;
function fall(e, game) {
  const t = ++e.fallT, T = S.fallTime;
  game.scroll -= Math.sin(Math.min(1, t / T) * Math.PI) * 9;
  if (t < 130) {
    const d = (t / 130) ** 2 * 620;
    e.y = e.fromY + d; e.by = 78 + d; e.ky = e.by - 18; e.x += Math.sin(t * 0.7) * 1.5;
    if (t % 7 === 0) {
      const s = t % 14 ? 1 : -1;
      game.particles.burst(e.bx + s * 40, e.by + 30, 12, 4, 40, s > 0 ? 'frost' : 'ember', 2);
      game.shake(3); if (t % 21 === 0) game.sfx('killMid');
    }
  } else {
    e.onFoot = true;
    const k = Math.min(1, (t - 130) / (T - 140));
    e.peak = PEAK_RISE * (1 - k) ** 2;
    e.x = W / 2; e.y = S.onFoot.y + e.peak; e.r = S.onFoot.radius;
  }
  if (t === T - 40) { game.shake(9); game.sfx('slam'); game.sfx('thunder'); game.say('ONE OF THEM IS STILL STANDING.', 150); }
  if (t < T) return;
  e.falling = false; e.peak = 0; e.immune = false; e.harmless = false;
  e.step = 0; e.atkT = -FOOT.tell - 50;
  game.music = 'oath3';
}

function onFoot(e, game) {
  e.x += (e.goalX - e.x) * 0.075;
  e.y = S.onFoot.y + Math.sin(e.t * 0.05) * 1.5;
  e.kx = e.x; e.ky = e.y;
  game.scroll -= CFG.scroll * 0.55;        // the summit holds still, only the clouds drift
  stepAttack(e, game, FOOT, PHASES, ATTACKS);
  smoulder(e, game);
}
// what is left of the dragon: one side burns, the other freezes
function smoulder(e, game) {
  if (e.t % 4) return;
  const x = Math.random() * 150;
  game.particles.add(10 + x, 118 + Math.random() * 30, (Math.random() - 0.5) * 0.6, -1.3 - Math.random(), 30, 'ember', 2);
  game.particles.add(W - 10 - x, 118 + Math.random() * 30, (Math.random() - 0.5) * 0.4, 0.5, 34, 'frost', 1);
}

function dying(e, game) {
  smoulder(e, game);
  if (e.dyT === 150) game.say('THEN LET IT BE ENOUGH.', 170);
  stepDeath(e, game, S, t => {
    if (t < 220) game.particles.burst(e.x + (Math.random() - 0.5) * 20, e.y, 8, 2.6, 46, t % 22 ? 'ember' : 'frost', 2);
  });
}
