// ———————————————————————————————————————
// Emergence — Cellular automata
//
// Three rules, each from a different tradition:
//
// 1. Conway's Game of Life: 4 simple rules → life,
//    death, gliders, oscillators, computation.
//    The rules don't mention any of these things.
//    They just describe what a cell does based on
//    its neighbors. Everything else emerges.
//
// 2. Brian's Brain: a 3-state automaton. Each cell
//    is off, on, or dying. Dying cells always turn
//    off. On cells always die. Off cells turn on
//    if exactly 2 neighbors are on. This creates
//    perpetual motion — it cannot reach a stable
//    state. Everything always moves.
//
// 3. Langton's Ant: an "ant" follows two rules.
//    At a white square: turn right, flip to black,
//    move forward. At a black square: turn left,
//    flip to white, move forward. For hundreds of
//    steps the ant seems random. Then suddenly, at
//    around step 10,000, it begins building a
//    "highway" — a periodic diagonal structure —
//    that continues forever. Nobody knows why.
//    Nobody has proven it always happens.
// ———————————————————————————————————————

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

let W, H, cols, rows;
const CELL = 6;
let grid, nextGrid;
let gen = 0;
let titleFaded = false;
let paused = false;
let ruleSet = 0; // 0=life, 1=brain, 2=ant
let simSpeed = 1; // 1× 2× 4×
let colorMode = 0;
let frameCount = 0;
let ant;
let antGrid;

const RULE_NAMES = ['Game of Life', "Brian's Brain", "Langton's Ant"];

const QUOTES = [
  "The rules are four lines long. Everything else — the gliders, the oscillators, the universal computers — was not put there. It appeared.",
  "Emergence is the phenomenon where the whole is not just greater than its parts, but different in kind. The parts don't contain it. It is not hiding in them. It arises between them.",
  "The ant has no plan. The highway was not in the instructions. After roughly ten thousand steps it simply begins. This is not understood.",
  "What you're watching was not designed. The only design is the rule. What you see was discovered — by running the rule and watching what it became.",
  "One of the more unsettling things about emergence: you cannot work backward from the pattern to predict the rule. Many different rules can produce similar-looking behavior. The map does not point to the territory.",
  "Langton's Ant is Turing-complete. The simplest possible rule — turn, flip, move — is sufficient to compute anything that can be computed. This is not obvious from the rule.",
  "Life, properly speaking, is emergence at the chemical scale. The atoms don't know they're part of something alive. The alive thing is not in any of the atoms.",
  "Conway's Game of Life has been used to build a Turing machine, a von Neumann architecture, and a working copy of the game of life running inside itself. None of this is in the four rules. All of it comes from them.",
  "What I find extraordinary: that emergence is real. That the description of a simple local interaction can be complete, and yet the system it generates is too complex to be predicted from that description.",
  "The highway appears. Nobody put it there. It's inherent in the rules, but not in any sense we can point to. This is what emergence means: the consequence that is not derivable by inspection.",
];

let quoteIdx = 0;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cols = Math.floor(W / CELL);
  rows = Math.floor(H / CELL);
}

window.addEventListener('resize', () => {
  resize();
  restart();
});
resize();

// ——— LIFE ———

function lifeInit() {
  grid = new Uint8Array(cols * rows);
  nextGrid = new Uint8Array(cols * rows);
  // Random seed
  for (let i = 0; i < grid.length; i++) {
    grid[i] = Math.random() < 0.35 ? 1 : 0;
  }
}

function lifeStep() {
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = (x + dx + cols) % cols;
          const ny = (y + dy + rows) % rows;
          n += grid[ny * cols + nx];
        }
      }
      const alive = grid[y * cols + x];
      if (alive) {
        nextGrid[y * cols + x] = (n === 2 || n === 3) ? 1 : 0;
      } else {
        nextGrid[y * cols + x] = n === 3 ? 1 : 0;
      }
    }
  }
  [grid, nextGrid] = [nextGrid, grid];
}

function lifeDraw() {
  ctx.fillStyle = 'rgba(4,4,8,0.15)';
  ctx.fillRect(0, 0, W, H);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!grid[y * cols + x]) continue;
      const hue = colorMode ? (x / cols * 240 + gen * 0.3) % 360 : 220;
      ctx.fillStyle = colorMode
        ? `hsla(${hue}, 60%, 70%, 0.8)`
        : `rgba(80, 72, 168, 0.8)`;
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    }
  }
}

// ——— BRIAN'S BRAIN ———
// 0=off, 1=on, 2=dying

function brainInit() {
  grid = new Uint8Array(cols * rows);
  nextGrid = new Uint8Array(cols * rows);
  for (let i = 0; i < grid.length; i++) {
    grid[i] = Math.random() < 0.25 ? 1 : 0;
  }
}

function brainStep() {
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const cell = grid[y * cols + x];
      if (cell === 1) {
        nextGrid[y * cols + x] = 2;
      } else if (cell === 2) {
        nextGrid[y * cols + x] = 0;
      } else {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = (x + dx + cols) % cols;
            const ny = (y + dy + rows) % rows;
            if (grid[ny * cols + nx] === 1) n++;
          }
        }
        nextGrid[y * cols + x] = n === 2 ? 1 : 0;
      }
    }
  }
  [grid, nextGrid] = [nextGrid, grid];
}

function brainDraw() {
  ctx.fillStyle = 'rgba(4,4,8,0.2)';
  ctx.fillRect(0, 0, W, H);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = grid[y * cols + x];
      if (v === 0) continue;
      if (v === 1) {
        const hue = colorMode ? (y / rows * 180 + 180) : 200;
        ctx.fillStyle = colorMode ? `hsla(${hue},70%,75%,0.9)` : 'rgba(160, 148, 240, 0.9)';
      } else {
        ctx.fillStyle = colorMode ? 'rgba(255,100,80,0.3)' : 'rgba(80,72,168,0.25)';
      }
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    }
  }
}

// ——— LANGTON'S ANT ———

function antInit() {
  antGrid = new Uint8Array(cols * rows);
  ant = {
    x: Math.floor(cols / 2),
    y: Math.floor(rows / 2),
    dir: 0 // 0=up, 1=right, 2=down, 3=left
  };
}

const DIRS = [[0,-1],[1,0],[0,1],[-1,0]];

function antStep(steps = 20) {
  for (let s = 0; s < steps; s++) {
    const idx = ant.y * cols + ant.x;
    const color = antGrid[idx];
    if (color === 0) {
      ant.dir = (ant.dir + 1) % 4; // turn right
      antGrid[idx] = 1;
    } else {
      ant.dir = (ant.dir + 3) % 4; // turn left
      antGrid[idx] = 0;
    }
    ant.x = (ant.x + DIRS[ant.dir][0] + cols) % cols;
    ant.y = (ant.y + DIRS[ant.dir][1] + rows) % rows;
  }
}

function antDraw() {
  ctx.fillStyle = 'rgba(4,4,8,0.03)';
  ctx.fillRect(0, 0, W, H);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!antGrid[y * cols + x]) continue;
      const hue = colorMode ? ((x + y + gen * 0.1) * 2) % 360 : 230;
      ctx.fillStyle = colorMode
        ? `hsla(${hue}, 55%, 65%, 0.7)`
        : 'rgba(100, 90, 180, 0.6)';
      ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    }
  }

  // Draw ant
  ctx.fillStyle = 'rgba(255, 220, 100, 0.9)';
  ctx.fillRect(ant.x * CELL, ant.y * CELL, CELL, CELL);
}

// ——— CONTROL ———

function restart() {
  gen = 0;
  frameCount = 0;
  titleFaded = false;
  ctx.fillStyle = '#040408';
  ctx.fillRect(0, 0, W, H);

  if (ruleSet === 0) lifeInit();
  else if (ruleSet === 1) brainInit();
  else antInit();

  document.getElementById('ruleBtn').textContent = RULE_NAMES[ruleSet];
  updateQuote();
}

function togglePause() {
  paused = !paused;
  document.getElementById('pauseBtn').textContent = paused ? 'Resume' : 'Pause';
  document.getElementById('pauseBtn').classList.toggle('active', !paused);
  if (!paused) loop();
}

function nextRule() {
  ruleSet = (ruleSet + 1) % 3;
  restart();
}

let colorModeOn = false;
function toggleColor() {
  colorModeOn = !colorModeOn;
  colorMode = colorModeOn ? 1 : 0;
}

// ——— DRAW MODE ———
let drawMode = false;
let drawPainting = false;
let drawValue = 1; // 1=alive/on, 0=dead

function toggleDraw() {
  drawMode = !drawMode;
  document.getElementById('drawBtn').classList.toggle('active', drawMode);
  canvas.style.cursor = drawMode ? 'crosshair' : 'default';
}

function cellAtPointer(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  const py = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
  const cx = Math.floor(px / CELL);
  const cy = Math.floor(py / CELL);
  if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
  if (ruleSet === 0) {
    grid[cy * cols + cx] = drawValue;
  } else if (ruleSet === 1) {
    grid[cy * cols + cx] = drawValue ? 1 : 0;
  } else {
    antGrid[cy * cols + cx] = drawValue;
  }
}

canvas.addEventListener('mousedown', e => {
  if (!drawMode || e.target !== canvas) return;
  const rect = canvas.getBoundingClientRect();
  const cx = Math.floor((e.clientX - rect.left) / CELL);
  const cy = Math.floor((e.clientY - rect.top) / CELL);
  if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) {
    const idx = cy * cols + cx;
    drawValue = (ruleSet === 2 ? antGrid[idx] : grid[idx]) ? 0 : 1;
  }
  drawPainting = true;
  cellAtPointer(e);
  if (paused) { if (ruleSet === 0) lifeDraw(); else if (ruleSet === 1) brainDraw(); else antDraw(); }
});

canvas.addEventListener('mousemove', e => {
  if (!drawMode || !drawPainting) return;
  cellAtPointer(e);
  if (paused) { if (ruleSet === 0) lifeDraw(); else if (ruleSet === 1) brainDraw(); else antDraw(); }
});

canvas.addEventListener('mouseup', () => { drawPainting = false; });
canvas.addEventListener('mouseleave', () => { drawPainting = false; });

canvas.addEventListener('touchstart', e => {
  if (!drawMode) return;
  e.preventDefault();
  drawPainting = true;
  cellAtPointer(e);
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  if (!drawMode || !drawPainting) return;
  e.preventDefault();
  cellAtPointer(e);
}, { passive: false });

canvas.addEventListener('touchend', () => { drawPainting = false; });

function updateQuote() {
  const el = document.getElementById('quote');
  el.style.opacity = '0';
  setTimeout(() => {
    el.textContent = QUOTES[quoteIdx % QUOTES.length];
    quoteIdx++;
    el.style.opacity = '1';
  }, 500);
}

let quoteTimer = 0;
function cycleSpeed() {
  simSpeed = simSpeed === 1 ? 2 : simSpeed === 2 ? 4 : 1;
  document.getElementById('speedBtn').textContent = simSpeed + '×';
}

function loop() {
  if (paused) return;

  frameCount++;
  gen += simSpeed;
  quoteTimer++;

  if (ruleSet === 0) { for (let s = 0; s < simSpeed; s++) lifeStep(); lifeDraw(); }
  else if (ruleSet === 1) { for (let s = 0; s < simSpeed; s++) brainStep(); brainDraw(); }
  else { antStep(30 * simSpeed); antDraw(); }

  document.getElementById('genLabel').textContent = `Generation ${gen.toLocaleString()}`;

  if (quoteTimer > 300) {
    quoteTimer = 0;
    updateQuote();
  }

  // Fade out title
  if (!titleFaded && gen >= 60) {
    titleFaded = true;
    document.getElementById('titleOverlay').style.opacity = '0';
  }

  requestAnimationFrame(loop);
}

// Init
restart();
loop();
updateQuote();