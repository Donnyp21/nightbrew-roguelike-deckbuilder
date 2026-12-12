// Procedural WebAudio: kettle hiss, cup clinks, brew bubbles. No assets.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  play: () => tone(660, 0.09, 'triangle', 0.1, 220),
  hit: () => tone(160, 0.14, 'square', 0.09, -90),
  hurt: () => tone(110, 0.2, 'sawtooth', 0.08, -50),
  block: () => tone(320, 0.1, 'triangle', 0.1, -60),
  brew: () => { tone(520, 0.16, 'sine', 0.14, 380); setTimeout(() => tone(780, 0.2, 'sine', 0.12, 300), 90); },
  coin: () => tone(1180, 0.12, 'triangle', 0.1, 240),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.13), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'sine', 0.12), i * 160)),
  click: () => tone(880, 0.05, 'triangle', 0.06),
};
