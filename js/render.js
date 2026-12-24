import { CFG, FIRE, ICE } from './config.js';
import * as S from './sprites.js';

const { w: W, h: H } = CFG.view;
const TINT = {
  fire: ['#ffc247', '#ff7417', '#7a2408'],
  ice: ['#f2fcff', '#8fd2ff', '#2b5f8f'],
  violet: ['#e3c4ff', '#a45cff', '#4b2380'],
  bone: ['#efe4c8', '#a8957a', '#4c4038'],
  ash: ['#8d857c', '#5d5751', '#322e2e'],
};

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.shots = S.buildShots();
    this.aura = [S.buildAura(FIRE), S.buildAura(ICE)];
    this.tanith = S.buildTanith();
    this.tanithFlash = S.buildTanith('#efe4c8');
    this.effigy = S.buildEffigy();
    this.effigyFlash = S.buildEffigy('#d9c9f2');
    this.backdrop = S.buildBackdrop(W, H);
    this.scroll = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // Fit the window. Use a whole-number scale when that costs little size, so
  // every game pixel is exactly the same size on screen.
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min(window.innerWidth * dpr / W, window.innerHeight * dpr / H);
    const whole = Math.floor(fit);
    const scale = whole >= 1 && whole / fit > 0.9 ? whole : fit;
    this.canvas.style.width = `${W * scale / dpr}px`;
    this.canvas.style.height = `${H * scale / dpr}px`;
  }

  // Draw order matters: enemy shots go over everything except menus.
  draw(game, { hud, showPlayer = true, showHitboxes = false, moving = true } = {}) {
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    if (moving) this.scroll++;
    this.drawBackdrop(g);

    const sh = moving ? game.shakeAmt : 0;
    g.setTransform(1, 0, 0, 1, Math.round((Math.random() - 0.5) * sh * 2), Math.round((Math.random() - 0.5) * sh * 2));
    for (const e of game.enemies) this.drawEnemy(g, e, game);
    this.drawBolts(g, game);
    this.drawParticles(g, game.particles);
    if (showPlayer && game.player.alive) this.drawPlayer(g, game.player, game);

    g.setTransform(1, 0, 0, 1, 0, 0);
    hud?.(g);
    this.drawShots(g, game.shots);
    if (game.player.alive && game.player.focus) this.drawHitDot(g, game);
    if (showHitboxes) this.drawHitboxes(g, game);
  }

  drawBackdrop(g) {
    for (const L of this.backdrop) {
      const y = Math.floor(this.scroll * L.speed) % H;
      g.drawImage(L.img, 0, y);
      g.drawImage(L.img, 0, y - H);
    }
  }

  drawEnemy(g, e, game) {
    const x = Math.round(e.x), y = Math.round(e.y);
    g.drawImage(e.flash ? this.effigyFlash : this.effigy, x - 24, y - 24);
    if (e.tell) this.drawTell(g, x, y, e.tell, game.t);
    const w = 44, k = e.hp / e.maxHp;
    g.fillStyle = '#0a080c'; g.fillRect(x - w / 2 - 1, y - 34, w + 2, 4);
    g.fillStyle = '#8c2f2a'; g.fillRect(x - w / 2, y - 33, Math.ceil(w * k), 2);
  }

  // Winding up: an oversized shot of the coming element grows on its chest.
  drawTell(g, x, y, tell, t) {
    const f = Math.floor(t / 4) % S.SHOT_FLICKER, C = S.SHOT_CELL;
    const size = Math.round(C * (0.7 + tell.k * 0.7));
    const one = (el, ox) => g.drawImage(this.shots, 8 * C, (el * S.SHOT_FLICKER + f) * C, C, C,
      Math.round(x + ox - size / 2), Math.round(y - size / 2), size, size);
    if (tell.el === 2) { one(FIRE, -9); one(ICE, 9); } else one(tell.el, 0);
  }

  drawBolts(g, game) {
    const { bolts, homing } = game;
    for (let i = 0; i < bolts.count; i++) {
      const b = bolts.items[i], x = Math.round(b.x), y = Math.round(b.y);
      g.fillStyle = '#6b35b0'; g.fillRect(x - 2, y - 5, 4, 12);
      g.fillStyle = '#a45cff'; g.fillRect(x - 1, y - 7, 2, 13);
      g.fillStyle = '#e3c4ff'; g.fillRect(x - 1, y - 6, 2, 5);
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
    // aura: pulses when absorbing, snaps outward on a switch
    const pop = p.switchFx > 0 ? p.switchFx / 14 : 0;
    const size = Math.round(S.AURA_CELL * (1 + pop * 0.45) + (p.absorbFx > 0 ? 4 : 0));
    const f = Math.floor(t / 3) % S.AURA_FRAMES;
    g.globalAlpha = p.absorbFx > 0 || pop ? 1 : 0.75;
    g.drawImage(this.aura[p.shield], f * S.AURA_CELL, 0, S.AURA_CELL, S.AURA_CELL,
      Math.round(p.x - size / 2), Math.round(p.y - size / 2), size, size);
    g.globalAlpha = 1;

    if (p.invuln > 0 && p.hitFx === 0 && Math.floor(t / 4) % 2) return;
    // Lean: rows above the chest tip into the turn; cloak and broom trail
    // behind with a flutter.
    const img = p.hitFx > 18 ? this.tanithFlash : this.tanith;
    const x0 = Math.round(p.x) - S.TANITH_W / 2, y0 = Math.round(p.y) - S.TANITH_CHEST;
    for (let r = 0; r < S.TANITH_H; r++) {
      const d = r - S.TANITH_CHEST;
      const flutter = d > 3 ? Math.sin(t * 0.18 + d * 0.55) * d * 0.07 : 0;
      const off = Math.round(-p.bank * d * (d > 0 ? 0.42 : 0.3) + flutter);
      g.drawImage(img, 0, r, S.TANITH_W, 1, x0 + off, y0 + r, S.TANITH_W, 1);
    }
    if (p.muzzleFx > 0) {
      g.fillStyle = '#e3c4ff';
      const x = Math.round(p.x), y = Math.round(p.y) - 17;
      g.fillRect(x - 6, y, 3, 3); g.fillRect(x + 4, y, 3, 3);
    }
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
    g.fillStyle = game.t % 16 < 8 ? '#ffffff' : '#ff5fa8'; g.fillRect(x - 2, y - 2, 4, 4);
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
    for (const e of game.enemies) circle(e.x, e.y, e.r, '#ff00d0');
  }
}
