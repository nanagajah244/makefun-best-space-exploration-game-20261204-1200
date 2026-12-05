// STARFALL CHARTER — render.js
// One job: everything the eye sees — the star map, the ship, the planets,
// the HUD (fuel, cargo, log, contracts) and the title / results screens.
// It never changes game state; main.js hands it a snapshot each frame.

import { RESOURCES, RANKS, CHARTER_SOLS } from './config.js';
import { shipSpeed, shipCargoCount } from './ship.js';
import { logRecent } from './log.js';
import { rankFor } from './contracts.js';

const FONT = '13px "Courier New", monospace';
const FONT_BIG = 'bold 15px "Courier New", monospace';
const TITLE_FONT = 'bold 52px "Courier New", monospace';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(6, 14, 28, 0.82)';
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#7fe7ff';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(title, x + 10, y + 8);
  }
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

export function renderTitle(ctx, w, h, hulls, selIndex, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, w, h);
  // drifting starfield behind the title
  for (let i = 0; i < 140; i++) {
    const x = (i * 97.3 + time * 4) % w;
    const y = (i * 57.7) % h;
    ctx.fillStyle = i % 7 === 0 ? '#ffd166' : 'rgba(255,255,255,0.8)';
    ctx.fillRect(x, y, i % 11 === 0 ? 2.5 : 1.5, i % 11 === 0 ? 2.5 : 1.5);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText('— MAKE.FUN CHARTER No. 7 —', w / 2, 52);
  ctx.fillStyle = '#f4f6ff';
  ctx.font = TITLE_FONT;
  ctx.fillText('STARFALL CHARTER', w / 2, 88);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.fillText('Chart a 12-system sector  ·  14 planets  ·  6 resources  ·  9 hulls  ·  salvage contracts', w / 2, 152);
  ctx.fillStyle = '#c9d4e6';
  ctx.font = FONT;
  ctx.fillText('Fly with WASD / arrows — drift is real.  E scans a planet,  F surveys it,  R refuels at a station.', w / 2, 184);
  ctx.fillText('Deliver cargo to stations to finish contracts. 12 sols per charter — make every burn count.', w / 2, 204);
  // Hull picker — 3 x 3 grid.
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText('CHOOSE YOUR HULL  (click, or press 1–9, then ENTER to launch)', w / 2, 248);
  const cw = 300, ch = 78, gx = (w - cw * 3 - 24) / 2, gy = 280;
  hulls.forEach((hull, i) => {
    const x = gx + (i % 3) * (cw + 12);
    const y = gy + Math.floor(i / 3) * (ch + 10);
    const sel = i === selIndex;
    ctx.fillStyle = sel ? 'rgba(127,231,255,0.18)' : 'rgba(6,14,28,0.85)';
    ctx.strokeStyle = sel ? '#ffd166' : 'rgba(127,231,255,0.35)';
    ctx.lineWidth = sel ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 6); ctx.fill(); ctx.stroke();
    // little ship glyph in hull colour
    ctx.fillStyle = hull.color;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 18); ctx.lineTo(x + 12, y + 52); ctx.lineTo(x + 32, y + 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f6ff';
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} · ${hull.name}`, x + 44, y + 12);
    ctx.fillStyle = '#c9d4e6';
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText(hull.desc, x + 44, y + 32);
    ctx.fillText(`Thrust ${hull.thrust} · Tank ${hull.tank} · Hold ${hull.cargo}`, x + 44, y + 52);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText('▶  ENTER — LAUNCH CHARTER  ◀', w / 2, gy + 3 * (ch + 10) + 14);
  ctx.fillStyle = 'rgba(201,212,230,0.7)';
  ctx.font = FONT;
  ctx.fillText('Best charter wins the ladder: CADET → STARFALL LEGEND', w / 2, h - 30);
}

export function renderGame(ctx, state, w, h, time) {
  const { sector, ship, scan, survey, contracts, log, sol, credits, points, banner, selected } = state;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, w, h);
  const scale = 0.62;
  const camX = ship.x - (w / 2) / scale;
  const camY = ship.y - (h / 2) / scale;
  const toScreen = (x, y) => [(x - camX) * scale, (y - camY) * scale];
  const inView = (x, y, m) => {
    const [sx, sy] = toScreen(x, y);
    return sx > -m && sx < w + m && sy > -m && sy < h + m;
  };

  // Stars (twinkle).
  for (const s of sector.stars) {
    if (!inView(s.x, s.y, 10)) continue;
    const [sx, sy] = toScreen(s.x, s.y);
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.5 + s.tw);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // System names + faint reach circles.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const sys of sector.systems) {
    if (!inView(sys.x, sys.y, 700)) continue;
    const [sx, sy] = toScreen(sys.x, sys.y);
    ctx.strokeStyle = 'rgba(127,231,255,0.10)';
    ctx.beginPath(); ctx.arc(sx, sy, 210 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(127,231,255,0.55)';
    ctx.font = '11px "Courier New", monospace';
    ctx.fillText(sys.name.toUpperCase(), sx, sy - 218 * scale);
  }

  // Stations.
  for (const st of sector.stations) {
    if (!inView(st.x, st.y, 80)) continue;
    const [sx, sy] = toScreen(st.x, st.y);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.strokeRect(sx - 16, sy - 16, 32, 32);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillText('⬢ ' + st.name.toUpperCase(), sx, sy - 30);
    ctx.fillStyle = 'rgba(255,209,102,0.25)';
    ctx.beginPath(); ctx.arc(sx, sy, 34 + Math.sin(time * 2) * 3, 0, Math.PI * 2); ctx.fill();
  }

  // Route line to the selected planet.
  if (selected) {
    const [sx, sy] = toScreen(ship.x, ship.y);
    const [tx, ty] = toScreen(selected.x, selected.y);
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Planets.
  for (const p of sector.planets) {
    if (!inView(p.x, p.y, 120)) continue;
    const [sx, sy] = toScreen(p.x, p.y);
    const r = p.radius * scale;
    // glow + body
    const grad = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, '#0a0a14');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.surveyed ? '#7fe07f' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = p.surveyed ? 2 : 1;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
    if (p.kind === 'gas') {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.7, r * 0.45, -0.4, 0, Math.PI * 2); ctx.stroke();
    }
    // label
    ctx.fillStyle = '#f4f6ff';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillText(p.name.toUpperCase(), sx, sy - r - 12);
    ctx.fillStyle = 'rgba(201,212,230,0.8)';
    ctx.font = '11px "Courier New", monospace';
    if (!p.scanned) {
      ctx.fillText('? UNSCANNED', sx, sy + r + 12);
    } else if (p.surveyed) {
      ctx.fillStyle = '#7fe07f';
      ctx.fillText('✓ SURVEYED', sx, sy + r + 12);
    } else {
      const resText = p.resources.map((e) => {
        const res = RESOURCES.find((x) => x.id === e.id);
        return `${res.short}×${e.yield}`;
      }).join('  ');
      ctx.fillStyle = '#ffd166';
      ctx.fillText(resText, sx, sy + r + 12);
      if (p.anomaly) {
        ctx.fillStyle = '#ff6e6e';
        ctx.fillText('! ANOMALY', sx, sy + r + 26);
      }
    }
    // survey progress ring
    if (survey.active === p) {
      ctx.strokeStyle = '#7fe7ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, r + 8, -Math.PI / 2, -Math.PI / 2 + survey.progress * Math.PI * 2); ctx.stroke();
    }
  }

  // Scan rings.
  for (const ring of scan.rings) {
    if (!inView(ring.x, ring.y, ring.max)) continue;
    const [sx, sy] = toScreen(ring.x, ring.y);
    ctx.strokeStyle = `rgba(127,231,255,${Math.max(0, 1 - ring.r / ring.max)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, ring.r * scale, 0, Math.PI * 2); ctx.stroke();
  }

  // The ship — a silhouette you know: dart nose, swept wings, engine flame.
  {
    const [sx, sy] = toScreen(ship.x, ship.y);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const fl = 16 + Math.sin(time * 30) * 6;
      ctx.fillStyle = 'rgba(255,160,60,0.9)';
      ctx.beginPath();
      ctx.moveTo(-5, 12); ctx.lineTo(0, 12 + fl); ctx.lineTo(5, 12); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = ship.hull.color;
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(-6, 8); ctx.lineTo(-14, 14); ctx.lineTo(-6, 10);
    ctx.lineTo(6, 10); ctx.lineTo(14, 14); ctx.lineTo(6, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#04060f';
    ctx.beginPath(); ctx.arc(0, -6, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f4f6ff';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillText(ship.hull.name, sx, sy + 30);
  }

  renderHud(ctx, state, w, h, time);
}

function renderHud(ctx, state, w, h, time) {
  const { ship, log, contracts, sol, credits, points, banner } = state;
  const { rank } = rankFor(points);

  // Top bar.
  panel(ctx, 0, 0, w, 46, null);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText('★ STARFALL CHARTER', 12, 24);
  ctx.fillStyle = '#f4f6ff';
  ctx.font = FONT_BIG;
  ctx.fillText(`SOL ${Math.min(sol, CHARTER_SOLS)}/${CHARTER_SOLS}`, 250, 24);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`◈ ${credits} CR`, 360, 24);
  ctx.fillStyle = '#c07fff';
  ctx.fillText(`◆ ${points} PTS`, 470, 24);
  ctx.fillStyle = '#7fe07f';
  ctx.fillText(`RANK: ${rank.name}`, 590, 24);
  // Fuel gauge (top right) — flashes when low.
  const fuelFrac = ship.fuel / ship.maxFuel;
  const lowFuel = fuelFrac < 0.25;
  ctx.fillStyle = lowFuel && Math.sin(time * 6) > 0 ? '#ff6e6e' : '#f4f6ff';
  ctx.font = FONT_BIG;
  ctx.textAlign = 'right';
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}/${ship.maxFuel}`, w - 130, 24);
  bar(ctx, w - 120, 16, 108, 16, fuelFrac, lowFuel ? '#ff6e6e' : '#7fe7ff');
  ctx.fillStyle = 'rgba(201,212,230,0.8)';
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`SPD ${Math.round(shipSpeed(ship))}`, 12, 62);

  // Cargo panel (left).
  panel(ctx, 8, 56, 196, 200, 'CARGO — 6 RESOURCES');
  let cy = 84;
  for (const res of RESOURCES) {
    const qty = ship.cargo[res.id] ?? 0;
    ctx.fillStyle = res.color;
    ctx.fillRect(18, cy - 4, 10, 10);
    ctx.fillStyle = '#f4f6ff';
    ctx.font = FONT;
    ctx.fillText(`${res.name}`, 34, cy + 2);
    ctx.textAlign = 'right';
    ctx.fillText(`×${qty}`, 194, cy + 2);
    ctx.textAlign = 'left';
    cy += 22;
  }
  ctx.fillStyle = 'rgba(201,212,230,0.85)';
  ctx.fillText(`Hold ${shipCargoCount(ship)}/${ship.hull.cargo}`, 18, cy + 4);
  ctx.fillText(`Sell value aboard: ${cargoValue(ship)} CR`, 18, cy + 24);

  // Discovery log (right) — short lines only, so nothing clips off-panel.
  panel(ctx, w - 308, 56, 300, 210, 'DISCOVERY LOG');
  const recent = logRecent(log, 7);
  let ly = 84;
  if (recent.length === 0) {
    ctx.fillStyle = 'rgba(201,212,230,0.7)';
    ctx.font = FONT;
    ctx.fillText('Nothing found yet. Scan a planet (E).', w - 298, ly);
  }
  for (const e of recent) {
    ctx.fillStyle = e.kind === 'anomaly' ? '#ff9f6e' : e.kind === 'contract' ? '#ffd166' : '#c9d4e6';
    ctx.font = '12px "Courier New", monospace';
    const line = `S${e.sol} ${e.text}`;
    ctx.fillText(line.length > 36 ? line.slice(0, 36) + '…' : line, w - 298, ly);
    ly += 22;
  }
  ctx.fillStyle = 'rgba(201,212,230,0.8)';
  ctx.fillText(`${log.entries.length} finds logged · ${state.sector.planets.filter((p) => p.surveyed).length}/14 surveyed`, w - 298, 56 + 210 - 14);

  // Contracts bar (bottom) — two lines so the controls hint never collides.
  panel(ctx, 8, h - 84, w - 16, 76, null);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillText('SALVAGE CONTRACTS', 18, h - 68);
  let cx = 18;
  for (const c of contracts) {
    ctx.fillStyle = c.done ? '#7fe07f' : '#f4f6ff';
    ctx.font = FONT;
    const aboard = ship.cargo[c.res] ?? 0;
    const res = RESOURCES.find((x) => x.id === c.res);
    const station = c.text.includes('Kestrel') ? 'Kestrel' : 'Voss';
    const label = `${c.done ? '✓' : '○'} ${c.qty} ${res.short} → ${station} [${Math.min(aboard, c.qty)}/${c.qty}] +${c.reward} CR`;
    ctx.fillText(label, cx, h - 44);
    cx += ctx.measureText(label).width + 30;
  }
  ctx.fillStyle = 'rgba(201,212,230,0.8)';
  ctx.font = FONT;
  ctx.textAlign = 'right';
  ctx.fillText('WASD fly · E scan · F survey/dock · R refuel · M mute · P pause', w - 18, h - 20);
  ctx.textAlign = 'left';

  // Context prompt near the ship.
  if (state.prompt) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, w / 2, h - 98);
    ctx.textAlign = 'left';
  }

  // Discovery banner — the moment that lands.
  if (banner && banner.until > time) {
    const bw = 560, bx = (w - bw) / 2, by = 92;
    panel(ctx, bx, by, bw, 76, null);
    ctx.fillStyle = banner.color || '#ffd166';
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(banner.title, w / 2, by + 22);
    ctx.fillStyle = '#f4f6ff';
    ctx.font = FONT;
    ctx.fillText(banner.sub, w / 2, by + 48);
    ctx.textAlign = 'left';
  }
}

function cargoValue(ship) {
  let total = 0;
  for (const res of RESOURCES) total += (ship.cargo[res.id] ?? 0) * res.value;
  return total;
}

export function renderResults(ctx, w, h, state) {
  const { log, points, credits, sector } = state;
  const { rank } = rankFor(points);
  ctx.fillStyle = 'rgba(4,6,15,0.94)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText('— CHARTER COMPLETE —', w / 2, 60);
  ctx.fillStyle = '#f4f6ff';
  ctx.font = TITLE_FONT;
  ctx.fillText('STARFALL CHARTER', w / 2, 96);
  const surveyed = sector.planets.filter((p) => p.surveyed).length;
  const anomalies = logCountKind(log, 'anomaly');
  const contractsDone = state.contracts.filter((c) => c.done).length;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px "Courier New", monospace';
  ctx.fillText(`RANK: ${rank.name}   ·   ${points} PTS   ·   ${credits} CR   ·   ${surveyed}/14 PLANETS   ·   ${anomalies} ANOMALIES   ·   ${contractsDone}/3 CONTRACTS`, w / 2, 168);
  ctx.fillStyle = '#c9d4e6';
  ctx.font = FONT;
  ctx.fillText('Press ENTER to fly another charter on the same sector.', w / 2, 200);
  // Full log.
  panel(ctx, (w - 720) / 2, 236, 720, 440, 'CHARTER LOG — EVERYTHING FOUND');
  ctx.textAlign = 'left';
  let y = 268;
  const entries = log.entries.slice(-18);
  for (const e of entries) {
    ctx.fillStyle = e.kind === 'anomaly' ? '#ff9f6e' : '#c9d4e6';
    ctx.font = FONT;
    ctx.fillText(`SOL ${e.sol} — ${e.text}`, (w - 720) / 2 + 16, y);
    y += 22;
  }
  if (entries.length === 0) {
    ctx.fillStyle = 'rgba(201,212,230,0.7)';
    ctx.fillText('No discoveries this charter. The sector keeps its secrets.', (w - 720) / 2 + 16, y);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText('STARFALL CHARTER — 12 systems · 14 planets · 6 resources · 9 hulls', w / 2, h - 40);
}

function logCountKind(log, kind) {
  return log.entries.filter((e) => e.kind === kind).length;
}
