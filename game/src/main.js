// STARFALL CHARTER — main.js
// One job: the game loop and the rules that tie the modules together —
// modes (title / flying / results), time, fuel, scanning, surveying,
// docking, contracts, and the points that move the rank ladder.

import { HULLS, CHARTER_SOLS, SOL_SECONDS, SURVEY_FUEL, REFUEL_PRICE, RESOURCES } from './config.js';
import { buildSector, makeRng } from './sector.js';
import { makeShip, shipUpdate, shipCanTake, nearestPlanet, nearestStation, distanceTo } from './ship.js';
import { makeScanState, fireScan, scanUpdate, makeSurvey, surveyStart, surveyUpdate } from './scan.js';
import { makeContracts, deliverContracts, rankFor } from './contracts.js';
import { makeLog, logAdd } from './log.js';
import { makeInput, inputAttach, inputConsumePress, inputEndFrame } from './input.js';
import { makeAudio, audioScan, audioSurvey, audioDiscovery, audioCredit, audioWarn, audioToggleMute } from './audio.js';
import { renderTitle, renderGame, renderResults } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const input = makeInput();
inputAttach(input);
const audio = makeAudio();

let state = null;
let mode = 'title';           // title | flying | paused | results
let hullIndex = 1;            // KESTREL by default
let time = 0;
let lastTs = 0;
let banner = null;
let prompt = '';
let warnedLowFuel = false;

function newCharter() {
  const sector = buildSector();
  const rng = makeRng(20261204 + 7);
  const hull = HULLS[hullIndex];
  const ship = makeShip(hull, sector.systems[0].x, sector.systems[0].y - 60);
  state = {
    sector, ship,
    scan: makeScanState(),
    survey: makeSurvey(),
    contracts: makeContracts(rng),
    log: makeLog(),
    sol: 1, solTime: 0,
    credits: 40, points: 0,
    selected: null,
  };
  banner = null;
  prompt = '';
  warnedLowFuel = false;
  mode = 'flying';
  logAdd(state.log, 1, 'info', 'Charter opened — Kestrel Station behind you, 14 planets ahead.');
}

function showBanner(title, sub, color) {
  banner = { title, sub, color: color || '#ffd166', until: time + 3.2 };
}

function addPoints(n) { state.points += n; }

function update(dt) {
  time += dt;
  if (mode === 'title') {
    if (inputConsumePress(input, 'Enter') || inputConsumePress(input, 'NumpadEnter')) newCharter();
    for (let i = 0; i < 9; i++) {
      if (inputConsumePress(input, `Digit${i + 1}`) || inputConsumePress(input, `Numpad${i + 1}`)) hullIndex = i;
    }
    if (input.mouse.clicked) {
      const mx = input.mouse.clickX, my = input.mouse.clickY;
      const cw = 300, ch = 78, gx = (canvas.width - cw * 3 - 24) / 2, gy = 280;
      for (let i = 0; i < 9; i++) {
        const x = gx + (i % 3) * (cw + 12);
        const y = gy + Math.floor(i / 3) * (ch + 10);
        if (mx >= x && mx <= x + cw && my >= y && my <= y + ch) hullIndex = i;
      }
      if (my >= gy + 3 * (ch + 10) + 4 && my <= gy + 3 * (ch + 10) + 40) newCharter();
    }
    return;
  }
  if (mode === 'results') {
    if (inputConsumePress(input, 'Enter') || inputConsumePress(input, 'NumpadEnter')) { mode = 'title'; }
    return;
  }
  if (mode === 'paused') {
    if (inputConsumePress(input, 'KeyP') || inputConsumePress(input, 'Escape')) mode = 'flying';
    return;
  }
  // --- flying ---
  const s = state;
  if (inputConsumePress(input, 'KeyP') || inputConsumePress(input, 'Escape')) { mode = 'paused'; return; }
  if (inputConsumePress(input, 'KeyM')) audioToggleMute(audio);

  // Clock: one sol per SOL_SECONDS of flight.
  s.solTime += dt;
  if (s.solTime >= SOL_SECONDS) {
    s.solTime -= SOL_SECONDS;
    s.sol += 1;
    if (s.sol > CHARTER_SOLS) {
      mode = 'results';
      logAdd(s.log, CHARTER_SOLS, 'info', `Charter closed — ${s.points} pts, rank ${rankFor(s.points).rank.name}.`);
      return;
    }
    logAdd(s.log, s.sol, 'info', `Sol ${s.sol} begins. ${CHARTER_SOLS - s.sol + 1} sols left on the charter.`);
  }

  shipUpdate(s.ship, input.keys, dt);
  scanUpdate(s.scan, dt);

  // Mouse: click a planet to set it as the nav target.
  if (input.mouse.clicked) {
    const scale = 0.62;
    const camX = s.ship.x - (canvas.width / 2) / scale;
    const camY = s.ship.y - (canvas.height / 2) / scale;
    const wx = input.mouse.clickX / scale + camX;
    const wy = input.mouse.clickY / scale + camY;
    let best = null, bestD = 60;
    for (const p of s.sector.planets) {
      const d = Math.hypot(p.x - wx, p.y - wy);
      if (d < bestD + p.radius) { bestD = d; best = p; }
    }
    if (best) {
      s.selected = best;
      showBanner(`NAV SET — ${best.name.toUpperCase()}`, best.scanned ? best.label + ' · resources known' : 'Unscanned — fly close and press E', '#7fe7ff');
    } else {
      s.selected = null;
    }
  }

  const nearPlanet = nearestPlanet(s.ship, s.sector.planets);
  const nearStation = nearestStation(s.ship, s.sector.stations);
  prompt = '';
  if (nearStation) prompt = `DOCKED RANGE — ${nearStation.name.toUpperCase()} · F deliver contracts · R refuel (${REFUEL_PRICE} CR/unit)`;
  else if (nearPlanet && !nearPlanet.scanned) prompt = `${nearPlanet.name.toUpperCase()} UNSCANNED · press E to scan (2 fuel)`;
  else if (nearPlanet && !nearPlanet.surveyed) prompt = `${nearPlanet.name.toUpperCase()} · press F to survey (5 fuel)`;
  else if (nearPlanet) prompt = `${nearPlanet.name.toUpperCase()} surveyed ✓`;

  // E — scan.
  if (inputConsumePress(input, 'KeyE')) {
    const revealed = fireScan(s.scan, s.ship, s.sector.planets, time);
    if (revealed && revealed.length > 0) {
      audioScan(audio);
      for (const p of revealed) {
        const resText = p.resources.map((r) => `${RESOURCES.find((x) => x.id === r.id).name} ×${r.yield}`).join(', ');
        logAdd(s.log, s.sol, 'scan', `Scanned ${p.name}: ${resText}${p.anomaly ? ' — ANOMALY!' : ''}`);
      }
      const first = revealed[0];
      showBanner(`SCAN ANSWERED — ${first.name.toUpperCase()}`,
        `${first.label} · holds ${first.resources.map((r) => `${RESOURCES.find((x) => x.id === r.id).name} ×${r.yield}`).join(', ')}`, '#7fe7ff');
    } else if (revealed) {
      showBanner('SCAN: NOTHING NEW IN RANGE', 'Fly closer to an unscanned planet and try again.', '#c9d4e6');
    }
  }

  // F — survey a planet, or deliver contracts at a station.
  if (inputConsumePress(input, 'KeyF')) {
    if (nearStation) {
      const done = deliverContracts(s.contracts, s.ship, nearStation.name);
      if (done.length > 0) {
        for (const c of done) {
          s.credits += c.reward;
          addPoints(c.pts);
          audioCredit(audio);
          logAdd(s.log, s.sol, 'contract', `Contract done: ${c.text} — +${c.reward} CR, +${c.pts} pts`);
        }
        showBanner('CONTRACT COMPLETE', done.map((c) => `+${c.reward} CR · +${c.pts} pts`).join('  ·  '), '#7fe07f');
      } else {
        showBanner('NOTHING TO DELIVER HERE', 'Bring the cargo a contract asks for to this station.', '#c9d4e6');
      }
    } else if (nearPlanet) {
      if (!nearPlanet.scanned) {
        showBanner('SCAN FIRST', 'Press E to scan this planet before you land on it.', '#ff9f6e');
      } else if (s.ship.fuel < SURVEY_FUEL) {
        showBanner('NOT ENOUGH FUEL', 'Survey costs 5 fuel. Refuel at a station (R).', '#ff6e6e');
      } else if (surveyStart(s.survey, nearPlanet)) {
        s.ship.fuel -= SURVEY_FUEL;
        audioSurvey(audio);
      }
    }
  }

  // R — refuel at a station.
  if (inputConsumePress(input, 'KeyR') && nearStation) {
    const need = Math.floor(s.ship.maxFuel - s.ship.fuel);
    const afford = Math.min(need, Math.floor(s.credits / REFUEL_PRICE));
    if (afford > 0) {
      s.ship.fuel += afford;
      s.credits -= afford * REFUEL_PRICE;
      audioCredit(audio);
      logAdd(s.log, s.sol, 'info', `Refuelled ${afford} units at ${nearStation.name} — ${afford} CR.`);
      showBanner('REFUELLED', `${afford} fuel for ${afford} CR at ${nearStation.name}.`, '#7fe7ff');
    } else if (need <= 0) {
      showBanner('TANK ALREADY FULL', 'No fuel needed.', '#c9d4e6');
    } else {
      showBanner('NOT ENOUGH CREDITS', 'Refuel costs 1 CR per unit. Finish a contract first.', '#ff6e6e');
    }
  }

  // Survey progress.
  const surveyResult = surveyUpdate(s.survey, s.ship, dt);
  if (surveyResult && surveyResult.aborted) {
    showBanner('SURVEY ABORTED', 'You drifted off or ran dry. Hold position over the planet.', '#ff9f6e');
  } else if (surveyResult) {
    // surveyUpdate returns { planet, gained, anomaly } once the survey lands.
    const { planet, gained, anomaly } = surveyResult;
    let gainedText = '';
    for (const g of gained) {
      const res = RESOURCES.find((x) => x.id === g.id);
      const take = shipCanTake(s.ship, g.qty) ? g.qty : Math.max(0, s.ship.hull.cargo - Object.values(s.ship.cargo).reduce((a, b) => a + b, 0));
      if (take > 0) {
        s.ship.cargo[g.id] = (s.ship.cargo[g.id] ?? 0) + take;
        gainedText += `${res.name} ×${take}  `;
      }
    }
    addPoints(10);
    logAdd(s.log, s.sol, 'survey', `Surveyed ${planet.name} — ${gainedText.trim()} (+10 pts)`);
    audioDiscovery(audio);
    if (anomaly) {
      s.ship.cargo[anomaly.bonus] = (s.ship.cargo[anomaly.bonus] ?? 0) + anomaly.qty;
      addPoints(anomaly.pts);
      logAdd(s.log, s.sol, 'anomaly', `ANOMALY: ${anomaly.name} on ${planet.name} — ${anomaly.text}`);
      showBanner(`DISCOVERY — ${anomaly.name.toUpperCase()}`, `${anomaly.text} (+${anomaly.pts} pts)`, '#ff9f6e');
    } else {
      showBanner(`SURVEYED — ${planet.name.toUpperCase()}`, `${gainedText.trim()} · +10 pts`, '#7fe07f');
    }
  }

  // Low-fuel warning, once per dip.
  if (s.ship.fuel < 15 && !warnedLowFuel) {
    warnedLowFuel = true;
    audioWarn(audio);
    logAdd(s.log, s.sol, 'info', 'WARNING: fuel below 15. Nearest station is your lifeline.');
  } else if (s.ship.fuel > 30) {
    warnedLowFuel = false;
  }
  // Out of fuel: the charter ends where the ship stops.
  if (s.ship.fuel <= 0 && Math.hypot(s.ship.vx, s.ship.vy) < 2) {
    mode = 'results';
    logAdd(s.log, s.sol, 'info', 'Out of fuel — the charter ends adrift.');
  }
}

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  update(dt);
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (mode === 'title') {
    renderTitle(ctx, w, h, HULLS, hullIndex, time);
  } else if (mode === 'results') {
    // Keep the map faintly behind the results panel.
    renderGame(ctx, { ...state, banner: null, prompt: '' }, w, h, time);
    renderResults(ctx, w, h, state);
  } else {
    renderGame(ctx, { ...state, banner, prompt }, w, h, time);
    if (mode === 'paused') {
      ctx.fillStyle = 'rgba(4,6,15,0.7)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f4f6ff';
      ctx.font = 'bold 34px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — press P to resume', w / 2, h / 2);
      ctx.textAlign = 'left';
    }
  }
  inputEndFrame(input);
}

// Deterministic screenshot states: ?shot=cover|scan|discovery|results
// drives the game into a real, playable state and lets it render — the
// screenshots are renders of this code, not composites.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  newCharter();
  applyShot(shot, state, { showBanner, logAdd, addPoints });
  // Freeze the clock for the shot so the render is stable.
  if (shot === 'results') mode = 'results';
}
requestAnimationFrame(frame);
