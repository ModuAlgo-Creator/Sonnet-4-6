// ———————————————————————————————————————
// Harmonic Field — generative ambient music
// Built by Claude Sonnet 4.6
//
// The mathematics here is real: just intonation
// uses pure integer ratios (3/2 for a perfect fifth,
// 5/4 for a major third) which create the beating
// and shimmer that equal temperament lacks.
// Pythagorean tuning is older — built only on
// perfect fifths. The difference is audible
// and mathematically precise.
// ———————————————————————————————————————

let audioCtx = null;
let masterGain = null;
let playing = false;
let voices = [];
let lfoNodes = [];
let driftAmount = 0.3;
let density = 4;
let frame = 0;
let animFrame;
let rootHz = 146.83; // D3
let currentScale = 'just';

// Canvas
const canvas = document.getElementById('vis');
const ctx = canvas.getContext('2d');
let W, H;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();

// Scale definitions — ratio arrays (multiply root by these)
const SCALES = {
  pythagorean: {
    ratios: [1, 9/8, 81/64, 4/3, 3/2, 27/16, 243/128, 2],
    name: 'Pythagorean',
    labels: ['1', '9/8', '81/64', '4/3', '3/2']
  },
  just: {
    ratios: [1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8, 2],
    name: 'Just intonation',
    labels: ['1', '9/8', '5/4', '4/3', '3/2']
  },
  equal: {
    ratios: [1, Math.pow(2,2/12), Math.pow(2,4/12), Math.pow(2,5/12),
             Math.pow(2,7/12), Math.pow(2,9/12), Math.pow(2,11/12), 2],
    name: 'Equal temperament',
    labels: null  // irrational — shown as decimals
  },
  pentatonic: {
    ratios: [1, 9/8, 5/4, 3/2, 5/3, 2],
    name: 'Pentatonic (just)',
    labels: ['1', '9/8', '5/4', '3/2', '5/3']
  },
  drone: {
    ratios: [1, 3/2, 2, 3, 4],
    name: 'Drone',
    labels: ['1', '3/2', '2', '3', '4']
  }
};

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ROOT_IDX = 2; // D

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(audioCtx.destination);
}

function makeVoice(freq, type = 'sine') {
  if (!audioCtx) return null;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  // Slight detuning for shimmer
  const detune = (Math.random() - 0.5) * 4;
  osc.frequency.value = freq;
  osc.detune.value = detune;
  osc.type = type;

  filter.type = 'lowpass';
  filter.frequency.value = freq * (3 + Math.random() * 4);
  filter.Q.value = 0.8;

  gain.gain.value = 0;

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  osc.start();

  // Slow LFO for tremolo
  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.frequency.value = 0.05 + Math.random() * 0.15;
  lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  lfo.start();

  // Fade in
  const now = audioCtx.currentTime;
  const fadeIn = 2 + Math.random() * 3;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.08 + Math.random() * 0.06, now + fadeIn);

  return { osc, gain, lfo, filter, freq, age: 0, targetGain: 0.08 + Math.random() * 0.06 };
}

function killVoice(voice) {
  if (!voice || !audioCtx) return;
  const now = audioCtx.currentTime;
  const fadeOut = 3 + Math.random() * 3;
  voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
  voice.gain.gain.linearRampToValueAtTime(0, now + fadeOut);
  setTimeout(() => {
    try { voice.osc.stop(); voice.lfo.stop(); } catch(e) {}
  }, (fadeOut + 1) * 1000);
}

function getScaleFreqs(root, octave = 1) {
  const scale = SCALES[currentScale];
  const freqs = [];
  scale.ratios.forEach((r, i) => {
    freqs.push(root * r * octave);
    if (octave === 1 && i === 0) freqs.push(root * r * 0.5); // sub octave
  });
  return freqs;
}

function buildVoiceSet() {
  // Kill old voices
  voices.forEach(v => killVoice(v));
  voices = [];

  if (!audioCtx || !playing) return;

  const allFreqs = [
    ...getScaleFreqs(rootHz, 0.5),
    ...getScaleFreqs(rootHz, 1),
    ...getScaleFreqs(rootHz, 2),
  ];

  // Pick density voices
  const chosen = [];
  const pool = [...allFreqs];

  // Always include root and fifth
  chosen.push(rootHz * 0.5); // sub-bass root
  chosen.push(rootHz);
  // Find scale tone closest to a perfect fifth (ratio 1.5), not always index 4
  const fifthRatio = SCALES[currentScale].ratios.reduce((best, r) =>
    Math.abs(r - 1.5) < Math.abs(best - 1.5) ? r : best
  );
  chosen.push(rootHz * fifthRatio);

  // Add more based on density
  const extra = density - 2;
  for (let i = 0; i < extra && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const f = pool.splice(idx, 1)[0];
    if (!chosen.includes(f)) chosen.push(f);
  }

  chosen.forEach(f => {
    const type = Math.random() < 0.7 ? 'sine' : (Math.random() < 0.5 ? 'triangle' : 'sawtooth');
    const v = makeVoice(f, type);
    if (v) voices.push(v);
  });
  setTimeout(showPlayingNotes, 2500);
}

function togglePlay() {
  initAudio();

  if (!playing) {
    playing = true;
    audioCtx.resume();
    masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(
      parseFloat(document.getElementById('volCtrl').value) / 100 * 0.8,
      audioCtx.currentTime + 2
    );
    buildVoiceSet();
    document.getElementById('playBtn').textContent = '⏸';
    document.getElementById('titleOverlay').style.opacity = '0';
    setTimeout(() => document.getElementById('titleOverlay').style.display = 'none', 3000);
    scheduleEvolution();
  } else {
    playing = false;
    clearTimeout(evolutionTimeout);
    // Kill voices before clearing the array so references stay valid during killVoice
    const toKill = [...voices];
    voices = [];
    masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.5);
    setTimeout(() => toKill.forEach(v => killVoice(v)), 1600);
    document.getElementById('playBtn').textContent = '▶';
  }

  updateLabel();
}

let evolutionTimeout;
function scheduleEvolution() {
  if (!playing) return;
  const delay = 8000 + Math.random() * 20000;
  evolutionTimeout = setTimeout(() => {
    if (!playing) return;
    evolve();
    scheduleEvolution();
  }, delay);
}

function evolve() {
  // Drift root slightly
  if (driftAmount > 0.05) {
    const semitones = (Math.random() - 0.5) * driftAmount * 4;
    rootHz = rootHz * Math.pow(2, semitones / 12);
    rootHz = Math.max(100, Math.min(220, rootHz)); // keep in range
  }

  // Replace one voice
  if (voices.length > 0 && Math.random() < 0.6) {
    const idx = Math.floor(Math.random() * voices.length);
    killVoice(voices[idx]);

    const allFreqs = [
      ...getScaleFreqs(rootHz, 1),
      ...getScaleFreqs(rootHz, 2),
    ];
    const newFreq = allFreqs[Math.floor(Math.random() * allFreqs.length)];
    const newVoice = makeVoice(newFreq);
    if (newVoice) voices[idx] = newVoice;
  }

  updateLabel();
  setTimeout(showPlayingNotes, 1500);
}

function updateLabel() {
  const semis = Math.round(12 * Math.log2(rootHz / 130.81)); // relative to C3
  const noteIdx = ((semis % 12) + 12) % 12;
  document.getElementById('rootNote').textContent = NOTE_NAMES[noteIdx];
  document.getElementById('scaleLabel').textContent = SCALES[currentScale].name;
}

function setVolume(v) {
  if (!audioCtx || !masterGain) return;
  masterGain.gain.setTargetAtTime(
    parseFloat(v) / 100 * (playing ? 0.8 : 0),
    audioCtx.currentTime, 0.1
  );
}

let _voiceRebuildTimer;
function debouncedRebuild() {
  clearTimeout(_voiceRebuildTimer);
  _voiceRebuildTimer = setTimeout(() => { if (playing) buildVoiceSet(); }, 400);
}

function setDensity(v) {
  density = parseInt(v);
  debouncedRebuild();
}

function setDrift(v) { driftAmount = v / 100; }

function setScale(v) {
  currentScale = v;
  debouncedRebuild();
  updateLabel();
}

// ——————————————————————
// Visualizer
// ——————————————————————

let particles = [];

function initParticles() {
  particles = [];
  const count = 80;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: 1 + Math.random() * 2.5,
      alpha: 0.1 + Math.random() * 0.4,
      freq: 200 + Math.random() * 600,
      phase: Math.random() * Math.PI * 2
    });
  }
}

initParticles();
window.addEventListener('resize', initParticles);

let analyser, freqData;

function setupAnalyser() {
  if (!audioCtx || analyser) return;
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;
  freqData = new Uint8Array(analyser.frequencyBinCount);
  masterGain.connect(analyser);
}

function getEnergy() {
  if (!analyser || !playing) return 0;
  analyser.getByteFrequencyData(freqData);
  let sum = 0;
  for (let i = 0; i < 60; i++) sum += freqData[i];
  return sum / (60 * 255);
}

function drawVis() {
  frame++;
  const energy = getEnergy();

  // Background — slow fade
  ctx.fillStyle = `rgba(10, 10, 15, ${playing ? 0.04 : 0.1})`;
  ctx.fillRect(0, 0, W, H);

  if (!playing) {
    // Idle: gentle drift
    ctx.fillStyle = 'rgba(10, 10, 15, 0.02)';
    ctx.fillRect(0, 0, W, H);

    particles.forEach(p => {
      p.x += p.vx * 0.3;
      p.y += p.vy * 0.3;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      const pulse = Math.sin(frame * 0.005 + p.phase) * 0.5 + 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(100, 90, 180, ${p.alpha * pulse * 0.3})`;
      ctx.fill();
    });
    animFrame = requestAnimationFrame(drawVis);
    return;
  }

  // ——— Playing visualization ———

  // Central glow — responds to energy
  const cx = W / 2, cy = H / 2;
  const glowR = 150 + energy * 300;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
  glow.addColorStop(0, `rgba(80, 60, 160, ${0.04 + energy * 0.08})`);
  glow.addColorStop(0.5, `rgba(60, 40, 120, ${0.02 + energy * 0.04})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Draw harmonic rings — one per voice
  voices.forEach((v, i) => {
    if (!v) return;
    const freq = v.freq;
    const ratio = freq / rootHz;
    const hue = (ratio * 60 + 200) % 360;

    // Ring radius based on harmonic position
    const baseR = 40 + (Math.log2(ratio + 0.1) + 2) * 60;
    const pulse = Math.sin(frame * 0.02 * (ratio * 0.5 + 0.5) + i) * 0.5 + 0.5;
    const r = baseR + pulse * (20 + energy * 60);

    const alpha = 0.06 + energy * 0.12 + pulse * 0.04;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `hsla(${hue}, 60%, 70%, ${alpha})`;
    ctx.lineWidth = 1 + energy * 2;
    ctx.stroke();

    // Dots on ring
    const dotCount = Math.round(ratio * 3 + 2);
    for (let d = 0; d < dotCount; d++) {
      const angle = (d / dotCount) * Math.PI * 2 + frame * 0.001 * ratio;
      const dx = cx + Math.cos(angle) * r;
      const dy = cy + Math.sin(angle) * r;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue}, 70%, 80%, ${alpha * 2})`;
      ctx.fill();
    }
  });

  // Interference patterns between first two voices
  if (voices.length >= 2 && voices[0] && voices[1]) {
    const r1 = voices[0].freq / rootHz;
    const r2 = voices[1].freq / rootHz;
    const beatFreq = Math.abs(r1 - r2);
    const beatPhase = (frame * 0.016 * beatFreq) % (Math.PI * 2);

    for (let angle = 0; angle < Math.PI * 2; angle += 0.08) {
      const dist = 100 + Math.sin(beatPhase + angle * 3) * 40;
      const x = cx + Math.cos(angle) * dist;
      const y = cy + Math.sin(angle) * dist;
      ctx.beginPath();
      ctx.arc(x, y, 1, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(160, 140, 220, ${0.03 + energy * 0.06})`;
      ctx.fill();
    }
  }

  // Particles — drift and glow to energy
  particles.forEach(p => {
    // Attract toward center slightly when playing
    const dx = cx - p.x, dy = cy - p.y;
    const dist = Math.sqrt(dx*dx + dy*dy);
    p.vx += dx / dist * energy * 0.02;
    p.vy += dy / dist * energy * 0.02;

    // Dampen
    p.vx *= 0.998;
    p.vy *= 0.998;

    p.x += p.vx;
    p.y += p.vy;

    if (p.x < 0) p.x = W;
    if (p.x > W) p.x = 0;
    if (p.y < 0) p.y = H;
    if (p.y > H) p.y = 0;

    const pulse = Math.sin(frame * 0.01 + p.phase) * 0.5 + 0.5;
    const alpha = p.alpha * (0.3 + energy * 0.7) * pulse;
    const hue = 220 + pulse * 60;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1 + energy * 2), 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${hue}, 60%, 75%, ${alpha})`;
    ctx.fill();
  });

  // Frequency lines — faint radial spokes for each harmonic
  const scale = SCALES[currentScale];
  scale.ratios.forEach((ratio, i) => {
    const hue = (ratio * 60 + 200) % 360;
    const angle = (i / scale.ratios.length) * Math.PI * 2;
    const len = 60 + energy * 120;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len);
    ctx.strokeStyle = `hsla(${hue}, 50%, 60%, ${0.03 + energy * 0.06})`;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  });

  animFrame = requestAnimationFrame(drawVis);
}

// Convert a frequency to its note name + octave
function noteName(freq) {
  const m = Math.round(12 * Math.log2(freq / 440)) + 69;
  const idx = ((m % 12) + 12) % 12;
  const oct = Math.floor(m / 12) - 1;
  return NOTE_NAMES[idx] + oct;
}

// Show the actual pitches currently sounding
function showPlayingNotes() {
  if (!playing || voices.length === 0) return;
  const freqs = [...new Set(voices.map(v => v.freq))].sort((a, b) => a - b);
  const noteStr = freqs.map(f => noteName(f)).join(' · ');
  const el = document.getElementById('noteLabel');
  el.style.opacity = '1';
  el.innerHTML = noteStr +
    `<br><span style="font-size:10px;font-family:-apple-system,sans-serif;` +
    `color:rgba(100,88,180,0.5);letter-spacing:0.08em;text-transform:uppercase">sounding</span>`;
  setTimeout(() => { el.style.opacity = '0'; }, 7000);
}

// Note label — occasionally show what's sounding
let lastNoteShow = 0;
function maybeShowNote() {
  if (!playing) return;
  if (Date.now() - lastNoteShow < 12000) return;
  lastNoteShow = Date.now();

  const scale = SCALES[currentScale];
  const semis = Math.round(12 * Math.log2(rootHz / 130.81));
  const noteIdx = ((semis % 12) + 12) % 12;
  const root = NOTE_NAMES[noteIdx];

  const ratioText = scale.labels
    ? scale.labels.join('  ')
    : scale.ratios.slice(0, 5).map(r => r.toFixed(3)).join('  ');

  const el = document.getElementById('noteLabel');
  el.style.opacity = '1';
  el.innerHTML = `${root} · ${scale.name}<br><span style="font-size:11px;font-family:monospace;color:rgba(112,96,208,0.5)">${ratioText}</span>`;
  setTimeout(() => { el.style.opacity = '0'; }, 5000);
}

setInterval(maybeShowNote, 12000);

canvas.addEventListener('click', e => {
  if (!playing) return;
  // map y to chromatic root: top = higher, bottom = lower (C3 = 130.81 Hz baseline)
  const y01 = e.clientY / H;
  const targetHz = 110 * Math.pow(2, (1 - y01) * 1.5); // 110–220 Hz range
  const semis = Math.round(12 * Math.log2(targetHz / 110));
  rootHz = 110 * Math.pow(2, semis / 12);
  rootHz = Math.max(100, Math.min(220, rootHz));
  buildVoiceSet();
  updateLabel();
  showPlayingNotes();
});

drawVis();

// Setup analyser on first interaction
document.addEventListener('click', () => {
  if (audioCtx) setupAnalyser();
}, { once: false });

updateLabel();