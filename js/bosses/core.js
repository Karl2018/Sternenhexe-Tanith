import { CFG } from '../config.js';

// Shared boss machinery: a list of attacks per phase, each announced by a
// tell, plus the phase change and the death sequence.
// An attack is { tell, run(e, game, t) }; run returns true when finished.
// tell may be a function of the boss when the element varies.

export function currentAttack(e, phases) {
  return e.locked ?? phases[e.phase][e.step % phases[e.phase].length];
}

export function stepAttack(e, game, S, phases, attacks) {
  const name = currentAttack(e, phases), atk = attacks[name];
  e.atkName = name;
  const t = e.atkT++;
  const el = typeof atk.tell === 'function' ? atk.tell(e) : atk.tell;
  e.tell = t < 0 && t >= -S.tell ? { el, k: (t + S.tell) / S.tell } : null;
  if (t === -S.tell) { game.sfx('omen'); atk.begin?.(e, game); }
  const done = t >= 0 && atk.run(e, game, t);
  if (e.tell) e.el = e.tell.el;       // a boss is whatever it last gathered (BOTH: no weakness)
  if (done) {
    atk.end?.(e, game);
    e.oy = 0; e.step++; e.cycle++;
    e.atkT = -S.tell - S.rest;
  }
}

// Returns true on the tick a new phase begins.
export function stepPhase(e, game, S) {
  const p = e.phase + 1;
  if ((e.locked && !e.unlockPhases) || p >= S.phases.length || e.hp > e.maxHp * S.phases[p]) return false;
  e.phase = p; e.step = 0; e.oy = 0;
  e.atkT = -S.stagger - S.tell;
  game.dissolveShots();
  game.shake(CFG.fx.shakeRoar);
  game.sfx('roar');
  game.particles.burst(e.x, e.y, 60, 6, 44, 'bone', 2);
  return true;
}

export function beginDeath(e, game) {
  e.dying = true; e.dyT = 0; e.immune = true; e.harmless = true; e.limbs = null; e.tell = null; e.hp = 0;
  game.dissolveShots();
  game.obstacles.length = 0;
  game.wind = null;
  game.score += e.score * game.multiplier;
  game.hitStop = 14;
  game.shake(CFG.fx.shakeHit);
  game.music = null;
  game.sfx('roar'); game.sfx('kill');
}

export function stepDeath(e, game, S, debris) {
  const t = ++e.dyT;
  e.x += Math.sin(t * 1.3) * 0.8;
  if (t % 11 === 0 && t < S.deathTime - 30) {
    debris(t);
    game.particles.burst(e.x + (Math.random() - 0.5) * 60, e.y + Math.random() * 50, 14, 3, 40, 'ash', 2);
    game.shake(3); game.sfx('killMid');
  }
  if (t < S.deathTime) return;
  e.alive = false; game.boss = null;
  for (const tint of ['bone', 'ash', 'violet']) game.particles.burst(e.x, e.y, 90, 7, 70, tint, 2);
  game.shake(9); game.sfx('kill');
}
