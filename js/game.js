import { CFG } from './config.js';
import { EnemyShots, Bolts, HomingBolts } from './bullets.js';
import { Particles } from './particles.js';
import { Player } from './player.js';
import { updateEnemy } from './enemies.js';
import { STAGES } from './stages.js';

// All rules and simulation. Knows nothing about canvas, DOM or audio, so it
// also runs headless under Node (see tests/).
export class Game {
  constructor({ sfx = () => {}, difficulty = 'normal' } = {}) {
    this.sfx = sfx;
    this.setDifficulty(difficulty);
    this.shots = new EnemyShots();
    this.bolts = new Bolts();
    this.homing = new HomingBolts();
    this.particles = new Particles();
    this.player = new Player();
    this.enemies = [];
    this.invincible = false;   // debug only
    this.start(0);
  }

  setDifficulty(id) { this.difficulty = id; this.diff = CFG.difficulty[id]; }

  start(stageIndex = 0, section = 0) {
    this.player.reset();
    this.score = 0; this.chain = 0; this.bestChain = 0; this.hits = 0;
    this.over = false; this.overT = 0;
    this.t = 0; this.hitStop = 0; this.shakeAmt = 0;
    this.heldSwitch = false; this.heldBurst = false;
    this.goTo(stageIndex, section);
  }

  goTo(stageIndex, section = 0) {
    this.clearField();
    this.stageIndex = stageIndex;
    this.stage = STAGES[stageIndex]();
    this.stage.start(this, section);
  }

  clearField() {
    this.shots.clear(); this.bolts.clear(); this.homing.clear();
    this.enemies.length = 0;
  }

  get multiplier() {
    return Math.min(CFG.score.maxMultiplier, 1 + Math.floor(this.chain / CFG.score.chainStep));
  }

  shake(n) { this.shakeAmt = Math.max(this.shakeAmt, n); }

  tick(inp) {
    this.t++;
    if (this.shakeAmt > 0) this.shakeAmt *= 0.86;
    if (this.shakeAmt < 0.4) this.shakeAmt = 0;

    // Presses made during a freeze are kept, not dropped.
    if (this.hitStop > 0) {
      this.hitStop--;
      if (inp.switch) this.heldSwitch = !this.heldSwitch;
      if (inp.burst) this.heldBurst = true;
      return;
    }
    if (this.heldSwitch || this.heldBurst) {
      inp = { ...inp, switch: inp.switch !== this.heldSwitch, burst: inp.burst || this.heldBurst };
      this.heldSwitch = this.heldBurst = false;
    }

    if (this.over) this.overT++;
    else this.player.update(inp, this);

    this.stage.update(this);
    for (const e of this.enemies) if (e.alive) updateEnemy(e, this);
    this.bolts.update();
    this.homing.update(this);
    this.shots.update();
    this.hitEnemies();
    if (!this.over) this.hitPlayer();
    this.particles.update(this.player);
    this.sweepDead();
  }

  sweepDead() {
    let n = 0;
    for (const e of this.enemies) if (e.alive) this.enemies[n++] = e;
    this.enemies.length = n;
  }

  hitEnemies() {
    const W = CFG.weapon, A = CFG.arcane;
    for (let i = this.bolts.count - 1; i >= 0; i--) {
      const b = this.bolts.items[i];
      const e = this.enemyAt(b.x, b.y, W.radius);
      if (!e) continue;
      this.bolts.kill(i);
      this.particles.add(b.x, b.y, (Math.random() - 0.5) * 3, 1 + Math.random(), 9, 'violet');
      this.damage(e, W.damage);
    }
    for (let i = this.homing.count - 1; i >= 0; i--) {
      const b = this.homing.items[i];
      if (b.wait > 0) continue;
      const e = this.enemyAt(b.x, b.y, 4);
      if (!e) continue;
      this.homing.kill(i);
      this.particles.burst(b.x, b.y, 6, 2.5, 16, 'violet', 2);
      this.damage(e, A.boltDamage);
      this.sfx('burstHit');
    }
  }

  enemyAt(x, y, r) {
    for (const e of this.enemies)
      if (e.alive && e.y > 0 && (e.x - x) ** 2 + (e.y - y) ** 2 < (e.r + r) ** 2) return e;
    return null;
  }

  damage(e, n) {
    e.hp -= n;
    e.flash = 3;
    this.score += CFG.score.boltHit * n * this.multiplier;
    if (e.hp > 0) { this.sfx('enemyHit'); return; }
    e.alive = false;
    this.score += e.score * this.multiplier;
    this.shake(CFG.fx.shakeKill);
    this.particles.burst(e.x, e.y, 50, 5, 40, 'ash', 2);
    this.particles.burst(e.x, e.y, 24, 3, 30, 'violet', 2);
    this.dissolveShots();
    this.sfx('kill');
  }

  dissolveShots() {
    for (let i = 0; i < this.shots.count; i++) {
      const s = this.shots.items[i];
      this.particles.add(s.x, s.y, s.vx * 0.4, s.vy * 0.4, 18, 'ash', 2);
    }
    this.shots.clear();
  }

  hitPlayer() {
    const p = this.player;
    const R2 = CFG.shield.radius ** 2;
    const reach = CFG.player.hitHalf + CFG.shots.hitRadius;
    for (let i = this.shots.count - 1; i >= 0; i--) {
      const s = this.shots.items[i];
      const dx = s.x - p.x, dy = s.y - p.y;
      if (s.el === p.shield) {
        if (dx * dx + dy * dy < R2) { this.shots.kill(i); this.absorb(s); }
      } else if (p.invuln === 0 && Math.abs(dx) < reach && Math.abs(dy) < reach) {
        this.shots.kill(i);
        this.hurt();
        return;
      }
    }
    if (p.invuln === 0)
      for (const e of this.enemies)
        if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < e.r * e.r) { this.hurt(); return; }
  }

  absorb(s) {
    this.chain++;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.score += CFG.score.absorb * this.multiplier;
    this.player.absorb(this);
    this.particles.add(s.x, s.y, s.vy, -s.vx, 16, s.el ? 'ice' : 'fire', 2, true);
    this.particles.add(s.x, s.y, -s.vy, s.vx, 16, s.el ? 'ice' : 'fire', 1, true);
    this.sfx('absorb');
  }

  hurt() {
    if (this.invincible) return;
    const p = this.player;
    this.hits++;
    this.chain = 0;
    p.lives--;
    p.invuln = CFG.player.invuln;
    p.hitFx = 26;
    this.hitStop = CFG.player.hitStop;
    this.shake(CFG.fx.shakeHit);
    this.particles.burst(p.x, p.y, 40, 5, 36, 'bone', 2);
    this.sfx('hit');
    if (p.lives <= 0) {
      p.alive = false;
      this.over = true;
      this.sfx('death');
    }
  }
}
