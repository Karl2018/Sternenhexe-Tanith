import { CFG } from './config.js';
import { spawnEnemy, EFFIGY_PATTERNS } from './enemies.js';
import { gallowwood } from './stages/gallowwood.js';
import { bastion } from './stages/bastion.js';
import { sky } from './stages/sky.js';
import { oath } from './stages/oath.js';

// A stage is { name, sections, start(game, section), update(game) }.
// `sections` are the jump points that debug mode can select.

// Runs a script of [tick, action] pairs, then the boss, then marks the stage
// as cleared.
class ScriptedStage {
  constructor(def) {
    Object.assign(this, def);
    this.sections = def.marks.map(m => m.name);
  }
  start(game, section = 0) {
    this.clock = this.marks[section].t;
    this.next = this.script.findIndex(e => e[0] >= this.clock);
    if (this.next < 0) this.next = this.script.length;
    this.cardT = section === 0 ? CFG.stage.card : 0;
    this.bossT = -1; this.endT = 0; this.bossRef = null;
    this.skipTo = this.marks[section].phase ?? 0;       // debug: begin at a boss phase
    game.checkpoint = this.marks.findLastIndex((m, i) => i <= section && (m.checkpoint || i === 0));
    game.music = this.music;
  }
  update(game) {
    game.scroll += CFG.scroll * (this.bossT > 0 ? 0.6 : 1);
    if (this.cardT > 0) this.cardT--;
    if (game.over) return;
    while (this.next < this.script.length && this.script[this.next][0] <= this.clock) this.script[this.next++][1](game);
    this.clock++;
    const mark = this.marks.findIndex(m => m.checkpoint && m.t === this.clock);
    if (mark >= 0) { game.checkpoint = mark; game.banner = { text: 'CHECKPOINT', t: 110 }; game.sfx('ready'); }

    if (this.next < this.script.length || this.clock < this.bossAt) return;
    if (this.bossT < 0) {
      if (game.enemies.length || game.obstacles.length) return;
      this.bossT = 0; game.music = null;
    }
    this.bossT++;
    if (this.bossT === CFG.stage.bossDelay) {
      this.bossRef = spawnEnemy(game, this.boss, CFG.view.w / 2, -140);
      game.music = this.bossMusic;
      if (this.skipTo) this.bossRef.hp = Math.floor(this.bossRef.maxHp * CFG.enemies[this.boss].phases[this.skipTo]);
    }
    if (this.bossRef && !this.bossRef.alive && ++this.endT === CFG.stage.resultDelay && !game.cleared) {
      game.cleared = true; game.clearT = 0;
      const p = game.player;
      game.result = { base: game.score, lives: p.lives * CFG.score.lifeBonus, clean: game.hits ? 0 : CFG.score.noHitBonus };
      game.score += game.result.lives + game.result.clean;
      game.sfx('ready');
    }
  }
}

export function practiceRange() {
  return {
    name: 'PRACTICE RANGE', theme: 'range',
    sections: EFFIGY_PATTERNS.map(p => p.name),
    nextPattern: 0,
    wait: 30,
    start(game, section = 0) { this.nextPattern = section; this.wait = 30; },
    update(game) {
      game.scroll += CFG.scroll;
      if (game.enemies.length) return;
      if (--this.wait <= 0) {
        spawnEnemy(game, 'effigy', CFG.view.w / 2, -60);
        this.wait = CFG.enemies.effigy.respawn;
      }
    },
  };
}

// Index 0 is the debug practice range; 1 to 4 are the real stages.
export const STAGES = [practiceRange, () => new ScriptedStage(gallowwood()), () => new ScriptedStage(bastion()), () => new ScriptedStage(sky()), () => new ScriptedStage(oath())];
