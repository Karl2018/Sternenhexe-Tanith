// Options and high scores, kept in localStorage. Private windows may refuse
// storage, so every access is guarded and the game simply forgets instead.
const KEY = 'sternenhexe-tanith';
export const TABLE = 5;               // scores kept per difficulty

const DEFAULTS = {
  options: { sound: 10, music: 10, shake: true, calm: false, side: 'right', difficulty: 'normal', helped: false },
  scores: { easy: [], normal: [], hard: [] },
};

const isScore = r => r && Number.isFinite(r.score) && r.score > 0 && Number.isInteger(r.stage);

export class Store {
  constructor(storage) {
    try { this.storage = storage ?? globalThis.localStorage; } catch { this.storage = null; }
    let saved = {};
    try { saved = JSON.parse(this.storage.getItem(KEY)) ?? {}; } catch { /* nothing usable saved */ }
    // take only values of the right kind, so an old or damaged save cannot break the game
    this.options = { ...DEFAULTS.options };
    for (const [k, v] of Object.entries(DEFAULTS.options))
      if (typeof saved.options?.[k] === typeof v) this.options[k] = saved.options[k];
    const o = this.options;
    for (const k of ['sound', 'music']) o[k] = Math.max(0, Math.min(10, Math.round(o[k]) || 0));
    if (!Object.hasOwn(DEFAULTS.scores, o.difficulty)) o.difficulty = 'normal';
    if (o.side !== 'left') o.side = 'right';
    this.scores = {};
    for (const d of Object.keys(DEFAULTS.scores)) {
      const list = saved.scores?.[d];
      this.scores[d] = (Array.isArray(list) ? list : []).filter(isScore).sort((a, b) => b.score - a.score).slice(0, TABLE);
    }
  }
  save() {
    try { this.storage.setItem(KEY, JSON.stringify({ options: this.options, scores: this.scores })); } catch { /* storage refused */ }
  }
  best(difficulty) { return this.scores[difficulty][0]?.score ?? 0; }
  // Returns the place reached (0 is the top), or -1 if it did not make the table.
  record(difficulty, score, stage, ended = false) {
    if (score <= 0) return -1;
    const row = { score, stage, ended }, list = this.scores[difficulty];
    list.push(row);
    list.sort((a, b) => b.score - a.score);
    list.length = Math.min(list.length, TABLE);
    this.save();
    return list.indexOf(row);
  }
}
