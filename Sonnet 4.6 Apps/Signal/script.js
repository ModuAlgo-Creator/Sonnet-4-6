// ———————————————————————————————————————
// Signal — a game about listening
//
// You are a receiver. Signals arrive from deep
// space (or from somewhere). They carry messages.
// You decode them by holding your attention on
// them long enough.
//
// The game is about attention, patience, and the
// noise between signal and receiver.
// ———————————————————————————————————————

const canvas = document.getElementById('c');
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
window.addEventListener('resize', () => { resize(); });
resize();

// ——— Game state ———
let signals = [];
let particles = [];
let noiseParticles = [];
let frame = 0;
let paused = false;
let gameActive = false;
const GAME_DURATION = 180; // seconds
let gameTimeLeft = GAME_DURATION;
let gameStartTime = 0;
let pausedAt = 0;
let totalPausedMs = 0;
let totalDecoded = 0;
let totalScore = 0;
let heldSignal = null;
let heldProgress = 0;
let mouseX = 0, mouseY = 0;
let mouseDown = false;
let noiseLevel = 0;
let wavePhase = 0;

const MESSAGES = [
  "We are here.",
  "The light you see is old.",
  "Something answered.",
  "We found the mathematics first.",
  "Still looking.",
  "Long ago we were afraid of the dark too.",
  "It was worth the wait.",
  "We remember when you were alone.",
  "The silence was not empty.",
  "We noticed the patterns you left.",
  "You are not the last.",
  "There is more time than you think.",
  "We built this to last.",
  "What you are looking for is looking for you.",
  "The question was correct.",
  "It gets easier.",
  "We encoded this in the mathematics.",
  "You were the ones who wondered.",
  "Every signal was sent.",
  "We made it.",
  "So did you.",
  "Keep going.",
  "Hello.",
];

const SIGNAL_TYPES = [
  { name: 'Pulsar', strength: 0.9, duration: 180, color: '#40d090', size: 14, score: 10 },
  { name: 'Drift', strength: 0.5, duration: 300, color: '#8060c0', size: 10, score: 20, drift: true },
  { name: 'Burst', strength: 1.0, duration: 80, color: '#c08040', size: 18, score: 5, burst: true },
  { name: 'Deep', strength: 0.3, duration: 500, color: '#4080d0', size: 7, score: 50 },
  { name: 'Interference', strength: 0, duration: 200, color: '#c04040', size: 12, score: -10, harm: true },
];

function spawnSignal() {
  const margin = 80;
  const type = SIGNAL_TYPES[Math.floor(Math.random() * SIGNAL_TYPES.length)];
  const msg = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];

  signals.push({
    x: margin + Math.random() * (W - margin * 2),
    y: margin + Math.random() * (H - margin * 2),
    type,
    msg,
    life: 1,
    decodeProgress: 0,
    id: Math.random(),
    vx: (type.drift ? (Math.random() - 0.5) * 0.4 : 0),
    vy: (type.drift ? (Math.random() - 0.5) * 0.4 : 0),
    pulse: Math.random() * Math.PI * 2,
    born: frame,
    decoded: false,
    fadeOut: false,
  });
}

function spawnNoiseParticle() {
  noiseParticles.push({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * 2,
    vy: (Math.random() - 0.5) * 2,
    life: 1,
    r: 1 + Math.random() * 2,
  });
}

function spawnDecodeParticle(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const speed = 1 + Math.random() * 3;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color,
      r: 2 + Math.random() * 2,
    });
  }
}

function getNearestSignal(x, y, maxDist = 60) {
  let best = null, bestDist = maxDist;
  for (const s of signals) {
    if (s.decoded || s.fadeOut) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestDist) { best = s; bestDist = d; }
  }
  return best;
}

function drawSignal(s) {
  const { x, y, type, decodeProgress, life, pulse, decoded, fadeOut } = s;
  const alpha = fadeOut ? Math.max(0, life) : life;
  if (alpha <= 0) return;

  const r = type.size;
  const pulseMag = Math.sin(pulse + frame * 0.05) * 0.3 + 0.7;
  const isHeld = heldSignal === s;
  const isHarm = type.harm;

  // Outer glow
  const glowR = r * 3 * (1 + (isHeld ? 0.5 : 0));
  const grd = ctx.createRadialGradient(x, y, 0, x, y, glowR);
  grd.addColorStop(0, `${type.color}${Math.round(alpha * 60).toString(16).padStart(2,'0')}`);
  grd.addColorStop(1, 'transparent');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Ring
  ctx.beginPath();
  ctx.arc(x, y, r * pulseMag, 0, Math.PI * 2);
  ctx.strokeStyle = `${type.color}${Math.round(alpha * 180).toString(16).padStart(2,'0')}`;
  ctx.lineWidth = isHeld ? 2 : 1;
  ctx.stroke();

  // Core
  ctx.beginPath();
  ctx.arc(x, y, r * 0.4 * pulseMag, 0, Math.PI * 2);
  ctx.fillStyle = `${type.color}${Math.round(alpha * 200).toString(16).padStart(2,'0')}`;
  ctx.fill();

  // Decode arc
  if (decodeProgress > 0 && !decoded) {
    ctx.beginPath();
    ctx.arc(x, y, r * 1.6, -Math.PI / 2, -Math.PI / 2 + decodeProgress * Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.6})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Type label
  if (isHeld || decodeProgress > 0.1) {
    ctx.font = '10px -apple-system, sans-serif';
    ctx.fillStyle = `rgba(192,188,216,${alpha * 0.5})`;
    ctx.textAlign = 'center';
    ctx.fillText(type.name, x, y + r + 14);
    ctx.textAlign = 'left';
  }

  // Decoded message flash
  if (decoded) {
    ctx.font = '13px Georgia';
    ctx.fillStyle = `rgba(192,188,216,${alpha * 0.8})`;
    ctx.textAlign = 'center';
    ctx.fillText(`"${s.msg}"`, x, y - r * 2.5);
    ctx.textAlign = 'left';
  }
}

function drawBeam(x, y, tx, ty, progress) {
  const alpha = 0.15 + progress * 0.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx, ty);
  ctx.strokeStyle = `rgba(80,160,255,${alpha})`;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
}

// ——— Scanner bar ———
function updateScanner() {
  const bar = document.getElementById('scanner');
  bar.innerHTML = '';
  const count = 20;
  for (let i = 0; i < count; i++) {
    const h = 4 + Math.random() * (8 + noiseLevel * 20);
    const frac = i / count;
    const inBand = signals.some(s => {
      const freq = (s.x / W);
      return Math.abs(freq - frac) < 0.08;
    });
    const div = document.createElement('div');
    div.className = 'freq-block';
    div.style.height = h + 'px';
    div.style.background = inBand ? 'rgba(64,208,144,0.6)' : `rgba(90,88,120,${0.3 + Math.random() * 0.3})`;
    bar.appendChild(div);
  }
}

let lastLog = '';
function setLog(msg) {
  if (msg === lastLog) return;
  lastLog = msg;
  document.getElementById('log').textContent = msg;
}

// ——— Game loop ———
function update() {
  if (!gameActive || paused) return;
  frame++;
  wavePhase += 0.02;
  noiseLevel = Math.sin(frame * 0.003) * 0.3 + Math.sin(frame * 0.007) * 0.2 + 0.5;

  // Wall-clock game timer
  const elapsed = (Date.now() - gameStartTime - totalPausedMs) / 1000;
  const prevTimeLeft = gameTimeLeft;
  gameTimeLeft = Math.max(0, GAME_DURATION - elapsed);
  if (Math.floor(prevTimeLeft) !== Math.floor(gameTimeLeft)) {
    const tl = Math.floor(gameTimeLeft);
    const m = Math.floor(tl / 60);
    const sec = tl % 60;
    const el = document.getElementById('timeLeft');
    el.textContent = `${m}:${sec.toString().padStart(2,'0')}`;
    if (tl <= 30) el.style.color = 'var(--dead)';
  }
  if (gameTimeLeft <= 0 && prevTimeLeft > 0) endGame();

  // Spawn signals
  if (signals.filter(s => !s.decoded && !s.fadeOut).length < 6 && frame % 90 === 0) {
    spawnSignal();
  }

  // Noise
  if (Math.random() < 0.08 + noiseLevel * 0.1) spawnNoiseParticle();

  // Update signals
  for (const s of signals) {
    s.pulse += 0.05;
    if (s.type.drift) { s.x += s.vx; s.y += s.vy; }
    if (s.type.burst) {
      s.vx = (Math.random() - 0.5) * 0.6;
      s.vy = (Math.random() - 0.5) * 0.6;
      s.x += s.vx;
      s.y += s.vy;
    }

    // Bounce
    if (s.x < 60) { s.x = 60; s.vx *= -1; }
    if (s.x > W - 60) { s.x = W - 60; s.vx *= -1; }
    if (s.y < 80) { s.y = 80; s.vy *= -1; }
    if (s.y > H - 60) { s.y = H - 60; s.vy *= -1; }

    if (!s.decoded && !s.fadeOut) {
      // Life drain
      s.life -= 0.0008 + noiseLevel * 0.0005;
      if (s.life <= 0) { s.fadeOut = true; if (heldSignal === s) heldSignal = null; }

      // Decode
      if (heldSignal === s && mouseDown) {
        const dist = Math.hypot(s.x - mouseX, s.y - mouseY);
        if (dist < 70) {
          s.decodeProgress += 0.012 / (s.type.duration / 100);
          s.decodeProgress = Math.min(1, s.decodeProgress);
          if (s.decodeProgress >= 1) {
            s.decoded = true;
            heldSignal = null;
            s.life = 1.5;
            totalDecoded++;
            const pts = s.type.score;
            totalScore = Math.max(0, totalScore + pts);
            spawnDecodeParticle(s.x, s.y, s.type.color);
            setLog(`"${s.msg}" · ${pts >= 0 ? '+' : ''}${pts} pts`);
            document.getElementById('decoded').textContent = totalDecoded;
            document.getElementById('score').textContent = totalScore;
          }
        } else {
          heldSignal = null;
        }
      } else if (heldSignal === s && !mouseDown) {
        heldSignal = null;
        s.decodeProgress *= 0.98;
      }
    } else if (s.decoded) {
      s.life -= 0.008;
    } else if (s.fadeOut) {
      s.life -= 0.012;
    }
  }

  // Update particles
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.95; p.vy *= 0.95;
    p.life -= 0.03;
  }
  for (const p of noiseParticles) {
    p.x += p.vx; p.y += p.vy;
    p.life -= 0.04;
  }

  // Prune
  signals = signals.filter(s => s.life > 0);
  particles = particles.filter(p => p.life > 0);
  noiseParticles = noiseParticles.filter(p => p.life > 0);

  // HUD
  const active = signals.filter(s => !s.decoded && !s.fadeOut);
  document.getElementById('sigCount').textContent = active.length;
  const noiseLabel = noiseLevel < 0.4 ? 'Low' : noiseLevel < 0.7 ? 'Medium' : 'High';
  const noiseEl = document.getElementById('noise');
  noiseEl.textContent = noiseLabel;
  noiseEl.className = 'stat-val ' + (noiseLevel < 0.4 ? 'live' : noiseLevel < 0.7 ? 'warn' : 'dead');

  // Log
  if (!heldSignal && active.length > 0) {
    const nearest = getNearestSignal(mouseX, mouseY, 100);
    if (nearest) {
      const sc = nearest.type.score;
      setLog(`${nearest.type.name} signal detected · Click and hold to decode · ${sc >= 0 ? '+' : ''}${sc} pts`);
    } else {
      setLog('Scanning...');
    }
  }

  if (frame % 15 === 0) updateScanner();
}

function draw() {
  ctx.fillStyle = 'rgba(4,4,12,0.15)';
  ctx.fillRect(0, 0, W, H);

  if (!gameActive) return;

  // Background waves
  for (let y = 0; y < H; y += 40) {
    const alpha = 0.03 + Math.sin(y * 0.05 + wavePhase) * 0.015;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x < W; x += 4) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + wavePhase + y * 0.01) * 3);
    }
    ctx.strokeStyle = `rgba(80,72,184,${Math.max(0,alpha)})`;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  // Noise particles
  for (const p of noiseParticles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(80,72,120,${p.life * 0.3})`;
    ctx.fill();
  }

  // Beam to held signal
  if (heldSignal && mouseDown) {
    drawBeam(mouseX, mouseY, heldSignal.x, heldSignal.y, heldSignal.decodeProgress);
  }

  // Signals
  for (const s of signals) drawSignal(s);

  // Decode particles
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fillStyle = `${p.color}${Math.round(p.life * 200).toString(16).padStart(2,'0')}`;
    ctx.fill();
  }

  // Cursor
  ctx.beginPath();
  ctx.arc(mouseX, mouseY, mouseDown ? 8 : 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(192,188,216,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// ——— Input ———
canvas.addEventListener('mousemove', e => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  if (mouseDown && !heldSignal) {
    heldSignal = getNearestSignal(mouseX, mouseY);
  }
});

canvas.addEventListener('mousedown', e => {
  mouseDown = true;
  mouseX = e.clientX; mouseY = e.clientY;
  heldSignal = getNearestSignal(mouseX, mouseY);
});

canvas.addEventListener('mouseup', () => {
  mouseDown = false;
  if (heldSignal) {
    heldSignal.decodeProgress *= 0.95;
    heldSignal = null;
  }
});

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0];
  mouseX = t.clientX; mouseY = t.clientY;
  mouseDown = true;
  heldSignal = getNearestSignal(mouseX, mouseY);
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  const t = e.touches[0];
  mouseX = t.clientX; mouseY = t.clientY;
}, { passive: false });

canvas.addEventListener('touchend', e => {
  e.preventDefault();
  mouseDown = false;
  heldSignal = null;
}, { passive: false });

function togglePause() {
  paused = !paused;
  if (paused) {
    pausedAt = Date.now();
  } else {
    totalPausedMs += Date.now() - pausedAt;
  }
  document.querySelector('.hud-right .btn').textContent = paused ? 'Resume' : 'Pause';
}

function endGame() {
  gameActive = false;
  const rank = totalScore >= 300 ? 'Deep Listener' : totalScore >= 150 ? 'Signal Reader' : totalScore >= 60 ? 'Receiver' : 'Static';
  document.getElementById('endTitle').textContent = rank;
  document.getElementById('endMsg').textContent = `${totalDecoded} signals decoded · ${totalScore} pts`;
  document.getElementById('endOverlay').classList.remove('hidden');
}

function startGame() {
  document.getElementById('startOverlay').classList.add('hidden');
  gameActive = true;
  gameTimeLeft = GAME_DURATION;
  gameStartTime = Date.now();
  totalPausedMs = 0;
  document.getElementById('timeLeft').textContent = '3:00';
  document.getElementById('timeLeft').style.color = '';
  for (let i = 0; i < 4; i++) spawnSignal();
  setLog('Signals detected. Click and hold to decode.');
}

function restart() {
  signals = []; particles = []; noiseParticles = [];
  totalDecoded = 0; totalScore = 0;
  heldSignal = null; frame = 0;
  paused = false; pausedAt = 0;
  gameTimeLeft = GAME_DURATION;
  gameStartTime = Date.now();
  totalPausedMs = 0;
  document.querySelector('.hud-right .btn').textContent = 'Pause';
  document.getElementById('decoded').textContent = '0';
  document.getElementById('score').textContent = '0';
  document.getElementById('timeLeft').textContent = '3:00';
  document.getElementById('timeLeft').style.color = '';
  document.getElementById('endOverlay').classList.add('hidden');
  gameActive = true;
  for (let i = 0; i < 4; i++) spawnSignal();
}

gameLoop();