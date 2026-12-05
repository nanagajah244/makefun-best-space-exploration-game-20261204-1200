// STARFALL CHARTER — config.js
// One job: every tunable number, name and table in the game. Nothing here
// draws, moves or listens; other modules read these tables.

export const SECTOR_SEED = 20261204;
export const CHARTER_SOLS = 12;          // sols in one charter (run)
export const SOL_SECONDS = 20;           // real seconds per sol
export const WORLD_W = 3600;             // sector width in world units
export const WORLD_H = 2400;             // sector height in world units
export const START_FUEL = 100;
export const START_CREDITS = 40;
export const SCAN_FUEL = 2;
export const SURVEY_FUEL = 5;
export const REFUEL_PRICE = 1;           // credits per fuel unit
export const THRUST_BURN = 1.1;          // fuel per second of thrust

// 6 resources — the cargo that makes every route a decision.
export const RESOURCES = [
  { id: 'he3',   name: 'Helium-3',     short: 'He-3',  color: '#7fe7ff', value: 6 },
  { id: 'titan', name: 'Titanium',      short: 'Ti',    color: '#c9d4e6', value: 4 },
  { id: 'xeno',  name: 'Xenocrystal',   short: 'Xe',    color: '#c07fff', value: 12 },
  { id: 'ice',   name: 'Water Ice',     short: 'H2O',   color: '#9fd8ff', value: 3 },
  { id: 'org',   name: 'Organics',      short: 'Org',   color: '#7fe07f', value: 5 },
  { id: 'relic', name: 'Relic Alloy',   short: 'Rel',   color: '#ffb347', value: 20 },
];

// 9 hulls — pick one on the title screen. Thrust, fuel tank and cargo differ.
export const HULLS = [
  { id: 'dart',     name: 'DART',      desc: 'Scout skiff — fast, thirsty',  thrust: 260, tank: 80,  cargo: 12, color: '#ffd166' },
  { id: 'kestrel',  name: 'KESTREL',   desc: 'Balanced charter cutter',      thrust: 200, tank: 100, cargo: 16, color: '#7fe7ff' },
  { id: 'mule',     name: 'MULE',      desc: 'Heavy hauler — slow, huge hold', thrust: 140, tank: 120, cargo: 28, color: '#c9d4e6' },
  { id: 'needle',   name: 'NEEDLE',    desc: 'Survey needle — long legs',    thrust: 180, tank: 150, cargo: 10, color: '#9fd8ff' },
  { id: 'bravo',    name: 'BRAVO',     desc: 'Salvage tug — grips wrecks',   thrust: 170, tank: 110, cargo: 20, color: '#ff9f6e' },
  { id: 'wisp',     name: 'WISP',      desc: 'Stealth runner — sips fuel',   thrust: 210, tank: 90,  cargo: 12, color: '#c07fff' },
  { id: 'anvil',    name: 'ANVIL',     desc: 'Armoured prospector',          thrust: 150, tank: 130, cargo: 22, color: '#8fa3bf' },
  { id: 'comet',    name: 'COMET',     desc: 'Racing hull — burns bright',   thrust: 300, tank: 70,  cargo: 8,  color: '#ff6e6e' },
  { id: 'oracle',   name: 'ORACLE',    desc: 'Deep-scan science hull',       thrust: 190, tank: 105, cargo: 14, color: '#7fe07f' },
];

// 7 ranks on the charter ladder — points come from surveys, discoveries, contracts.
export const RANKS = [
  { points: 0,   name: 'CADET' },
  { points: 40,  name: 'SURVEYOR' },
  { points: 90,  name: 'PATHFINDER' },
  { points: 160, name: 'STARFARER' },
  { points: 250, name: 'VOIDMASTER' },
  { points: 360, name: 'CHARTER LORD' },
  { points: 500, name: 'STARFALL LEGEND' },
];

// Salvage contract templates — 3 active at a time, drawn from this deck.
export const CONTRACT_DECK = [
  { id: 'c1', text: 'Deliver 3 Xenocrystal to Kestrel Station', res: 'xeno', qty: 3, reward: 45, pts: 25 },
  { id: 'c2', text: 'Deliver 4 Titanium to Voss Dock',         res: 'titan', qty: 4, reward: 30, pts: 20 },
  { id: 'c3', text: 'Deliver 2 Relic Alloy to Kestrel Station', res: 'relic', qty: 2, reward: 60, pts: 35 },
  { id: 'c4', text: 'Deliver 5 Water Ice to Voss Dock',        res: 'ice', qty: 5, reward: 25, pts: 15 },
  { id: 'c5', text: 'Deliver 3 Organics to Kestrel Station',   res: 'org', qty: 3, reward: 35, pts: 20 },
  { id: 'c6', text: 'Deliver 2 Helium-3 to Voss Dock',         res: 'he3', qty: 2, reward: 28, pts: 20 },
];

// Anomalies — rare discoveries that change the next move.
export const ANOMALIES = [
  { id: 'derelict', name: 'Derelict Freighter', bonus: 'relic', qty: 2, pts: 30,
    text: 'A silent freighter, holds still warm. Salvage crews will pay for this.' },
  { id: 'ruin',     name: 'Alien Ruin',         bonus: 'xeno', qty: 2, pts: 40,
    text: 'Geometry that should not stand. The Charter pays double for ruin charts.' },
  { id: 'signal',   name: 'Ghost Signal',       bonus: 'he3', qty: 3, pts: 25,
    text: 'A beacon repeating your own call sign, one sol late.' },
  { id: 'garden',   name: 'Spore Garden',       bonus: 'org', qty: 3, pts: 25,
    text: 'A living meadow on a dead rock. Samples worth a fortune.' },
  { id: 'monolith', name: 'Black Monolith',     bonus: 'relic', qty: 1, pts: 50,
    text: 'It hums at the frequency of your ship. Do not touch it twice.' },
];
