// STARFALL CHARTER — audio.js
// One job: all sound, synthesized with WebAudio — no audio files, no network.
// A soft engine hum, a scan ping, a discovery chime, a coin-like credit tick.

export function makeAudio() {
  return { ctx: null, muted: false, hum: null };
}

function ensureCtx(audio) {
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { audio.ctx = null; }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function blip(audio, freq, dur, type, gain, slideTo) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}

export function audioScan(audio) { blip(audio, 880, 0.5, 'sine', 0.09, 220); }
export function audioSurvey(audio) { blip(audio, 520, 0.25, 'triangle', 0.08, 780); }
export function audioDiscovery(audio) {
  blip(audio, 523, 0.18, 'sine', 0.1);
  setTimeout(() => blip(audio, 659, 0.18, 'sine', 0.1), 120);
  setTimeout(() => blip(audio, 784, 0.35, 'sine', 0.1), 240);
}
export function audioCredit(audio) { blip(audio, 1200, 0.12, 'square', 0.04, 1600); }
export function audioWarn(audio) { blip(audio, 180, 0.3, 'sawtooth', 0.05, 120); }
export function audioToggleMute(audio) { audio.muted = !audio.muted; return audio.muted; }
