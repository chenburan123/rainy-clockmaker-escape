// Tiny synthesized soundscape: rain, ticks, clunks and chimes.
// No audio files — every sound is made with the Web Audio API on first use.

let context = null;
let rainNodes = null;
let enabled = true;

function ensureContext() {
  if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
  if (context.state === "suspended") context.resume();
  return context;
}

function setSoundEnabled(on) {
  enabled = on;
  if (!on) stopRain();
  else startRain();
}

function tone(freq, { type = "sine", seconds = 0.18, gain = 0.12, delay = 0, slideTo = null } = {}) {
  if (!enabled) return;
  const ctx = ensureContext();
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.12, gain = 0.1, delay = 0, lowpass = 900 } = {}) {
  if (!enabled) return;
  const ctx = ensureContext();
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(start);
}

// A soft looping rain bed, started by the first click (autoplay rules).
function startRain() {
  if (!enabled || rainNodes) return;
  const ctx = ensureContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.04 * white) / 1.04; // brown-ish, gentle
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1400;
  const amp = ctx.createGain();
  amp.gain.value = 0.05;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start();
  rainNodes = { source, amp };
}

function stopRain() {
  if (!rainNodes) return;
  rainNodes.amp.gain.linearRampToValueAtTime(0.0001, context.currentTime + 0.4);
  const { source } = rainNodes;
  setTimeout(() => source.stop(), 500);
  rainNodes = null;
}

const sounds = {
  click: () => tone(660, { type: "triangle", seconds: 0.07, gain: 0.06 }),
  pickup: () => { tone(880, { seconds: 0.14, gain: 0.09 }); tone(1318, { seconds: 0.2, gain: 0.08, delay: 0.08 }); },
  unlock: () => { noiseBurst({ seconds: 0.09, gain: 0.16, lowpass: 2400 }); tone(220, { type: "square", seconds: 0.12, gain: 0.05, delay: 0.05 }); tone(1046, { seconds: 0.25, gain: 0.08, delay: 0.14 }); },
  denied: () => tone(160, { type: "sawtooth", seconds: 0.28, gain: 0.05, slideTo: 110 }),
  dial: () => { noiseBurst({ seconds: 0.04, gain: 0.1, lowpass: 3200 }); tone(1180, { seconds: 0.05, gain: 0.04 }); },
  key: () => tone(980, { type: "triangle", seconds: 0.08, gain: 0.07 }),
  heartbeat: () => { tone(72, { seconds: 0.16, gain: 0.22 }); tone(64, { seconds: 0.14, gain: 0.16, delay: 0.22 }); },
  escape: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, { seconds: 0.5, gain: 0.1, delay: i * 0.16 })),
  thunder: () => noiseBurst({ seconds: 1.4, gain: 0.12, lowpass: 220 }),
};
