// Every balance value lives here. Speeds are pixels per tick, times are ticks
// (60 ticks = 1 second) unless a name says otherwise.

export const VERSION = '1.2.0';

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

  pad: { deadZone: 0.22, full: 0.9 },   // stick travel that counts as none / all

  touch: {
    gain: 1.25,           // picture pixels moved per pixel of finger travel
    focusGain: 0.55,      // with a second finger down
    speed: 5.4,           // fastest she can follow a finger, px per tick
    bar: 116,             // screen kept free for buttons, CSS px
  },

  shield: {
    radius: 22,           // matching shots are absorbed inside this
  },

  weapon: {
    interval: 4,
    speed: 11,
    damage: 1,
    opposite: 2,          // times damage against the other element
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

  scroll: 1.2,            // forest floor speed; branches move with it

  obstacles: {
    radius: 8, thinRadius: 4.2, thinHp: 16,
    warn: 66,             // creak and shake before a branch moves (1.1 s)
    sweepTime: 40,
    gravity: 0.13,
    forgive: 1,           // px shaved off the visible edge
  },

  walls: {
    warn: 66,             // shake, dust and chevrons before stone moves (1.1 s)
  },

  lightning: {
    warn: 52,             // thin flickering line first (0.87 s)
    strike: 16,
    radius: 5,
  },

  spear: { warn: 54, speed: 8.5, length: 46, radius: 3 },   // 0.9 s aiming line

  wind: {
    announce: 75,         // the rain leans this long before the push arrives
    push: 0.8,            // px per tick; focus speed alone can beat it
    ramp: 30,
  },

  stage: { card: 170, bossDelay: 110, resultDelay: 50 },

  score: {
    branch: 50, lifeBonus: 20000, noHitBonus: 50000,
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

  fx: { shakeHit: 7, shakeBurst: 3, shakeKill: 4, shakeCrack: 2, shakeSlam: 4, shakeRoar: 6, ashMotes: 46 },

  audio: { master: 0.5, music: 0.55, ducked: 0.18 },

  enemies: {
    // Nothing aims at Tanith from closer than this.
    minAimDistance: 90,

    crow: { hp: 3, radius: 7, score: 100, shotSpeed: 2.1, sideSpeed: 2.5, diveSpeed: 2.2 },
    husk: {
      hp: 84, radius: 12, score: 500,
      dropTime: 60, stay: 400, tell: 42, every: 104,
      fan: { count: 5, arc: 1.0, speed: 1.9 },
      ring: { count: 14, speed: 1.7 },
    },
    wraith: {
      hp: 210, radius: 14, score: 1200,
      enterTime: 70, stay: 760, tell: 54,
      volleys: 4, every: 22, rest: 34,
      fan: { count: 3, arc: 0.6, speed: 2.2 },
    },

    armour: {
      hp: 190, radius: 15, score: 1000,
      enterTime: 70, stay: 620, stalk: 0.55, tell: 50, every: 118,
      cleave: { count: 8, arc: 1.4, speed: 2.0, waves: 2, gap: 16 },
    },
    gargoyle: { hp: 16, radius: 10, score: 400, wake: 96, tell: 42, swoop: 3.1, fan: { count: 5, arc: 0.9, speed: 2.3 } },
    turret: { hp: 48, radius: 9, score: 400, tell: 42, burst: 5, gap: 9, every: 116, speed: 2.4, lowest: 270 },

    harpy: {
      hp: 100, radius: 13, score: 700,
      enterTime: 56, hover: 330, tell: 42, every: 92, dive: 3.0, diveWarn: 40,
      fan: { count: 5, arc: 1.0, speed: 2.2 },
    },
    wisp: { hp: 9, radius: 9, score: 250, speed: 1.35, tell: 34, every: 118, ring: { count: 6, speed: 1.6 } },
    wyvern: {
      hp: 250, radius: 19, score: 2500, speed: 0.75,
      tell: 50, breath: 66, rest: 26, every: 8,
      fan: { count: 3, arc: 0.7, speed: 2.1 },
    },

    // The final boss: a knight on a dragon, then the knight alone.
    oath: {
      hp: 4000, radius: 27, score: 100000,
      headY: 150, enterTime: 210, sway: 44, swayRate: 0.012,
      phases: [1, 0.68, 0.36],
      tell: 58, rest: 36, stagger: 100, deathTime: 330,
      fallTime: 250,
      onFoot: { radius: 17, y: 112, tell: 46, rest: 16 },   // phase 3 is quicker
      attacks: {
        breath:   { duration: 230, every: 5, count: 3, arc: 0.46, swing: 0.78, rate: 0.03, speed: 2.35, spearEvery: 105 },
        spears:   { duration: 330, every: 82, spread: 0.3, count: 15, speed: 1.9 },
        lanes:    { duration: 440, every: 7, rays: 9, arc: 2.4, hold: 104, gap: 50, drift: 0.09, speed: 2.1 },
        scissors: { duration: 330, every: 6, swing: 0.85, rate: 0.024, speed: 2.2 },
        sweep:    { duration: 440, pass: 195, warn: 92, cross: 34, radius: 32, fall: 1.5 },
        cleave:   { duration: 330, every: 50, count: 13, arc: 2.1, speed: 2.5 },
        cross:    { duration: 340, every: 58, count: 28, speed: 2.1 },
        slashes:  { duration: 340, every: 48, warn: 64, strike: 10, radius: 6, reach: 330 },
        storm:    { duration: 400, every: 6, arms: 6, turn: 0.012, speed: 2.15 },
      },
    },

    matriarch: {
      hp: 3300, radius: 25, score: 50000,
      restY: 104, enterTime: 160, sway: 46, swayRate: 0.013,
      phases: [1, 0.68, 0.34],
      tell: 54, rest: 42, stagger: 100, deathTime: 220,
      attacks: {
        plumes:  { duration: 290, every: 34, count: 6, arc: 1.15, speed: 2.25 },
        bolts:   { duration: 380, every: 84, spread: 120, shotEvery: 44, count: 3, arc: 0.7, speed: 2.0 },
        chain:   { duration: 400, every: 74, first: 62, ringEvery: 74, count: 16, speed: 1.8 },
        gale:    { duration: 420, every: 8, band: 74, gap: 44, speed: 2.2 },
        dive:    { duration: 330, pass: 150, warn: 58, cross: 30, radius: 16, fall: 1.7, gap: 24 },
        tempest: { duration: 440, every: 62, count: 21, speed: 1.95, boltEvery: 88 },
      },
    },

    sentinel: {
      hp: 3600, radius: 27, score: 40000,
      restY: 104, enterTime: 170, sway: 30, swayRate: 0.01,
      phases: [1, 0.68, 0.34],
      tell: 54, rest: 44, stagger: 100, deathTime: 220,
      blockW: 66, blockH: 30, moveTime: 52,
      attacks: {
        gaze:  { duration: 290, every: 46, count: 9, arc: 1.6, speed: 2.15 },
        slam:  { duration: 330, every: 100, reach: 205, height: 46, strike: 13, hold: 34, retreat: 44, shotEvery: 50, count: 3, arc: 0.6, speed: 1.9 },
        twin:  { duration: 500, turn: 125, wait: 40, every: 15, count: 3, arc: 0.42, speed: 2.25 },
        press: { duration: 470, depth: 84, close: 70, every: 62, count: 22, speed: 1.9 },
        weave: { duration: 430, every: 6, arms: 6, turn: 0.012, speed: 1.95 },
      },
    },

    stag: {
      hp: 3500, radius: 26, score: 30000,
      restY: 118, enterTime: 150, sway: 38, swayRate: 0.012,
      phases: [1, 0.68, 0.34],   // health fraction where each phase begins
      tell: 54, rest: 40, stagger: 90, deathTime: 200,
      attacks: {
        cinder: { duration: 250, every: 27, count: 5, arc: 0.8, speed: 2.2 },
        rime:   { duration: 250, every: 44, count: 16, speed: 1.9 },
        twin:   { duration: 380, every: 58, count: 20, speed: 1.95 },
        boughs: { duration: 330, every: 60, count: 5, arc: 1.1, speed: 1.8, branchEvery: 125 },
        lunge:  { windup: 50, dash: 22, hold: 26, back: 60, depth: 118, count: 26, speed: 2.1 },
        weave:  { duration: 430, every: 6, arms: 6, turn: 0.0125, speed: 2.05 },
      },
    },

    effigy: {
      hp: 900, radius: 17, score: 2000, clearsShots: true,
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
