// STARFALL CHARTER — log.js
// One job: the discovery log — every find, in order, with the sol it happened
// on. The HUD shows the tail of this list; the results screen shows it all.

export function makeLog() {
  return { entries: [] };
}

export function logAdd(log, sol, kind, text) {
  log.entries.push({ sol, kind, text });
  if (log.entries.length > 40) log.entries.shift();
}

export function logRecent(log, n = 6) {
  return log.entries.slice(-n);
}

export function logCount(log, kind) {
  return log.entries.filter((e) => e.kind === kind).length;
}
