import { CFG, FIRE, ICE } from './config.js';

const P = CFG.player;

export class Player {
  constructor() { this.reset(); }

  reset() {
    this.x = P.startX; this.y = P.startY;
    this.vx = 0; this.vy = 0;
    this.bank = 0;            // -1 left .. 1 right, smoothed, visual only
    this.shield = FIRE;
    this.lives = P.lives;
    this.invuln = 60;
    this.meter = 0;
    this.focus = false;
    this.alive = true;
    this.cooldown = 0;
    // timers the renderer reads
    this.switchFx = 0; this.absorbFx = 0; this.muzzleFx = 0; this.hitFx = 0;
  }

  update(inp, game) {
    // Movement is immediate: no acceleration, diagonals no faster than straights.
    let { dx, dy } = inp;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    this.focus = inp.focus;
    const sp = inp.focus ? P.focusSpeed : P.speed;
    const b = P.bounds;
    const ox = this.x, oy = this.y;
    let mx = dx * sp, my = dy * sp;
    // A finger may be ahead of her: catch up as fast as touch allows.
    const d = inp.drag;
    if (d && (d.x || d.y)) {
      const far = Math.hypot(d.x, d.y), k = Math.min(1, CFG.touch.speed / far);
      const gx = d.x * k, gy = d.y * k;
      mx += gx; my += gy;
      // distance pushed against the edge is dropped, so turning back is instant
      d.x = this.x + gx < b.left || this.x + gx > b.right ? 0 : d.x - gx;
      d.y = this.y + gy < b.top || this.y + gy > b.bottom ? 0 : d.y - gy;
    }
    this.x = Math.max(b.left, Math.min(b.right, this.x + mx + game.push));
    this.y = Math.max(b.top, Math.min(b.bottom, this.y + my));
    this.vx = mx && this.x - ox; this.vy = this.y - oy;
    this.bank += (Math.max(-1, Math.min(1, this.vx / P.speed)) - this.bank) * P.bankRate;

    if (inp.switch) {
      this.shield = this.shield === FIRE ? ICE : FIRE;
      this.switchFx = 14;
      game.sfx(this.shield === FIRE ? 'switchFire' : 'switchIce');
      game.particles.burst(this.x, this.y, 12, 3, 16, this.shield === FIRE ? 'fire' : 'ice');
    }

    if (this.cooldown > 0) this.cooldown--;
    if (inp.fire && this.cooldown === 0) {
      const w = CFG.weapon;
      this.cooldown = w.interval;
      this.muzzleFx = 2;
      for (const [ox2, drift] of inp.focus ? w.focus : w.spread)
        game.bolts.fire(this.x + ox2, this.y - 16, drift, -w.speed, this.shield);
      game.sfx(this.shield === FIRE ? 'shootFire' : 'shootIce');
    }

    if (inp.burst) this.burst(game);

    if (this.invuln > 0) this.invuln--;
    for (const k of ['switchFx', 'absorbFx', 'muzzleFx', 'hitFx']) if (this[k] > 0) this[k]--;
  }

  get canBurst() { return this.meter >= CFG.arcane.burstMin; }

  burst(game) {
    if (!this.canBurst) { game.sfx('deny'); return; }
    const A = CFG.arcane;
    const n = Math.max(1, Math.round(this.meter / A.max * A.boltsAtFull));
    this.meter = 0;
    game.homing.launch(n);
    game.shake(CFG.fx.shakeBurst);
    game.particles.burst(this.x, this.y, 24, 4, 24, 'violet', 2);
    game.sfx('burst');
  }

  absorb(game) {
    const before = this.canBurst;
    this.meter = Math.min(CFG.arcane.max, this.meter + CFG.arcane.perAbsorb);
    this.absorbFx = 6;
    if (!before && this.canBurst) game.sfx('ready');
  }
}
