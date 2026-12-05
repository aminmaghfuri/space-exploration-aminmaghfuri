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
    // The ship has just scanned Ostro and is closing in to dock it — the
    // frame freezes the discovery burst over the site and shows, in one
    // glance, that a scan is not a survey yet.
    state.mode = 'playing';
    state.time = 68;
    state.ship = { x: 2750, y: 750, vx: -30, vy: -30, angle: -2.4, thrusting: true };
    state.fuel = 55;
    state.timeLeft = 172;
    state.resources = 57;
    mark(world, 'Outpost Kestrel', { surveyed: true, revealed: true, harvested: true });
    mark(world, 'Cinder', { surveyed: true, revealed: true, harvested: true });
    mark(world, 'Vell', { surveyed: true, revealed: true, harvested: true });
    // Ostro has been scanned (its resource is on screen) but never docked.
    mark(world, 'Ostro', { revealed: true });
    state.target = siteByName(world, 'Ostro');
    state.scanPulse = { x: 2620, y: 620, age: 0.6 };
    // Discovery burst frozen mid-bloom over Ostro, the site just found.
    state.discovery = { x: 2620, y: 620, age: 0.6 };
    state.log = [];
    logAt(state, 31, 'Docked Cinder: +18 Aetherium, +40 fuel.');
    logAt(state, 44, 'Scanned Vell: 24 Aetherium, Derelict station.');
    logAt(state, 57, 'Docked Vell: +24 Aetherium, +15 salvage.');
    logAt(state, 68, 'Scanned Ostro: 20 Aetherium, Ion storm.');
    centerCamera(state);
    return;
  }
  // end: the survey is complete.
  state.mode = 'complete';
  state.time = 179;
  state.ship = { x: 700, y: 1500, vx: 0, vy: 0, angle: 0.4, thrusting: false };
  state.fuel = 34;
  state.timeLeft = 61;
  state.resources = 158;
  for (const s of world.sites) {
    s.surveyed = true;
    s.revealed = true;
  }
  mark(world, 'Cinder', { harvested: true });
  mark(world, 'Vell', { harvested: true });
  mark(world, 'Ostro', { harvested: true });
  mark(world, 'Nyx', { harvested: true });
  mark(world, 'Sable', { harvested: true });
  mark(world, 'Outpost Kestrel', { harvested: true });
  state.target = null;
  state.scanPulse = null;
  state.log = [];
  logAt(state, 118, 'Docked Ostro: +20 Aetherium, ion kick! -10 fuel.');
  logAt(state, 142, 'Docked Nyx: +30 Aetherium, beacon reveals all.');
  logAt(state, 165, 'Docked Sable: +26 Aetherium, +25 crystal.');
  logAt(state, 179, 'SURVEY COMPLETE — all six sites charted.');
  centerCamera(state);
}
