import { FIRE, ICE, CFG } from '../config.js';
import { spawnEnemy } from '../enemies.js';
import { Lightning, Cloud } from '../obstacles.js';
import '../bosses/matriarch.js';

// STAGE 3. Teaches reading several threats at once.
// Order of ideas: lightning by itself, wisps, wind by itself, wyverns with
// lightning, chains between clouds, then all of it.

const { w: W, h: H } = CFG.view, MID = W / 2;

export function sky() {
  const script = [];
  const at = (t, fn) => script.push([t, fn]);

  const harpy = (t, x, y, el, opt = {}) => at(t, g => spawnEnemy(g, 'harpy', x, y, { el, side: x < MID ? -1 : 1, ...opt }));
  const wisps = (t, x, el, n = 5, turn = 1, delay = 50) => {
    for (let i = 0; i < n; i++) at(t + i * 24, g => spawnEnemy(g, 'wisp', x, -20, { el, turn, phase: i * 0.5, delay: delay + i * 14 }));
  };
  const wyvern = (t, side, y, el) => at(t, g => spawnEnemy(g, 'wyvern', 0, y, { side, el }));
  // columns at fixed places, or 'aim' for where Tanith is when it begins
  const strike = (t, ...xs) => at(t, g => xs.forEach(x => {
    const X = x === 'aim' ? g.player.x : x;
    g.obstacles.push(new Lightning({ x0: X + (MID - X) * 0.15, y0: -10, x1: X, y1: H + 10 }));
  }));
  const slash = (t, x0, x1) => at(t, g => g.obstacles.push(new Lightning({ x0, y0: -10, x1, y1: H + 10 })));
  const gust = (t, dir, dur) => at(t, g => g.gust(dir, dur));
  // clouds drift down; bolts leap along them in order
  const chain = (t, pts, { first = 130, every = 46 } = {}) => at(t, g => {
    const vy = CFG.scroll;
    pts.forEach(([x, y]) => g.obstacles.push(new Cloud({ x, y, fromX: x < MID ? -60 : W + 60, vy })));
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      g.obstacles.push(new Lightning({ x0, y0, x1, y1, vy, delay: first + i * every }));
    }
  });

  // -- FIRST RAIN: lightning alone, then harpies
  strike(190, MID);
  strike(300, 90, 270);
  strike(410, 'aim');
  harpy(500, 110, 90, FIRE);
  harpy(560, 250, 90, FIRE, { delay: 40 });
  strike(780, 'aim');
  strike(870, 60, 180, 300);
  harpy(1010, MID, 80, ICE);
  harpy(1060, 80, 110, ICE, { delay: 30 });
  harpy(1100, 280, 110, ICE, { delay: 60 });
  strike(1330, 120, 240);

  // -- WISPLIGHT: many small things, one element at a time
  wisps(1560, 100, FIRE, 5, 1);
  wisps(1620, 260, FIRE, 5, -1);
  strike(1840, 'aim');
  wisps(1960, 180, ICE, 6, 1);
  slash(2130, 40, 320);
  slash(2220, 320, 40);
  wisps(2290, 80, ICE, 4, -1);
  wisps(2330, 280, FIRE, 4, 1, 100);
  harpy(2430, MID, 84, FIRE, { hover: 240 });

  // -- THE GALE: wind alone, then with company
  gust(2760, 1, 170);
  gust(3080, -1, 200);
  harpy(3140, 100, 90, FIRE, { hover: 270 });
  harpy(3200, 260, 90, ICE, { hover: 270, delay: 48 });
  wisps(3330, MID, ICE, 4, 1, 60);
  gust(3440, 1, 190);
  harpy(3480, 180, 80, FIRE, { hover: 200 });
  strike(3530, 90, 200);
  strike(3620, 150, 290);

  // -- BONE WINGS (checkpoint)
  wyvern(3880, -1, 92, FIRE);
  strike(4130, 'aim');
  strike(4260, 'aim');
  wyvern(4390, 1, 84, ICE);
  wisps(4500, 90, FIRE, 4, 1, 90);
  strike(4660, 60, 300);
  harpy(4760, 250, 96, FIRE, { hover: 220 });

  // -- CHAINED CLOUDS: bolts that leap across
  chain(5060, [[40, -30], [320, -30]]);
  chain(5190, [[320, -20], [180, -60], [40, -20]]);
  wisps(5110, 100, ICE, 5, 1, 60);
  harpy(5290, 110, 80, FIRE, { hover: 250 });
  harpy(5330, 250, 100, ICE, { hover: 250, delay: 46 });
  chain(5400, [[30, -30], [150, -70], [250, -30]]);
  wisps(5540, 280, FIRE, 5, -1);
  chain(5640, [[330, -30], [210, -70], [110, -30]]);
  harpy(5700, 80, 90, ICE, { hover: 190 });
  chain(5790, [[40, -30], [320, -50]]);

  // -- THE EYE: everything at once
  wyvern(6060, 1, 88, FIRE);
  gust(6130, -1, 200);
  harpy(6260, 90, 120, ICE, { hover: 230, delay: 30 });
  strike(6390, 'aim');
  chain(6430, [[330, -30], [200, -60], [90, -30]]);
  wisps(6530, 120, FIRE, 4, 1);
  wisps(6590, 250, ICE, 4, -1, 100);
  gust(6680, 1, 150);
  strike(6800, 100, 260);

  script.sort((a, b) => a[0] - b[0]);
  return {
    name: 'THE WEEPING SKY', numeral: 'III', epigraph: 'EVEN THE SAINTS HAVE WEPT THEIR FACES AWAY.', theme: 'sky',
    music: 'sky', bossMusic: 'matriarch', boss: 'matriarch',
    script, bossAt: 7000, clearText: 'THE STORM HAS LOST ITS MOTHER',
    marks: [
      { name: 'FIRST RAIN', t: 0 }, { name: 'WISPLIGHT', t: 1530 }, { name: 'THE GALE', t: 2720 },
      { name: 'BONE WINGS', t: 3820, checkpoint: true }, { name: 'CHAINED CLOUDS', t: 5030 },
      { name: 'THE EYE', t: 6030 }, { name: 'BOSS', t: 7000 },
    ],
  };
}
