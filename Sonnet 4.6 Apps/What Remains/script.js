// What Remains
// A quiet space. What you write here will not be saved.
// The session timer is honest: this has been open for this long.
// When it closes, that time happened. That is all.

const stage   = document.getElementById('stage');
const field   = document.getElementById('field');
const timerEl = document.getElementById('timer');
const opening = document.getElementById('opening');

const startTime = Date.now();
let submitted = 0;

// ——— Session timer (counting up) ———
function tick() {
  const total = Math.floor((Date.now() - startTime) / 1000);
  const m  = Math.floor(total / 60);
  const s  = total % 60;
  timerEl.textContent = m + ':' + String(s).padStart(2, '0');
}
setInterval(tick, 1000);

// ——— Opening line fades after 8s ———
let openingGone = false;
function dismissOpening() {
  if (openingGone || !opening.parentNode) return;
  openingGone = true;
  opening.style.opacity = '0';
  setTimeout(() => opening.remove(), 2300);
}
setTimeout(dismissOpening, 8000);

// ——— Input ———
field.addEventListener('input', () => {
  field.style.height = 'auto';
  field.style.height = Math.min(field.scrollHeight, 108) + 'px';
});

field.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    send();
  }
});

document.getElementById('sendBtn').addEventListener('click', send);

function send() {
  const text = field.value.trim();
  if (!text) return;
  field.value = '';
  field.style.height = 'auto';

  // Hide opening on first submission
  if (submitted === 0) dismissOpening();
  submitted++;

  addThought(text);
}

// ——— Thought lifecycle ———
function addThought(text) {
  const div = document.createElement('div');
  div.className = 'thought';
  div.textContent = text;
  div.style.opacity = '0';

  stage.appendChild(div);

  // Appear over 1.3s
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      div.style.transition = 'opacity 1.3s ease';
      div.style.opacity = '1';
    });
  });

  // Hold for 28s, then slowly fade to ghost over 100s
  setTimeout(() => fadeToGhost(div), 28000);
}

function fadeToGhost(el) {
  const duration = 100000;
  const start    = Date.now();
  const from     = parseFloat(el.style.opacity) || 1;
  const to       = 0.09;

  el.style.transition = 'none';

  function step() {
    const t      = Math.min((Date.now() - start) / duration, 1);
    const eased  = 1 - Math.pow(1 - t, 1.4);
    el.style.opacity = String(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

// Focus on load
setTimeout(() => field.focus(), 200);
