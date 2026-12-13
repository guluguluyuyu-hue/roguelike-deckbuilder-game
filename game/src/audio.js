// Tiny WebAudio synth: no audio files, everything is oscillators and filtered noise.
let ctx = null, master = null, muted = false, padNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startPad();
  } catch { /* audio is optional */ }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noise(dur, vol = 0.18, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(filter); filter.connect(g); g.connect(master); src.start(t0);
}
function startPad() {
  // slow ember drone: two detuned triangles through a lowpass, breathing LFO
  const g = ctx.createGain(); g.gain.value = 0.045;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
  const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = 110;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 164.8;
  const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = 220;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 190;
  lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
  o1.connect(filter); o2.connect(filter); o3.connect(filter);
  filter.connect(g); g.connect(master);
  o1.start(); o2.start(); o3.start(); lfo.start();
  padNodes = { g };
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.1),
  card: () => { noise(0.16, 0.14, 1800); tone(520, 0.12, 'triangle', 0.08, 760); },
  hit: () => { noise(0.14, 0.3, 420); tone(150, 0.18, 'sine', 0.32, 55); },
  bigHit: () => { noise(0.3, 0.4, 300); tone(110, 0.4, 'sine', 0.45, 40); tone(880, 0.2, 'sawtooth', 0.06, 220); },
  block: () => { tone(340, 0.14, 'square', 0.07); tone(510, 0.18, 'triangle', 0.12, null, 0.03); },
  hurt: () => { tone(220, 0.22, 'sawtooth', 0.14, 110); noise(0.18, 0.2, 500); },
  burn: () => noise(0.35, 0.16, 700),
  coin: () => { tone(1320, 0.1, 'sine', 0.14); tone(1760, 0.16, 'sine', 0.14, null, 0.07); },
  heal: () => { tone(523, 0.3, 'sine', 0.14); tone(659, 0.3, 'sine', 0.14, null, 0.1); tone(784, 0.42, 'sine', 0.14, null, 0.2); },
  power: () => { tone(392, 0.35, 'triangle', 0.16, 784); noise(0.3, 0.08, 2400); },
  death: () => { tone(320, 0.6, 'sawtooth', 0.12, 60); noise(0.5, 0.2, 380); },
  victory: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, i * 0.14)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.16, null, i * 0.22)),
  turn: () => tone(440, 0.12, 'triangle', 0.1, 587),
};
