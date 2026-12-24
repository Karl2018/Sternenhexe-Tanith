import { CFG } from './config.js';
import { text, textWidth } from './font.js';

// A list of rows that works the same with keys, pad, mouse and touch.
// Row: { label, value?(), change?(dir), act?() }.
const { w: W } = CFG.view;
const BONE = '#cfc6b4', DIM = '#8d857c', LIT = '#e3c4ff';

export class Menu {
  constructor(rows, { y = 210, step = 32, scale = 2, back = null, sfx = () => {}, draw = null, sel = 0 } = {}) {
    Object.assign(this, { rows, y, step, scale, back, sfx, extra: draw, sel });
  }
  tick(inp) {
    const n = this.rows.length;
    if (inp.up || inp.down) { this.sel = (this.sel + (inp.down ? 1 : -1) + n) % n; this.sfx('menu'); }
    for (const t of inp.taps) {
      const i = Math.floor((t.y - this.y + this.step / 2 - 4 * this.scale) / this.step);
      if (i < 0 || i >= n || t.x < 0 || t.x > W) continue;
      this.sel = i;
      return this.rows[i].change ? this.turn(t.x < W / 2 ? -1 : 1) : this.go();
    }
    if (inp.left || inp.right) return this.turn(inp.right ? 1 : -1);
    if (inp.start) return this.go();
    if (inp.back && this.back) { this.sfx('menu'); this.back(); }
  }
  turn(d) { const r = this.rows[this.sel]; if (r.change) { r.change(d); this.sfx('menu'); } }
  go() {
    const r = this.rows[this.sel];
    if (r.act) { this.sfx('select'); r.act(); } else this.turn(1);
  }
  draw(g, t) {
    this.extra?.(g, t);
    this.rows.forEach((r, i) => {
      const y = this.y + i * this.step, on = i === this.sel, col = on ? LIT : DIM, s = this.scale;
      const label = r.label;
      if (!r.value) {
        text(g, label, W / 2, y, col, 0.5, s);
        if (on) { const w = textWidth(label, s) / 2 + 12 + (t % 40 < 20 ? 0 : 2); star(g, W / 2 - w, y + 4 * s); star(g, W / 2 + w, y + 4 * s); }
        return;
      }
      if (label) text(g, label, W / 2 - 14, y, col, 1, s);
      const x = label ? W / 2 + 84 : W / 2;
      text(g, r.value(), x, y, on ? BONE : DIM, 0.5, s);
      if (on) { text(g, '<', x - (label ? 62 : 80), y, LIT, 0.5, s); text(g, '>', x + (label ? 62 : 80), y, LIT, 0.5, s); }
    });
  }
}
function star(g, x, y) {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = '#a45cff'; g.fillRect(x - 3, y - 1, 7, 2); g.fillRect(x, y - 4, 1, 8); g.fillRect(x - 1, y - 2, 3, 4);
}
