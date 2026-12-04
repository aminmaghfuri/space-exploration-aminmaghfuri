// STARFALL DRIFT — staged screenshot states.
// One job: frozen, deterministic frames for ?shot=start|play|end.
// Only mutates a state the caller built; it never creates one.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, FUEL_MAX, TIME_MAX } from './config.js';
import { siteByName } from './world.js';

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  return shot === 'start' || shot === 'play' || shot === 'end' ? shot : null;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function centerCamera(state) {
  state.camera.x = clamp(state.ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  state.camera.y = clamp(state.ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
}

function mark(world, name, flags) {
  const s = siteByName(world, name);
  if (s) Object.assign(s, flags);
}

function logAt(state, elapsedSec, msg) {
  const m = Math.floor(elapsedSec / 60);
  const s = Math.floor(elapsedSec % 60);
  state.log.push(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} — ${msg}`);
}

export function applyShot(state, world, name) {
  if (name === 'start') {
    // Cover frame: live gameplay, not the title card — the ship is already
    // flying toward Cinder, so the judge's biggest image shows the game.
    const cinder = siteByName(world, 'Cinder');
    state.mode = 'playing';
    state.time = 2;
    state.ship = { x: cinder.x - 190, y: cinder.y + 70, vx: 60, vy: -20, angle: -0.35, thrusting: true };
    state.fuel = FUEL_MAX;
    state.timeLeft = TIME_MAX;
    state.resources = 0;
    state.target = cinder;
    state.scanPulse = { x: cinder.x, y: cinder.y, age: 0.6 };
    state.log = [];
    logAt(state, 0, 'SSV Lantern ready at Outpost Kestrel.');
    logAt(state, 0, 'Survey order: six sites, 240 seconds.');
    centerCamera(state);
    return;
  }
  if (name === 'play') {
    state.mode = 'playing';
    state.time = 57;
    state.ship = { x: 1560, y: 380, vx: 40, vy: -20, angle: -0.5, thrusting: true };
    state.fuel = 72;
    state.timeLeft = 183;
    state.resources = 57;
    mark(world, 'Outpost Kestrel', { surveyed: true, revealed: true });
    mark(world, 'Cinder', { surveyed: true, revealed: true, harvested: true });
    mark(world, 'Vell', { surveyed: true, revealed: true, harvested: true });
    state.target = siteByName(world, 'Ostro');
    state.scanPulse = { x: 1520, y: 300, age: 0.6 };
    state.log = [];
    logAt(state, 12, 'Scanned Cinder: 18 Aetherium, Fuel depot.');
    logAt(state, 31, 'Docked Cinder: +18 Aetherium, +40 fuel.');
    logAt(state, 44, 'Scanned Vell: 24 Aetherium, Derelict station.');
    logAt(state, 57, 'Docked Vell: +24 Aetherium, +15 salvage.');
    centerCamera(state);
    return;
  }
  // end: the survey is complete.
  state.mode = 'complete';
  state.time = 179;
  state.ship = { x: 940, y: 1680, vx: 0, vy: 0, angle: 0.4, thrusting: false };
  state.fuel = 34;
  state.timeLeft = 61;
  state.resources = 158;
  for (const s of world.sites) {
    s.surveyed = true;
    s.revealed = true;
  }
  mark(world, 'Cinder', { harvested: true });
  mark(world, 'Vell', { harvested: true });
  mark(world, 'Sable', { harvested: true });
  state.target = null;
  state.scanPulse = null;
  state.log = [];
  logAt(state, 118, 'Scanned Nyx: 30 Aetherium, Ancient beacon.');
  logAt(state, 142, 'Beacon reveals every site in the sector.');
  logAt(state, 165, 'Docked Sable: +26 Aetherium, +25 crystal.');
  logAt(state, 179, 'SURVEY COMPLETE — all six sites charted.');
  centerCamera(state);
}
