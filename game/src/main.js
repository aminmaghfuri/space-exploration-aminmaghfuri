// STARFALL DRIFT — the game loop and rules.
// One job: own the state, run the loop, scan, dock, win, lose.

import { TIME_MAX, FUEL_MAX, SEED, SCAN_COOLDOWN_SEC, DOCK_TIME_COST, ANOMALIES } from './config.js';
import { createWorld, siteByName } from './world.js';
import { createInput } from './input.js';
import { stepShip, stepComet, scannableSite, dockableSite, cometInRange, nearestSite } from './physics.js';
import { render } from './render.js';
import { parseShot, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

let world = createWorld(SEED);
let state = createState(world);
const shot = parseShot();
if (shot) applyShot(state, world, shot);

function createState(w) {
  const base = w.sites[0];
  return {
    mode: 'title',
    time: 0,
    ship: { x: base.x + 110, y: base.y + 40, vx: 0, vy: 0, angle: -0.5, thrusting: false },
    fuel: FUEL_MAX,
    timeLeft: TIME_MAX,
    resources: 0,
    target: null,
    scanPulse: null,
    discovery: null,
    scanCooldown: 0,
    camera: { x: 0, y: 0 },
    log: [],
    endReason: '',
  };
}

function log(state, msg) {
  const elapsed = TIME_MAX - state.timeLeft;
  const m = Math.floor(elapsed / 60);
  const s = Math.floor(elapsed % 60);
  state.log.push(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} — ${msg}`);
  if (state.log.length > 6) state.log.shift();
}

function surveyedCount(world) {
  return world.sites.filter((s) => s.surveyed).length;
}

function doScan(state, world) {
  if (state.scanCooldown > 0) return;
  state.scanCooldown = SCAN_COOLDOWN_SEC;
  state.scanPulse = { x: state.ship.x, y: state.ship.y, age: 0 };
  const site = scannableSite(world, state.ship);
  const comet = cometInRange(world, state.ship);
  if (site) {
    const an = site.anomaly ? ANOMALIES[site.anomaly] : null;
    if (!site.revealed) {
      // First contact: the scan only reveals the site. It never charts it.
      site.revealed = true;
      state.discovery = { x: site.x, y: site.y, age: 0 };
      log(state, `Scanned ${site.name}: ${site.resource} Aetherium${an ? ', ' + an.label : ''}.`);
    } else if (!site.surveyed) {
      log(state, `${site.name} mapped by sensors — dock to chart it.`);
    } else {
      log(state, `${site.name} already surveyed.`);
    }
  }
  if (comet && !comet.scanned) {
    comet.scanned = true;
    state.resources += comet.resource;
    log(state, `Scanned ${comet.name}: +${comet.resource} Aetherium.`);
  }
  if (!site && !comet) log(state, 'Scan: nothing in range.');
}

function doDock(state, world) {
  const site = dockableSite(world, state.ship);
  if (!site) return;
  if (site.harvested) {
    log(state, `${site.name} already harvested.`);
    return;
  }
  site.harvested = true;
  site.surveyed = true;
  site.revealed = true;
  state.resources += site.resource;
  state.timeLeft = Math.max(0, state.timeLeft - DOCK_TIME_COST);
  let extra = '';
  if (site.anomaly === 'fuel-depot') {
    state.fuel = Math.min(FUEL_MAX, state.fuel + 40);
    extra = ', +40 fuel';
  } else if (site.anomaly === 'derelict') {
    state.resources += 15;
    extra = ', +15 salvage';
  } else if (site.anomaly === 'ion-storm') {
    state.fuel = Math.max(0, state.fuel - 10);
    const away = Math.atan2(state.ship.y - site.y, state.ship.x - site.x);
    state.ship.vx += Math.cos(away) * 260;
    state.ship.vy += Math.sin(away) * 260;
    extra = ', ion kick! -10 fuel';
  } else if (site.anomaly === 'crystal-field') {
    state.resources += 25;
    extra = ', +25 crystal';
  } else if (site.anomaly === 'beacon') {
    for (const s of world.sites) s.revealed = true;
    extra = ', beacon reveals all';
  }
  log(state, `Docked ${site.name}: +${site.resource} Aetherium${extra}.`);
}

function checkEnd(state, world) {
  if (surveyedCount(world) >= 6) {
    state.mode = 'complete';
    log(state, 'SURVEY COMPLETE — all six sites charted.');
    return;
  }
  if (state.fuel <= 0) {
    state.mode = 'failed';
    state.endReason = 'Out of fuel — adrift in the dark.';
    return;
  }
  if (state.timeLeft <= 0) {
    state.mode = 'failed';
    state.endReason = 'Mission clock expired.';
  }
}

function restart() {
  world = createWorld(SEED);
  state = createState(world);
  state.mode = 'playing';
  log(state, 'Survey restarted — six sites, 240 seconds.');
}

function handleActions() {
  if (input.wasPressed('Enter') && state.mode === 'title') {
    state.mode = 'playing';
    log(state, 'Survey started — six sites, 240 seconds.');
    return;
  }
  if (input.mouse.clicked && state.mode === 'title') {
    state.mode = 'playing';
    log(state, 'Survey started — six sites, 240 seconds.');
    return;
  }
  if (state.mode !== 'playing') {
    if (input.wasPressed('KeyR') && (state.mode === 'complete' || state.mode === 'failed')) restart();
    return;
  }
  if (input.wasPressed('Space')) doScan(state, world);
  if (input.wasPressed('KeyE') || input.wasPressed('Enter')) doDock(state, world);
  if (input.wasPressed('KeyR')) restart();
  if (input.mouse.clicked) {
    const wx = input.mouse.clickX + state.camera.x;
    const wy = input.mouse.clickY + state.camera.y;
    state.target = nearestSite(world, wx, wy, 220);
  }
}

let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!shot && state.mode === 'playing') {
    state.time += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.scanCooldown > 0) state.scanCooldown -= dt;
    if (state.scanPulse) {
      state.scanPulse.age += dt;
      if (state.scanPulse.age > 1.2) state.scanPulse = null;
    }
    if (state.discovery) {
      state.discovery.age += dt;
      if (state.discovery.age > 1.0) state.discovery = null;
    }
    stepShip(state, input, dt);
    stepComet(world, dt);
    handleActions();
    checkEnd(state, world);
  } else if (!shot) {
    handleActions();
  }
  render(ctx, state, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
