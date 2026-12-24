import { CFG } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Renderer } from './render.js';
import { Debug } from './debug.js';
import * as ui from './ui.js';
import { Ending } from './ending.js';
import { STAGES } from './stages.js';

const STEP = 1000 / CFG.tickRate;
const input = new Input();
const audio = new Audio();
const renderer = new Renderer(document.getElementById('game'));
const game = new Game({ sfx: name => audio.play(name) });
const debug = new URLSearchParams(location.search).get('debug') === '1' ? new Debug(game) : null;
if (debug) window.tanith = { game, debug };

let mode = 'title';     // title | play | paused | ending
let ending = null;
let ticks = 0;

for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, () => audio.unlock());
const autoPause = () => { if (mode === 'play' && !game.over && !game.cleared) mode = 'paused'; };
window.addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden) autoPause(); });

function toTitle() {
  mode = 'title';
  game.start(1);
}
toTitle();
function toEnding() {
  mode = 'ending';
  ending = new Ending(renderer);
  ending.score = game.score;
}

function tick() {
  ticks++;
  const inp = input.sample();
  if (mode === 'title') {
    const ids = Object.keys(CFG.difficulty), i = ids.indexOf(game.difficulty);
    if (inp.left) game.setDifficulty(ids[Math.max(0, i - 1)]);
    if (inp.right) game.setDifficulty(ids[Math.min(ids.length - 1, i + 1)]);
    game.scroll += CFG.scroll; game.t++;
    if (inp.start) { game.start(1); mode = 'play'; }
  } else if (mode === 'ending') {
    if (ending.tick(inp.start || inp.pause)) toTitle();
  } else if (mode === 'paused') {
    if (inp.pause) mode = 'play';
  } else if (inp.pause && !game.over && !game.cleared) {
    mode = 'paused';
  } else {
    if (game.over && game.overT > 40) {
      if (inp.start && game.useContinue()) return;
      if (inp.start || inp.pause) return toTitle();
    }
    if (game.cleared && game.clearT > 150 && inp.start) { if (!game.nextStage()) toEnding(); return; }
    // paint the next stage's scenery while the results are up, not as it opens
    if (game.cleared && game.clearT === 140) renderer.theme((STAGES[game.stageIndex + 1] ?? STAGES[game.stageIndex])().theme);
    if (debug && [...inp.raw].includes('KeyE')) return toEnding();
    debug?.keys(inp.raw);
    debug?.tick();
    game.tick(inp);
  }
}

function draw() {
  if (mode === 'ending') return ending.draw();
  const playing = mode !== 'title';
  renderer.draw(game, {
    hud: playing ? g => ui.drawHud(g, game) : null,
    showPlayer: playing,
    showHitboxes: !!debug?.hitboxes,
    moving: mode !== 'paused',
  });
  const g = renderer.ctx;
  if (mode === 'title') ui.drawTitle(g, ticks, game);
  if (mode === 'paused') ui.drawPause(g);
  if (playing && game.cleared) ui.drawResults(g, game);
  if (game.over) ui.drawGameOver(g, game);
  if (playing) debug?.draw(g);
}

// Fixed 60 Hz simulation, drawn whenever at least one tick has run.
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(now - last, 100);     // after a stall, slow down rather than leap
  last = now;
  if (Math.abs(dt - STEP) < 1) dt = STEP; // ignore timer jitter on 60 Hz screens
  acc += dt;
  const t0 = performance.now();
  let ran = false;
  while (acc >= STEP - 0.001) { acc -= STEP; tick(); ran = true; }
  if (!ran) return;
  draw();
  audio.music(mode === 'ending' ? 'ending' : mode === 'title' || game.over || game.cleared ? null : game.music, mode === 'paused');
  debug?.frame(now, performance.now() - t0);
}
requestAnimationFrame(frame);
