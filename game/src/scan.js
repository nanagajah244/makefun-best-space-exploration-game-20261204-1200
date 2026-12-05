// STARFALL CHARTER — scan.js
// One job: the scan — a ping that answers. Firing a scan costs fuel, reveals
// a planet's resources (and whether it hides an anomaly), and draws the
// expanding ring the player watches for.

import { SCAN_FUEL } from './config.js';

export function makeScanState() {
  return { rings: [], lastScanAt: -999, cooldown: 1.2 };
}

// A scan answers only what is close enough to hear: planets inside the
// scan radius get revealed. Returns the planets it revealed (possibly none).
export function fireScan(state, ship, planets, now) {
  if (now - state.lastScanAt < state.cooldown) return null;
  if (ship.fuel < SCAN_FUEL) return null;
  ship.fuel -= SCAN_FUEL;
  state.lastScanAt = now;
  state.rings.push({ x: ship.x, y: ship.y, r: 10, max: 420, alpha: 1 });
  const revealed = [];
  for (const p of planets) {
    if (!p.scanned && Math.hypot(p.x - ship.x, p.y - ship.y) < 420) {
      p.scanned = true;
      revealed.push(p);
    }
  }
  return revealed;
}

export function scanUpdate(state, dt) {
  for (const ring of state.rings) ring.r += 340 * dt;
  state.rings = state.rings.filter((ring) => ring.r < ring.max);
}

// Survey: land on a scanned planet, hold still, and take its yield.
// Returns { planet, gained, anomaly } once finished, or null while working.
export function makeSurvey() {
  return { active: null, progress: 0, done: null };
}

export function surveyStart(survey, planet) {
  if (!planet.scanned || planet.surveyed) return false;
  survey.active = planet;
  survey.progress = 0;
  survey.done = null;
  return true;
}

export function surveyUpdate(survey, ship, dt) {
  if (!survey.active) return null;
  const p = survey.active;
  // Drift away or run dry and the survey aborts.
  if (Math.hypot(p.x - ship.x, p.y - ship.y) > p.radius + 150 || ship.fuel <= 0) {
    survey.active = null;
    survey.progress = 0;
    return { aborted: true, planet: p };
  }
  survey.progress += dt / 2.5; // ~2.5 s on the surface
  if (survey.progress >= 1) {
    survey.active = null;
    survey.progress = 0;
    p.surveyed = true;
    const gained = p.resources.map((r) => ({ id: r.id, qty: r.yield }));
    survey.done = { planet: p, gained, anomaly: p.anomaly };
    return survey.done;
  }
  return null;
}
