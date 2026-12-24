import { CFG, FIRE } from './config.js';
import { makeCanvas } from './art/pixel.js';

// Touch controls. A finger anywhere moves Tanith by as much as it moves, so it
// never has to cover her. A second finger focuses. The buttons are real page
// elements outside the picture. Mouse clicks only work the menus.
const { w: W, h: H } = CFG.view;

export class Touch {
  constructor(input, canvas) {
    this.input = input; this.canvas = canvas;
    this.fingers = new Map();
    this.box = document.getElementById('touch');
    this.buttons = {};
    for (const [id, action] of [['switch', 'switch'], ['burst', 'burst'], ['pause', 'pause']]) {
      const b = this.buttons[id] = document.getElementById(`t-${id}`);
      b.icon = makeCanvas(24, 24); b.append(b.icon);
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); input.device = 'touch'; input.edges.add(action); b.classList.add('on'); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('on'));
    }
    const at = e => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    };
    window.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const p = at(e);
      if (e.pointerType !== 'mouse') input.device = 'touch';
      this.fingers.set(e.pointerId, { ...p, x0: p.x, y0: p.y, mouse: e.pointerType === 'mouse' });
      this.focus();
    });
    window.addEventListener('pointermove', e => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      const p = at(e), lead = this.fingers.values().next().value === f;
      if (lead && !f.mouse) {
        const k = input.touchFocus ? CFG.touch.focusGain : CFG.touch.gain;
        input.drag.x += (p.x - f.x) * k; input.drag.y += (p.y - f.y) * k;
      }
      f.x = p.x; f.y = p.y;
    });
    const end = e => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      this.fingers.delete(e.pointerId);
      if (e.type === 'pointerup' && Math.hypot(f.x - f.x0, f.y - f.y0) < 14) input.taps.push({ x: f.x0, y: f.y0 });
      this.focus();
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('blur', () => { this.fingers.clear(); this.focus(); });
    window.addEventListener('contextmenu', e => e.preventDefault());
    this.paintPause();
  }

  focus() { this.input.touchFocus = [...this.fingers.values()].filter(f => !f.mouse).length > 1; }

  // Shows the buttons while playing and keeps their pictures up to date.
  update(playing, player) {
    const show = playing && this.input.device === 'touch';
    if (show !== this.shown) { this.shown = show; this.box.classList.toggle('show', show); }
    if (!show) return;
    const fill = Math.round(player.meter / CFG.arcane.max * 20), key = `${player.shield}|${fill}|${player.canBurst}`;
    if (key === this.key) return;
    this.key = key;
    this.paintSwitch(player.shield === FIRE);
    this.paintBurst(fill, player.canBurst);
  }

  // both elements, the active one lit
  paintSwitch(fire) {
    const g = this.buttons.switch.icon.getContext('2d');
    g.clearRect(0, 0, 24, 24);
    const row = (x, y, w, c) => { g.fillStyle = c; g.fillRect(x - (w >> 1), y, w, 1); };
    [1, 1, 3, 3, 5, 5, 7, 9, 9, 9, 9, 7, 5].forEach((w, i) => row(6, 5 + i, w, fire ? i > 7 && w > 5 ? '#ffc247' : '#ff7417' : '#5a3320'));
    [1, 1, 3, 3, 5, 5, 7, 7, 5, 5, 3, 3, 1, 1].forEach((w, i) => row(18, 5 + i, w, fire ? '#33475a' : i < 6 ? '#f2fcff' : '#8fd2ff'));
  }
  paintBurst(fill, ready) {
    const g = this.buttons.burst.icon.getContext('2d');
    g.clearRect(0, 0, 24, 24);
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const a = Math.abs(x - 11.5), b = Math.abs(y - 11.5);
      if (a * b > 9 || a + b > 12.5) continue;                       // a four-pointed star
      g.fillStyle = y >= 22 - fill ? (ready ? '#b87bff' : '#6b4a94') : '#2f2738';
      g.fillRect(x, y, 1, 1);
    }
    this.buttons.burst.classList.toggle('ready', ready);
  }
  paintPause() {
    const g = this.buttons.pause.icon.getContext('2d');
    g.fillStyle = '#a89f92'; g.fillRect(6, 5, 4, 14); g.fillRect(14, 5, 4, 14);
  }
}
