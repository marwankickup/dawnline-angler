// Dawnline Angler — boot, input, the frame loop, sound wiring and the ?shot= staging scenes
// used to take the entry's screenshots from real gameplay states.
import { World, mulberry32, VIEW } from './world.js';
import { drawFrame, buttons } from './render.js';
import { Sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const world = shot ? new World(mulberry32(seed)) : new World();
if (!shot) world.load();
const sfx = new Sfx();

const input = { reelHeld: false, steer: 0 };
const keys = new Set();
let mouseHeld = false;
let chargeStartedBy = null;

function refreshInput() {
  input.steer = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  input.reelHeld = keys.has('Space') || mouseHeld;
}

function pressStart(source) {
  sfx.ensure();
  sfx.startAmbience();
  if (world.phase === 'title' && !world.helpOpen) { world.startGame(); return; }
  if (world.anyOverlay()) return;
  if (world.phase === 'idle') {
    world.beginCharge();
    chargeStartedBy = source;
  } else if (world.phase === 'bite' || world.phase === 'wait' || world.phase === 'caught' || world.phase === 'dayend') {
    world.pressAction();
  }
}

function pressEnd(source) {
  if (world.phase === 'charge' && chargeStartedBy === source) {
    world.releaseCast();
    chargeStartedBy = null;
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  refreshInput();
  if (e.code === 'Space') pressStart('key');
  else if (e.code === 'Enter') world.pressAction();
  else if (e.code === 'KeyL') { world.logOpen = !world.logOpen; if (world.logOpen) world.shopOpen = false; sfx.click(); }
  else if (e.code === 'KeyS') { world.shopOpen = !world.shopOpen; if (world.shopOpen) world.logOpen = false; sfx.click(); }
  else if (e.code === 'KeyP') { world.paused = !world.paused; sfx.click(); }
  else if (e.code === 'KeyM') { const muted = sfx.toggleMute(); world.say(muted ? 'Sound off' : 'Sound on', '#d9f2ff'); }
  else if (e.code === 'KeyH') { world.helpOpen = !world.helpOpen; sfx.click(); }
  else if (e.code === 'Escape') { world.logOpen = false; world.shopOpen = false; world.helpOpen = false; world.paused = false; }
  else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
    world.selectSpot(Number(e.code.slice(-1)) - 1);
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  refreshInput();
  if (e.code === 'Space') pressEnd('key');
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((e.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  const pos = canvasPos(e);
  sfx.ensure();
  sfx.startAmbience();
  // Buttons first (panels register them every frame).
  for (const b of buttons) {
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      if (!b.disabled) handleButton(b);
      return;
    }
  }
  if (world.logOpen || world.shopOpen) {
    // Clicking outside the panel closes it.
    const inPanel = pos.x > 120 && pos.x < VIEW.width - 120 && pos.y > 84 && pos.y < 644;
    if (!inPanel) { world.logOpen = false; world.shopOpen = false; }
    return;
  }
  mouseHeld = true;
  refreshInput();
  pressStart('mouse');
});
window.addEventListener('pointerup', () => {
  if (mouseHeld) {
    mouseHeld = false;
    refreshInput();
    pressEnd('mouse');
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function handleButton(b) {
  sfx.click();
  if (b.action === 'start') world.startGame();
  else if (b.action === 'help') world.helpOpen = true;
  else if (b.action === 'closeHelp') world.helpOpen = false;
  else if (b.action === 'shopTab') world.shopTab = b.data;
  else if (b.action === 'sell') world.sellCreel();
  else if (b.action === 'nextDay') world.nextDay();
  else if (b.action === 'shopBuy') {
    if (world.shopTab === 'spots') world.unlockSpot(Number(b.data));
    else world.buy(world.shopTab, b.data);
  }
}

const EVENT_SOUNDS = {
  click: () => sfx.click(),
  cast: () => sfx.castWhoosh(),
  plop: () => sfx.plop(),
  nibble: () => sfx.nibble(),
  bite: () => sfx.bite(),
  hook: () => sfx.hookSet(),
  splash: () => sfx.splash(false),
  splashBig: () => sfx.splash(true),
  leap: () => sfx.leap(),
  snap: () => sfx.snap(),
  escape: () => sfx.escape(),
  catch: () => sfx.catchJingle(world.caughtCard?.species.rarity ?? 0),
  catchBig: () => sfx.catchJingle(4),
  coin: () => sfx.coin(),
  buy: () => sfx.buy(),
  deny: () => sfx.deny(),
  medal: () => sfx.medal(),
  dayend: () => sfx.dayEnd(),
  reel: () => { if (world.time - (sfx._lastReel || 0) > 0.09) { sfx._lastReel = world.time; sfx.reelClick(); } },
  creak: () => { if (world.time - (sfx._lastCreak || 0) > 0.35) { sfx._lastCreak = world.time; sfx.creak(0.8); } },
};

function drainEvents() {
  for (const name of world.events) {
    const fn = EVENT_SOUNDS[name];
    if (fn) fn();
  }
  world.events.length = 0;
  if (statusEl && world.message.text) statusEl.textContent = world.message.text;
}

// ---------- screenshot staging: real states, played forward a few steps ----------
function stepWorld(seconds, inp = { reelHeld: false, steer: 0 }) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) world.update(dt, inp);
  world.events.length = 0;
}

function stageShot(name) {
  world.debugGiveProgress();
  if (name === 'cover') {
    // Mid-fight at Mirror Lake: an Epic Crown Trout leaping, tension hot, full HUD.
    world.spot = 2;
    world.dayT = 0.42;
    world.weather = { id: 'sunny', name: 'Sunny', biteMult: 1 };
    world.debugFight('crowntrout', 6.8, { tension: 92, snapMeter: 0.3, stamina: 44, state: 'leap', leapT: 0.42, pullDir: 1, dist: 460 });
    world.creel = [
      { speciesId: 'glassperch', kg: 0.62, cm: 31, value: 24 },
      { speciesId: 'azuresun', kg: 1.1, cm: 34, value: 58 },
      { speciesId: 'mirrorpike', kg: 4.2, cm: 88, value: 310 },
    ];
    world.dayCatchCount = 3;
    world.say('It leaps! Keep the needle out of the red!', '#ffe9b0');
    world.message.timer = 99;
    stepWorld(0.4, { reelHeld: true, steer: 1 });
    world.fight.state = 'leap';
    world.fight.leapT = 0.45;
    world.fight.tension = 94;
    world.spawnSplash(world.fight.fishX, VIEW.waterY, 22, true);
    world.spawnSparkles(world.fight.fishX, VIEW.waterY - 60, 10);
    stepWorld(0.12, { reelHeld: true, steer: 1 });
    world.fight.state = 'leap';
    world.fight.leapT = 0.45;
    world.fight.tension = 94;
  } else if (name === 'catch') {
    // A Legendary catch card with the species log open behind it.
    world.spot = 0;
    world.dayT = 0.3;
    world.weather = { id: 'cloudy', name: 'Cloudy', biteMult: 1.12 };
    world.debugCatch('mossback', 11.4);
    world.logOpen = true;
    world.message.text = '';
    stepWorld(0.3);
    world.caughtCard.timer = 999;
  } else if (name === 'shop') {
    // Day-end summary over the tackle shop: what the day was worth.
    world.spot = 1;
    world.dayT = 0.97;
    world.weather = { id: 'rainy', name: 'Rainy', biteMult: 1.25 };
    world.creel = [
      { speciesId: 'ambersalmon', kg: 7.6, cm: 96, value: 980 },
      { speciesId: 'reedtrout', kg: 2.1, cm: 58, value: 104 },
      { speciesId: 'barbel', kg: 4.8, cm: 79, value: 286 },
      { speciesId: 'silverdace', kg: 0.4, cm: 26, value: 13 },
      { speciesId: 'pikelet', kg: 2.6, cm: 66, value: 118 },
    ];
    world.dayCatchCount = 5;
    world.dayBest = world.creel[0];
    world.endDay();
    world.shopOpen = true;
    world.shopTab = 'rods';
    world.message.text = '';
    stepWorld(0.2);
  } else if (name === 'dusk') {
    // Ember Pier at golden hour: the Dawn Leviathan surging under the lanterns.
    world.spot = 3;
    world.dayT = 0.93;
    world.weather = { id: 'windy', name: 'Windy', biteMult: 0.9 };
    world.debugFight('leviathan', 28.5, { tension: 101, snapMeter: 0.45, stamina: 63, state: 'surge', pullDir: -1, dist: 540 });
    world.creel = [
      { speciesId: 'crimsontuna', kg: 12.4, cm: 118, value: 1980 },
      { speciesId: 'snapper', kg: 3.9, cm: 62, value: 340 },
    ];
    world.dayCatchCount = 2;
    world.say('GOLDEN HOUR — the Dawn Leviathan runs!', '#ffb52e');
    world.message.timer = 99;
    stepWorld(0.5, { reelHeld: true, steer: -1 });
    world.fight.state = 'surge';
    world.fight.tension = 102;
  } else {
    world.phase = 'title';
    stepWorld(0.5);
  }
  world.events.length = 0;
}

if (shot) stageShot(shot);

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    world.update(dt, input);
    drainEvents();
  } else {
    world.time += dt; // keep water and fish alive in staged scenes without changing the state
  }
  drawFrame(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks for headless play-testing (harmless in normal play).
window.__dawnline = { world, sfx, input, pressStart, pressEnd, stepWorld };
