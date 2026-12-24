// Every balance value lives here. Speeds are pixels per tick, times are ticks
// (60 ticks = 1 second) unless a name says otherwise.

export const VERSION = '0.1.0';

export const FIRE = 0;
export const ICE = 1;

export const CFG = {
  view: { w: 360, h: 480 },
  tickRate: 60,

  player: {
    startX: 180, startY: 390,
    speed: 3.1,
    focusSpeed: 1.4,
    bounds: { left: 14, right: 346, top: 30, bottom: 446 },
    hitHalf: 2,           // 4x4 px hitbox
    lives: 3,
    continues: 3,
    invuln: 120,          // after a hit
    hitStop: 9,           // world freeze when hit
    bankRate: 0.2,        // how quickly the sprite leans into a turn
  },

  shield: {
    radius: 18,           // matching shots are absorbed inside this
  },

  weapon: {
    interval: 4,
    speed: 11,
    damage: 1,
    radius: 4,
    // x offset from Tanith, sideways drift per tick
    spread: [[-5, 0], [5, 0], [-10, -0.9], [10, 0.9]],
    focus: [[-3, 0], [3, 0], [-8, 0], [8, 0]],
  },

  arcane: {
    max: 100,
    perAbsorb: 2,
    burstMin: 20,         // 20% full
    boltsAtFull: 24,      // scales linearly with the meter
    boltDamage: 7,
    boltSpeed: 6.5,
    boltTurn: 0.16,       // radians per tick
    boltTurnGrowth: 0.004,// turn harder with age so bolts never orbit a target
    boltLife: 150,
    launchDelay: 1.2,     // ticks between bolts leaving the broom
  },

  score: {
    absorb: 10,
    boltHit: 1,
    chainStep: 10,        // absorbs needed per multiplier step
    maxMultiplier: 16,
  },

  shots: { hitRadius: 2, margin: 16 },

  pools: { shots: 1200, bolts: 160, homing: 64, particles: 900 },

  // Difficulty changes enemy shot density and speed only, never health.
  difficulty: {
    easy:   { label: 'EASY',   density: 0.7, speed: 0.82 },
    normal: { label: 'NORMAL', density: 1.0, speed: 1.0 },
    hard:   { label: 'HARD',   density: 1.3, speed: 1.18 },
  },

  fairness: {
    minSwitchWarning: 24, // 0.4 s: no pattern may demand a faster switch
  },

  fx: { shakeHit: 7, shakeBurst: 3, shakeKill: 4 },

  audio: { master: 0.5 },

  enemies: {
    effigy: {
      hp: 900, radius: 17, score: 2000,
      restY: 104, enterTime: 70, respawn: 110,
      driftX: 74, driftRate: 0.011,
      tell: 48,           // element shown on its chest before it fires
      patterns: {
        fan:   { duration: 260, every: 38, count: 5, arc: 0.95, speed: 2.3 },
        rings: { duration: 290, every: 46, count: 18, speed: 1.9 },
        tide:  { duration: 420, every: 62, count: 24, speed: 2.0 },
        weave: { duration: 430, every: 5, arms: 6, turn: 0.0135, speed: 2.1 },
      },
      rest: 70,           // quiet time after each pattern
    },
  },
};
