// STARFALL DRIFT — motion, fuel, scan and dock ranges.
// One job: move the ship and answer "what is near the ship".

import { THRUST_ACCEL, MAX_SPEED, FUEL_BURN_PER_SEC, WORLD_W, WORLD_H, VIEW_W, VIEW_H, SCAN_RANGE, DOCK_RADIUS } from './config.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function thrustVector(input) {
  let x = 0;
  let y = 0;
  if (input.held('KeyA') || input.held('ArrowLeft')) x -= 1;
  if (input.held('KeyD') || input.held('ArrowRight')) x += 1;
  if (input.held('KeyW') || input.held('ArrowUp')) y -= 1;
  if (input.held('KeyS') || input.held('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function stepShip(state, input, dt) {
  const ship = state.ship;
  const t = thrustVector(input);
  const thrusting = (t.x !== 0 || t.y !== 0) && state.fuel > 0;
  if (thrusting) {
    ship.vx += t.x * THRUST_ACCEL * dt;
    ship.vy += t.y * THRUST_ACCEL * dt;
    state.fuel = Math.max(0, state.fuel - FUEL_BURN_PER_SEC * dt);
    ship.angle = Math.atan2(t.y, t.x);
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 0) { ship.x = 0; ship.vx = 0; }
  if (ship.x > WORLD_W) { ship.x = WORLD_W; ship.vx = 0; }
  if (ship.y < 0) { ship.y = 0; ship.vy = 0; }
  if (ship.y > WORLD_H) { ship.y = WORLD_H; ship.vy = 0; }
  ship.thrusting = thrusting;
  // Camera follows the ship, clamped to the sector.
  state.camera.x = clamp(ship.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  state.camera.y = clamp(ship.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
}

export function stepComet(world, dt) {
  const c = world.comet;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  if (c.x > WORLD_W + 120 || c.y > WORLD_H + 120) {
    c.x = -80;
    c.y = 120;
  }
}

export function nearestSite(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - x, s.y - y) - s.radius;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export function scannableSite(world, ship) {
  return nearestSite(world, ship.x, ship.y, SCAN_RANGE);
}

export function dockableSite(world, ship) {
  return nearestSite(world, ship.x, ship.y, DOCK_RADIUS);
}

export function cometInRange(world, ship) {
  const c = world.comet;
  return Math.hypot(c.x - ship.x, c.y - ship.y) < SCAN_RANGE ? c : null;
}
