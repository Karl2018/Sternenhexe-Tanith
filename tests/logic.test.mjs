import { Store } from '../js/store.js';
// Run with: node --test "tests/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { CFG, FIRE, ICE } from '../js/config.js';
import { EFFIGY_PATTERNS, spawnEnemy, BOTH } from '../js/enemies.js';
import { Bot } from './bot.mjs';
import { Wall, Lightning, Spear } from '../js/obstacles.js';

const idle = { dx: 0, dy: 0, fire: false, focus: false, switch: false, burst: false };
function empty() {
  const g = new Game();
  g.goTo(0); g.stage = { sections: [], update() {} };
  g.enemies.length = 0;
  g.player.invuln = 0;
  return g;
}
const shootAt = (g, el) => g.shots.fire(g.player.x, g.player.y - 40, Math.PI / 2, 2, el);
const run = (g, n, inp = idle) => { for (let i = 0; i < n; i++) g.tick(inp); };

test('matching shot is absorbed and fills the meter', () => {
  const g = empty();
  shootAt(g, FIRE); run(g, 40);
  assert.equal(g.player.lives, 3);
  assert.equal(g.player.meter, CFG.arcane.perAbsorb);
  assert.equal(g.chain, 1);
});

test('opposite shot costs one life, resets the chain, grants 2 s of safety', () => {
  const g = empty();
  g.chain = 25;
  shootAt(g, ICE); run(g, 25);
  assert.equal(g.player.lives, 2);
  assert.equal(g.chain, 0);
  assert.equal(CFG.player.invuln, 120);
  shootAt(g, ICE); run(g, 60);
  assert.equal(g.player.lives, 2);
});

test('switching is instant and flips which shots are safe', () => {
  const g = empty();
  shootAt(g, ICE);
  g.tick({ ...idle, switch: true });
  assert.equal(g.player.shield, ICE);
  run(g, 40);
  assert.equal(g.player.lives, 3);
});

test('a switch pressed during hit-stop is kept', () => {
  const g = empty();
  g.hitStop = 5;
  g.tick({ ...idle, switch: true });
  run(g, 6);
  assert.equal(g.player.shield, ICE);
});

test('burst needs 20% and releases more bolts with more meter', () => {
  const counts = [19, 20, 60, 100].map(m => {
    const g = empty();
    g.player.meter = m;
    g.tick({ ...idle, burst: true });
    return g.homing.count;
  });
  assert.equal(counts[0], 0);
  assert.ok(counts[1] > 0 && counts[1] < counts[2] && counts[2] < counts[3], String(counts));
});

test('homing bolts all find a target anywhere on screen', () => {
  for (const [x, y] of [[40, 60], [320, 60], [180, 120], [30, 300], [180, 440]]) {
    const g = new Game();
    run(g, 110);
    const e = g.enemies[0];
    g.player.invuln = 9999; g.player.x = x; g.player.y = y; g.player.meter = 100;
    const hp = e.hp;
    g.tick({ ...idle, burst: true });
    run(g, 200);
    assert.equal(hp - e.hp, CFG.arcane.boltsAtFull * CFG.arcane.boltDamage, `from ${x},${y}`);
  }
});

test('multiplier climbs with the chain and is capped', () => {
  const g = empty();
  assert.equal(g.multiplier, 1);
  g.chain = CFG.score.chainStep; assert.equal(g.multiplier, 2);
  g.chain = 99999; assert.equal(g.multiplier, CFG.score.maxMultiplier);
});

test('losing the last life ends the run', () => {
  const g = empty();
  for (let i = 0; i < 3; i++) { g.player.invuln = 0; shootAt(g, ICE); run(g, 40); }
  assert.equal(g.player.lives, 0);
  assert.ok(g.over);
});

for (const difficulty of Object.keys(CFG.difficulty))
  for (const [i, p] of EFFIGY_PATTERNS.entries())
    test(`survivable without Burst: ${p.name} on ${difficulty}`, () => {
      const g = new Game({ difficulty });
      g.goTo(0, i);
      const bot = new Bot();
      // two passes, so the second starts from a different enemy position
      for (let pass = 0; pass < 2; pass++) {
        g.goTo(0, i);
        for (let t = 0; t < 30 + 70 + 48 + p.duration + 60; t++) g.tick(bot.think(g));
      }
      assert.equal(g.hits, 0);
      assert.ok(g.bestChain > 0);
      assert.ok(bot.shortest >= CFG.fairness.minSwitchWarning);
    });

test('continuing restarts at the checkpoint with three lives, three times at most', () => {
  const g = new Game();
  g.start(1, 4);                       // past the halfway checkpoint
  assert.equal(g.stage.marks[g.checkpoint].checkpoint, true);
  for (let n = 3; n > 0; n--) {
    assert.equal(g.continues, n);
    g.over = true;
    assert.ok(g.useContinue());
    assert.equal(g.player.lives, 3);
    assert.equal(g.score, 0);
    assert.equal(g.stage.clock, g.stage.marks[g.checkpoint].t);
  }
  assert.equal(g.useContinue(), false);
});

test('every moving branch gives over 0.8 s of creaking first', () => {
  assert.ok(CFG.obstacles.warn >= 48);
});

test('walls stop shots from both sides, and hurt', () => {
  const g = empty(), p = g.player;
  g.obstacles.push(new Wall({ x: p.x - 40, y: p.y - 60, w: 80, h: 30, vy: 0 }));
  g.shots.fire(p.x, p.y - 90, Math.PI / 2, 2, ICE);
  g.bolts.fire(p.x, p.y - 16, 0, -11);
  run(g, 60);
  assert.equal(g.shots.count, 0);
  assert.equal(g.bolts.count, 0);
  assert.equal(p.lives, 3);
  p.y -= 45; run(g, 1);
  assert.equal(p.lives, 2);
});

test('a wall never moves without its full warning', () => {
  const w = new Wall({ x: 0, y: 0, w: 50, h: 20, vy: 0 });
  w.moveTo(100, 0, 40);
  assert.equal(w.at(CFG.walls.warn)[0], 0);
  assert.ok(w.at(CFG.walls.warn + 5)[0] > 0);
  assert.ok(CFG.walls.warn >= 48);
});

test('the next stage keeps score, lives and meter', () => {
  const g = new Game();
  g.start(1);
  g.score = 500; g.player.lives = 2; g.player.meter = 44; g.hits = 1;
  assert.ok(g.nextStage());
  assert.deepEqual([g.stageIndex, g.score, g.player.lives, g.player.meter, g.hits], [2, 500, 2, 44, 0]);
});

test('lightning shows its path for 0.8 s before it can hurt', () => {
  const g = empty(), p = g.player;
  g.obstacles.push(new Lightning({ x0: p.x, y0: 0, x1: p.x, y1: 480 }));
  run(g, 48);
  assert.equal(p.lives, 3);
  run(g, CFG.lightning.warn);
  assert.equal(p.lives, 2);
});

test('rain leans well before the wind pushes, and focus speed can beat it', () => {
  const g = empty(), x = g.player.x;
  g.gust(1, 100);
  run(g, CFG.wind.announce);
  assert.ok(g.rain > 0.9);
  assert.equal(g.player.x, x);
  run(g, 60);
  assert.ok(g.player.x > x);
  assert.ok(CFG.wind.push < CFG.player.focusSpeed);
});

test('a spear shows its line for 0.8 s before it flies, and ignores the shield', () => {
  const g = empty(), p = g.player;
  g.obstacles.push(new Spear({ x: p.x, y: 40, a: Math.PI / 2 }));
  run(g, 48);
  assert.equal(p.lives, 3);
  run(g, 60);
  assert.equal(p.lives, 2);
});

test('the last fight ends on foot, then the game has no further stage', () => {
  const g = new Game(); g.invincible = true;
  g.start(4, 3);
  for (let i = 0; i < 1500 && !(g.boss?.onFoot && !g.boss.falling); i++) g.tick({ dx: 0, dy: 0 });
  assert.equal(g.boss.phase, 2);
  g.damage(g.boss, 1e6);
  for (let i = 0; i < 600 && !g.cleared; i++) g.tick({ dx: 0, dy: 0 });
  assert.ok(g.cleared);
  assert.ok(!g.nextStage());
});

test('a finger moves Tanith by its travel, never faster than the touch limit', () => {
  const g = empty(), p = g.player, x = p.x, drag = { x: 60, y: 0 };
  g.tick({ dx: 0, dy: 0, drag });
  assert.ok(p.x - x <= CFG.touch.speed + 1e-9);
  for (let i = 0; i < 40; i++) g.tick({ dx: 0, dy: 0, drag });
  assert.ok(Math.abs(p.x - x - 60) < 0.01);
  // pushing on past the edge leaves nothing to undo
  drag.x = 900;
  for (let i = 0; i < 200; i++) g.tick({ dx: 0, dy: 0, drag });
  assert.equal(p.x, CFG.player.bounds.right);
  assert.equal(drag.x, 0);
});

test('reaching a phase of the last boss moves the checkpoint there', () => {
  const g = new Game(); g.invincible = true;
  g.start(4, 1);
  for (let i = 0; i < 600 && !(g.boss && !g.boss.immune); i++) g.tick({ dx: 0, dy: 0 });
  g.boss.hp = g.boss.maxHp * 0.6;
  for (let i = 0; i < 5; i++) g.tick({ dx: 0, dy: 0 });
  assert.equal(g.stage.marks[g.checkpoint].name, 'PHASE 2');
});

test('scores and options survive a reload, damage and refusal', () => {
  const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
  const a = new Store(mem);
  for (const n of [300, 900, 100, 500, 700, 200]) a.record('hard', n, 2);
  a.options.music = 4; a.save();
  const b = new Store(mem);
  assert.deepEqual(b.scores.hard.map(r => r.score), [900, 700, 500, 300, 200]);
  assert.equal(b.options.music, 4);
  assert.equal(b.record('hard', 50, 1), -1);
  for (const bad of ['{', 'null', '{"options":7,"scores":{"easy":"x","hard":[null,{"score":"9"}]}}', '{"options":{"music":99,"difficulty":"toString","shake":"no"}}']) {
    mem.d['sternenhexe-tanith'] = bad;
    const c = new Store(mem);
    assert.ok(c.options.music <= 10 && c.options.shake === true);
    assert.equal(c.best(c.options.difficulty), 0);
  }
  const shut = new Store({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } });
  assert.equal(shut.record('easy', 10, 1), 0);
});

test('her bolts take the element she wears; bolts in flight keep theirs', () => {
  const g = empty();
  g.tick({ dx: 0, dy: 0, fire: true });
  assert.ok(g.bolts.count > 0 && g.bolts.items.slice(0, g.bolts.count).every(b => b.el === FIRE));
  g.tick({ dx: 0, dy: 0, switch: true });
  run(g, CFG.weapon.interval);
  g.tick({ dx: 0, dy: 0, fire: true });
  const els = g.bolts.items.slice(0, g.bolts.count).map(b => b.el);
  assert.ok(els.includes(FIRE) && els.includes(ICE));
});

test('bolts do double damage to the opposite element only', () => {
  const loss = (el, bolt, now) => {
    const g = empty(), e = spawnEnemy(g, 'husk', 180, 100, { el });
    e.hp = e.maxHp = 50; e.x = 180; e.y = 100; e.now = now;
    g.bolts.fire(180, 100, 0, 0, bolt);
    g.hitEnemies();
    return 50 - e.hp;
  };
  assert.equal(loss(FIRE, ICE), 2);
  assert.equal(loss(ICE, FIRE), 2);
  assert.equal(loss(FIRE, FIRE), 1);
  assert.equal(loss(FIRE, FIRE, ICE), 2);     // what it holds now counts
  assert.equal(loss(BOTH, ICE), 1);
  assert.equal(loss(null, FIRE), 1);
});
