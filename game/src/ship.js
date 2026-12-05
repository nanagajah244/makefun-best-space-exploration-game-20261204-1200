// STARFALL CHARTER — ship.js
// One job: the ship itself — position, thrust-and-drift physics, fuel burn,
// and docking range. No rendering, no input: main.js feeds it keys.

import { THRUST_BURN, WORLD_W, WORLD_H } from './config.js';

export function makeShip(hull, startX, startY) {
  return {
    hull,
    x: startX, y: startY,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,       // nose points "up" the map
    thrusting: false,
    fuel: hull.tank,           // hull tank is the max; fuel starts full
    maxFuel: hull.tank,
    cargo: {},                 // resource id -> units aboard
    cargoUsed: 0,
  };
}

export function shipCargoCount(ship) {
  return Object.values(ship.cargo).reduce((a, b) => a + b, 0);
}

export function shipCanTake(ship, qty) {
  return shipCargoCount(ship) + qty <= ship.hull.cargo;
}

// Thrust in the direction the keys push; the ship keeps drifting when the
// keys let go — that drift is the whole feel of flying here.
export function shipUpdate(ship, keys, dt) {
  let ax = 0, ay = 0;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;
  ship.thrusting = false;
  if ((ax !== 0 || ay !== 0) && ship.fuel > 0) {
    const len = Math.hypot(ax, ay);
    ax /= len; ay /= len;
    ship.vx += ax * ship.hull.thrust * dt;
    ship.vy += ay * ship.hull.thrust * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - THRUST_BURN * dt);
    ship.thrusting = true;
  }
  // Gentle drag so the ship settles; hard stops never happen in space.
  const drag = Math.pow(0.35, dt);
  ship.vx *= drag; ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The sector edge pushes back instead of killing the run.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function distanceTo(ship, target) {
  return Math.hypot(target.x - ship.x, target.y - ship.y);
}

export function nearestPlanet(ship, planets, maxDist = 130) {
  let best = null, bestD = maxDist;
  for (const p of planets) {
    const d = distanceTo(ship, p) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function nearestStation(ship, stations, maxDist = 130) {
  let best = null, bestD = maxDist;
  for (const s of stations) {
    const d = distanceTo(ship, s) - s.radius;
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}
