import { FIRE, ICE, CFG } from '../config.js';
import '../bosses/oath.js';

// STAGE 4. A short, quiet climb above the burning clouds, then the last fight.
// Nothing here attacks. Stray embers and flakes drift down one element at a
// time, so Tanith can fill her meter before the end.

const { w: W } = CFG.view;

export function oath() {
  const script = [];
  const at = (t, fn) => script.push([t, fn]);
  const say = (t, text) => at(t, g => g.say(text, 270));
  const drift = (t, el, n, x0, step, gap = 20) => {
    for (let i = 0; i < n; i++) at(t + i * gap, g => g.shots.fire(x0 + step * i, -10, Math.PI / 2, 1.25, el));
  };
  say(210, 'NO BIRDS FOLLOW HER THIS HIGH.');
  drift(330, FIRE, 9, 60, 30);
  say(560, 'BELOW, EVERYTHING SHE HAS CROSSED IS BURNING.');
  drift(660, FIRE, 9, 300, -30);
  at(860, g => { g.stage.shadowT = g.t; g.sfx('gust'); });       // something vast passes behind the clouds
  say(940, 'SOMETHING IS ALREADY HERE.');
  drift(1080, ICE, 9, 60, 30);
  drift(1290, ICE, 9, 300, -30);
  say(1400, 'IT HAS BEEN WAITING A VERY LONG TIME.');
  at(1640, g => g.sfx('roar'));
  script.sort((a, b) => a[0] - b[0]);
  return {
    name: 'THE LAST OATH', numeral: 'IV', epigraph: 'HE SWORE TO STAND UNTIL RELIEVED.', theme: 'oath',
    music: 'quiet', bossMusic: 'oath', boss: 'oath', final: true, shadowT: null,
    script, bossAt: 1700, clearText: 'THE OATH IS ENDED',
    marks: [
      { name: 'THE QUIET', t: 0 }, { name: 'BOSS', t: 1700, checkpoint: true },
      { name: 'PHASE 2', t: 1700, phase: 1, checkpoint: true }, { name: 'PHASE 3', t: 1700, phase: 2, checkpoint: true },
    ],
  };
}
