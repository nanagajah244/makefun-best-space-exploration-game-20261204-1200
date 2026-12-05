// STARFALL CHARTER — contracts.js
// One job: salvage contracts and the rank ladder. Contracts turn raw cargo
// into credits and charter points; ranks turn points into a title.

import { CONTRACT_DECK, RANKS } from './config.js';

export function makeContracts(rngPick) {
  // Deal 3 active contracts from the deck, in deck order shuffled by seed.
  const deck = [...CONTRACT_DECK];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rngPick() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 3).map((c) => ({ ...c, done: false }));
}

export function rankFor(points) {
  let rank = RANKS[0];
  for (const r of RANKS) if (points >= r.points) rank = r;
  const idx = RANKS.indexOf(rank);
  const next = RANKS[idx + 1] ?? null;
  return { rank, next, idx };
}

// Dock at a station: hand over matching cargo, collect credits + points.
// Returns a list of completed contracts (empty when nothing matches).
export function deliverContracts(contracts, ship, stationName) {
  const completed = [];
  for (const c of contracts) {
    if (c.done) continue;
    const aboard = ship.cargo[c.res] ?? 0;
    const stationMatch = c.text.includes(stationName);
    if (stationMatch && aboard >= c.qty) {
      ship.cargo[c.res] -= c.qty;
      c.done = true;
      completed.push(c);
    }
  }
  return completed;
}

export function contractsRemaining(contracts) {
  return contracts.filter((c) => !c.done).length;
}
