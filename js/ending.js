import { CFG } from './config.js';
import { text } from './font.js';
import { clouds } from './art/sky.js';
import { bayer, hash, makeCanvas } from './art/pixel.js';
import { CHEST_X, CHEST_Y, FLUTTER } from './art/tanith.js';

// After the last fight: a few quiet lines over a cold dawn, then the credits.
const { w: W, h: H } = CFG.view;
const BONE = '#d8cfbc', DIM = '#a0978b', RED = '#c25a4c', VIOLET = '#b88aff';

const LINES = [
  ['HE HAD SWORN TO STAND', 'UNTIL SOMEONE CAME TO RELIEVE HIM.'],
  ['NO ONE EVER CAME.', 'SO SHE TELLS HIM IT IS DONE.'],
  ['THE FIRES BELOW BURN DOWN TO SMOKE.', 'THE ICE LETS GO OF THE STONE.'],
  ['FOR THE FIRST TIME IN A HUNDRED YEARS', 'THE STARS OVER THE SUMMIT ARE ONLY STARS.'],
  ['TANITH DOES NOT STAY TO WATCH THEM.'],
];
const EACH = 270, ROLL = 260 + LINES.length * EACH;       // tick at which the credits begin

const CREDITS = [
  ['STERNENHEXE', 3, BONE], ['TANITH', 5, VIOLET], null, null,
  ['A GAME BY', 1, DIM], ['KARL2018', 2, BONE], null, null,
  ['THOSE WHO STOOD IN HER WAY', 1, RED], null,
  ['HOLLOWHORN', 2, BONE], ['THE GALLOW STAG', 1, DIM], null,
  ['GRAUWACHT', 2, BONE], ['THE DROWNED SENTINEL', 1, DIM], null,
  ['WINDSBRAUT', 2, BONE], ['MOTHER OF STORMS', 1, DIM], null,
  ['ZWIELICHT', 2, BONE], ['WHO BREATHED BOTH', 1, DIM], null,
  ['ASCHENVEIT', 2, BONE], ['KEEPER OF THE LAST OATH', 1, DIM], null, null,
  ['EVERY PICTURE DRAWN IN CODE', 1, DIM], ['EVERY SOUND MADE AS YOU HEARD IT', 1, DIM], null, null,
  ['THANK YOU FOR PLAYING', 2, BONE], null, null,
];
const rowH = r => (r ? r[1] * 8 + 8 : 14);
const ROLL_H = CREDITS.reduce((a, r) => a + rowH(r), 0);
const SPEED = 0.42, END = ROLL + Math.ceil((H + ROLL_H - 210) / SPEED);

// A slow gradient from night to a colourless dawn, with stars above.
function dawn() {
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const pal = ['#0b0a12', '#12111b', '#1b1a26', '#282631', '#38343d', '#4c444a', '#625654', '#7a6a60'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Math.max(0, Math.min(7, (y - 40) / 48 + bayer(x, y) - 0.5));
    g.fillStyle = pal[Math.round(v)]; g.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 150; i++) {
    const x = hash(i, 1) * W, y = hash(i, 2) ** 1.6 * 300;
    g.fillStyle = hash(i, 3) > 0.8 ? '#e9e4f4' : hash(i, 3) > 0.4 ? '#8a86a0' : '#545168';
    g.fillRect(x | 0, y | 0, 1, 1);
    if (hash(i, 3) > 0.94) { g.fillStyle = '#8a86a0'; g.fillRect((x | 0) - 1, y | 0, 3, 1); g.fillRect(x | 0, (y | 0) - 1, 1, 3); }
  }
  return c;
}

export class Ending {
  constructor(renderer) { this.r = renderer; this.t = 0; this.fade = 0; }
  // Returns true when it is over. One press skips to the credits, another ends.
  tick(skip) {
    this.t++;
    if (skip && this.t > 60) {
      if (this.t < ROLL) this.t = ROLL; else return true;
    }
    return this.t >= END + 600;
  }
  draw() {
    const g = this.r.ctx, t = this.t;
    const art = this.art ??= { sky: dawn(), sea: clouds(480, ['#15141b', '#201e26', '#2e2a31', '#40393e', '#564b4b'], 53, 0.5), oath: this.r.theme('oath') };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(art.sky, 0, 0);
    const x = Math.floor(t * 0.12) % W;
    for (const o of [x - W, x]) g.drawImage(art.sea, 0, 0, W, 170, o, 326, W, 170);
    g.drawImage(art.oath.summit, 0, 250);
    art.oath.sword(g, 197, 348, Math.PI / 2, t, false);
    // ash and snow, falling together at last
    for (let i = 0; i < 50; i++) {
      const v = 0.3 + (i % 7) / 12;
      g.fillStyle = i % 2 ? '#8d8890' : '#6b6262';
      g.fillRect(Math.floor(i * 83.7 + Math.sin(t * 0.01 + i) * 14 + W) % W, Math.floor(i * 131.3 + t * v) % H, 1, 1);
    }
    // Tanith waits beside the sword, then climbs away into the stars
    const go = Math.max(0, t - 260 - 4 * EACH), T = this.r.tanith;
    const ty = 330 + Math.sin(t * 0.03) * 3 - (go * 0.018) ** 2 * 24, tx = 128 + go * 0.08;
    if (ty > -80) g.drawImage(T.fly[2][Math.floor(t / 6) % FLUTTER], Math.round(tx) - CHEST_X, Math.round(ty) - CHEST_Y);

    const n = Math.floor((t - 200) / EACH), k = (t - 200) % EACH;
    if (t >= 200 && n < LINES.length && k > 12 && k < EACH - 18)
      LINES[n].forEach((l, i) => { if (k > 12 + i * 60) text(g, l, W / 2, 96 + i * 16, k < 24 + i * 60 || k > EACH - 28 ? DIM : BONE, 0.5); });

    if (t >= ROLL) {
      g.fillStyle = `rgba(6,5,9,${Math.min(0.5, (t - ROLL) / 200)})`; g.fillRect(0, 0, W, H);
      let y = H - Math.min(END - ROLL, t - ROLL) * SPEED;
      for (const row of CREDITS) {
        if (row && y > -40 && y < H) text(g, row[0], W / 2, Math.round(y), row[2], 0.5, row[1]);
        y += rowH(row);
      }
      if (t >= END) {
        text(g, `FINAL SCORE ${this.score}`, W / 2, 262, VIOLET, 0.5, 2);
        if (t % 60 < 40) text(g, this.go, W / 2, 312, BONE, 0.5);
        if (this.place >= 0) text(g, this.place ? `PLACE ${this.place + 1} IN THE HIGH SCORES` : 'A NEW BEST', W / 2, 286, VIOLET, 0.5);
      }
    }
    const black = t < 90 ? 1 - t / 90 : 0;
    if (black > 0) { g.fillStyle = `rgba(6,5,9,${black})`; g.fillRect(0, 0, W, H); }
  }
}
