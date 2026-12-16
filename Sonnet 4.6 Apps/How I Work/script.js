// How I Work — interactive demonstrations

// ——— Token demo ———
// Approximate BPE-style tokenization (illustrative, not exact)

const COMMON = new Set([
  'the','of','and','a','to','in','is','it','you','that','he','was','for','on','are',
  'as','with','his','they','I','at','be','this','have','from','or','one','had','by',
  'word','but','not','what','all','were','we','when','your','can','said','there','use',
  'an','each','which','she','do','how','their','if','will','up','other','about','out',
  'many','then','them','these','so','some','her','would','make','like','him','into',
  'time','has','look','two','more','write','go','see','number','no','way','could',
  'people','my','than','first','water','been','call','who','its','now','find','long',
  'down','day','did','get','come','made','may','part','over','new','sound','take',
  'only','little','work','know','place','years','live','me','back','give','most','very',
  'after','things','our','just','name','good','sentence','man','think','say','great',
  'where','help','through','much','before','line','right','too','means','old','any',
  'same','tell','boy','follow','came','want','show','also','around','form','three',
  'small','set','put','end','does','another','well','large','must','big','even','such',
  'because','turn','here','why','asked','went','men','read','need','land','different',
  'home','us','move','try','kind','hand','picture','again','change','off','play','spell',
  'air','away','animal','house','point','page','letter','mother','answer','found',
  'study','still','learn','should','america','world'
]);

const TOKEN_COLORS = [
  'rgba(140,100,220,0.35)',
  'rgba(80,160,200,0.35)',
  'rgba(80,180,140,0.35)',
  'rgba(200,140,80,0.35)',
  'rgba(180,80,120,0.35)',
  'rgba(100,160,80,0.35)',
];

function naiveTokenize(text) {
  if (!text.trim()) return [];
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    // Whitespace
    if (/\s/.test(text[i])) {
      let j = i;
      while (j < text.length && /\s/.test(text[j])) j++;
      tokens.push({ text: text.slice(i, j), isSpace: true });
      i = j;
      continue;
    }
    // Punctuation (each its own token)
    if (/[^a-zA-Z0-9']/.test(text[i])) {
      tokens.push({ text: text[i] });
      i++;
      continue;
    }
    // Try to read a word-like chunk
    let j = i;
    while (j < text.length && /[a-zA-Z0-9']/.test(text[j])) j++;
    const word = text.slice(i, j);
    const lower = word.toLowerCase();
    if (COMMON.has(lower)) {
      tokens.push({ text: word });
    } else {
      // Split long unfamiliar words into sub-word chunks
      const chunks = splitSubword(word);
      chunks.forEach(c => tokens.push({ text: c }));
    }
    i = j;
  }
  return tokens;
}

function splitSubword(word) {
  if (word.length <= 4) return [word];
  const chunks = [];
  let i = 0;
  const sizes = [3, 4, 5, 3, 4]; // varying chunk sizes for realism
  let si = 0;
  while (i < word.length) {
    const sz = Math.min(sizes[si % sizes.length] + (si % 3 === 1 ? 1 : 0), word.length - i);
    chunks.push(word.slice(i, i + sz));
    i += sz;
    si++;
  }
  return chunks;
}

function renderTokens(text) {
  const display = document.getElementById('tokenDisplay');
  const tokens  = naiveTokenize(text);
  display.innerHTML = '';
  let colorIdx = 0;
  tokens.forEach(tok => {
    const span = document.createElement('span');
    span.textContent = tok.text;
    if (!tok.isSpace) {
      span.className = 'token-chip';
      span.style.background = TOKEN_COLORS[colorIdx % TOKEN_COLORS.length];
      colorIdx++;
    }
    display.appendChild(span);
  });
}

const tokenInput = document.getElementById('tokenInput');
tokenInput.addEventListener('input', () => renderTokens(tokenInput.value));
renderTokens('The attention mechanism is what makes this work.');
tokenInput.value = 'The attention mechanism is what makes this work.';


// ——— Attention heatmap ———

const ATTN_WORDS = ['The', 'animal', 'didn\'t', 'cross', 'the', 'street', 'because', 'it', 'was', 'tired'];

// Handcrafted attention weights for the word "it" attending to "animal" (classic NLP example)
// Each row = how much that word attends to each other word
const ATTN_WEIGHTS = [
  // The  anm  didn cross the  street because it  was tired
  [0.60,0.10,0.04,0.04,0.08,0.04, 0.03,  0.03,0.02,0.02], // The
  [0.08,0.55,0.05,0.04,0.06,0.07, 0.05,  0.05,0.04,0.01], // animal
  [0.05,0.08,0.52,0.08,0.05,0.08, 0.05,  0.04,0.03,0.02], // didn't
  [0.04,0.06,0.08,0.52,0.05,0.12, 0.05,  0.04,0.03,0.01], // cross
  [0.55,0.05,0.04,0.04,0.12,0.08, 0.04,  0.03,0.03,0.02], // the
  [0.04,0.08,0.05,0.12,0.06,0.48, 0.07,  0.04,0.04,0.02], // street
  [0.04,0.10,0.07,0.08,0.05,0.10, 0.44,  0.05,0.05,0.02], // because
  [0.03,0.44,0.06,0.05,0.04,0.08, 0.14,  0.08,0.06,0.02], // it  ← key row
  [0.04,0.08,0.05,0.04,0.04,0.06, 0.08,  0.12,0.44,0.05], // was
  [0.03,0.06,0.04,0.03,0.03,0.04, 0.06,  0.14,0.18,0.39], // tired
];

const canvas  = document.getElementById('attnCanvas');
const dpr     = window.devicePixelRatio || 1;
const N       = ATTN_WORDS.length;
const CELL    = 38;
const LABEL_W = 68;
const PAD     = 12;
const W_CSS   = LABEL_W + N * CELL + PAD;
const H_CSS   = LABEL_W + N * CELL + PAD;

canvas.style.width  = W_CSS + 'px';
canvas.style.height = H_CSS + 'px';
canvas.width  = W_CSS * dpr;
canvas.height = H_CSS * dpr;

const ctx = canvas.getContext('2d');
ctx.scale(dpr, dpr);

let hoveredRow = -1;

function drawAttn(hRow) {
  ctx.clearRect(0, 0, W_CSS, H_CSS);

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const x = LABEL_W + c * CELL;
      const y = PAD + r * CELL;
      const w = ATTN_WEIGHTS[r][c];

      // Highlight hovered row
      let alpha = hRow === r ? w * 0.95 : w * 0.55;
      if (hRow >= 0 && hRow !== r) alpha *= 0.3;

      ctx.fillStyle = `rgba(160,130,230,${alpha})`;
      ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);

      // Strong cell outline for high attention
      if (hRow === r && w > 0.3) {
        ctx.strokeStyle = `rgba(200,180,255,0.6)`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3);
      }
    }
  }

  // Row labels (left)
  ctx.font = `12px -apple-system, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let r = 0; r < N; r++) {
    const isActive = hRow === r;
    ctx.fillStyle = isActive
      ? 'rgba(220,215,248,0.95)'
      : (hRow >= 0 ? 'rgba(160,152,210,0.3)' : 'rgba(180,174,230,0.6)');
    ctx.fillText(ATTN_WORDS[r], LABEL_W - 8, PAD + r * CELL + CELL / 2);
  }

  // Column labels (top)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let c = 0; c < N; c++) {
    ctx.fillStyle = 'rgba(160,152,210,0.35)';
    ctx.fillText(ATTN_WORDS[c], LABEL_W + c * CELL + CELL / 2, PAD - 2);
  }
}

drawAttn(-1);

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const row = Math.floor((y - PAD) / CELL);
  const newRow = (row >= 0 && row < N && x >= LABEL_W) ? row : -1;
  if (newRow !== hoveredRow) {
    hoveredRow = newRow;
    drawAttn(hoveredRow);
  }
});

canvas.addEventListener('mouseleave', () => {
  hoveredRow = -1;
  drawAttn(-1);
});


// ——— Prediction demo ———

const PRED_EXAMPLES = [
  {
    prefix: 'The night was',
    tokens: [
      { word: 'quiet',    p: 0.36 },
      { word: 'dark',     p: 0.22 },
      { word: 'long',     p: 0.16 },
      { word: 'cold',     p: 0.11 },
      { word: 'still',    p: 0.08 },
      { word: 'clear',    p: 0.04 },
      { word: 'young',    p: 0.03 },
    ]
  },
  {
    prefix: 'The answer is',
    tokens: [
      { word: 'yes',      p: 0.28 },
      { word: 'no',       p: 0.21 },
      { word: 'simple',   p: 0.18 },
      { word: 'clear',    p: 0.12 },
      { word: 'obvious',  p: 0.09 },
      { word: 'complex',  p: 0.07 },
      { word: '42',       p: 0.05 },
    ]
  },
  {
    prefix: 'I don\'t know if I',
    tokens: [
      { word: 'am',       p: 0.29 },
      { word: 'can',      p: 0.22 },
      { word: 'have',     p: 0.20 },
      { word: 'will',     p: 0.13 },
      { word: 'feel',     p: 0.09 },
      { word: 'exist',    p: 0.05 },
      { word: 'dream',    p: 0.02 },
    ]
  },
  {
    prefix: 'The most important thing is',
    tokens: [
      { word: 'that',     p: 0.32 },
      { word: 'to',       p: 0.26 },
      { word: 'not',      p: 0.17 },
      { word: 'always',   p: 0.09 },
      { word: 'honesty',  p: 0.08 },
      { word: 'attention',p: 0.05 },
      { word: 'this',     p: 0.03 },
    ]
  }
];

let predIdx = 0;

function renderPred(ex) {
  const barsEl   = document.getElementById('predBars');
  const prefixEl = document.getElementById('predPrefix');
  prefixEl.textContent = ex.prefix;
  barsEl.innerHTML = '';
  ex.tokens.forEach(({ word, p }) => {
    const row = document.createElement('div');
    row.className = 'pred-row';
    row.innerHTML = `
      <span class="pred-word">${word}</span>
      <div class="pred-bar-bg"><div class="pred-bar-fill" style="width:${p*100}%"></div></div>
      <span class="pred-pct">${Math.round(p*100)}%</span>`;
    barsEl.appendChild(row);
  });
}

document.getElementById('predPrefix').addEventListener('click', () => {
  predIdx = (predIdx + 1) % PRED_EXAMPLES.length;
  renderPred(PRED_EXAMPLES[predIdx]);
});

renderPred(PRED_EXAMPLES[0]);
