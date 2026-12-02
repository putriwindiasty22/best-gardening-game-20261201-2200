// Sunpatch Garden — tiny original sounds, synthesized with WebAudio.
// No audio files, no network: every blip is an oscillator, made here.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t0 = ac.currentTime + when;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function noiseBurst(dur = 0.25, gain = 0.08) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  } catch {
    // ignore
  }
}

export const sounds = {
  unlock() {
    // Call from a user gesture so the browser allows audio.
    const ac = audioCtx();
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  },
  plant() {
    tone(520, 0.12, 'triangle', 0.1);
    tone(780, 0.16, 'triangle', 0.08, 0.07);
  },
  water() {
    noiseBurst(0.3, 0.09);
    tone(300, 0.2, 'sine', 0.05, 0.05);
  },
  harvest() {
    tone(660, 0.12, 'sine', 0.11);
    tone(880, 0.14, 'sine', 0.11, 0.08);
    tone(1320, 0.2, 'sine', 0.09, 0.16);
  },
  coin() {
    tone(990, 0.1, 'square', 0.05);
    tone(1320, 0.16, 'square', 0.05, 0.07);
  },
  error() {
    tone(160, 0.18, 'sawtooth', 0.06);
  },
  dayEnd() {
    tone(392, 0.18, 'triangle', 0.09);
    tone(523, 0.18, 'triangle', 0.09, 0.12);
    tone(659, 0.3, 'triangle', 0.09, 0.24);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.13));
  },
};
