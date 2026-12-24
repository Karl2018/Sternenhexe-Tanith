import { CFG, FIRE, ICE } from './config.js';
import * as S from './sprites.js';
import { buildTanith, CHEST_X, CHEST_Y, FLUTTER, BANKS } from './art/tanith.js';
import { buildGallowwood } from './art/gallowwood.js';
import { buildBastion } from './art/bastion.js';
import { buildSky } from './art/sky.js';
import { buildOath } from './art/oath.js';
import { stampSegs } from './art/pixel.js';

const { w: W, h: H } = CFG.view;
const TINT = {
  fire: ['#ffc247', '#ff7417', '#7a2408'],
  ice: ['#f2fcff', '#8fd2ff', '#2b5f8f'],
  violet: ['#e3c4ff', '#a45cff', '#4b2380'],
  bolt: ['#fffdf0', '#f3ecb4', '#8d8656'],
  bone: ['#efe4c8', '#a8957a', '#4c4038'],
  ember: ['#c4501c', '#7a2f16', '#3a1a12'],
  frost: ['#a9cfe2', '#5f7f94', '#2c3f4d'],
  ash: ['#8d857c', '#5d5751', '#322e2e'],
};

const WOOD = ['#070506', '#3b2f28', '#5e4c3d', '#a48c6c'];
const WOOD_WARN = ['#070506', '#54382c', '#86604a', '#e0bf94'];
const BRITTLE = ['#0d0a0b', '#8f8674', '#c6bda6', '#efe8d2'];
const STRUCK = ['#0d0a0b', '#efe8d2', '#ffffff', '#ffffff'];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.shots = S.buildShots();
    this.aura = [S.buildAura(FIRE), S.buildAura(ICE)];
    this.tanith = buildTanith();
    // each stage's art is drawn the first time it is needed
    this.builders = { range: () => this.buildRange(), gallowwood: buildGallowwood, bastion: buildBastion, sky: buildSky, oath: buildOath };
    this.themes = {};
    this.calm = false;        // reduced flashing
    this.shake = true;
    this.touch = false; this.side = 'right';
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // Fit the window. Use a whole-number scale when that costs little size, so
  // every game pixel is exactly the same size on screen.
  resize() {
    const dpr = window.devicePixelRatio || 1, cs = getComputedStyle(document.body), px = k => parseFloat(cs[k]) || 0;
    let w = window.innerWidth - px('paddingLeft') - px('paddingRight'), h = window.innerHeight - px('paddingTop') - px('paddingBottom');
    const tall = h > w, full = tall ? h : w;
    if (this.touch) tall ? h -= CFG.touch.bar : w -= CFG.touch.bar * 2;     // room for the buttons
    const fit = Math.min(w * dpr / W, h * dpr / H);
    const whole = Math.floor(fit);
    const scale = whole >= 1 && whole / fit > 0.9 ? whole : fit;
    this.canvas.style.width = `${W * scale / dpr}px`;
    this.canvas.style.height = `${H * scale / dpr}px`;
    const free = tall ? full - H * scale / dpr : (full - W * scale / dpr) / 2;
    const c = document.body.classList;
    c.toggle('touch', this.touch); c.toggle('left', this.side === 'left');
    c.toggle('portrait', tall); c.toggle('landscape', !tall);
    document.body.style.setProperty('--b', `${Math.round(Math.max(72, Math.min(112, free - 28, tall ? w * 0.26 : 112)))}px`);
  }

  theme(id) { return this.themes[id] ??= this.builders[id](); }

  // Draw order matters: enemy shots go over everything except menus.
  draw(game, { hud, showPlayer = true, showHitboxes = false, moving = true, dot = false } = {}) {
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    const theme = this.theme(game.stage.theme);
    theme.backdrop(g, game.scroll, game, this);
    theme.motes ? theme.motes(g, game) : this.drawMotes(g, game);

    const sh = moving && this.shake ? game.shakeAmt : 0;
    g.setTransform(1, 0, 0, 1, Math.round((Math.random() - 0.5) * sh * 2), Math.round((Math.random() - 0.5) * sh * 2));
    this.t = game.t;
    for (const e of game.enemies) if (e === game.boss) theme.enemies[e.type](g, e, this);
    for (const o of game.obstacles) o.wall ? theme.wall(g, o) : o.cloud || o.bolt ? theme.obstacle(g, o, this) : this.drawBranch(g, o);
    for (const e of game.enemies) if (e !== game.boss) theme.enemies[e.type](g, e, this);
    this.drawBolts(g, game);
    this.drawParticles(g, game.particles);
    if (showPlayer) game.player.alive ? this.drawPlayer(g, game.player, game) : this.drawDeath(g, game);

    g.setTransform(1, 0, 0, 1, 0, 0);
    hud?.(g);
    this.drawShots(g, game.shots);
    if (showPlayer && game.player.alive && (dot || game.player.focus)) this.drawHitDot(g, game);
    if (showHitboxes) this.drawHitboxes(g, game);
  }

  // Windblown ash and dying embers, behind the action. Dull on purpose.
  drawMotes(g, game) {
    const t = game.t;
    for (let i = 0; i < CFG.fx.ashMotes; i++) {
      const v = 0.5 + (i * 37 % 10) / 9, x = (i * 83.7 + Math.sin(t * 0.012 + i) * 16 + t * 0.12 * v) % W, y = (i * 131.3 + t * v) % H;
      g.fillStyle = i % 6 === 0 ? (t + i * 9) % 50 < 30 ? '#7a3320' : '#4a221a' : i % 2 ? '#4b4843' : '#35332f';
      g.fillRect(Math.floor(x), Math.floor(y), v > 1.2 ? 2 : 1, 1);
    }
  }

  // Dark wood always hurts and cannot be cut. Pale wood is brittle.
  drawBranch(g, o) {
    const pal = o.flash && !this.calm ? STRUCK : o.thin ? BRITTLE : o.creaking && o.age % 12 < 6 ? WOOD_WARN : WOOD;
    stampSegs(g, o.segs, pal);
  }

  // Practice range: plain shapes, only reachable in debug mode.
  buildRange() {
    const img = S.buildEffigy(), flash = S.buildEffigy('#d9c9f2'), layers = S.buildBackdrop(W, H);
    return {
      backdrop: (g, scroll) => {
        for (const L of layers) {
          const y = Math.floor(scroll * L.speed) % H;
          g.drawImage(L.img, 0, y); g.drawImage(L.img, 0, y - H);
        }
      },
      enemies: {
        effigy: (g, e) => {
          const x = Math.round(e.x), y = Math.round(e.y), w = 44;
          g.drawImage(e.flash ? flash : img, x - 24, y - 24);
          if (e.tell) this.tell(g, x, y, e.tell);
          g.fillStyle = '#0a080c'; g.fillRect(x - w / 2 - 1, y - 34, w + 2, 4);
          g.fillStyle = '#8c2f2a'; g.fillRect(x - w / 2, y - 33, Math.ceil(w * e.hp / e.maxHp), 2);
        },
      },
    };
  }

  // Winding up: an oversized shot of the coming element swells on its body.
  tell(g, x, y, tell) {
    const f = Math.floor(this.t / 4) % S.SHOT_FLICKER, C = S.SHOT_CELL;
    const size = Math.round(C * (0.7 + tell.k * 0.7));
    const one = (el, ox) => g.drawImage(this.shots, 8 * C, (el * S.SHOT_FLICKER + f) * C, C, C,
      Math.round(x + ox - size / 2), Math.round(y - size / 2), size, size);
    if (tell.el === 2) { one(FIRE, -9); one(ICE, 9); } else one(tell.el, 0);
  }

  drawBolts(g, game) {
    const { bolts, homing } = game;
    for (let i = 0; i < bolts.count; i++) {
      const b = bolts.items[i], x = Math.round(b.x), y = Math.round(b.y);
      // slim streaks, always rising: nothing like the plump outlined enemy shots
      if (b.el === FIRE) {
        g.fillStyle = '#7a2a0c'; g.fillRect(x - 1, y + 2, 2, 8);
        g.fillStyle = '#d95f16'; g.fillRect(x - 1, y - 4, 3, 7);
        g.fillStyle = '#ffb04a'; g.fillRect(x, y - 6, 1, 7);
      } else {
        g.fillStyle = '#284f70'; g.fillRect(x, y + 1, 1, 9);
        g.fillStyle = '#5a9cc6'; g.fillRect(x - 1, y - 3, 3, 4);
        g.fillStyle = '#c8ecff'; g.fillRect(x, y - 7, 1, 8);
      }
    }
    for (let i = 0; i < homing.count; i++) {
      const b = homing.items[i];
      if (b.wait > 0) continue;
      const x = Math.round(b.x), y = Math.round(b.y);
      g.fillStyle = '#a45cff'; g.fillRect(x - 3, y - 2, 6, 4); g.fillRect(x - 2, y - 3, 4, 6);
      g.fillStyle = '#f1e2ff'; g.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  drawParticles(g, ps) {
    for (let i = 0; i < ps.count; i++) {
      const p = ps.items[i], k = p.life / p.max;
      g.fillStyle = TINT[p.tint][k > 0.66 ? 0 : k > 0.33 ? 1 : 2];
      g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  drawPlayer(g, p, game) {
    const t = game.t;
    if (p.invuln > 0 && p.hitFx === 0 && Math.floor(t / (this.calm ? 14 : 4)) % 2) return this.drawAura(g, p, t);
    const T = this.tanith, ph = Math.floor(t / 6) % FLUTTER;
    let img;
    if (p.hitFx > 18 && !this.calm) img = T.hitFlash;
    else if (p.hitFx > 0) img = T.hit;
    else if (p.switchFx > 3) img = T.sw[ph];
    else {
      let best = 0;
      BANKS.forEach((b, i) => { if (Math.abs(b - p.bank) < Math.abs(BANKS[best] - p.bank)) best = i; });
      img = T.fly[best][ph];
    }
    g.drawImage(img, Math.round(p.x) - CHEST_X, Math.round(p.y) - CHEST_Y);
    this.drawAura(g, p, t);
    if (p.muzzleFx > 0) {
      g.fillStyle = p.shield === FIRE ? '#ffb04a' : '#c8ecff';
      const x = Math.round(p.x), y = Math.round(p.y) - 26;
      g.fillRect(x - 6, y, 3, 3); g.fillRect(x + 4, y, 3, 3);
    }
  }

  drawAura(g, p, t) {
    // aura: pulses when absorbing, snaps outward on a switch
    const pop = p.switchFx > 0 ? p.switchFx / 14 : 0;
    const size = Math.round(S.AURA_CELL * (1 + pop * 0.45) + (p.absorbFx > 0 ? 4 : 0));
    const f = Math.floor(t / 3) % S.AURA_FRAMES;
    g.globalAlpha = p.absorbFx > 0 || pop ? 1 : 0.8;
    g.drawImage(this.aura[p.shield], f * S.AURA_CELL, 0, S.AURA_CELL, S.AURA_CELL,
      Math.round(p.x - size / 2), Math.round(p.y - size / 2), size, size);
    g.globalAlpha = 1;
  }

  drawDeath(g, game) {
    const f = Math.floor(game.overT / 7);
    if (f < this.tanith.death.length)
      g.drawImage(this.tanith.death[f], Math.round(game.player.x) - CHEST_X, Math.round(game.player.y + game.overT * 0.4) - CHEST_Y);
  }

  drawShots(g, shots) {
    const C = S.SHOT_CELL, h = C / 2;
    for (let i = 0; i < shots.count; i++) {
      const s = shots.items[i];
      const f = Math.floor(s.age / (s.el === FIRE ? 4 : 9)) % S.SHOT_FLICKER;
      g.drawImage(this.shots, s.dir * C, (s.el * S.SHOT_FLICKER + f) * C, C, C,
        Math.round(s.x) - h, Math.round(s.y) - h, C, C);
    }
  }

  drawHitDot(g, game) {
    const x = Math.round(game.player.x), y = Math.round(game.player.y);
    g.fillStyle = '#0a080c'; g.fillRect(x - 4, y - 3, 8, 6); g.fillRect(x - 3, y - 4, 6, 8);
    g.fillStyle = this.calm || game.t % 16 < 8 ? '#ffffff' : '#ff5fa8'; g.fillRect(x - 2, y - 2, 4, 4);
  }

  drawHitboxes(g, game) {
    const p = game.player, h = CFG.player.hitHalf, r = CFG.shots.hitRadius;
    g.lineWidth = 1;
    const circle = (x, y, rad, col) => { g.strokeStyle = col; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke(); };
    circle(p.x, p.y, CFG.shield.radius, '#7dff9a');
    g.fillStyle = '#00ff55'; g.fillRect(p.x - h, p.y - h, h * 2, h * 2);
    g.fillStyle = '#ff00d0';
    for (let i = 0; i < game.shots.count; i++) {
      const s = game.shots.items[i];
      g.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    }
    const wood = segs => {
      for (const q of segs) for (let k = 0; k <= 1; k += 0.25)
        circle(q[0] + (q[2] - q[0]) * k, q[1] + (q[3] - q[1]) * k, Math.max(0.5, q[4] + (q[5] - q[4]) * k - CFG.obstacles.forgive), '#ff00d0');
    };
    for (const o of game.obstacles) {
      if (o.cloud || (o.bolt && !o.live(o.age))) continue;
      if (!o.wall) { wood(o.segs); continue; }
      g.strokeStyle = '#ff00d0'; g.strokeRect(o.rect[0] + 0.5, o.rect[1] + 0.5, o.w - 1, o.h - 1);
    }
    for (const e of game.enemies) { circle(e.x, e.y, e.r, '#ff00d0'); if (e.limbs) wood(e.limbs); }
  }
}
