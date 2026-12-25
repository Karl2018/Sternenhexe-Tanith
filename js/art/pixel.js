// Tiny software rasteriser. Sprites are described as shapes and filled pixel
// by pixel, so nothing is ever smoothed.

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16;

export function hash(x, y = 0, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function lerpTable(points, y) {
  if (y <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++)
    if (y <= points[i][0]) {
      const [y0, v0] = points[i - 1], [y1, v1] = points[i];
      return v0 + (v1 - v0) * (y - y0) / (y1 - y0);
    }
  return points[points.length - 1][1];
}

export class Px {
  constructor(w, h) { this.w = w; this.h = h; this.b = new Array(w * h).fill(null); }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.b[y * this.w + x]; }
  set(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (typeof c === 'function') c = c(x, y);
    if (c) this.b[y * this.w + x] = c;
  }
  area(x0, y0, x1, y1, inside, c) {
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.w - 1, Math.ceil(x1)); x++)
        if (inside(x + 0.5, y + 0.5)) this.set(x, y, c);
    return this;
  }
  poly(pts, c) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return this.area(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
      let r = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) r = !r;
      }
      return r;
    }, c);
  }
  ell(cx, cy, rx, ry, c, tilt = 0) {
    const co = Math.cos(tilt), si = Math.sin(tilt), m = Math.max(rx, ry);
    return this.area(cx - m, cy - m, cx + m, cy + m, (x, y) => {
      const u = (x - cx) * co + (y - cy) * si, v = (y - cy) * co - (x - cx) * si;
      return (u / rx) ** 2 + (v / ry) ** 2 < 1;
    }, c);
  }
  // tapered stroke through a list of points
  limb(pts, r0, r1, c) {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const ra = r0 + (r1 - r0) * i / n, rb = r0 + (r1 - r0) * (i + 1) / n;
      const m = Math.max(ra, rb) + 1, L = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      this.area(Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.max(ax, bx) + m, Math.max(ay, by) + m, (x, y) => {
        const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L));
        const r = ra + (rb - ra) * k;
        return (x - ax - k * (bx - ax)) ** 2 + (y - ay - k * (by - ay)) ** 2 < r * r;
      }, c);
    }
    return this;
  }
  // recolour pixels that face an empty neighbour in direction (dx, dy)
  rim(c, dx = -1, dy = 0) {
    const hit = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (this.get(x, y) && !this.get(x + dx, y + dy)) hit.push([x, y]);
    for (const [x, y] of hit) this.set(x, y, c);
    return this;
  }
  outline(c) {
    const hit = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) hit.push([x, y]);
    for (const [x, y] of hit) this.set(x, y, c);
    return this;
  }
  mirror() {
    const p = new Px(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.b[y * this.w + x] = this.b[y * this.w + this.w - 1 - x];
    return p;
  }
  canvas(flat = null) {
    const c = makeCanvas(this.w, this.h), g = c.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const v = this.b[y * this.w + x];
      if (v) { g.fillStyle = flat ?? v; g.fillRect(x, y, 1, 1); }
    }
    return c;
  }
}

// { img, flash } pair used by every enemy sprite. A hit lights the sprite up
// but never blanks it out, so its shape and element stay readable under fire.
const LIT = new Map();
const lit = c => {
  if (!LIT.has(c)) { const n = parseInt(c.slice(1), 16); LIT.set(c, `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (235 - v) * 0.34)).join()})`); }
  return LIT.get(c);
};
export function sprite(px) {
  const f = new Px(px.w, px.h);
  f.b = px.b.map(c => c && lit(c));
  return { img: px.canvas(), flash: f.canvas(), w: px.w, h: px.h };
}

// Draws capsules straight to the screen in crisp squares. Used for branches
// and antlers, which rotate too freely for pre-drawn frames.
export function stampSegs(g, segs, pal, texture = true) {
  const pass = (col, grow, ox, oy, minR = 0) => {
    g.fillStyle = col;
    for (const s of segs) {
      const L = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(1, Math.ceil(L / 1.6));
      for (let i = 0; i <= n; i++) {
        const k = i / n, r = s[4] + (s[5] - s[4]) * k;
        if (r < minR) continue;
        const rr = Math.max(0.5, r + grow), d = Math.round(rr * 2);
        g.fillRect(Math.round(s[0] + (s[2] - s[0]) * k - rr + ox * r), Math.round(s[1] + (s[3] - s[1]) * k - rr + oy * r), d, d);
      }
    }
  };
  pass(pal[0], 1.2, 0, 0);
  pass(pal[1], 0, 0, 0);
  pass(pal[2], -1.2, -0.25, -0.3, 1.6);
  if (!texture) return;
  // knots, cracks and a lit upper edge at fixed places along each segment
  segs.forEach((s, j) => {
    const L = Math.hypot(s[2] - s[0], s[3] - s[1]);
    for (let d = 1; d < L; d += 2.5) {
      const k = d / L, r = s[4] + (s[5] - s[4]) * k, h = hash(j, d * 4, 9);
      const x = s[0] + (s[2] - s[0]) * k, y = s[1] + (s[3] - s[1]) * k;
      if (h > 0.45) { g.fillStyle = pal[3]; g.fillRect(Math.round(x), Math.round(y - r), 2, 1); }
      if (h < 0.35 && r > 2.4) { g.fillStyle = pal[0]; g.fillRect(Math.round(x), Math.round(y + (h * 5.7 - 1) * r * 0.6), 3, 1); }
    }
  });
}
