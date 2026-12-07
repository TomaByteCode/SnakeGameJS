"use strict";
// Tiny synth sound effects made with the Web Audio API.

let audioCtx;

function beep(freq = 660, dur = 0.12, type = "sine", vol = 0.06) {
  if (data.muted) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {
    // Sound is optional.
  }
}

const sfx = {
  apple: () => beep(660),
  gold: () => { beep(880); setTimeout(() => beep(1320), 80); },
  power: () => beep(520, 0.25, "triangle"),
  die: () => { beep(200, 0.3, "sawtooth", 0.08); setTimeout(() => beep(120, 0.4, "sawtooth", 0.08), 150); },
  level: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.1, "square", 0.04), i * 90)),
  boom: () => beep(60, 0.5, "sawtooth", 0.12),
  click: () => beep(440, 0.05, "triangle", 0.03),
};
