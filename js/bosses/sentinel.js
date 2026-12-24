import { CFG, FIRE, ICE } from '../config.js';
import { TYPES, BOTH, ring, fan, aim } from '../enemies.js';
import { Wall } from '../obstacles.js';
import { stepAttack, stepPhase, beginDeath, stepDeath } from './core.js';

/* ---------- GRAUWACHT, the drowned sentinel ---------- */
// Three loose blocks hang in the arena. It drags them into a new arrangement
// before each attack, so cover is never where it was.

const S = CFG.enemies.sentinel, A = S.attacks, { w: W, h: H } = CFG.view;

const LAYOUTS = [
  [[24, 268], [270, 268], [147, -70]],
  [[56, 236], [238, 236], [147, 300]],
  [[6, 300], [100, 246], [288, 300]],
  [[288, 300], [194, 246], [6, 300]],
  [[90, 268], [204, 268], [147, -70]],
];
const OPEN = [[-90, 268], [W + 24, 268], [147, -70]];

function arrange(e, layout) {
  if (e.blocks.every(b => b.settled)) e.blocks.forEach((b, i) => b.moveTo(...layout[i], S.moveTime));
}
const shuffle = e => arrange(e, LAYOUTS[e.layout++ % LAYOUTS.length]);
const pick = e => (e.cycle % 2 ? ICE : FIRE);

const ATTACKS = {
  // a wide sweep of one element: match it, or stand behind a block
  gaze: { tell: pick, begin: shuffle, run(e, g, t) {
    if (t % A.gaze.every === 0) {
      fan(g, e.x, e.y + 4, aim(g, e.x, e.y), A.gaze.count, A.gaze.arc, A.gaze.speed, pick(e));
      g.sfx('enemyShot');
    }
    return t >= A.gaze.duration;
  } },
  // pillars ram in from alternate sides at Tanith's height
  slam: { tell: pick, begin: e => arrange(e, OPEN), run(e, g, t) {
    const P = A.slam;
    if (t % P.every === 0 && t < P.duration - 60) {
      const side = t / P.every % 2 ? 1 : -1, w = P.reach + 30, warn = CFG.walls.warn;
      const y = Math.max(280, Math.min(400, g.player.y - P.height / 2));
      g.obstacles.push(new Wall({
        kind: 'pillar', x: side < 0 ? -w + 8 : W - 8, y, w, h: P.height, vy: 0, ttl: warn + P.strike + P.hold + P.retreat + 6,
        moves: [{ at: warn, dx: -side * (P.reach - 8), time: P.strike }, { at: warn + P.strike + P.hold, dx: side * (P.reach + 40), time: P.retreat, quiet: true }],
      }));
    }
    if (t % P.shotEvery === 20) {
      fan(g, e.x, e.y + 4, aim(g, e.x, e.y), P.count, P.arc, P.speed, pick(e));
      g.sfx('enemyShot');
    }
    return t >= P.duration;
  } },
  // the fists fire by turns: left is fire, right is ice
  twin: { tell: FIRE, begin: shuffle, run(e, g, t) {
    const T = A.twin, n = Math.floor(t / T.turn), k = t % T.turn, h = n % 2;
    if (t >= T.duration) return true;
    if (k < T.wait) e.handTell = { i: h, el: h ? ICE : FIRE, k: k / T.wait };
    else if ((k - T.wait) % T.every === 0 && k < T.turn - 10) {
      const [x, y] = e.hands[h];
      fan(g, x, y + 12, aim(g, x, y), T.count, T.arc, T.speed, h ? ICE : FIRE);
      g.sfx('enemyShot');
    }
    if (n === 2 && k === 0) shuffle(e);
    return false;
  } },
  // the side walls close in while rings change element by turns
  press: { tell: FIRE, begin(e, g) {
    const P = A.press, warn = CFG.walls.warn, stay = S.tell + P.duration - warn;
    arrange(e, OPEN);
    for (const side of [-1, 1])
      g.obstacles.push(new Wall({
        x: side < 0 ? -120 : W, y: 196, w: 120, h: H, vy: 0, ttl: stay + warn + P.close,
        moves: [{ at: warn, dx: -side * P.depth, time: P.close }, { at: warn + stay - P.close, dx: side * P.depth, time: P.close, quiet: true }],
      }));
  }, run(e, g, t) {
    const P = A.press, n = Math.floor(t / P.every), k = t % P.every, last = P.duration - P.every;
    if (k === 0 && t < last) { ring(g, e.x, e.y + 4, P.count, P.speed, n % 2 ? ICE : FIRE, n * 0.1); g.sfx('enemyShot'); }
    if (t < last - P.every) e.tell = { el: n % 2 ? FIRE : ICE, k: k / P.every };
    return t >= P.duration;
  } },
  // turning arms of both elements, broken up by the blocks
  weave: { tell: BOTH, begin: shuffle, run(e, g, t) {
    const V = A.weave;
    if (t === 200) shuffle(e);
    if (t % Math.max(3, Math.round(V.every / g.diff.density)) === 0) {
      for (let i = 0; i < V.arms; i++)
        g.shots.fire(e.x, e.y + 4, Math.PI / 2 + Math.PI / V.arms + (t * V.turn + i * Math.PI * 2 / V.arms) * (e.cycle % 2 ? -1 : 1),
          V.speed * g.diff.speed, i % 2 ? ICE : FIRE);
      g.sfx('enemyShot');
    }
    return t >= V.duration;
  } },
};
export const SENTINEL_ATTACKS = Object.keys(ATTACKS);

const PHASES = [['gaze', 'slam', 'gaze'], ['twin', 'press', 'gaze', 'slam'], ['weave', 'press', 'twin', 'slam']];

TYPES.sentinel = {
  init(e, game) {
    e.name = 'GRAUWACHT'; e.title = 'THE DROWNED SENTINEL';
    e.phase = 0; e.step = 0; e.cycle = 0; e.layout = 0; e.atkT = -S.enterTime - S.tell; e.atkName = null;
    e.immune = true; e.oy = 0; e.hands = [[60, 0], [300, 0]]; e.handTell = null; e.limbs = null;
    e.blocks = OPEN.map(([x, y]) => new Wall({ x, y, w: S.blockW, h: S.blockH, vy: 0 }));
    game.obstacles.push(...e.blocks);
    game.boss = e;
  },
  update(e, game) {
    if (e.dying) {
      e.y += 0.25;
      return stepDeath(e, game, S, t => {
        const [x, y] = e.hands[t % 2];
        game.particles.burst(x, y, 18, 4, 40, 'bone', 2);
      });
    }
    const intro = Math.min(1, e.t / S.enterTime), rise = (1 - intro) ** 2;
    if (e.t === 40 || e.t === 90) { game.sfx('slam'); game.shake(CFG.fx.shakeRoar); }
    if (e.t === S.enterTime) e.immune = false;
    e.x = W / 2 + Math.sin(e.t * S.swayRate) * S.sway * intro;
    e.y = S.restY + Math.sin(e.t * 0.022) * 3 - rise * 260;
    e.handTell = null;
    stepAttack(e, game, S, PHASES, ATTACKS);
    // fists drift; the one about to fire is held out
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, out = e.handTell?.i === i ? 10 : 0;
      e.hands[i][0] = W / 2 + (e.x - W / 2) * 0.4 + s * (122 + Math.sin(e.t * 0.02 + i) * 8);
      e.hands[i][1] = 172 + Math.sin(e.t * 0.03 + i * 2) * 7 + out - rise * 300;
    }
    e.limbs = intro < 1 ? null : e.hands.map(([x, y]) => [x - 4, y, x + 4, y, 17, 17]);
    if (stepPhase(e, game, S))
      for (const o of game.obstacles) if (o.wall && !e.blocks.includes(o)) o.ttl = Math.min(o.ttl, o.age + 1);
  },
  die: beginDeath,
};
