import { CFG, FIRE, ICE } from './config.js';

// An enemy is a plain object: { type, x, y, hp, r, alive, t, flash, tell, ... }.
// tell = { el, k } while it is winding up: el is FIRE, ICE or 2 for both,
// and k runs 0..1. The renderer draws the matching shape on its body.
export const BOTH = 2;

// The element an enemy is weak to, or null. Something holding both elements,
// or neither, has no weakness.
export function weakness(e) {
  const el = e.now ?? e.el;
  return el === FIRE ? ICE : el === ICE ? FIRE : null;
}

export const TYPES = {};

export function spawnEnemy(game, type, x, y, extra) {
  const c = CFG.enemies[type];
  const e = {
    type, x, y, hp: c.hp, maxHp: c.hp, r: c.radius, score: c.score,
    alive: true, t: 0, vx: 0, vy: 0, flash: 0, tell: null, ...extra,
  };
  TYPES[type].init?.(e, game);
  game.enemies.push(e);
  return e;
}

export function updateEnemy(e, game) {
  e.t++;
  if (e.flash > 0) e.flash--;
  const x = e.x, y = e.y;
  TYPES[e.type].update(e, game);
  e.vx = e.x - x; e.vy = e.y - y;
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

const farEnough = (game, x, y) =>
  Math.hypot(game.player.x - x, game.player.y - y) > CFG.enemies.minAimDistance;

/* ---------- The Gallowwood ---------- */

// Crows fly fixed paths, so a swarm reads as one ribbon. `el` null = unarmed.
//   cross: in from one side, dipping across the screen
//   dive:  down from the top in a slow weave
const K = CFG.enemies.crow;
TYPES.crow = {
  init(e) { e.x0 = e.x; e.y0 = e.y; e.el ??= null; e.path ??= 'cross'; e.dip ??= 110; },
  update(e, game) {
    const t = e.t;
    if (e.path === 'cross') {
      e.x = e.x0 - e.side * t * K.sideSpeed;
      e.y = e.y0 + Math.sin(Math.min(1, t * K.sideSpeed / 400) * Math.PI) * e.dip;
      if (t * K.sideSpeed > 440) e.alive = false;
    } else {
      e.y = e.y0 + t * K.diveSpeed;
      e.x = e.x0 + Math.sin(t * 0.045 + (e.phase ?? 0)) * 34;
      if (e.y > CFG.view.h + 20) e.alive = false;
    }
    if (e.el !== null && t === e.fireAt && e.y > 8 && farEnough(game, e.x, e.y)) {
      game.shots.fire(e.x, e.y, aim(game, e.x, e.y), K.shotSpeed * game.diff.speed, e.el);
      game.sfx('enemyShot');
    }
  },
};

// A bark-wrapped bundle let down on a rope. One element for its whole life.
const U = CFG.enemies.husk;
TYPES.husk = {
  init(e) { e.x0 = e.x; e.restY = e.y; e.y = -40; e.shot ??= 'fan'; e.delay ??= 0; e.stay ??= U.stay; },
  update(e, game) {
    const t = e.t, inT = Math.min(1, t / U.dropTime), out = Math.max(0, t - U.dropTime - e.stay);
    e.y = e.restY - (1 - inT) ** 2 * (e.restY + 40) - out * out * 0.03;
    e.x = e.x0 + Math.sin(t * 0.03 + e.x0) * 9;
    e.tell = null;
    if (out > 0) { if (e.y < -40) e.alive = false; return; }
    const c = t - U.dropTime - e.delay;
    if (c < 0) return;
    const k = c % U.every;
    if (k < U.tell) e.tell = { el: e.el, k: k / U.tell };
    if (k === U.tell && farEnough(game, e.x, e.y)) {
      if (e.shot === 'fan') fan(game, e.x, e.y + 2, aim(game, e.x, e.y), U.fan.count, U.fan.arc, U.fan.speed, e.el);
      else ring(game, e.x, e.y + 2, U.ring.count, U.ring.speed, e.el, c * 0.01);
      game.sfx('enemyShot');
    }
  },
};

// Drifts with a swinging lantern that changes element between bursts. The
// flame inside changes first, then it fires.
const R = CFG.enemies.wraith;
TYPES.wraith = {
  init(e) { e.x0 = e.x; e.restY = e.y; e.y = -50; e.el ??= FIRE; e.cycle = 0; e.delay ??= 0; e.stay ??= R.stay; e.flip ??= 1; },
  update(e, game) {
    const t = e.t, out = Math.max(0, t - R.enterTime - e.stay), inT = Math.min(1, t / R.enterTime);
    e.y = e.restY - (1 - inT) ** 2 * (e.restY + 50) + Math.sin(t * 0.04) * 6 * inT - out * out * 0.03;
    e.x = e.x0 + Math.sin(t * 0.014) * 46 * e.flip;
    e.lx = e.x + 15 + Math.sin(t * 0.05) * 3; e.ly = e.y + 14;
    e.tell = null;
    if (out > 0) { if (e.y < -50) e.alive = false; return; }
    const c = t - R.enterTime - e.delay;
    if (c < 0) return;
    const len = R.tell + R.volleys * R.every + R.rest, k = c % len;
    if (k === 0 && c > 0) e.el = e.el === FIRE ? ICE : FIRE;
    if (k === 0) game.sfx('omen');
    if (k < R.tell) e.tell = { el: e.el, k: k / R.tell };
    else if ((k - R.tell) % R.every === 0 && k < len - R.rest && farEnough(game, e.lx, e.ly)) {
      fan(game, e.lx, e.ly, aim(game, e.lx, e.ly), R.fan.count, R.fan.arc, R.fan.speed, e.el);
      game.sfx('enemyShot');
    }
  },
};

/* ---------- The Sunken Bastion ---------- */

// Empty plate armour with a greatsword. Stalks sideways to stay above Tanith;
// the blade takes on an element, then cleaves. Alternates every swing.
const M = CFG.enemies.armour;
TYPES.armour = {
  init(e) { e.restY = e.y; e.y = -50; e.el ??= FIRE; e.delay ??= 0; e.stay ??= M.stay; e.swing = 0; },
  update(e, game) {
    const t = e.t, inT = Math.min(1, t / M.enterTime), out = Math.max(0, t - M.enterTime - e.stay);
    e.y = e.restY - (1 - inT) ** 2 * (e.restY + 50) + Math.sin(t * 0.05) * 3 * inT - out * out * 0.03;
    if (e.swing > 0) e.swing--;
    e.tell = null;
    if (out > 0) { if (e.y < -50) e.alive = false; return; }
    const c = t - M.enterTime - e.delay;
    if (c < 0) return;
    const k = c % M.every;
    if (k === 0 && c > 0) e.el = e.el === FIRE ? ICE : FIRE;
    if (k < M.tell) {
      e.tell = { el: e.el, k: k / M.tell };
      e.x += Math.max(-M.stalk, Math.min(M.stalk, game.player.x - e.x));
      e.x = Math.max(40, Math.min(CFG.view.w - 40, e.x));
      return;
    }
    const C = M.cleave, w = (k - M.tell) / C.gap;
    if (w === Math.floor(w) && w < C.waves) {
      if (w === 0) { e.swing = 24; game.sfx('clank'); e.aim = aim(game, e.x, e.y); }
      if (farEnough(game, e.x, e.y)) fan(game, e.x, e.y + 14, e.aim, C.count - w, C.arc, C.speed, e.el);
    }
  },
};

// Sits on a ledge as dead stone, cracks open, then dives where Tanith was.
const G = CFG.enemies.gargoyle;
TYPES.gargoyle = {
  init(e) { e.wake ??= G.wake; e.awake = false; },
  update(e, game) {
    const k = e.t - e.wake;
    e.tell = null;
    if (k < G.tell) {
      e.y += CFG.scroll;
      if (k === 0) game.sfx('stone');
      if (k >= 0) e.tell = { el: e.el, k: k / G.tell };
      return;
    }
    if (!e.awake) {
      e.awake = true;
      const a = aim(game, e.x, e.y);
      e.dx = Math.cos(a) * G.swoop; e.dy = Math.sin(a) * G.swoop;
      if (farEnough(game, e.x, e.y)) fan(game, e.x, e.y, a, G.fan.count, G.fan.arc, G.fan.speed, e.el);
      game.sfx('caw');
    }
    e.x += e.dx; e.y += e.dy;
    if (e.x < -30 || e.x > CFG.view.w + 30 || e.y > CFG.view.h + 30 || e.y < -40) e.alive = false;
  },
};

// Bolted to the underside of a wall and carried along by it.
const Q = CFG.enemies.turret;
TYPES.turret = {
  init(e) { e.delay ??= 60; this.update(e, null); },
  update(e, game) {
    e.x = e.wall.rect[0] + e.ox; e.y = e.wall.rect[3] + 7;
    if (!game) return;
    e.tell = null;
    if (!e.wall.alive) { e.alive = false; return; }
    const c = e.t - e.delay;
    if (c < 0 || e.y < 14) return;
    const k = c % Q.every;
    if (k < Q.tell) { if (e.y < Q.lowest) e.tell = { el: e.el, k: k / Q.tell }; e.armed = e.y < Q.lowest; return; }
    if (!e.armed) return;
    if (k === Q.tell) e.aim = aim(game, e.x, e.y);
    const n = (k - Q.tell) / Q.gap;
    if (n === Math.floor(n) && n < Q.burst && farEnough(game, e.x, e.y)) {
      game.shots.fire(e.x, e.y + 6, e.aim, Q.speed * game.diff.speed, e.el);
      game.sfx('enemyShot');
    }
  },
};

/* ---------- The Weeping Sky ---------- */

// Hovers and throws feathers, then folds her wings and drops on Tanith.
const Y = CFG.enemies.harpy;
TYPES.harpy = {
  init(e) { e.x1 = e.x; e.restY = e.y; e.x0 = e.x + (e.side ?? 0) * 150; e.y = -40; e.delay ??= 0; e.hover ??= Y.hover; },
  update(e, game) {
    const t = e.t, k = Math.min(1, t / Y.enterTime), h = t - Y.enterTime;
    e.tell = null;
    if (h < e.hover) {
      e.x = e.x0 + (e.x1 - e.x0) * k * (2 - k) + Math.sin(Math.max(0, h) * 0.022) * 34;
      e.y = e.restY - (1 - k) ** 2 * (e.restY + 40) + Math.sin(t * 0.06) * 5;
      const c = h - e.delay;
      if (c < 0) return;
      const q = c % Y.every;
      if (q < Y.tell) e.tell = { el: e.el, k: q / Y.tell };
      if (q === Y.tell && farEnough(game, e.x, e.y)) {
        fan(game, e.x, e.y + 8, aim(game, e.x, e.y), Y.fan.count, Y.fan.arc, Y.fan.speed, e.el);
        game.sfx('enemyShot');
      }
      return;
    }
    // rears up, aims, then falls in a straight line
    const d = h - e.hover;
    if (d < Y.diveWarn) { e.y -= 0.5; e.folding = true; return; }
    if (d === Y.diveWarn) {
      const a = aim(game, e.x, e.y);
      e.dx = Math.cos(a) * Y.dive; e.dy = Math.max(1.2, Math.sin(a) * Y.dive);
      game.sfx('shriek');
    }
    e.x += e.dx; e.y += e.dy;
    if (e.y > CFG.view.h + 30 || e.x < -40 || e.x > CFG.view.w + 40) e.alive = false;
  },
};

// Drifts down in a slow corkscrew and pulses.
const V = CFG.enemies.wisp;
TYPES.wisp = {
  init(e) { e.x0 = e.x; e.turn ??= 1; e.phase ??= 0; e.delay ??= 40; },
  update(e, game) {
    const a = e.t * 0.032 * e.turn + e.phase;
    e.x = e.x0 + Math.sin(a) * 44;
    e.y = -20 + e.t * V.speed * 0.62 + Math.cos(a) * 26;
    e.tell = null;
    const c = e.t - e.delay;
    if (c >= 0 && e.y > 10 && e.y < 260) {
      const k = c % V.every;
      if (k < V.tell) e.tell = { el: e.el, k: k / V.tell };
      if (k === V.tell && farEnough(game, e.x, e.y)) { ring(game, e.x, e.y, V.ring.count, V.ring.speed, e.el, e.t * 0.05); game.sfx('enemyShot'); }
    }
    if (e.y > CFG.view.h + 30) e.alive = false;
  },
};

// Crosses high up, breathing a curtain of one element, then the other.
const Z = CFG.enemies.wyvern;
TYPES.wyvern = {
  init(e) { e.dir = -e.side; e.x = CFG.view.w / 2 + e.side * 240; e.restY = e.y; e.el ??= FIRE; e.start = 60; },
  update(e, game) {
    e.x += e.dir * Z.speed * (e.t < 60 ? 2 : 1);
    e.y = e.restY + Math.sin(e.t * 0.035) * 9;
    e.mx = e.x + e.dir * 34; e.my = e.y + 6;
    e.tell = null;
    if (e.dir * (e.x - CFG.view.w / 2) > 250) { e.alive = false; return; }
    const c = e.t - e.start;
    if (c < 0 || e.mx < 6 || e.mx > CFG.view.w - 6) return;
    const len = Z.tell + Z.breath + Z.rest, k = c % len;
    e.now = Math.floor(c / len) % 2 ? 1 - e.el : e.el;
    if (k === 0) game.sfx('omen');
    if (k < Z.tell) e.tell = { el: e.now, k: k / Z.tell };
    else if (k < Z.tell + Z.breath && (k - Z.tell) % Z.every === 0 && farEnough(game, e.mx, e.my)) {
      fan(game, e.mx, e.my, Math.PI / 2 + Math.sin(k * 0.09) * 0.7, Z.fan.count, Z.fan.arc, Z.fan.speed, e.now);
      game.sfx('enemyShot');
    }
  },
};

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
