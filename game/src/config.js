// STARFALL DRIFT — every number and name the game runs on.
// One job: tunables and the sector layout, nothing else.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2000;

export const SEED = 1;

export const FUEL_MAX = 100;
export const FUEL_BURN_PER_SEC = 6;
export const TIME_MAX = 240;
export const DOCK_TIME_COST = 5;
export const SCAN_RANGE = 520;
export const SCAN_COOLDOWN_SEC = 1.5;
export const DOCK_RADIUS = 96;
export const THRUST_ACCEL = 260;
export const MAX_SPEED = 420;
export const SHIP_RADIUS = 14;
export const STAR_COUNT = 260;

export const ANOMALIES = {
  'fuel-depot': { label: 'Fuel depot', blurb: '+40 fuel on dock' },
  'derelict': { label: 'Derelict station', blurb: '+15 resource on dock' },
  'ion-storm': { label: 'Ion storm', blurb: 'violent kick, -10 fuel on dock' },
  'beacon': { label: 'Ancient beacon', blurb: 'reveals every unscanned site' },
  'crystal-field': { label: 'Crystal field', blurb: '+25 resource on dock' },
};

// kind: 'base' is home, 'planet' is a survey site.
// resource: Aetherium units harvested on dock. anomaly: revealed by scan.
export const SITES = [
  { name: 'Outpost Kestrel', kind: 'base', x: 400, y: 1000, radius: 46, resource: 0, anomaly: null, color: '#8fb7ff', ring: false, craters: 0 },
  { name: 'Cinder', kind: 'planet', x: 640, y: 430, radius: 52, resource: 18, anomaly: 'fuel-depot', color: '#e8632c', ring: false, craters: 6 },
  { name: 'Vell', kind: 'planet', x: 1520, y: 300, radius: 64, resource: 24, anomaly: 'derelict', color: '#d9a441', ring: true, craters: 3 },
  { name: 'Ostro', kind: 'planet', x: 2620, y: 620, radius: 58, resource: 20, anomaly: 'ion-storm', color: '#9b7bd4', ring: false, craters: 9 },
  { name: 'Nyx', kind: 'planet', x: 2800, y: 1620, radius: 70, resource: 30, anomaly: 'beacon', color: '#3f6fb5', ring: true, craters: 5 },
  { name: 'Sable', kind: 'planet', x: 900, y: 1720, radius: 56, resource: 26, anomaly: 'crystal-field', color: '#4fc3a1', ring: false, craters: 7 },
];

export const COMET = { name: "Hale's Comet", startX: 300, startY: 300, vx: 26, vy: 11, resource: 20 };
