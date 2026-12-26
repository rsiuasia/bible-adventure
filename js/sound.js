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
const tunes = {
  tap: () => note(520, 0, 0.09, 0.06),
  right: () => { note(659, 0, 0.22); note(880, 0.1, 0.35); },
  wrong: () => { note(294, 0, 0.18, 0.08, 'triangle'); note(262, 0.12, 0.25, 0.08, 'triangle'); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.45)),
};
export function play(name) { if (on && ctx && ctx.state === 'running') tunes[name](); }
