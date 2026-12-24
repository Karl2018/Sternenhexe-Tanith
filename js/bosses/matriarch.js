import { CFG, FIRE, ICE } from '../config.js';
import { TYPES, ring, fan, aim } from '../enemies.js';
import { Lightning, Cloud } from '../obstacles.js';
import { stepAttack, stepPhase, beginDeath, stepDeath } from './core.js';

/* ---------- WINDSBRAUT, mother of storms ---------- */
// Lightning, wind and feathers: each attack pairs two threats, the last
// phase pairs the hardest ones.

const S = CFG.enemies.matriarch, A = S.attacks, { w: W, h: H } = CFG.view;
const pick = e => (e.cycle % 2 ? ICE : FIRE);
const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

function column(g, x) {
  g.obstacles.push(new Lightning({ x0: x + (180 - x) * 0.12, y0: -10, x1: x, y1: H + 10 }));
}

const ATTACKS = {
  // feathers of one element, thrown from each wing by turns
  plumes: { tell: pick, run(e, g, t) {
    const P = A.plumes;
    if (t % P.every === 0) {
      const x = e.x + (t / P.every % 2 ? 62 : -62), y = e.y + 4;
      fan(g, x, y, aim(g, x, y), P.count, P.arc, P.speed, pick(e));
      g.sfx('enemyShot');
    }
    return t >= P.duration;
  } },
  // three columns of lightning around Tanith, with feathers between
  bolts: { tell: pick, run(e, g, t) {
    const P = A.bolts;
    if (t % P.every === 0 && t < P.duration - 60)
      for (const d of [-1, 0, 1]) { const x = g.player.x + d * P.spread; if (x > 0 && x < W) column(g, x); }
    if (t % P.shotEvery === 22) {
      fan(g, e.x, e.y + 14, aim(g, e.x, e.y), P.count, P.arc, P.speed, pick(e));
      g.sfx('enemyShot');
    }
    return t >= P.duration;
  } },
  // thunderheads on both sides pass bolts across the arena, row by row
  chain: { tell: pick, begin(e, g) {
    const P = A.chain, ttl = S.tell + P.duration;
    const rows = e.cycle % 2 ? [[420, 420], [330, 330], [300, 430], [430, 300]] : [[330, 330], [420, 420], [430, 300], [300, 430]];
    for (const y of [312, 424]) for (const s of [-1, 1])
      g.obstacles.push(new Cloud({ x: s < 0 ? 16 : W - 16, fromX: s < 0 ? -60 : W + 60, y, ttl }));
    rows.forEach(([a, b], i) => g.obstacles.push(new Lightning({ x0: 10, y0: a, x1: W - 10, y1: b, delay: S.tell + P.first + i * P.every })));
  }, run(e, g, t) {
    const P = A.chain;
    if (t % P.ringEvery === 0 && t < P.duration - 60) { ring(g, e.x, e.y + 6, P.count, P.speed, pick(e), t * 0.011); g.sfx('enemyShot'); }
    return t >= P.duration;
  } },
  // the wind drives bands of feathers across: fire, a breath, then ice
  gale: { tell: FIRE, begin(e, g) { g.gust(e.cycle % 2 ? -1 : 1, A.gale.duration - 60); }, run(e, g, t) {
    const P = A.gale, len = P.band + P.gap, n = Math.floor(t / len), k = t % len, d = g.wind?.dir ?? 1;
    const every = Math.max(4, Math.round(P.every / g.diff.density));
    if (t < P.duration - 40 && k < P.band && k % every === 0)
      for (const h of [0, 1]) {
        const x = -d * 60 + noise(t * 3 + h * 7.7) * (W + 40) + (d < 0 ? 0 : -20);
        g.shots.fire(x, -8, Math.PI / 2 - d * 0.42, P.speed * g.diff.speed, n % 2 ? ICE : FIRE);
      }
    if (k === 0) g.sfx('enemyShot');
    if (k >= P.band) e.tell = { el: n % 2 ? FIRE : ICE, k: (k - P.band) / P.gap };
    return t >= P.duration;
  } },
  // leaves the sky, then crosses it along a marked line, shedding a curtain
  dive: { tell: pick, run(e, g, t) {
    const P = A.dive, n = Math.floor(t / P.pass), k = t % P.pass;
    if (t >= P.duration) { e.fly = null; return true; }
    if (n >= 2) { e.away = Math.max(0, 1 - (t - 2 * P.pass) / 28); e.fly = null; return false; }
    e.away = n === 0 && k < 28 ? k / 28 : 1;
    const side = (n + e.cycle) % 2 ? 1 : -1, el = (n + e.cycle) % 2 ? ICE : FIRE;
    const x0 = W / 2 - side * 250, x1 = W / 2 + side * 250, y0 = 150, y1 = 270;
    if (k === 28) {
      g.obstacles.push(new Lightning({ x0, y0, x1, y1, warn: P.warn, strike: P.cross - 5, r: P.radius, wake: true }));
      e.passEl = el;
    }
    const f = k - 28 - P.warn;
    e.fly = null;
    if (k >= 28 && f < 0) e.passTell = { el, k: (k - 28) / P.warn, x: x0 + (x1 - x0) * 0.2, y: y0 + (y1 - y0) * 0.2 };
    else e.passTell = null;
    if (f === 0) g.sfx('shriek');
    if (f >= 0 && f <= P.cross) {
      const q = f / P.cross;
      e.fly = { x: x0 + (x1 - x0) * q, y: y0 + (y1 - y0) * q, side };
      if (f % 2 === 0 && e.fly.x > 4 && e.fly.x < W - 4) g.shots.fire(e.fly.x, e.fly.y + 8, Math.PI / 2, P.fall * g.diff.speed, el);
    }
    return false;
  }, end(e) { e.away = 0; e.fly = null; e.passTell = null; } },
  // rings by turns, while lightning hunts Tanith's column
  tempest: { tell: FIRE, run(e, g, t) {
    const P = A.tempest, n = Math.floor(t / P.every), k = t % P.every, last = P.duration - P.every;
    if (k === 0 && t < last) { ring(g, e.x, e.y + 6, P.count, P.speed, n % 2 ? ICE : FIRE, n * 0.1); g.sfx('enemyShot'); }
    if (t < last - P.every) e.tell = { el: n % 2 ? FIRE : ICE, k: k / P.every };
    if (t % P.boltEvery === 40 && t < last) column(g, g.player.x);
    return t >= P.duration;
  } },
};
const PHASES = [['plumes', 'bolts', 'plumes'], ['gale', 'chain', 'dive', 'bolts'], ['tempest', 'dive', 'gale', 'chain']];

TYPES.matriarch = {
  init(e, game) {
    e.name = 'WINDSBRAUT'; e.title = 'MOTHER OF STORMS';
    e.phase = 0; e.step = 0; e.cycle = 0; e.atkT = -S.enterTime - S.tell; e.atkName = null;
    e.immune = true; e.oy = 0; e.away = 0; e.fly = null; e.passTell = null; e.limbs = null; e.swayT = 0;
    game.boss = e;
  },
  update(e, game) {
    if (e.dying) {
      e.y += 0.5;
      return stepDeath(e, game, S, t => {
        const s = t % 22 ? 1 : -1;
        game.particles.burst(e.x + s * 70, e.y - 10, 18, 4, 44, 'ash', 2);
        if (t % 44 === 0) { game.flash = 4; game.sfx('thunder'); }
      });
    }
    const intro = Math.min(1, e.t / S.enterTime), rise = (1 - intro) ** 2;
    if (e.t === 50) { game.sfx('shriek'); game.sfx('thunder'); game.shake(CFG.fx.shakeRoar); game.flash = 5; }
    if (!e.away) e.swayT++;
    e.x = W / 2 + Math.sin(e.swayT * S.swayRate) * S.sway * intro;
    e.y = S.restY + Math.sin(e.t * 0.04) * 6 - rise * 260 - e.away * e.away * 260;
    e.immune = intro < 1 || e.away > 0.3;
    stepAttack(e, game, S, PHASES, ATTACKS);
    e.limbs = intro < 1 || e.away ? null
      : [-1, 1].map(s => [e.x + s * 18, e.y - 2, e.x + s * 84, e.y - 26, 9, 6]);
    if (stepPhase(e, game, S)) {
      game.obstacles.length = 0;
      if (game.wind) game.wind.t = Math.max(game.wind.t, CFG.wind.announce + game.wind.dur);
      e.away = 0; e.fly = null; e.passTell = null;
    }
  },
  die(e, game) { e.fly = null; e.passTell = null; e.away = 0; beginDeath(e, game); },
};
