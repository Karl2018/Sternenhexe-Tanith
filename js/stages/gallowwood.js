import { FIRE, ICE, CFG } from '../config.js';
import { spawnEnemy } from '../enemies.js';
import { Branch } from '../obstacles.js';
import '../bosses/stag.js';

// STAGE 1. Teaches one element at a time, then switching.
// Order of ideas: crows, fire, branches, ice, brittle branches, lanterns that
// switch, branches that move, then all of it together.

const MID = CFG.view.w / 2;

export function gallowwood() {
  const script = [];
  const at = (t, fn) => script.push([t, fn]);

  // n crows in a line from one side (-1 left, 1 right)
  const cross = (t, side, y, el = null, n = 7, dip = 110) => {
    for (let i = 0; i < n; i++)
      at(t + i * 13, g => spawnEnemy(g, 'crow', MID + side * 196, y, { path: 'cross', side, el, dip, fireAt: 40 + i * 7 }));
    at(t, g => g.sfx('caw'));
  };
  // crows weaving down from the top at the given columns
  const dive = (t, xs, el = null, gap = 16) => {
    xs.forEach((x, i) => at(t + i * gap, g => spawnEnemy(g, 'crow', x, -14, { path: 'dive', el, phase: i * 0.7, fireAt: 34 })));
    at(t, g => g.sfx('caw'));
  };
  const husk = (t, x, y, el, opt = {}) => at(t, g => spawnEnemy(g, 'husk', x, y, { el, ...opt }));
  const wraith = (t, x, y, el, opt = {}) => at(t, g => spawnEnemy(g, 'wraith', x, y, { el, ...opt }));
  const branch = (t, opt) => at(t, g => g.obstacles.push(new Branch({ seed: t, ...opt })));

  // -- DEAD EAVES: crows, then fire alone
  cross(190, -1, 50);
  cross(370, 1, 50);
  dive(480, [110, 180, 250], FIRE);
  branch(520, { side: -1, len: 130, angle: 0.1 });
  cross(620, -1, 60, FIRE, 6);
  husk(800, MID, 92, FIRE, { stay: 330 });
  branch(960, { side: 1, len: 140, angle: -0.1 });
  dive(1090, [80, 280, 130, 230], FIRE);
  husk(1230, 105, 88, FIRE, { stay: 290 });
  husk(1270, 255, 88, FIRE, { stay: 290, delay: 50 });

  // -- FIRST FROST: ice alone, brittle branches
  cross(1720, 1, 60, ICE, 6);
  husk(1890, MID, 92, ICE, { stay: 330, shot: 'ring' });
  dive(1960, [70, 290], ICE);
  branch(2010, { side: -1, len: 170, angle: 0.02, thin: true });
  cross(2250, -1, 56, ICE, 6);
  branch(2140, { side: 1, len: 170, angle: 0.02, thin: true });
  dive(2430, [90, 140, 190, 240, 290], ICE);
  husk(2570, 100, 84, ICE, { stay: 280 });
  husk(2610, 260, 84, ICE, { stay: 280, delay: 50 });

  // -- LANTERNS: the first enemy that changes element
  wraith(2990, MID, 96, FIRE, { stay: 700 });
  dive(3180, [60, 300], ICE);
  cross(3420, 1, 50, FIRE, 6);
  husk(3540, MID, 86, ICE, { stay: 230 });
  branch(3260, { side: -1, len: 120, angle: -0.15 });

  // -- CREAKING BOUGHS (checkpoint): branches that sweep and fall
  branch(3870, { side: -1, len: 162, angle: -1.0, to: 0.25, kind: 'sweep', trigger: 90 });
  branch(4080, { side: 1, len: 162, angle: -1.0, to: 0.25, kind: 'sweep', trigger: 90 });
  husk(4000, 110, 84, FIRE, { stay: 260 });
  cross(4190, -1, 50, FIRE, 5, 80);
  branch(4370, { side: 1, len: 160, angle: 0.05, kind: 'fall', trigger: 60 });
  husk(4400, 90, 80, ICE, { stay: 240, shot: 'ring' });
  cross(4460, 1, 50, ICE, 5, 80);
  branch(4640, { side: -1, len: 160, angle: 0.05, kind: 'fall', trigger: 60 });
  husk(4700, 230, 84, FIRE, { stay: 280, shot: 'ring' });
  branch(4860, { side: -1, len: 160, angle: -0.9, to: 0.3, kind: 'sweep', trigger: 100 });

  // -- THE HANGING CHOIR: fire and ice by turns
  [[70, FIRE], [143, ICE], [217, FIRE], [290, ICE]].forEach(([x, el], i) =>
    husk(5180 + i * 10, x, 72 + (i % 2) * 22, el, { stay: 440, delay: el === FIRE ? 0 : 52, shot: 'fan' }));
  branch(5480, { side: 1, len: 160, angle: 0, thin: true });
  dive(5760, [60, 110, 160], FIRE);
  dive(5860, [300, 250, 200], ICE);

  // -- LAST LIGHT: everything at once
  wraith(6040, 120, 84, FIRE, { stay: 560 });
  branch(6220, { side: 1, len: 155, angle: 0.05, kind: 'fall', trigger: 60 });
  husk(6260, 290, 80, ICE, { stay: 300, delay: 30 });
  cross(6330, 1, 44, null, 6, 60);
  branch(6470, { side: -1, len: 160, angle: -1.0, to: 0.2, kind: 'sweep', trigger: 90 });
  wraith(6700, 240, 90, ICE, { stay: 380, flip: -1 });
  dive(6620, [70, 130], FIRE);
  cross(6900, -1, 50, null, 7, 90);

  script.sort((a, b) => a[0] - b[0]);
  return {
    name: 'THE GALLOWWOOD', numeral: 'I', epigraph: 'WHAT WAS HANGED HERE STILL GROWS.', theme: 'gallowwood',
    music: 'gallowwood', bossMusic: 'stag', boss: 'stag',
    script, bossAt: 7100, clearText: 'THE STAG LIES STILL',
    marks: [
      { name: 'DEAD EAVES', t: 0 }, { name: 'FIRST FROST', t: 1700 }, { name: 'LANTERNS', t: 2940 },
      { name: 'CREAKING BOUGHS', t: 3800, checkpoint: true }, { name: 'HANGING CHOIR', t: 5160 },
      { name: 'LAST LIGHT', t: 6020 }, { name: 'BOSS', t: 7100 },
    ],
  };
}
