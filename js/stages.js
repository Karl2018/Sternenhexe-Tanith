import { CFG } from './config.js';
import { spawnEnemy, EFFIGY_PATTERNS } from './enemies.js';

// A stage is { name, sections, start(game, section), update(game) }.
// `sections` are the jump points that debug mode can select.

export function practiceRange() {
  return {
    name: 'PRACTICE RANGE',
    sections: EFFIGY_PATTERNS.map(p => p.name),
    nextPattern: 0,
    wait: 30,
    start(game, section = 0) { this.nextPattern = section; this.wait = 30; },
    update(game) {
      if (game.enemies.length) return;
      if (--this.wait <= 0) {
        spawnEnemy(game, 'effigy', CFG.view.w / 2, -60);
        this.wait = CFG.enemies.effigy.respawn;
      }
    },
  };
}

export const STAGES = [practiceRange];
