"use strict";
// Synth sound effects made with the Web Audio API. No audio files needed.
//
// How it works: every sound is one or more "tones". A tone is an oscillator
// (the wave) going through a gain (the volume). We schedule them on the audio
// clock, so notes in a little melody stay in time even if the game lags.
// Everything goes through one master volume and a compressor so loud sounds
// don't clip and quiet ones are still heard.

const MASTER_VOLUME = 0.5;

let audioCtx = null;
let master = null;
let noiseBuffer = null;

// Make the audio context the first time a sound is needed.
function audio() {
  if (data.muted) return null;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = audioCtx.createDynamicsCompressor();
      master = audioCtx.createGain();
      master.gain.value = MASTER_VOLUME;
      master.connect(comp).connect(audioCtx.destination);
    }
    // Browsers (especially phones) start audio "suspended" until the user taps.
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch {
    return null; // Sound is optional.
  }
}

// Unlock audio on the first tap or key press, so the first sound isn't lost.
["pointerdown", "keydown"].forEach((type) =>
  addEventListener(type, () => { if (!data.muted) audio(); }, { once: true, capture: true }),
);

// Play one tone.
//   freq: start pitch in Hz      to: end pitch (makes a slide), optional
//   at: seconds from now          dur: length in seconds
//   type: "sine", "triangle", "square" or "sawtooth"
//   vol: loudness (0 to 1)
function tone({ freq = 660, to, at = 0, dur = 0.12, type = "sine", vol = 0.2 }) {
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + at;
  const end = start + dur;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  // Short fade in and fade out, so there's no "click" at the start or end.
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(end + 0.02);
}

// Play white noise (a "shhh" sound) through a filter. Used for explosions.
function noise({ at = 0, dur = 0.4, vol = 0.3, from = 2000, to = 100 }) {
  const ctx = audio();
  if (!ctx) return;
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const start = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = noiseBuffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + dur);
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(start);
  src.stop(start + dur);
}

// Play notes one after another. notes = [freq, freq, ...]
function melody(notes, { gap = 0.08, ...opts } = {}) {
  notes.forEach((freq, i) => tone({ freq, at: i * gap, ...opts }));
}

// Notes of a C major scale, so combos climb up a real scale and sound musical.
const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];

const sfx = {
  // Eating food. The higher your combo, the higher the note.
  apple: (combo = 1) => {
    const freq = SCALE[Math.min(combo, SCALE.length) - 1];
    tone({ freq, to: freq * 1.5, dur: 0.09, type: "triangle", vol: 0.25 });
  },
  // Eating a small dot in Arena: a tiny random "blip".
  pellet: () => tone({ freq: 900 + Math.random() * 500, dur: 0.05, type: "sine", vol: 0.07 }),
  // Golden apple and buying things in the shop: a sparkly arpeggio.
  gold: () => melody([1047, 1319, 1568, 2093], { gap: 0.06, dur: 0.15, type: "triangle", vol: 0.18 }),
  // Generic power-up (scissors).
  power: () => tone({ freq: 300, to: 900, dur: 0.22, type: "triangle", vol: 0.22 }),
  // Slow-mo: pitch goes down, like time slowing.
  slow: () => tone({ freq: 700, to: 180, dur: 0.5, type: "sine", vol: 0.25 }),
  // Ghost: a wobbly spooky "woo".
  ghost: () => {
    tone({ freq: 400, to: 800, dur: 0.25, type: "sine", vol: 0.18 });
    tone({ freq: 800, to: 300, at: 0.22, dur: 0.35, type: "sine", vol: 0.18 });
  },
  // Crash: a falling "wah wah".
  die: () => {
    tone({ freq: 330, to: 220, dur: 0.25, type: "sawtooth", vol: 0.15 });
    tone({ freq: 220, to: 70, at: 0.22, dur: 0.5, type: "sawtooth", vol: 0.15 });
  },
  // New level: a quick happy chord going up.
  level: () => melody([523, 659, 784, 1047], { gap: 0.08, dur: 0.14, type: "square", vol: 0.08 }),
  // Win a multiplayer game: a little fanfare.
  win: () => {
    melody([523, 659, 784], { gap: 0.1, dur: 0.12, type: "square", vol: 0.08 });
    tone({ freq: 1047, at: 0.32, dur: 0.45, type: "square", vol: 0.09 });
  },
  // Bomb: a noise blast plus a deep thump.
  boom: () => {
    noise({ dur: 0.6, vol: 0.5 });
    tone({ freq: 120, to: 40, dur: 0.4, type: "sine", vol: 0.4 });
  },
  // Buttons and menu tabs.
  click: () => tone({ freq: 900, dur: 0.04, type: "triangle", vol: 0.08 }),
};
