import { CFG } from './config.js';

// Keyboard, gamepad and touch, merged into one sample() per tick.
// Physical key codes are used so Shift and keyboard layout don't change the
// bindings. `device` is whichever was used last: keys, pad or touch.
const BIND = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  fire: ['KeyZ', 'KeyJ'], switch: ['KeyX', 'KeyK'], burst: ['KeyC', 'KeyL'],
  focus: ['ShiftLeft', 'ShiftRight'], pause: ['Escape', 'KeyP'], confirm: ['Enter', 'Space'],
};
const LOOKUP = {};
for (const [action, codes] of Object.entries(BIND)) for (const c of codes) LOOKUP[c] = action;

// Standard gamepad layout, named after the Xbox buttons.
const PAD = {
  fire: [0], switch: [2, 5], burst: [3, 1], focus: [4, 6, 7], pause: [9], back: [1],
  up: [12], down: [13], left: [14], right: [15],
};

export class Input {
  constructor(target = window) {
    this.device = 'keys';
    this.down = new Map();      // code -> press order
    this.order = 0;
    this.edges = new Set();     // actions pressed since the last sample()
    this.rawEdges = new Set();  // key codes, for debug keys
    this.taps = [];             // presses on the picture, in game pixels
    this.padHeld = new Set();
    this.drag = { x: 0, y: 0 }; // distance the finger is still ahead of Tanith
    this.touchFocus = false;
    target.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const a = LOOKUP[e.code];
      if (a) { e.preventDefault(); this.device = 'keys'; }
      if (e.repeat) return;
      this.down.set(e.code, ++this.order);
      if (a) this.edges.add(a);
      this.rawEdges.add(e.code);
    });
    target.addEventListener('keyup', e => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  held(action) {
    let latest = 0;
    for (const c of BIND[action]) latest = Math.max(latest, this.down.get(c) ?? 0);
    return latest;
  }

  // If both directions are held, the most recent press wins, so fast
  // left-right taps never stall.
  axis(neg, pos) {
    const n = this.held(neg), p = this.held(pos);
    return n === p ? 0 : n > p ? -1 : 1;
  }

  // Reads the first connected gamepad; new presses join the same edges.
  readPad() {
    let pad = null;
    try { pad = [...navigator.getGamepads()].find(p => p?.connected); } catch { /* not supported */ }
    if (!pad) { this.padHeld.clear(); return { x: 0, y: 0 }; }
    const now = new Set();
    for (const [a, ids] of Object.entries(PAD)) if (ids.some(i => pad.buttons[i]?.pressed || pad.buttons[i]?.value > 0.5)) now.add(a);
    // stick with a round dead zone; the rest is analogue
    let x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
    const m = Math.hypot(x, y), D = CFG.pad.deadZone;
    const k = m > D ? Math.min(1, (m - D) / (CFG.pad.full - D)) / m : 0;
    x *= k; y *= k;
    if (x < -0.6) now.add('sLeft'); if (x > 0.6) now.add('sRight');
    if (y < -0.6) now.add('sUp'); if (y > 0.6) now.add('sDown');
    for (const a of now) if (!this.padHeld.has(a)) this.edges.add({ sLeft: 'left', sRight: 'right', sUp: 'up', sDown: 'down' }[a] ?? a);
    if (now.size || m > D) this.device = 'pad';
    this.padHeld = now;
    if (now.has('left')) x = -1; if (now.has('right')) x = 1;
    if (now.has('up')) y = -1; if (now.has('down')) y = 1;
    return { x, y };
  }

  // Called once per tick. A tap shorter than one tick is still seen: both
  // presses and brief movement taps are latched until read.
  sample() {
    const stick = this.readPad();
    const e = this.edges, pad = this.padHeld;
    const tap = (neg, pos) => (e.has(pos) ? 1 : 0) - (e.has(neg) ? 1 : 0);
    const out = {
      dx: stick.x || this.axis('left', 'right') || tap('left', 'right'),
      dy: stick.y || this.axis('up', 'down') || tap('up', 'down'),
      drag: this.drag,
      fire: !!this.held('fire') || pad.has('fire') || e.has('fire') || this.device === 'touch',
      focus: !!this.held('focus') || pad.has('focus') || this.touchFocus,
      switch: e.has('switch'),
      burst: e.has('burst'),
      pause: e.has('pause'),
      start: e.has('fire') || e.has('confirm'),
      back: e.has('back') || e.has('pause') || (this.device === 'keys' && e.has('switch')),
      left: e.has('left'), right: e.has('right'), up: e.has('up'), down: e.has('down'),
      taps: this.taps,
      raw: new Set(this.rawEdges),
    };
    this.taps = [];
    e.clear();
    this.rawEdges.clear();
    return out;
  }

  settle() { this.drag.x = this.drag.y = 0; }
}
