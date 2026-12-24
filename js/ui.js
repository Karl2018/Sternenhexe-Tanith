import { CFG, VERSION, FIRE } from './config.js';
import { text } from './font.js';
import { STAGES } from './stages.js';

const { w: W, h: H } = CFG.view;
const BONE = '#cfc6b4', DIM = '#8d857c', RED = '#b8483c', VIOLET = '#a45cff';
const FIRE_C = '#ff7417', ICE_C = '#8fd2ff';

export function drawHud(g, game) {
  const p = game.player;
  const last = game.stage.final && game.boss, top = last ? 11 : 0;     // room for the great health bar
  text(g, String(game.score).padStart(8, '0'), 8, 8 + top, BONE);
  if (game.chain > 0 && last) text(g, `X${game.multiplier}  CHAIN ${game.chain}`, 8, 20 + top, game.multiplier > 1 ? '#e3c4ff' : DIM);
  else if (game.chain > 0) {
    text(g, `X${game.multiplier}`, W / 2, 6, game.multiplier > 1 ? '#e3c4ff' : DIM, 0.5, 2);
    text(g, `CHAIN ${game.chain}`, W / 2, 24, DIM, 0.5);
  }
  for (let i = 0; i < p.lives; i++) hat(g, W - 18 - i * 15, 7 + top);

  if (game.boss) {
    const e = game.boss, w = 344, x = (W - w) / 2, k = Math.max(0, e.hp / e.maxHp);
    const h = last ? 13 : 4;
    g.fillStyle = '#0a080c'; g.fillRect(x - 2, 0, w + 4, h + 2);
    g.fillStyle = '#2c1716'; g.fillRect(x, 1, w, h);
    g.fillStyle = e.flash ? '#e0705c' : '#a8372e'; g.fillRect(x, 1, Math.ceil(w * k), h);
    g.fillStyle = BONE;
    for (const f of CFG.enemies[e.type].phases.slice(1)) for (const y of last ? [0, 12] : [0]) g.fillRect(x + Math.round(w * f), y, 1, last ? 3 : 6);
    if (last) text(g, `${e.name}, ${e.title}`, W / 2, 4, '#efe4c8', 0.5);
    if (e.t < 170) {
      text(g, e.name, W / 2, 236, BONE, 0.5, 4);
      text(g, e.title, W / 2, 272, RED, 0.5, 2);
    }
  }
  if (game.banner) text(g, game.banner.text, W / 2, 190, '#e3c4ff', 0.5, 2);
  if (game.caption) {
    const { text: s, t, dur } = game.caption, soft = t < 14 || t > dur - 14;
    wrap(s, 44).forEach((l, i) => text(g, l, W / 2, 206 + i * 14, soft ? DIM : BONE, 0.5));
  }
  if (game.stage.cardT > 0) drawCard(g, game.stage, CFG.stage.card - game.stage.cardT);

  // shield + Arcane meter, bottom left
  const y = H - 19, fire = p.shield === FIRE;
  g.fillStyle = '#0a080c'; g.fillRect(7, y - 1, 13, 13);
  g.fillStyle = fire ? FIRE_C : ICE_C;
  if (fire) for (let r = 0; r < 9; r++) { const w = [1, 1, 3, 3, 5, 7, 7, 7, 5][r]; g.fillRect(13 - (w >> 1), y + 1 + r, w, 1); }
  else for (let r = 0; r < 11; r++) { const w = [1, 1, 3, 3, 5, 5, 5, 3, 3, 1, 1][r]; g.fillRect(13 - (w >> 1), y + r, w, 1); }
  text(g, fire ? 'FIRE' : 'ICE', 25, y + 2, fire ? FIRE_C : ICE_C);

  const bx = 54, bw = 120, A = CFG.arcane, k = p.meter / A.max;
  g.fillStyle = '#0a080c'; g.fillRect(bx - 1, y + 1, bw + 2, 9);
  g.fillStyle = '#2a2430'; g.fillRect(bx, y + 2, bw, 7);
  g.fillStyle = p.canBurst ? (game.t % 40 < 20 ? VIOLET : '#b87bff') : '#5b3f80';
  g.fillRect(bx, y + 2, Math.round(bw * k), 7);
  g.fillStyle = BONE; g.fillRect(bx + Math.round(bw * A.burstMin / A.max), y, 1, 11);
  if (p.canBurst) text(g, 'BURST (C)', bx + bw + 8, y + 2, '#e3c4ff');
}

function wrap(s, n) {
  const out = [''];
  for (const w of s.split(' ')) {
    const i = out.length - 1;
    if (out[i].length + w.length >= n) out.push(w); else out[i] += (out[i] && ' ') + w;
  }
  return out;
}

function drawCard(g, stage, t) {
  const open = Math.min(1, t / 20, (CFG.stage.card - t) / 20), h = Math.round(74 * open);
  g.fillStyle = 'rgba(8,6,10,0.8)'; g.fillRect(0, 214 - h / 2, W, h);
  g.fillStyle = '#5c4a3a'; g.fillRect(0, 214 - h / 2 - 1, W, 1); g.fillRect(0, 214 + h / 2, W, 1);
  if (open < 1) return;
  text(g, `STAGE ${stage.numeral}`, W / 2, 186, DIM, 0.5);
  text(g, stage.name, W / 2, 201, BONE, 0.5, 3);
  text(g, stage.epigraph, W / 2, 233, RED, 0.5);
}

export function drawResults(g, game) {
  dim(g, Math.min(0.72, game.clearT / 40));
  const t = game.clearT, r = game.result;
  const after = STAGES[game.stageIndex + 1]?.();
  const next = after ? `NEXT: STAGE ${after.numeral} - ${after.name}` : 'NOTHING STANDS ABOVE HER NOW';
  if (t < 30) return;
  text(g, game.stage.name, W / 2, 104, BONE, 0.5, 3);
  text(g, game.stage.clearText, W / 2, 134, RED, 0.5);
  const rows = [['SCORE', r.base], ['LIVES LEFT', r.lives], ['UNTOUCHED', r.clean], ['SHOTS ABSORBED', game.absorbed], ['BEST CHAIN', game.bestChain], ['TIMES HIT', game.hits]];
  rows.forEach(([a, b], i) => {
    if (t < 50 + i * 14) return;
    text(g, a, 84, 176 + i * 18, DIM); text(g, b, 276, 176 + i * 18, BONE, 1);
  });
  if (t < 150) return;
  text(g, `TOTAL ${game.score}`, W / 2, 300, '#e3c4ff', 0.5, 2);
  text(g, next, W / 2, 336, DIM, 0.5);
  if (t % 60 < 40) text(g, 'PRESS Z', W / 2, 366, BONE, 0.5);
}

function hat(g, x, y) {
  g.fillStyle = '#0a080c'; g.fillRect(x - 1, y - 1, 13, 11);
  g.fillStyle = '#8a76a8';
  g.fillRect(x + 5, y, 2, 2); g.fillRect(x + 4, y + 2, 4, 2); g.fillRect(x + 3, y + 4, 6, 2); g.fillRect(x, y + 7, 11, 2);
  g.fillStyle = VIOLET; g.fillRect(x + 3, y + 6, 6, 1);
}

function dim(g, a) { g.fillStyle = `rgba(6,5,8,${a})`; g.fillRect(0, 0, W, H); }

const KEYS = [
  ['MOVE', 'ARROWS / WASD'], ['FIRE', 'HOLD Z OR J'], ['SWITCH SHIELD', 'X OR K'],
  ['ARCANE BURST', 'C OR L'], ['FOCUS', 'HOLD SHIFT'], ['PAUSE', 'ESC OR P'],
];
function keys(g, y) {
  KEYS.forEach(([a, b], i) => {
    text(g, a, W / 2 - 10, y + i * 15, DIM, 1);
    text(g, b, W / 2 + 10, y + i * 15, BONE);
  });
}

export function drawTitle(g, t, game) {
  dim(g, 0.55);
  text(g, 'STERNENHEXE', W / 2, 78, BONE, 0.5, 3);
  text(g, 'TANITH', W / 2, 110, VIOLET, 0.5, 5);
  keys(g, 204);
  text(g, 'TAKE FIRE WITH FIRE, ICE WITH ICE.', W / 2, 320, BONE, 0.5);
  text(g, 'THE WRONG ELEMENT COSTS A LIFE.', W / 2, 334, BONE, 0.5);
  text(g, `<  ${game.diff.label}  >`, W / 2, 362, BONE, 0.5, 2);
  if (t % 60 < 40) text(g, 'PRESS Z OR ENTER', W / 2, 396, '#e3c4ff', 0.5);
  text(g, `V${VERSION}`, W - 8, H - 14, DIM, 1);
}

export function drawPause(g) {
  dim(g, 0.65);
  text(g, 'PAUSED', W / 2, 130, BONE, 0.5, 4);
  keys(g, 200);
  text(g, 'ESC OR P TO RETURN', W / 2, 330, '#e3c4ff', 0.5);
}

export function drawGameOver(g, game) {
  dim(g, Math.min(0.7, game.overT / 60));
  if (game.overT < 40) return;
  text(g, 'THE STARS GO DARK', W / 2, 160, RED, 0.5, 3);
  text(g, `SCORE ${game.score}`, W / 2, 210, BONE, 0.5, 2);
  text(g, `BEST CHAIN ${game.bestChain}`, W / 2, 236, DIM, 0.5);
  if (game.continues > 0) {
    text(g, `CONTINUES LEFT ${game.continues}`, W / 2, 268, BONE, 0.5);
    if (game.overT % 60 < 40) text(g, 'Z  RISE AT THE CHECKPOINT', W / 2, 296, '#e3c4ff', 0.5);
    text(g, 'ESC  GIVE UP', W / 2, 314, DIM, 0.5);
  } else if (game.overT % 60 < 40) text(g, 'PRESS Z', W / 2, 296, '#e3c4ff', 0.5);
}
