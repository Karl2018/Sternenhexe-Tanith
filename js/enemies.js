import { CFG, FIRE, ICE } from './config.js';

// An enemy is a plain object: { type, x, y, hp, r, alive, t, flash, tell, ... }.
// tell = { el, k } while it is winding up: el is FIRE, ICE or 2 for both,
// and k runs 0..1. The renderer draws the matching shape on its body.
export const BOTH = 2;

const TYPES = {};

export function spawnEnemy(game, type, x, y, extra) {
  const c = CFG.enemies[type];
  const e = {
    type, x, y, hp: c.hp, maxHp: c.hp, r: c.radius, score: c.score,
    alive: true, t: 0, flash: 0, tell: null, ...extra,
  };
  TYPES[type].init?.(e, game);
  game.enemies.push(e);
  return e;
}

export function updateEnemy(e, game) {
  e.t++;
  if (e.flash > 0) e.flash--;
  TYPES[e.type].update(e, game);
}

/* ---------- shot helpers (difficulty is applied here) ---------- */

export function ring(game, x, y, n, speed, el, offset = 0) {
  n = Math.max(3, Math.round(n * game.diff.density));
  for (let i = 0; i < n; i++)
    game.shots.fire(x, y, offset + i / n * Math.PI * 2, speed * game.diff.speed, el);
}

export function fan(game, x, y, angle, n, arc, speed, el) {
  n = Math.max(1, Math.round(n * game.diff.density));
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) - 0.5 : 0;
    game.shots.fire(x, y, angle + k * arc, speed * game.diff.speed, el);
  }
}

export const aim = (game, x, y) => Math.atan2(game.player.y - y, game.player.x - x);

/* ---------- the practice effigy ---------- */

const E = CFG.enemies.effigy;

export const EFFIGY_PATTERNS = [
  {
    name: 'EMBER FANS', tell: FIRE, ...E.patterns.fan,
    run(e, g, t) {
      if (t % this.every === 0) {
        fan(g, e.x, e.y + 8, aim(g, e.x, e.y + 8), this.count, this.arc, this.speed, FIRE);
        g.sfx('enemyShot');
      }
    },
  },
  {
    name: 'SHARD RINGS', tell: ICE, ...E.patterns.rings,
    run(e, g, t) {
      if (t % this.every === 0) {
        ring(g, e.x, e.y, this.count, this.speed, ICE, t / this.every * 0.17);
        g.sfx('enemyShot');
      }
    },
  },
  {
    name: 'TURNING TIDE', tell: FIRE, ...E.patterns.tide,
    run(e, g, t) {
      const n = Math.floor(t / this.every), into = t % this.every;
      if (into === 0) {
        ring(g, e.x, e.y, this.count, this.speed, n % 2 ? ICE : FIRE, n * 0.09);
        g.sfx('enemyShot');
      }
      // show the colour of the next ring well before it leaves
      if (t < this.duration - this.every)
        e.tell = { el: n % 2 ? FIRE : ICE, k: into / this.every };
    },
  },
  {
    name: 'WOVEN ARMS', tell: BOTH, ...E.patterns.weave,
    run(e, g, t) {
      const every = Math.max(2, Math.round(this.every / g.diff.density));
      if (t % every) return;
      for (let i = 0; i < this.arms; i++)
        g.shots.fire(e.x, e.y, Math.PI / 2 + Math.PI / this.arms + t * this.turn + i / this.arms * Math.PI * 2,
          this.speed * g.diff.speed, i % 2 ? ICE : FIRE);
      if (t % (every * 3) === 0) g.sfx('enemyShot');
    },
  },
];

TYPES.effigy = {
  init(e, game) {
    e.pattern = game.stage.nextPattern ?? 0;
    e.phaseT = -E.enterTime - E.tell;
    e.drift = 0;
  },
  update(e, game) {
    if (e.t <= E.enterTime) {
      const k = 1 - e.t / E.enterTime;
      e.y = E.restY - k * k * 150;
    } else {
      e.x = CFG.view.w / 2 + Math.sin(++e.drift * E.driftRate) * E.driftX;
      e.y = E.restY + Math.sin(e.t * 0.035) * 5;
    }
    const p = EFFIGY_PATTERNS[e.pattern];
    const t = e.phaseT++;
    e.tell = t < 0 && t >= -E.tell ? { el: p.tell, k: (t + E.tell) / E.tell } : null;
    if (t >= 0 && t < p.duration) p.run(e, game, t);
    if (t >= p.duration + E.rest) {
      e.pattern = (e.pattern + 1) % EFFIGY_PATTERNS.length;
      e.phaseT = -E.tell;
    }
    game.stage.nextPattern = (e.pattern + 1) % EFFIGY_PATTERNS.length;
  },
};
