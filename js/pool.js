// Fixed-size object pool. Live items are always items[0..count-1]; killing one
// swaps it with the last live item, so iterate backwards when removing.
export class Pool {
  constructor(size, make) {
    this.items = Array.from({ length: size }, make);
    this.count = 0;
  }
  spawn() {
    return this.count < this.items.length ? this.items[this.count++] : null;
  }
  kill(i) {
    const last = --this.count;
    const dead = this.items[i];
    this.items[i] = this.items[last];
    this.items[last] = dead;
  }
  clear() { this.count = 0; }
}
