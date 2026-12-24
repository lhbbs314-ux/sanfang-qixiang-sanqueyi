// Tiny WebAudio synth: pentatonic plucks for pickups, soft chimes for quests,
// and a gentle guzheng-like arpeggio loop. No audio files, everything generated.

let ctx = null;
let master = null;
let musicTimer = null;
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function pluck(freq, time, dur = 0.5, vol = 0.16) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  osc.connect(gain).connect(master);
  osc.start(time);
  osc.stop(time + dur + 0.05);
}

export function sfxPickup(step = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  pluck(SCALE[step % SCALE.length] * 2, t, 0.45, 0.14);
  pluck(SCALE[(step + 2) % SCALE.length] * 2, t + 0.07, 0.5, 0.1);
}

export function sfxQuest() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [0, 2, 4, 7].forEach((n, i) => pluck(SCALE[n], t + i * 0.11, 0.8, 0.15));
}

export function sfxWin() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [0, 2, 4, 5, 7, 5, 4, 2, 0].forEach((n, i) => pluck(SCALE[n] * (i > 4 ? 2 : 1), t + i * 0.16, 0.9, 0.16));
}

export function sfxStep() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 90 + Math.random() * 30;
  gain.gain.setValueAtTime(0.03, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.12);
}

export function startMusic() {
  if (!ctx || musicTimer) return;
  let step = 0;
  const pattern = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 1];
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (step % 2 === 0 || Math.random() < 0.6) {
      pluck(SCALE[pattern[step % pattern.length]], ctx.currentTime, 1.1, 0.045);
    }
    if (step % 16 === 0) pluck(SCALE[0] / 2, ctx.currentTime, 2.2, 0.05);
    step++;
  }, 420);
}
