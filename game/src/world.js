// STARFALL DRIFT — the sector itself.
// One job: build the world from a seed (starfield, sites, comet).

import { SITES, COMET, STAR_COUNT, WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      r: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }
  const sites = SITES.map((s) => {
    const craters = [];
    for (let i = 0; i < s.craters; i++) {
      craters.push({
        a: range(rng, 0, Math.PI * 2),
        d: range(rng, 0.15, 0.62),
        r: range(rng, 0.08, 0.17),
      });
    }
    return { ...s, surveyed: false, harvested: false, revealed: false, craters };
  });
  const comet = {
    name: COMET.name,
    x: COMET.startX,
    y: COMET.startY,
    vx: COMET.vx,
    vy: COMET.vy,
    resource: COMET.resource,
    scanned: false,
  };
  return { seed, stars, sites, comet };
}

export function siteByName(world, name) {
  return world.sites.find((s) => s.name === name);
}
