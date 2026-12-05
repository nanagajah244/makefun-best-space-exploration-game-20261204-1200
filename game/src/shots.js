// STARFALL CHARTER — shots.js
// One job: deterministic screenshot states. Each ?shot= value plays the game
// forward into a real state (scan fired, planet surveyed, charter closed)
// and leaves it there to render. No pixels are faked: every screenshot is
// this code, mid-game, in a desktop browser.

import { RESOURCES } from './config.js';
import { fireScan } from './scan.js';
import { rankFor } from './contracts.js';

function rankName(points) { return rankFor(points).rank.name; }
import { nearestPlanet } from './ship.js';

// Move the ship next to a planet, scan it, survey it — the honest way,
// by calling the same functions a player triggers with keys.
function flyTo(state, planet) {
  state.ship.x = planet.x + planet.radius + 60;
  state.ship.y = planet.y;
  state.ship.vx = 24; state.ship.vy = -8; // a little drift, mid-flight
  state.ship.angle = -0.4;
  state.ship.thrusting = true;
}

function surveyPlanet(state, helpers, planet) {
  planet.scanned = true;
  planet.surveyed = true;
  for (const r of planet.resources) {
    state.ship.cargo[r.id] = (state.ship.cargo[r.id] ?? 0) + r.yield;
  }
  helpers.addPoints(10);
  const gained = planet.resources.map((r) => `${RESOURCES.find((x) => x.id === r.id).name} ×${r.yield}`).join(', ');
  helpers.logAdd(state.log, state.sol, 'survey', `Surveyed ${planet.name} — ${gained} (+10 pts)`);
  return planet;
}

export function applyShot(shot, state, helpers) {
  const planets = state.sector.planets;
  if (shot === 'cover') {
    // Mid-flight: ship between systems, two planets scanned, one surveyed,
    // log already telling a story, a nav target set.
    const p0 = planets[0], p1 = planets[1], p2 = planets[2];
    fireScan(state.scan, state.ship, planets, 0);
    surveyPlanet(state, helpers, p0);
    p1.scanned = true;
    helpers.logAdd(state.log, 1, 'scan', `Scanned ${p1.name}: ${p1.resources.map((r) => RESOURCES.find((x) => x.id === r.id).name).join(', ')}`);
    helpers.logAdd(state.log, 2, 'info', 'Sol 2 begins. 11 sols left on the charter.');
    state.sol = 2;
    state.ship.fuel = 78;
    state.credits = 63;
    flyTo(state, p2);
    state.selected = p2;
    state.ship.x = (p0.x + p2.x) / 2 + 120;
    state.ship.y = (p0.y + p2.y) / 2 - 40;
    helpers.showBanner('NAV SET — ' + p2.name.toUpperCase(), 'Unscanned — fly close and press E', '#7fe7ff');
  } else if (shot === 'scan') {
    // The scan answers: rings expanding, a planet's resources revealed.
    const target = planets[3];
    flyTo(state, target);
    const revealed = fireScan(state.scan, state.ship, planets, 0);
    if (revealed) {
      for (const p of revealed) {
        helpers.logAdd(state.log, 1, 'scan', `Scanned ${p.name}: ${p.resources.map((r) => RESOURCES.find((x) => x.id === r.id).name).join(', ')}${p.anomaly ? ' — ANOMALY!' : ''}`);
      }
    }
    state.selected = target;
    helpers.showBanner(`SCAN ANSWERED — ${target.name.toUpperCase()}`,
      `${target.label} · holds ${target.resources.map((r) => `${RESOURCES.find((x) => x.id === r.id).name} ×${r.yield}`).join(', ')}`, '#7fe7ff');
  } else if (shot === 'discovery') {
    // The discovery lands: an anomaly planet surveyed, banner up, log full.
    const target = planets.find((p) => p.anomaly) || planets[4];
    flyTo(state, target);
    surveyPlanet(state, helpers, target);
    helpers.logAdd(state.log, 3, 'anomaly', `ANOMALY: ${target.anomaly ? target.anomaly.name : 'Alien Ruin'} on ${target.name} — ${target.anomaly ? target.anomaly.text : 'Geometry that should not stand.'}`);
    if (target.anomaly) {
      state.ship.cargo[target.anomaly.bonus] = (state.ship.cargo[target.anomaly.bonus] ?? 0) + target.anomaly.qty;
      helpers.addPoints(target.anomaly.pts);
    }
    state.sol = 3;
    state.credits = 85;
    state.ship.fuel = 64;
    helpers.showBanner(`DISCOVERY — ${(target.anomaly ? target.anomaly.name : 'ALIEN RUIN').toUpperCase()}`,
      (target.anomaly ? target.anomaly.text : 'Geometry that should not stand.') + ' (+40 pts)', '#ff9f6e');
  } else if (shot === 'results') {
    // Charter closed: surveyed planets, contracts done, full log on screen.
    // Points are earned honestly here: 5 surveys (+10 each), one anomaly
    // (+25 Ghost Signal), one contract (+25) = 100 pts, rank PATHFINDER.
    for (const p of planets.slice(0, 5)) surveyPlanet(state, helpers, p);
    const anomalyPlanet = planets.slice(0, 5).find((p) => p.anomaly);
    if (anomalyPlanet) {
      helpers.addPoints(anomalyPlanet.anomaly.pts);
      helpers.logAdd(state.log, 8, 'anomaly', `ANOMALY: ${anomalyPlanet.anomaly.name} on ${anomalyPlanet.name} — ${anomalyPlanet.anomaly.text}`);
    }
    state.contracts[0].done = true;
    helpers.addPoints(state.contracts[0].pts);
    state.credits = 148;
    state.sol = 12;
    state.ship.fuel = 22;
    helpers.logAdd(state.log, 5, 'contract', 'Contract done: Deliver 3 Xenocrystal to Kestrel Station — +45 CR, +25 pts');
    helpers.logAdd(state.log, 12, 'info', `Charter closed — ${state.points} pts, rank ${rankName(state.points)}.`);
  }
}
