// Small sounds made with Web Audio. No sound files.
let ctx = null;
let on = true;
export const setEffects = (v) => { on = v; };
export function unlock() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* no sound on this device */ }
}
function note(freq, at, length, volume = 0.12, type = 'sine') {
  const start = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(volume, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  o.connect(g).connect(ctx.destination);
  o.start(start);
  o.stop(start + length + 0.02);
}
/** Soft paper noise. */
function rustle(length, volume) {
  const size = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / size) ** 2;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, ctx.currentTime);
  filter.frequency.linearRampToValueAtTime(3600, ctx.currentTime + length);
  g.gain.value = volume;
  source.connect(filter).connect(g).connect(ctx.destination);
  source.start();
}
const tunes = {
  tap: () => note(520, 0, 0.09, 0.06),
  right: () => { note(659, 0, 0.22); note(880, 0.1, 0.35); },
  wrong: () => { note(294, 0, 0.18, 0.08, 'triangle'); note(262, 0.12, 0.25, 0.08, 'triangle'); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.45)),
  // A page of the book turns.
  page: () => rustle(0.24, 0.09),
  // A part of the verse lights up, after the tune of the game.
  light: () => [1319, 1568, 2093].forEach((f, i) => note(f, 0.75 + i * 0.09, 0.7, 0.035)),
  // A lantern is lit for a finished story.
  lantern: () => { [392, 523, 659, 784].forEach((f, i) => note(f, i * 0.16, 0.7, 0.1)); [1047, 1319, 1568].forEach((f, i) => note(f, 0.75 + i * 0.1, 1.1, 0.05)); },
  // A whole season is finished.
  season: () => { [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => note(f, i * 0.17, 0.5, 0.1)); [523, 659, 784].forEach((f) => note(f, 1.25, 1.6, 0.06)); },
};
export function play(name) {
  if (!on || !ctx) return;
  if (ctx.state === 'running') { tunes[name](); return; }
  // The device was asleep. The sound comes only if it wakes at once.
  const asked = Date.now();
  ctx.resume().then(() => { if (on && Date.now() - asked < 400) tunes[name](); }).catch(() => {});
}
