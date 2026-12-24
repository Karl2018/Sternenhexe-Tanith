import { FIRE, ICE, CFG } from '../config.js';
import { spawnEnemy } from '../enemies.js';
import { Wall } from '../obstacles.js';
import '../bosses/sentinel.js';

// STAGE 2. Teaches position while switching.
// Order of ideas: still walls as cover, walls that slide, armour that changes
// element, pillars that crush, then crossfire of both elements.

const { w: W } = CFG.view, TOP = -44;

export function bastion() {
  const script = [];
  const at = (t, fn) => script.push([t, fn]);

  const turret = (g, wall, ox, el, delay) => spawnEnemy(g, 'turret', 0, 0, { wall, ox, el, delay });
  // one free-standing block; guns = [[offset, element, delay], ...]
  const block = (t, x, w, h = 34, opt = {}, guns = []) => at(t, g => {
    const o = new Wall({ x, y: TOP, w, h, ...opt });
    g.obstacles.push(o);
    guns.forEach(q => turret(g, o, ...q));
  });
  // a wall across the whole screen with one gap; `to` slides the gap along
  const gate = (t, gap, width, { to = null, trigger = 170, time = 60, h = 32, left = [], right = [] } = {}) => at(t, g => {
    const pad = 340, moves = to === null ? [] : [{ at: trigger, dx: to - gap, time }];
    const a = new Wall({ x: gap - pad, y: TOP, w: pad, h, moves }), b = new Wall({ x: gap + width, y: TOP, w: pad, h, moves });
    g.obstacles.push(a, b);
    left.forEach(([x, el, d]) => turret(g, a, x - (gap - pad), el, d));
    right.forEach(([x, el, d]) => turret(g, b, x - gap - width, el, d));
  });
  // two halves that grind together from a wide gap to a narrow one
  const jaws = (t, mid, from, to, trigger = 150) => at(t, g => {
    const d = (from - to) / 2, pad = 340;
    g.obstacles.push(
      new Wall({ x: mid - from / 2 - pad, y: TOP, w: pad, h: 32, moves: [{ at: trigger, dx: d, time: 80 }] }),
      new Wall({ x: mid + from / 2, y: TOP, w: pad, h: 32, moves: [{ at: trigger, dx: -d, time: 80 }] }));
  });
  // a pillar that rams in from one side as it passes
  const pillar = (t, side, reach, trigger = 150) => at(t, g => {
    const w = reach + 20;
    g.obstacles.push(new Wall({
      kind: 'pillar', x: side < 0 ? -w + 12 : W - 12, y: TOP, w, h: 42,
      moves: [{ at: trigger, dx: -side * (reach - 12), time: 14 }, { at: trigger + 90, dx: side * (reach - 12), time: 50, quiet: true }],
    }));
  });
  const armour = (t, x, el, opt = {}) => at(t, g => spawnEnemy(g, 'armour', x, 84, { el, ...opt }));
  const gargoyle = (t, side, el, opt = {}) => at(t, g => spawnEnemy(g, 'gargoyle', side < 0 ? 26 : W - 26, -24, { el, side, ...opt }));

  // -- THE FLOODED GATE: walls stand still and stop shots
  block(190, -20, 160);
  block(330, 220, 160);
  gargoyle(470, -1, FIRE);
  gargoyle(540, 1, FIRE);
  block(700, 120, 120, 34, {}, [[25, FIRE, 30], [95, FIRE, 88]]);
  block(900, -20, 130, 34, {}, [[90, ICE, 40]]);
  block(1010, 250, 130, 34, {}, [[40, ICE, 60]]);
  gargoyle(1160, 1, ICE);
  gargoyle(1230, -1, ICE);
  gate(1380, 130, 110, { left: [[60, ICE, 40]], right: [[300, ICE, 40]] });

  // -- SLIDING STONES: the gap moves, with a warning
  gate(1680, 50, 116, { to: 200, right: [[290, FIRE, 40]] });
  gate(1910, 200, 112, { to: 70, left: [[70, ICE, 40]] });
  gargoyle(2110, -1, FIRE);
  gargoyle(2150, 1, FIRE);
  jaws(2240, 180, 250, 112);
  gate(2480, 224, 110, { to: 96, left: [[120, FIRE, 40], [190, FIRE, 98]] });
  gate(2720, 40, 104, { to: 170, right: [[200, ICE, 40], [310, ICE, 98]] });

  // -- THE GARRISON: fire, then ice, with cover drifting by
  armour(3000, 180, FIRE, { stay: 560 });
  armour(3250, 90, ICE, { stay: 380, delay: 30 });
  block(3180, 20, 84);
  block(3300, 256, 84);
  gargoyle(3480, -1, ICE);

  // -- CRUSHING HALL (checkpoint): pillars
  pillar(3860, -1, 210);
  pillar(4030, 1, 210);
  pillar(4210, -1, 200);
  armour(4130, 230, FIRE, { stay: 330 });
  gargoyle(4330, 1, FIRE);
  pillar(4420, 1, 200);
  pillar(4600, -1, 150);
  pillar(4600, 1, 110, 190);
  armour(4760, 120, ICE, { stay: 420 });

  // -- CROSSFIRE: both elements from the walls
  block(5130, -20, 110, 34, {}, [[80, FIRE, 40]]);
  block(5130, 270, 110, 34, {}, [[30, ICE, 115]]);
  gate(5380, 130, 104, { left: [[70, FIRE, 40]], right: [[290, ICE, 115]] });
  gargoyle(5530, -1, FIRE, { wake: 70 });
  gargoyle(5570, 1, FIRE);
  gargoyle(5650, 1, ICE);
  gargoyle(5690, -1, ICE);
  gate(5760, 60, 104, { to: 200, right: [[250, ICE, 40]] });

  // -- LAST WATCH: all of it
  armour(6010, 100, FIRE, { stay: 420 });
  jaws(6120, 180, 240, 104);
  pillar(6330, 1, 190);
  gargoyle(6430, -1, ICE);
  armour(6560, 250, ICE, { stay: 330 });
  block(6640, 140, 80, 34, {}, [[40, FIRE, 40]]);
  gate(6800, 200, 104, { to: 80, left: [[60, ICE, 40]], right: [[330, FIRE, 98]] });

  script.sort((a, b) => a[0] - b[0]);
  return {
    name: 'THE SUNKEN BASTION', numeral: 'II', epigraph: 'THE GARRISON DROWNED AT ITS POST.', theme: 'bastion',
    music: 'bastion', bossMusic: 'sentinel', boss: 'sentinel',
    script, bossAt: 7000, clearText: 'THE LONG WATCH IS OVER',
    marks: [
      { name: 'FLOODED GATE', t: 0 }, { name: 'SLIDING STONES', t: 1640 }, { name: 'THE GARRISON', t: 2960 },
      { name: 'CRUSHING HALL', t: 3820, checkpoint: true }, { name: 'CROSSFIRE', t: 5110 },
      { name: 'LAST WATCH', t: 5990 }, { name: 'BOSS', t: 7000 },
    ],
  };
}
