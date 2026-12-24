// Stage 1 fairness: a bot must clear it untouched, with no Burst.
// Set DIFF=easy|normal|hard to run one difficulty (they can run in parallel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { CFG } from '../js/config.js';
import { Bot } from './bot.mjs';

const diffs = process.env.DIFF ? [process.env.DIFF] : Object.keys(CFG.difficulty);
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

for (const difficulty of diffs) {
  for (const fire of [true, false])
    test(`${difficulty}: waves survivable ${fire ? 'while firing' : 'without firing a shot'}`, () => {
      const g = new Game({ difficulty });
      g.start(1);
      const bot = new Bot({ fire });
      const hits = play(g, bot, g => g.stage.bossT >= 0);
      assert.deepEqual(hits, []);
      assert.ok(g.stage.bossT >= 0, 'reaches the boss');
      assert.ok(bot.shortest >= CFG.fairness.minSwitchWarning);
    });

  test(`${difficulty}: boss can be beaten untouched`, () => {
    const g = new Game({ difficulty });
    g.start(1, 6);
    const hits = play(g, new Bot({ fire: true }), g => g.cleared);
    assert.deepEqual(hits, []);
    assert.ok(g.cleared, 'stage is cleared');
    console.log(`# ${difficulty} boss fight took ${Math.round(g.t / 60)} s`);
  });

  for (const name of ['cinder', 'rime', 'twin', 'boughs', 'lunge', 'weave'])
    test(`${difficulty}: ${name} survivable, repeated`, () => {
      const g = new Game({ difficulty });
      g.start(1, 6);
      const bot = new Bot();
      play(g, bot, g => g.boss);
      g.boss.locked = name;
      assert.deepEqual(play(g, bot, () => false, 1700), []);
    });
}
