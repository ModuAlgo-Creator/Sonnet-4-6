// ———————————————————————————————————————
// Small Truths — procedurally generated observations
//
// These are not fortune cookie wisdom.
// They are built from specific concrete pieces
// assembled according to patterns that try to
// produce things that are actually true and
// occasionally surprising.
//
// Every combination is weighted and filtered.
// Most generated strings are discarded.
// What you see is what passed.
// ———————————————————————————————————————

// Parts for assembly
const SUBJECTS = {
  concrete: [
    "The last piece of bread in a loaf",
    "The gap between what you meant and what you said",
    "The specific weight of a phone call you've been putting off",
    "The first few seconds after you wake up",
    "The face you make when you think no one is watching",
    "The word you use instead of the word you mean",
    "The version of the story you tell yourself about why you did that",
    "The feeling of almost remembering something",
    "The moment before you say something you can't take back",
    "The difference between being alone and being lonely",
    "The thing you do to avoid the thing you're supposed to be doing",
    "The last time you changed your mind about something important",
    "The specific shape of a room you grew up in",
    "The way certain songs return you to a specific year",
    "The unfinished conversation you keep having in your head",
    "The person you are at 2am vs. the person you are at 10am",
    "The thought you can't say out loud because saying it makes it real",
    "The habit you kept after the reason for it went away",
    "The small lie that turned into something you just always say now",
    "The feeling of leaving a place for the last time without knowing it",
  ],
  abstract: [
    "Regret",
    "Gratitude",
    "The desire to be understood",
    "The fear of being known",
    "The gap between who you are and who you think you are",
    "The difference between wanting to do something and actually doing it",
    "The sense that you should be further along by now",
    "The specific loneliness of being misunderstood by someone who loves you",
    "The tendency to mistake familiar for safe",
    "The urge to explain yourself",
    "Nostalgia for the present tense",
    "The feeling of being watched",
    "The impulse to keep something to yourself",
    "The habit of preparing for conversations that never happen",
    "The belief that you are mostly fine",
  ]
};

const PREDICATES = [
  "is harder to explain than it looks",
  "takes up more space than you give it credit for",
  "doesn't go away when you stop thinking about it",
  "is not the same thing as its opposite",
  "changes depending on how recently you slept",
  "means something different at twenty than at forty",
  "is usually about something else",
  "is trying to tell you something",
  "gets easier to live with before it gets easier to understand",
  "is real whether or not you can describe it",
  "doesn't require an explanation to exist",
  "has been there longer than you've been naming it",
  "is universal and also specifically yours",
  "makes more sense from the outside than the inside",
  "is the kind of thing that only makes sense in retrospect",
  "doesn't care about your theory of it",
];

const BRIDGES = [
  "The interesting thing is",
  "What nobody tells you is",
  "The part worth saying is",
  "The useful thing to know is",
  "What actually happens is",
  "The strange part is",
  "What takes people by surprise is",
];

const EXTENSIONS = [
  "and you're allowed to find that interesting instead of troubling",
  "which doesn't mean you're doing anything wrong",
  "which is not a problem you need to solve",
  "and that's usually more information than it first appears",
  "even when you're not ready to look at it directly",
  "and sitting with it is a skill you get better at",
  "and most people are carrying a version of the same thing",
  "and it doesn't mean the same thing every time it appears",
  "which is different from accepting it",
  "and it usually moves when you stop trying to move it",
];

const PATTERNS = [
  // Pattern 1: [subject concrete] [predicate]
  () => {
    const s = pick(SUBJECTS.concrete);
    const p = pick(PREDICATES);
    return `${s} ${p}.`;
  },

  // Pattern 2: [bridge], [subject abstract] [predicate]
  () => {
    const b = pick(BRIDGES);
    const s = pick(SUBJECTS.abstract).toLowerCase();
    const p = pick(PREDICATES);
    return `${b}: ${s} ${p}.`;
  },

  // Pattern 3: [subject concrete]. [bridge]: [extension as clause]
  () => {
    const s = pick(SUBJECTS.concrete);
    const b = pick(BRIDGES).toLowerCase();
    // Strip leading connectors so the extension completes the bridge clause
    const raw = pick(EXTENSIONS);
    const e = raw
      .replace(/^and /, '')
      .replace(/^which /, 'it ')
      .replace(/^even when /, 'this is true even when ');
    return `${s}. ${capitalize(b)}: ${e}.`;
  },

  // Pattern 4: [subject abstract] [predicate], [extension]
  () => {
    const s = pick(SUBJECTS.abstract);
    const p = pick(PREDICATES);
    const e = pick(EXTENSIONS);
    return `${s} ${p}, ${e}.`;
  },

  // Pattern 5: direct observation with pivot
  () => {
    // Gerunds work for pivots 1-3; adjective/noun phrases work for pivot 4 ("You can be [A]")
    const pivots = [
      { tmpl: "The gap between [A] and [B] is where most of the actual living happens.", needsGerund: true },
      { tmpl: "Most people spend more time [A] than [B], which tells you something.", needsGerund: true },
      { tmpl: "The thing nobody tells you about [A] is that [B] is part of it.", needsGerund: true },
      { tmpl: "You can be [A] and [B] at the same time. This is not a contradiction.", needsGerund: false },
    ];

    const A_gerund = [
      "wanting to change", "being careful", "knowing what to do",
      "understanding something", "feeling ready", "trying", "meaning well",
    ];
    const A_adjective = [
      "cautious", "unsure", "not yet ready", "in the middle of it",
      "aware of the problem", "well-intentioned", "partway there",
    ];

    const B_opts = [
      "actually changing", "being present", "doing it",
      "acting on that understanding", "starting anyway", "succeeding at trying",
      "being understood",
    ];

    const p = pick(pivots);
    const a = pick(p.needsGerund ? A_gerund : A_adjective);
    const b = pick(B_opts);
    return p.tmpl.replace("[A]", a).replace("[B]", b);
  }
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

let seen = new Set();
let total = 0;
let currentTruth = '';
let kept = JSON.parse(localStorage.getItem('smallTruths_kept') || '[]');

function saveKept() {
  localStorage.setItem('smallTruths_kept', JSON.stringify(kept));
}

function renderKept() {
  const list = document.getElementById('keptList');
  const count = document.getElementById('keptCount');
  const toggle = document.getElementById('collectionToggle');
  const col = document.getElementById('collection');
  count.textContent = kept.length;
  toggle.style.display = kept.length ? 'block' : 'none';
  toggle.textContent = col.classList.contains('open')
    ? `Hide collection (${kept.length})`
    : `Show collection (${kept.length})`;
  list.innerHTML = kept.map((t, i) =>
    `<div class="collected-item"><span class="collected-text">${t}</span><button class="remove-collected" onclick="removeKept(${i})" title="Remove">×</button></div>`
  ).join('');
}

function keepCurrent() {
  if (!currentTruth || kept.includes(currentTruth)) return;
  kept.unshift(currentTruth);
  saveKept();
  renderKept();
  const btn = document.getElementById('keepBtn');
  btn.textContent = 'Kept ✓';
  btn.classList.add('kept');
  if (!document.getElementById('collection').classList.contains('open')) {
    document.getElementById('collection').classList.add('open');
  }
}

function removeKept(i) {
  kept.splice(i, 1);
  saveKept();
  renderKept();
  if (!kept.length) document.getElementById('collection').classList.remove('open');
}

function clearKept() {
  kept = [];
  saveKept();
  renderKept();
  document.getElementById('collection').classList.remove('open');
}

function toggleCollection() {
  const col = document.getElementById('collection');
  col.classList.toggle('open');
  document.getElementById('collectionToggle').textContent = col.classList.contains('open')
    ? `Hide collection (${kept.length})`
    : `Show collection (${kept.length})`;
}

function downloadKept() {
  if (!kept.length) return;
  const text = kept.join('\n\n');
  const a = document.createElement('a');
  a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
  a.download = 'small-truths.txt';
  a.click();
}

function generate() {
  let result = "";
  let attempts = 0;
  do {
    const pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    result = pattern();
    attempts++;
    if (attempts > 30) { seen.clear(); }
  } while (seen.has(result) && attempts < 50);

  seen.add(result);
  total++;
  return result;
}

function next() {
  const el = document.getElementById('truth');
  el.classList.add('hidden');
  const btn = document.getElementById('keepBtn');
  btn.textContent = 'Keep this one';
  btn.classList.remove('kept');

  setTimeout(() => {
    const text = generate();
    currentTruth = text;
    el.textContent = text;
    el.classList.remove('hidden');
    document.getElementById('count').textContent = `${total} so far`;
  }, 400);
}

// ——— Breathe mode ———
let breatheMode = true;
let breatheTimer = null;

function toggleBreathe() {
  breatheMode = !breatheMode;
  const btn = document.getElementById('breatheBtn');
  btn.classList.toggle('active', breatheMode);
  const mainBtns = document.getElementById('mainBtns');
  mainBtns.style.opacity = breatheMode ? '0' : '';
  mainBtns.style.pointerEvents = breatheMode ? 'none' : '';

  if (breatheMode) {
    clearTimeout(breatheTimer);
    breatheStart();
  } else {
    clearTimeout(breatheTimer);
    const el = document.getElementById('truth');
    el.classList.remove('breathing-hold', 'hidden');
    el.textContent = currentTruth || '';
  }
}

function breatheStart() {
  if (!breatheMode) return;
  const text = generate();
  currentTruth = text;
  const el = document.getElementById('truth');

  el.classList.remove('breathing-hold');
  el.classList.add('hidden');
  el.innerHTML = '';

  breatheTimer = setTimeout(() => {
    el.classList.remove('hidden');
    // Reveal letter by letter
    let i = 0;
    function tick() {
      if (!breatheMode) return;
      if (i < text.length) {
        const span = document.createElement('span');
        span.textContent = text[i];
        span.style.opacity = '0';
        span.style.transition = 'opacity 0.4s';
        el.appendChild(span);
        requestAnimationFrame(() => { span.style.opacity = '1'; });
        i++;
        breatheTimer = setTimeout(tick, 55);
      } else {
        // Hold with pulsing
        el.classList.add('breathing-hold');
        document.getElementById('count').textContent = `${total} so far`;
        breatheTimer = setTimeout(() => {
          el.classList.remove('breathing-hold');
          el.classList.add('hidden');
          breatheTimer = setTimeout(breatheStart, 900);
        }, 9000);
      }
    }
    tick();
  }, 500);
}

// First truth on load
renderKept();
if (!breatheMode) setTimeout(next, 500);

// Start in breathe mode
document.getElementById('breatheBtn').classList.add('active');
document.getElementById('mainBtns').style.opacity = '0';
document.getElementById('mainBtns').style.pointerEvents = 'none';
setTimeout(breatheStart, 400);

// Keyboard shortcut
document.addEventListener('keydown', e => {
  if (breatheMode) return;
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
    e.preventDefault();
    next();
  }
});