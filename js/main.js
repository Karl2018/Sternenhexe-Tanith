import { CFG } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Touch } from './touch.js';
import { Audio } from './audio.js';
import { Renderer } from './render.js';
import { Debug } from './debug.js';
import { Store } from './store.js';
import { Menu } from './menu.js';
import * as ui from './ui.js';
import { Ending } from './ending.js';
import { STAGES } from './stages.js';

const STEP = 1000 / CFG.tickRate;
const LEVELS = Object.keys(CFG.difficulty);
const store = new Store(), opt = store.options;
const input = new Input();
const audio = new Audio();
const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const touch = new Touch(input, canvas);
const game = new Game({ sfx: name => audio.play(name), difficulty: opt.difficulty });
const debug = new URLSearchParams(location.search).get('debug') === '1' ? new Debug(game) : null;
if (debug) window.tanith = { game, debug, store, input };
if (window.matchMedia?.('(pointer: coarse)').matches) input.device = 'touch';

let mode = 'title';     // title | play | paused | ending
let menus = [];         // the last one is open; those below it wait
let ending = null;
let place = -1;         // rank of the run that just ended
let ticks = 0;

for (const ev of ['keydown', 'pointerdown', 'pointerup']) window.addEventListener(ev, () => audio.unlock());
const autoPause = () => { if (mode === 'play' && !game.over && !game.cleared) pause(); };
window.addEventListener('blur', autoPause);
window.addEventListener('gamepaddisconnected', autoPause);
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden) autoPause(); });

/* ---------- options ---------- */

function apply() {
  audio.volume(opt.sound / 10, opt.music / 10);
  renderer.shake = opt.shake;
  renderer.calm = game.calm = opt.calm;
  renderer.side = opt.side;
  renderer.resize();
  store.save();
}

/* ---------- menus ---------- */

const sfx = name => audio.play(name);
const open = m => menus.push(m);
const back = () => menus.pop();

function titleMenu() {
  return new Menu([
    { label: 'BEGIN', act: () => open(levelMenu()) },
    { label: 'HIGH SCORES', act: () => open(scoreMenu()) },
    { label: 'OPTIONS', act: () => open(optionMenu()) },
    { label: 'HOW TO PLAY', act: () => open(helpMenu(back)) },
  ], { y: 232, step: 38, sfx, draw: g => ui.drawBest(g, game.diff.label, store.best(game.difficulty)) });
}
function levelMenu() {
  return new Menu(LEVELS.map(id => ({ label: CFG.difficulty[id].label, act() {
    game.setDifficulty(opt.difficulty = id);
    store.save();
    // first time here: show the rules once
    if (opt.helped || debug) return begin();
    opt.helped = true; store.save();
    open(helpMenu(begin));
  } })), { y: 200, step: 38, sfx, back, sel: LEVELS.indexOf(game.difficulty), draw(g) { ui.heading(g, 'HOW HARSH A NIGHT?', 110); ui.drawEase(g, LEVELS[this.sel]); } });
}
function helpMenu(done) {
  return new Menu([{ label: done === back ? 'BACK' : 'RISE', act: done }], { y: 398, sfx, back, draw: ui.drawHelp });
}
function scoreMenu() {
  let i = LEVELS.indexOf(game.difficulty);
  return new Menu([
    { label: '', value: () => CFG.difficulty[LEVELS[i]].label, change: d => { i = (i + d + LEVELS.length) % LEVELS.length; } },
    { label: 'BACK', act: back },
  ], { y: 124, step: 230, sfx, back, draw: g => ui.drawScores(g, store, LEVELS[i]) });
}
function optionMenu() {
  const bar = k => ({ value: () => (opt[k] ? `${opt[k] * 10}%` : 'OFF'), change: d => { opt[k] = Math.max(0, Math.min(10, opt[k] + d)); apply(); } });
  const flag = k => ({ value: () => (opt[k] ? 'ON' : 'OFF'), change: () => { opt[k] = !opt[k]; apply(); } });
  return new Menu([
    { label: 'SOUND', ...bar('sound') },
    { label: 'MUSIC', ...bar('music') },
    { label: 'SCREEN SHAKE', ...flag('shake') },
    { label: 'LESS FLASHING', ...flag('calm') },
    { label: 'TOUCH BUTTONS', value: () => opt.side, change: () => { opt.side = opt.side === 'left' ? 'right' : 'left'; apply(); } },
    { label: 'BACK', act: back },
  ], { y: 150, step: 36, sfx, back, draw: g => ui.heading(g, 'OPTIONS') });
}
function pause() {
  mode = 'paused';
  input.settle();
  menus = [new Menu([
    { label: 'RETURN', act: resume },
    { label: 'OPTIONS', act: () => open(optionMenu()) },
    { label: 'HOW TO PLAY', act: () => open(helpMenu(back)) },
    { label: 'GIVE UP', act: () => { record(); toTitle(); } },
  ], { y: 200, step: 38, sfx, back: resume, draw: g => ui.heading(g, 'PAUSED', 120) })];
}
function resume() { menus = []; input.settle(); mode = 'play'; }
function overMenu() {
  const rows = [{ label: 'GIVE UP', act: toTitle }];
  if (game.continues > 0) rows.unshift({ label: 'RISE AGAIN', act: () => { game.useContinue(); menus = []; place = -1; } });
  return new Menu(rows, { y: 280, step: 38, sfx,
    draw: g => ui.note(g, game.continues ? `CONTINUES LEFT ${game.continues}. THE SCORE STARTS AGAIN.` : 'NO CONTINUES LEFT.', 258) });
}

/* ---------- the run ---------- */

// Practice in debug mode does not count.
const record = (ended = false) => { place = debug || game.stageIndex < 1 ? -1 : store.record(game.difficulty, game.score, game.stageIndex, ended); };

function toTitle() {
  mode = 'title'; place = -1;
  menus = [titleMenu()];
  game.start(1);
}
function begin() {
  menus = []; place = -1;
  input.settle();
  game.start(1);
  mode = 'play';
}
function toEnding() {
  record(true);
  mode = 'ending';
  ending = new Ending(renderer);
  ending.score = game.score; ending.place = place;
}
apply();
toTitle();

function tick() {
  ticks++;
  const inp = input.sample();
  const go = inp.start || inp.taps.length > 0;
  if (inp.start && input.device === 'pad') audio.unlock();
  if (mode === 'title') {
    game.scroll += CFG.scroll; game.t++;
    menus.at(-1).tick(inp);
  } else if (mode === 'ending') {
    ending.go = ui.how.go;
    if (ending.tick(go || inp.pause)) toTitle();
  } else if (mode === 'paused') {
    menus.at(-1).tick(inp);
  } else if (inp.pause && !game.over && !game.cleared) {
    pause();
  } else {
    if (game.over) {
      if (game.overT === 1) record();
      if (game.overT === 45) menus = [overMenu()];
      if (menus.length) { menus.at(-1).tick(inp); if (mode !== 'play' || !game.over) return; }
    }
    if (game.cleared && game.clearT > 150 && go) { input.settle(); if (!game.nextStage()) toEnding(); return; }
    // paint the next stage's scenery while the results are up, not as it opens
    if (game.cleared && game.clearT === 140) renderer.theme((STAGES[game.stageIndex + 1] ?? STAGES[game.stageIndex])().theme);
    if (debug && inp.raw.has('KeyE')) return toEnding();
    debug?.keys(inp.raw);
    debug?.tick();
    game.tick(inp);
  }
}

function draw() {
  ui.setDevice(input.device);
  const onTouch = input.device === 'touch';
  if (onTouch !== renderer.touch) { renderer.touch = onTouch; renderer.resize(); }
  touch.update(mode === 'play' && !game.over && !game.cleared, game.player);
  if (mode === 'ending') return ending.draw();
  const playing = mode !== 'title';
  renderer.draw(game, {
    hud: playing ? g => ui.drawHud(g, game) : null,
    showPlayer: playing,
    showHitboxes: !!debug?.hitboxes,
    moving: mode !== 'paused',
    dot: onTouch,
  });
  const g = renderer.ctx;
  if (mode === 'title') ui.drawTitle(g, ticks, menus.length > 1);
  if (mode === 'paused') ui.dim(g, 0.86);
  if (playing && game.cleared) ui.drawResults(g, game);
  if (playing && game.over) ui.drawGameOver(g, game, place);
  menus.at(-1)?.draw(g, ticks);
  if (mode === 'play') debug?.draw(g);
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
  const song = mode === 'ending' ? 'ending' : mode === 'title' ? 'quiet' : game.over || game.cleared ? null : game.music;
  audio.music(song, mode === 'paused');
  debug?.frame(now, performance.now() - t0);
}
requestAnimationFrame(frame);
