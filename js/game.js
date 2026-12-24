import { CFG } from './config.js';
import { EnemyShots, Bolts, HomingBolts } from './bullets.js';
import { Particles } from './particles.js';
import { Player } from './player.js';
import { updateEnemy, TYPES, weakness } from './enemies.js';
import { segsTouch } from './obstacles.js';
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
    this.obstacles = [];
    this.calm = false;         // reduced flashing
    this.invincible = false;   // debug only
    this.start(0);
  }

  setDifficulty(id) { this.difficulty = id; this.diff = CFG.difficulty[id]; }

  start(stageIndex = 0, section = 0) {
    this.player.reset();
    this.continues = CFG.player.continues;
    this.score = 0; this.absorbed = 0; this.chain = 0; this.bestChain = 0; this.hits = 0;
    this.over = false; this.overT = 0;
    this.t = 0; this.hitStop = 0; this.shakeAmt = 0;
    this.heldSwitch = false; this.heldBurst = false;
    this.scroll = 0;
    this.goTo(stageIndex, section);
  }

  // Back to the last checkpoint with fresh lives. Score starts again.
  useContinue() {
    if (this.continues <= 0) return false;
    this.continues--;
    this.player.reset();
    this.score = 0; this.chain = 0; this.over = false; this.overT = 0;
    this.goTo(this.stageIndex, this.checkpoint);
    return true;
  }

  // Carries lives, meter, chain and score into the next stage.
  nextStage() {
    if (!STAGES[this.stageIndex + 1]) return false;
    const p = this.player;
    p.x = CFG.player.startX; p.y = CFG.player.startY; p.invuln = 60;
    this.hits = 0; this.absorbed = 0; this.bestChain = this.chain;
    this.goTo(this.stageIndex + 1);
    return true;
  }

  goTo(stageIndex, section = 0) {
    this.clearField();
    this.stageIndex = stageIndex;
    this.checkpoint = 0;
    this.wind = null; this.push = 0; this.rain = 0; this.rainX = 0; this.flash = 0;
    this.boss = null; this.music = null; this.cleared = false; this.clearT = 0; this.banner = null; this.caption = null;
    this.stage = STAGES[stageIndex]();
    this.stage.start(this, section);
  }

  clearField() {
    this.shots.clear(); this.bolts.clear(); this.homing.clear();
    this.enemies.length = 0; this.obstacles.length = 0;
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

    if (this.cleared) this.clearT++;
    if (this.caption && ++this.caption.t > this.caption.dur) this.caption = null;
    if (this.banner && --this.banner.t <= 0) this.banner = null;
    this.blow();
    if (this.over) this.overT++;
    else this.player.update(inp, this);

    this.stage.update(this);
    for (const e of this.enemies) if (e.alive) updateEnemy(e, this);
    for (const o of this.obstacles) if (o.alive) o.update(this);
    this.bolts.update();
    this.homing.update(this);
    this.shots.update();
    this.blockShots();
    this.hitEnemies();
    if (!this.over) this.hitPlayer();
    this.particles.update(this.player);
    this.sweepDead();
  }

  sweepDead() {
    for (const list of [this.enemies, this.obstacles]) {
      let n = 0;
      for (const e of list) if (e.alive) list[n++] = e;
      list.length = n;
    }
  }

  hitEnemies() {
    const W = CFG.weapon, A = CFG.arcane;
    for (let i = this.bolts.count - 1; i >= 0; i--) {
      const b = this.bolts.items[i];
      const e = this.enemyAt(b.x, b.y, W.radius);
      if (!e) {
        if (this.stopped(b.x, b.y, 2)) { this.spark(b.x, b.y, b.el ? 'ice' : 'fire'); this.bolts.kill(i); continue; }
        for (const o of this.obstacles)
          if (o.thin && o.alive && o.touches(b.x, b.y, W.radius)) {
            this.bolts.kill(i);
            o.hit(this, W.damage, b.x, b.y);
            break;
          }
        continue;
      }
      this.bolts.kill(i);
      this.particles.add(b.x, b.y, (Math.random() - 0.5) * 3, 1 + Math.random(), 9, b.el ? 'ice' : 'fire');
      const strong = !e.immune && weakness(e) === b.el;
      if (strong) for (const s of [-1, 1]) this.particles.add(b.x, b.y - 2, s * (1.5 + Math.random() * 2), -0.5 - Math.random() * 2, 14, b.el ? 'ice' : 'fire', 2);
      if (e === this.boss && !e.immune) this.particles.add(b.x, b.y - 4, (Math.random() - 0.5) * 5, 0.5 + Math.random() * 2, 12, 'bone', 2);
      this.damage(e, strong ? W.damage * W.opposite : W.damage, strong);
    }
    for (let i = this.homing.count - 1; i >= 0; i--) {
      const b = this.homing.items[i];
      if (b.wait > 0) continue;
      const e = this.enemyAt(b.x, b.y, 4);
      if (!e && this.stopped(b.x, b.y, 0)) { this.spark(b.x, b.y); this.homing.kill(i); }
      if (!e) continue;
      this.homing.kill(i);
      this.particles.burst(b.x, b.y, 6, 2.5, 16, 'violet', 2);
      this.damage(e, A.boltDamage);
      this.sfx('burstHit');
    }
  }

  // Wind: the rain leans first (this.rain), the push follows (this.push).
  gust(dir, dur) { this.wind = { dir, dur, t: 0 }; this.sfx('gust'); }

  blow() {
    const w = this.wind, C = CFG.wind;
    let lean = 0;
    this.push = 0;
    if (w) {
      const t = ++w.t - C.announce;
      if (t < w.dur) lean = w.dir;
      this.push = w.dir * C.push * Math.max(0, Math.min(1, t / C.ramp, (w.dur + C.ramp - t) / C.ramp));
      if (t > w.dur + C.ramp) this.wind = null;
    }
    this.rain += (lean - this.rain) * 0.045;
    this.rainX += this.rain * 2;
    if (this.flash > 0) this.flash--;
  }

  say(text, dur = 260) { this.caption = { text, dur, t: 0 }; }

  // Is there masonry here?
  stopped(x, y, pad) {
    for (const o of this.obstacles) if (o.wall && o.alive && o.touches(x, y, pad)) return true;
    return false;
  }

  spark(x, y, tint = 'violet') {
    this.particles.add(x, y, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, 10, tint);
    this.sfx('stone');
  }

  // Walls stop enemy shots too.
  blockShots() {
    if (!this.obstacles.some(o => o.wall)) return;
    for (let i = this.shots.count - 1; i >= 0; i--) {
      const s = this.shots.items[i];
      if (!this.stopped(s.x, s.y, 1)) continue;
      this.particles.add(s.x, s.y, -s.vx * 0.4, -s.vy * 0.4, 14, 'ash', 2);
      this.shots.kill(i);
    }
  }

  enemyAt(x, y, r) {
    for (const e of this.enemies)
      if (e.alive && e.y > 0 && (e.x - x) ** 2 + (e.y - y) ** 2 < (e.r + r) ** 2) return e;
    return null;
  }

  damage(e, n, strong = false) {
    if (e.immune) return;
    e.hp -= n;
    e.flash = this.calm ? 0 : 3;
    this.score += CFG.score.boltHit * n * this.multiplier;
    if (e.hp > 0) { this.sfx(strong ? 'strongHit' : 'enemyHit'); return; }
    if (TYPES[e.type].die) { TYPES[e.type].die(e, this); return; }   // bosses
    e.alive = false;
    this.score += e.score * this.multiplier;
    const big = e.maxHp > 300, n1 = big ? 50 : 8 + e.r;
    this.particles.burst(e.x, e.y, n1, big ? 5 : 3.2, 40, 'ash', 2);
    this.particles.burst(e.x, e.y, n1 >> 1, 3, 30, 'bone', big ? 2 : 1);
    if (big) this.shake(CFG.fx.shakeKill);
    if (CFG.enemies[e.type].clearsShots) this.dissolveShots();
    this.sfx(big ? 'kill' : e.maxHp > 10 ? 'killMid' : 'killSmall');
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
    if (p.invuln > 0) return;
    const pad = CFG.player.hitHalf - CFG.obstacles.forgive;
    for (const o of this.obstacles)
      if (o.alive && o.touches(p.x, p.y, pad)) { this.hurt(); return; }
    for (const e of this.enemies)
      if (e.alive && !e.harmless && ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < e.r * e.r
        || (e.limbs && segsTouch(e.limbs, p.x, p.y, pad)))) { this.hurt(); return; }
  }

  absorb(s) {
    this.chain++; this.absorbed++;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.score += CFG.score.absorb * this.multiplier;
    this.player.absorb(this);
    this.particles.add(s.x, s.y, s.vy, -s.vx, 16, s.el ? 'ice' : 'fire', 2, true);
    this.particles.add(s.x, s.y, -s.vy, s.vx, 16, s.el ? 'ice' : 'fire', 1, true);
    this.sfx('absorb');
  }

  hurt() {
    if (this.invincible || this.cleared) return;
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
