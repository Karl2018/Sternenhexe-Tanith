import { CFG } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Renderer } from './render.js';
import { Debug } from './debug.js';
import * as ui from './ui.js';

const STEP = 1000 / CFG.tickRate;
const input = new Input();
const audio = new Audio();
const renderer = new Renderer(document.getElementById('game'));
const game = new Game({ sfx: name => audio.play(name) });
const debug = new URLSearchParams(location.search).get('debug') === '1' ? new Debug(game) : null;
if (debug) window.tanith = { game, debug };

let mode = 'title';     // title | play | paused
let ticks = 0;

for (const ev of ['keydown', 'pointerdown']) window.addEventListener(ev, () => audio.unlock());
const autoPause = () => { if (mode === 'play' && !game.over) mode = 'paused'; };
window.addEventListener('blur', autoPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });

function tick() {
  ticks++;
  const inp = input.sample();
  if (mode === 'title') {
    if (inp.start) { game.start(); mode = 'play'; }
  } else if (mode === 'paused') {
    if (inp.pause) mode = 'play';
  } else if (inp.pause && !game.over) {
    mode = 'paused';
  } else {
    if (game.over && game.overT > 40 && inp.start) { game.start(); return; }
    debug?.keys(inp.raw);
    debug?.tick();
    game.tick(inp);
  }
}

function draw() {
  const playing = mode !== 'title';
  renderer.draw(game, {
    hud: playing ? g => ui.drawHud(g, game) : null,
    showPlayer: playing,
    showHitboxes: !!debug?.hitboxes,
    moving: mode !== 'paused',
  });
  const g = renderer.ctx;
  if (mode === 'title') ui.drawTitle(g, ticks);
  if (mode === 'paused') ui.drawPause(g);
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
  debug?.frame(now, performance.now() - t0);
}
requestAnimationFrame(frame);
