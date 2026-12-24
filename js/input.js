// Keyboard input. Physical key codes are used so Shift and keyboard layout
// don't change the bindings. Gamepad and touch arrive in step 6 and will feed
// the same sample() result.
const BIND = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  fire: ['KeyZ', 'KeyJ'], switch: ['KeyX', 'KeyK'], burst: ['KeyC', 'KeyL'],
  focus: ['ShiftLeft', 'ShiftRight'], pause: ['Escape', 'KeyP'], confirm: ['Enter', 'Space'],
};
const LOOKUP = {};
for (const [action, codes] of Object.entries(BIND)) for (const c of codes) LOOKUP[c] = action;

export class Input {
  constructor(target = window) {
    this.down = new Map();      // code -> press order
    this.order = 0;
    this.edges = new Set();     // actions pressed since the last sample()
    this.rawEdges = new Set();  // key codes, for debug keys
    target.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const a = LOOKUP[e.code];
      if (a) e.preventDefault();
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

  // Called once per tick. A tap shorter than one tick is still seen: both
  // presses and brief movement taps are latched until read.
  sample() {
    const e = this.edges;
    const tap = (neg, pos) => (e.has(pos) ? 1 : 0) - (e.has(neg) ? 1 : 0);
    const out = {
      dx: this.axis('left', 'right') || tap('left', 'right'),
      dy: this.axis('up', 'down') || tap('up', 'down'),
      fire: !!this.held('fire') || e.has('fire'),
      focus: !!this.held('focus'),
      switch: e.has('switch'),
      burst: e.has('burst'),
      pause: e.has('pause'),
      start: e.has('fire') || e.has('confirm'),
      left: e.has('left'), right: e.has('right'),
      raw: new Set(this.rawEdges),
    };
    e.clear();
    this.rawEdges.clear();
    return out;
  }
}
