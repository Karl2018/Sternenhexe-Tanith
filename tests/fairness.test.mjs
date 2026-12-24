// Stage fairness: a bot must clear each stage untouched, with no Burst.
// Set STAGE=1.. and DIFF=easy|normal|hard to run one part (parts can run in parallel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { CFG } from '../js/config.js';
import { Bot } from './bot.mjs';

const diffs = process.env.DIFF ? [process.env.DIFF] : Object.keys(CFG.difficulty);
const STAGES = {
  1: ['cinder', 'rime', 'twin', 'boughs', 'lunge', 'weave'],
  2: ['gaze', 'slam', 'twin', 'press', 'weave'],
  3: ['plumes', 'bolts', 'chain', 'gale', 'dive', 'tempest'],
};
const picked = process.env.STAGE ? [process.env.STAGE] : Object.keys(STAGES);
const where = g => `${g.stage.marks.findLast(m => m.t <= g.stage.clock).name} clock ${g.stage.clock} ${g.boss?.atkName ?? ''}`;

function play(g, bot, until, max = 12000) {
  const hits = [];
  let n = 0;
  for (let i = 0; i < max && !until(g); i++) {
    g.player.lives = 3;
    g.tick(bot.think(g));
    if (g.hits > n) { n = g.hits; hits.push(where(g)); }
  }
  return hits;
}

for (const stage of picked.map(Number)) for (const d of diffs) {
  const difficulty = d, label = `stage ${stage} ${d}`;
  for (const fire of [true, false])
    test(`${label}: waves survivable ${fire ? 'while firing' : 'without firing a shot'}`, () => {
      const g = new Game({ difficulty });
      g.start(stage);
      const bot = new Bot({ fire });
      const hits = play(g, bot, g => g.stage.bossT >= 0);
      assert.deepEqual(hits, []);
      assert.ok(g.stage.bossT >= 0, 'reaches the boss');
      assert.ok(bot.shortest >= CFG.fairness.minSwitchWarning);
    });

  test(`${label}: boss can be beaten untouched`, () => {
    const g = new Game({ difficulty });
    g.start(stage, 6);
    const hits = play(g, new Bot({ fire: true }), g => g.cleared);
    assert.deepEqual(hits, []);
    assert.ok(g.cleared, 'stage is cleared');
    console.log(`# ${label} boss fight took ${Math.round(g.t / 60)} s`);
  });

  for (const name of STAGES[stage])
    test(`${label}: ${name} survivable, repeated`, () => {
      const g = new Game({ difficulty });
      g.start(stage, 6);
      const bot = new Bot();
      play(g, bot, g => g.boss);
      g.boss.locked = name;
      assert.deepEqual(play(g, bot, () => false, 1700), []);
    });
}
