// STARFALL CHARTER — sector.js
// One job: build the 12-system sector deterministically from a fixed seed,
// so every charter (and every screenshot) plays on the same map.

import { SECTOR_SEED, WORLD_W, WORLD_H, ANOMALIES } from './config.js';

// mulberry32 — tiny deterministic RNG, seeded once per sector.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SYSTEM_NAMES = [
  'Kestrel Reach', 'Voss Belt', 'Halcyon Deep', 'Ember Drift', 'Talon Verge',
  'Marrow Expanse', 'Quiet Hollows', 'Pale Meridian', 'Cinder Wake', 'Lumen Shelf',
  'Rook Anchorage', 'Far Gallowglass',
];

const PLANET_NAMES = [
  'Aurel', 'Bram', 'Cessa', 'Dun', 'Eris Minor', 'Fallow', 'Gant', 'Holloway',
  'Ivo', 'Juno Reef', 'Kestrel Prime', 'Lira', 'Moss', 'Nadir',
];

const PLANET_KINDS = [
  { kind: 'rock',  color: '#b08968', label: 'Rocky world' },
  { kind: 'ice',   color: '#a8d8ff', label: 'Ice world' },
  { kind: 'gas',   color: '#e0a458', label: 'Gas giant' },
  { kind: 'jungle', color: '#6fbf73', label: 'Jungle world' },
  { kind: 'desert', color: '#d8b25c', label: 'Desert world' },
  { kind: 'ocean', color: '#4d8fd1', label: 'Ocean world' },
];

const RESOURCE_IDS = ['he3', 'titan', 'xeno', 'ice', 'org', 'relic'];

export function buildSector(seed = SECTOR_SEED) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 0.6 + rng() * 1.8, tw: rng() * Math.PI * 2 });
  }
  const systems = [];
  const planetNames = [...PLANET_NAMES];
  for (let s = 0; s < 12; s++) {
    const x = 260 + (s % 4) * 1020 + rng() * 320;
    const y = 260 + Math.floor(s / 4) * 700 + rng() * 260;
    const nPlanets = s === 0 || s === 1 ? 2 : (rng() < 0.35 ? 2 : 1);
    const planets = [];
    // Fixed spread inside a system so planets never stack on each other
    // (or on the station): two-planet systems sit on opposite diagonals.
    const offsets = [[-150, -80], [150, 80]];
    for (let p = 0; p < nPlanets && planetNames.length > 0; p++) {
      const kind = PLANET_KINDS[Math.floor(rng() * PLANET_KINDS.length)];
      const resCount = 1 + Math.floor(rng() * 2);
      const resources = [];
      for (let r = 0; r < resCount; r++) {
        const id = RESOURCE_IDS[Math.floor(rng() * RESOURCE_IDS.length)];
        if (!resources.find((e) => e.id === id)) {
          resources.push({ id, yield: 1 + Math.floor(rng() * 3) });
        }
      }
      const anomaly = rng() < 0.28 ? ANOMALIES[Math.floor(rng() * ANOMALIES.length)] : null;
      const off = nPlanets === 1 ? [0, 0] : offsets[p];
      planets.push({
        id: `p${s}-${p}`,
        name: planetNames.splice(Math.floor(rng() * planetNames.length), 1)[0],
        kind: kind.kind, color: kind.color, label: kind.label,
        x: x + off[0], y: y + off[1],
        radius: 26 + rng() * 22,
        resources, anomaly,
        surveyed: false, scanned: false,
      });
    }
    systems.push({ id: `s${s}`, name: SYSTEM_NAMES[s], x, y, planets });
  }
  // Two stations: the refuel / delivery anchors of the whole sector.
  // Parked well outside the planets' spread so nothing overlaps them.
  const stations = [
    { id: 'kestrel-station', name: 'Kestrel Station', x: systems[0].x, y: systems[0].y - 290, radius: 22 },
    { id: 'voss-dock', name: 'Voss Dock', x: systems[1].x, y: systems[1].y + 290, radius: 22 },
  ];
  return { seed, stars, systems, stations, planets: systems.flatMap((s) => s.planets) };
}

export function planetsRemaining(sector) {
  return sector.planets.filter((p) => !p.surveyed).length;
}
