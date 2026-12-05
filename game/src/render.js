// STARFALL DRIFT — everything the player sees.
// One job: draw the sector, the ship, and the HUD on the canvas.

import { VIEW_W, VIEW_H, ANOMALIES, FUEL_MAX, TIME_MAX } from './config.js';

const NEBULAE = [
  { x: 420, y: 260, r: 560, color: 'rgba(64, 80, 160, 0.20)' },
  { x: 1120, y: 120, r: 520, color: 'rgba(150, 60, 110, 0.16)' },
  { x: 180, y: 620, r: 460, color: 'rgba(40, 120, 110, 0.14)' },
  { x: 900, y: 640, r: 420, color: 'rgba(90, 70, 160, 0.12)' },
];

// Faint far stars: a fixed field so the backdrop reads as deep space even
// between sites. Screen-space, like the rest of the backdrop.
const FAR_STARS = [];
for (let i = 0; i < 150; i++) {
  FAR_STARS.push({
    x: (i * 7919 + 137) % VIEW_W,
    y: (i * 104729 + 911) % VIEW_H,
    r: 0.6 + ((i * 37) % 10) / 9,
    a: 0.25 + ((i * 53) % 10) / 22,
  });
}

function drawDistantWorlds(ctx) {
  // Far-off worlds on the backdrop: dim, unlabeled, clearly not sites.
  const worlds = [
    { x: 1170, y: 80, r: 70, inner: 'rgba(170, 130, 100, 0.30)' },
    { x: 90, y: 590, r: 34, inner: 'rgba(120, 150, 200, 0.28)' },
  ];
  for (const w of worlds) {
    const g = ctx.createRadialGradient(w.x, w.y, w.r * 0.1, w.x, w.y, w.r);
    g.addColorStop(0, w.inner);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex, f) {
  const [r, g, b] = rgb(hex);
  return `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`;
}

export function render(ctx, state, world) {
  const t = state.time;
  drawSpace(ctx, world, t);
  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);
  drawRoute(ctx, state);
  for (const site of world.sites) drawSite(ctx, site, state);
  drawComet(ctx, world.comet);
  drawScanPulse(ctx, state);
  drawShip(ctx, state.ship, t);
  drawDiscoveryBurst(ctx, state);
  ctx.restore();
  drawHud(ctx, state, world);
  if (state.mode === 'title') drawTitle(ctx);
  if (state.mode === 'complete') drawEnd(ctx, state, true);
  if (state.mode === 'failed') drawEnd(ctx, state, false);
}

function drawSpace(ctx, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#070b1a');
  g.addColorStop(0.55, '#0a0f24');
  g.addColorStop(1, '#05070f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of NEBULAE) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  drawDistantWorlds(ctx);
  for (const s of FAR_STARS) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#cdd8f5';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const s of world.stars) {
    const a = 0.45 + 0.45 * Math.sin(t * 1.6 + s.twinkle);
    ctx.globalAlpha = a;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRoute(ctx, state) {
  if (!state.target) return;
  const ship = state.ship;
  const tgt = state.target;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(tgt.x, tgt.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const mx = (ship.x + tgt.x) / 2;
  const my = (ship.y + tgt.y) / 2;
  const d = Math.round(Math.hypot(tgt.x - ship.x, tgt.y - ship.y));
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#ffd76a';
  ctx.textAlign = 'center';
  ctx.fillText(`${d} km`, mx, my - 10);
  ctx.restore();
}

function drawSite(ctx, site, state) {
  ctx.save();
  if (site.kind === 'base') {
    drawBase(ctx, site, state);
  } else {
    drawPlanet(ctx, site, state);
  }
  // Name + status label above the site.
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8efff';
  ctx.fillText(site.name.toUpperCase(), site.x, site.y - site.radius - 34);
  ctx.font = '13px monospace';
  if (site.revealed) {
    const an = site.anomaly ? ANOMALIES[site.anomaly] : null;
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(
      site.resource > 0 ? `${site.resource} Aetherium${an ? ' · ' + an.label : ''}` : (an ? an.label : ''),
      site.x, site.y - site.radius - 6,
    );
  } else {
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText('unscanned', site.x, site.y - site.radius - 6);
  }
  if (site.surveyed) {
    ctx.fillStyle = '#7be495';
    ctx.fillText('✓ SURVEYED', site.x, site.y + site.radius + 20);
  } else if (site.revealed) {
    // Scanned but not yet docked: the gap must read at a glance.
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('SCANNED — DOCK TO SURVEY', site.x, site.y + site.radius + 20);
  } else if (site.harvested) {
    ctx.fillStyle = '#7be495';
    ctx.fillText('HARVESTED', site.x, site.y + site.radius + 20);
  }
  ctx.restore();
}

function drawPlanet(ctx, site, state) {
  const [r, g, b] = rgb(site.color);
  const g1 = ctx.createRadialGradient(
    site.x - site.radius * 0.35, site.y - site.radius * 0.4, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  g1.addColorStop(0, `rgb(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)})`);
  g1.addColorStop(0.55, site.color);
  g1.addColorStop(1, shade(site.color, 0.35));
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Craters.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  for (const c of site.craters) {
    const cx = site.x + Math.cos(c.a) * c.d * site.radius;
    const cy = site.y + Math.sin(c.a) * c.d * site.radius;
    ctx.beginPath();
    ctx.arc(cx, cy, c.r * site.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ring.
  if (site.ring) {
    ctx.strokeStyle = 'rgba(230, 220, 180, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Dock-range hint when the ship is close (gameplay only).
  const d = Math.hypot(state.ship.x - site.x, state.ship.y - site.y) - site.radius;
  if (state.mode === 'playing' && d < 160) {
    ctx.strokeStyle = 'rgba(123, 228, 149, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#7be495';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS E TO DOCK', site.x, site.y + site.radius + 40);
  }
}

function drawBase(ctx, site, state) {
  const t = state.time;
  // Solar panels.
  ctx.fillStyle = '#2a4a7a';
  ctx.fillRect(site.x - 78, site.y - 10, 52, 20);
  ctx.fillRect(site.x + 26, site.y - 10, 52, 20);
  ctx.strokeStyle = '#5f8fd0';
  ctx.lineWidth = 2;
  ctx.strokeRect(site.x - 78, site.y - 10, 52, 20);
  ctx.strokeRect(site.x + 26, site.y - 10, 52, 20);
  // Hub.
  const g = ctx.createRadialGradient(site.x - 10, site.y - 12, 4, site.x, site.y, site.radius);
  g.addColorStop(0, '#cfe0ff');
  g.addColorStop(0.6, '#8fb7ff');
  g.addColorStop(1, '#3d5f9e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Blinking beacon light.
  const blink = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255, 90, 90, ${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(site.x, site.y - site.radius - 6, 5, 0, Math.PI * 2);
  ctx.fill();
  // Dock hint (gameplay only).
  const d = Math.hypot(state.ship.x - site.x, state.ship.y - site.y) - site.radius;
  if (state.mode === 'playing' && d < 160) {
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#7be495';
    ctx.textAlign = 'center';
    ctx.fillText('HOME BASE', site.x, site.y + site.radius + 40);
  }
}

function drawComet(ctx, comet) {
  const g = ctx.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * 2.4, comet.y - comet.vy * 2.4);
  g.addColorStop(0, 'rgba(190, 230, 255, 0.9)');
  g.addColorStop(1, 'rgba(190, 230, 255, 0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(comet.x, comet.y);
  ctx.lineTo(comet.x - comet.vx * 2.4, comet.y - comet.vy * 2.4);
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '12px monospace';
  ctx.fillStyle = '#9fc4e8';
  ctx.textAlign = 'left';
  ctx.fillText(comet.name, comet.x + 12, comet.y - 10);
}

function drawScanPulse(ctx, state) {
  const p = state.scanPulse;
  if (!p) return;
  const r = 40 + p.age * 420;
  const a = Math.max(0, 0.85 - p.age * 0.7);
  ctx.strokeStyle = `rgba(123, 228, 149, ${a})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDiscoveryBurst(ctx, state) {
  // The moment a scan first reveals a site: a bright gold ring that swells
  // outward plus sparks at fixed bearings, all fading with the burst's age.
  // Fully determined by the burst's age — no randomness, so a staged frame
  // renders the same burst every time.
  const b = state.discovery;
  if (!b) return;
  const life = Math.max(0, 1 - b.age / 1.0);
  const r = 30 + b.age * 180;
  ctx.strokeStyle = `rgba(255, 215, 106, ${0.95 * life})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 236, 170, ${0.9 * life})`;
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI * 2) / 10;
    const d = 20 + b.age * 220;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(ang) * d, b.y + Math.sin(ang) * d, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 16 + 7 * Math.sin(t * 42);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a long triangle with swept wings.
  ctx.fillStyle = '#e8efff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a4a7a';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function surveyedCount(world) {
  return world.sites.filter((s) => s.surveyed).length;
}

function fmtClock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `T-${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawHud(ctx, state, world) {
  ctx.save();
  // Top bar background.
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  // Fuel gauge.
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#8fa3c8';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 18, 26);
  const fw = 190;
  const frac = state.fuel / FUEL_MAX;
  ctx.fillStyle = '#16233d';
  ctx.fillRect(70, 14, fw, 16);
  ctx.fillStyle = frac > 0.5 ? '#7be495' : frac > 0.25 ? '#ffd76a' : '#ff5a5a';
  ctx.fillRect(70, 14, Math.round(fw * frac), 16);
  ctx.fillStyle = '#e8efff';
  ctx.fillText(`${Math.ceil(state.fuel)}`, 268, 26);
  ctx.fillStyle = state.scanCooldown > 0 ? '#8fa3c8' : '#7be495';
  ctx.fillText(state.scanCooldown > 0 ? 'SCAN …' : 'SCAN READY', 18, 50);
  // Clock, centered.
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = state.timeLeft < 60 ? '#ff5a5a' : '#e8efff';
  ctx.textAlign = 'center';
  ctx.fillText(fmtClock(state.timeLeft), VIEW_W / 2, 38);
  // Resources + sites, right.
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = '#ffd76a';
  ctx.textAlign = 'right';
  ctx.fillText(`AETHERIUM ${state.resources}`, VIEW_W - 18, 26);
  ctx.fillStyle = '#e8efff';
  ctx.fillText(`SITES ${surveyedCount(world)}/6`, VIEW_W - 18, 50);
  // Discovery log, bottom-left — on a dim panel so route lines behind it
  // never cross the text.
  const lines = state.log.slice(-4);
  ctx.fillStyle = 'rgba(4, 8, 18, 0.55)';
  ctx.fillRect(8, VIEW_H - 78, 600, 78);
  ctx.font = '13px monospace';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#dfe8ff' : 'rgba(160, 175, 205, 0.75)';
    ctx.fillText(line, 18, VIEW_H - 58 + i * 18);
  });
  // Target info, bottom-right.
  ctx.font = '13px monospace';
  ctx.textAlign = 'right';
  if (state.target) {
    const d = Math.round(Math.hypot(state.target.x - state.ship.x, state.target.y - state.ship.y));
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`TARGET ${state.target.name.toUpperCase()} — ${d} km`, VIEW_W - 18, VIEW_H - 22);
  } else {
    ctx.fillStyle = '#8fa3c8';
    ctx.fillText('No target — click a planet to set one', VIEW_W - 18, VIEW_H - 22);
  }
  ctx.restore();
}

function drawTitle(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 12, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('STARFALL DRIFT', VIEW_W / 2, 250);
  ctx.fillStyle = '#e8efff';
  ctx.font = '20px monospace';
  ctx.fillText('Survey the sector. Six sites. One ship. 240 seconds.', VIEW_W / 2, 296);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '16px monospace';
  ctx.fillText('WASD / arrows — thrust      SPACE — scan      E — dock', VIEW_W / 2, 360);
  ctx.fillText('Click a planet to target it      R — restart', VIEW_W / 2, 388);
  ctx.fillStyle = '#7be495';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER TO LAUNCH', VIEW_W / 2, 470);
  ctx.restore();
}

function drawEnd(ctx, state, won) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 12, 0.8)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7be495' : '#ff5a5a';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION FAILED', VIEW_W / 2, 280);
  ctx.fillStyle = '#e8efff';
  ctx.font = '20px monospace';
  ctx.fillText(
    won ? 'All six sites charted. The Lantern comes home.' : state.endReason,
    VIEW_W / 2, 330,
  );
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`AETHERIUM ${state.resources}      FUEL ${Math.ceil(state.fuel)}      TIME LEFT ${Math.ceil(state.timeLeft)}s`, VIEW_W / 2, 400);
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '16px monospace';
  ctx.fillText('Press R to fly again', VIEW_W / 2, 460);
  ctx.restore();
}
