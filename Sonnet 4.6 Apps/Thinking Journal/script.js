const PROMPTS = [
    "What thought have you been carrying around without examining?",
    "What do you believe that you can't quite defend?",
    "What are you avoiding, and what would happen if you stopped avoiding it?",
    "What changed recently that you haven't fully processed?",
    "What's the gap between how things look from the outside and how they feel from the inside?",
    "What decision are you making, without admitting you're making it?",
    "What would you do differently if you weren't worried about how it looked?",
    "What do you know but are not quite ready to say out loud?",
    "What is the best-case version of a situation you've been dreading?",
    "What assumption are you operating under that you haven't questioned?",
    "Who are you trying to satisfy, and is that the right goal?",
    "What would your future self say about this moment?",
    "What are you optimizing for, really?",
    "What's the story you're telling yourself about this? Is it true?",
    "What would you need to believe for a path that scares you to feel possible?",
    "What are you waiting for permission for?",
    "What would you think about this if you weren't you — if you had no personal stake in it?",
    "What's working that you're not giving yourself credit for?",
    "What would change if you took the problem less seriously for a week?",
    "What do you owe someone that you're not paying?",
    "What is the simplest version of the truth you've been making complicated?",
    "What are you good at that you undervalue?",
    "When did you last feel genuinely curious? What was it about?",
    "What would you do with one year free of obligations?",
    "What conversation have you been putting off?"
  ];

  const FOLLOW_UPS = [
    "What would have to change for this to feel different?",
    "What's underneath this — what are you really talking about?",
    "Who else is affected by this, and how?",
    "What would you say to a friend in this situation?",
    "Is this a new problem or an old one in new clothes?",
    "What's the part of this you're not writing?",
    "What would you do if you weren't afraid?",
    "What does this look like from the outside?",
    "What does staying the same cost?",
    "What does changing cost?",
    "What do you want someone to understand about this?",
    "What decision does this writing suggest?"
  ];

  let entries = JSON.parse(localStorage.getItem('thinkingJournal_entries') || '[]');
  let currentEntryId = null;
  let currentMood = null;
  let promptIndex = Math.floor(Math.random() * PROMPTS.length);
  let saveTimeout = null;

  const MOOD_COLORS = {
    clear: '#4caf78', energized: '#7c6af7', resolved: '#4caf78',
    muddled: '#f0a040', stuck: '#e05555', surprised: '#3ab0d4'
  };

  function renderSidebar() {
    const list = document.getElementById('entryList');
    const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const visible = q
      ? entries.filter(e =>
          (e.title || '').toLowerCase().includes(q) ||
          (e.body || '').toLowerCase().includes(q) ||
          (e.tags || []).some(t => t.toLowerCase().includes(q))
        )
      : entries;

    if (!visible.length) {
      list.innerHTML = `<div style="padding:16px 18px;font-size:13px;color:var(--muted);font-family:sans-serif;">${q ? 'No matches.' : 'No entries yet.'}</div>`;
    } else {
      list.innerHTML = visible.map(e => {
        const dot = e.mood
          ? `<span class="entry-item-mood" style="background:${MOOD_COLORS[e.mood]||'#888'}"></span>`
          : '';
        return `<div class="entry-item ${e.id === currentEntryId ? 'active' : ''}" onclick="openEntry('${e.id}')">
          <div class="entry-item-date">${new Date(e.created).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}${dot}</div>
          <div class="entry-item-title">${esc(e.title || 'Untitled')}</div>
          <div class="entry-item-preview">${esc((e.body || '').substring(0, 50))}</div>
        </div>`;
      }).join('');
    }
    drawSparkline();
  }

  function drawSparkline() {
    const mooded = [...entries].reverse().filter(e => e.mood);
    const wrap = document.getElementById('sparklineWrap');
    if (mooded.length < 2) { wrap.style.display = 'none'; return; }
    wrap.style.display = 'block';
    const canvas = document.getElementById('sparklineCanvas');
    canvas.width = canvas.offsetWidth || 220;
    const W2 = canvas.width, H2 = 28;
    const ctx2 = canvas.getContext('2d');
    ctx2.clearRect(0, 0, W2, H2);

    const MOOD_VAL = { stuck: 1, muddled: 2, surprised: 3, clear: 4, resolved: 5, energized: 5 };
    const pts = mooded.map((e, i) => ({
      x: (i / (mooded.length - 1)) * (W2 - 8) + 4,
      y: H2 - 4 - ((MOOD_VAL[e.mood] || 3) - 1) / 4 * (H2 - 8),
      mood: e.mood
    }));

    ctx2.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx2.moveTo(p.x, p.y) : ctx2.lineTo(p.x, p.y));
    ctx2.strokeStyle = 'rgba(90,74,53,0.4)';
    ctx2.lineWidth = 1.5;
    ctx2.stroke();

    pts.forEach(p => {
      ctx2.beginPath();
      ctx2.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx2.fillStyle = MOOD_COLORS[p.mood] || '#888';
      ctx2.fill();
    });
  }

  function newEntry() {
    if (currentEntryId) { clearTimeout(saveTimeout); saveCurrentEntry(); }
    const id = Date.now().toString();
    const entry = {
      id,
      title: '',
      body: '',
      tags: [],
      mood: null,
      promptIndex: Math.floor(Math.random() * PROMPTS.length),
      created: Date.now(),
      updated: Date.now()
    };
    entries.unshift(entry);
    save();
    openEntry(id);
  }

  function openEntry(id) {
    if (currentEntryId && currentEntryId !== id) { clearTimeout(saveTimeout); saveCurrentEntry(); }
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    currentEntryId = id;
    currentMood = entry.mood;

    document.getElementById('welcomeScreen').style.display = 'none';
    const ea = document.getElementById('editorArea');
    ea.style.display = 'flex';
    ea.style.flexDirection = 'column';
    ea.style.minHeight = '0';
    ea.style.flex = '1';

    document.getElementById('entryTitle').value = entry.title || '';
    document.getElementById('entryBody').value = entry.body || '';
    document.getElementById('dateLabel').textContent = new Date(entry.created).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' });

    promptIndex = (entry.promptIndex != null) ? entry.promptIndex : Math.floor(Math.random() * PROMPTS.length);
    document.getElementById('promptText').textContent = PROMPTS[promptIndex];

    renderTags(entry.tags || []);
    renderMood(entry.mood);
    renderFollowUps();
    updateMetrics();
    renderSidebar();

    document.getElementById('entryBody').focus();
  }

  function refreshPrompt() {
    promptIndex = (promptIndex + 1) % PROMPTS.length;
    document.getElementById('promptText').textContent = PROMPTS[promptIndex];
    const entry = entries.find(e => e.id === currentEntryId);
    if (entry) { entry.promptIndex = promptIndex; save(); }
  }

  function renderFollowUps() {
    const container = document.getElementById('followUpQs');
    const qs = [];
    for (let i = 0; i < 4; i++) {
      qs.push(FOLLOW_UPS[(promptIndex + i * 3) % FOLLOW_UPS.length]);
    }
    container.innerHTML = qs.map(q => `<div class="follow-q" data-q="${esc(q)}">${esc(q)}</div>`).join('');
    container.querySelectorAll('.follow-q').forEach(el => {
      el.addEventListener('click', () => appendFollowUp(el.dataset.q));
    });
  }

  function appendFollowUp(q) {
    const ta = document.getElementById('entryBody');
    const val = ta.value;
    ta.value = val + (val && !val.endsWith('\n') ? '\n\n' : '\n') + q + '\n';
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.scrollTop = ta.scrollHeight;
    autosave();
  }

  function updateMetrics() {
    const text = document.getElementById('entryBody').value;
    const words = (text.trim().match(/\S+/g) || []).length;
    const sents = (text.match(/[.!?]+/g) || []).length;
    document.getElementById('wordMeter').textContent = words;
    document.getElementById('sentMeter').textContent = sents;
  }

  function renderTags(tags) {
    const list = document.getElementById('tagsList');
    list.innerHTML = tags.map((t, i) => `
      <span class="tag" onclick="removeTag(${i})">${esc(t)} ×</span>
    `).join('');
  }

  function handleTagInput(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = e.target.value.trim().replace(/,$/, '');
      if (!val) return;
      const entry = entries.find(e => e.id === currentEntryId);
      if (!entry) return;
      entry.tags = [...(entry.tags || []), val];
      e.target.value = '';
      renderTags(entry.tags);
      save();
    }
  }

  function removeTag(i) {
    const entry = entries.find(e => e.id === currentEntryId);
    if (!entry) return;
    entry.tags.splice(i, 1);
    renderTags(entry.tags);
    save();
  }

  function setMood(mood) {
    currentMood = mood;
    const entry = entries.find(e => e.id === currentEntryId);
    if (entry) { entry.mood = mood; save(); }
    renderMood(mood);
    drawSparkline();
  }

  function renderMood(mood) {
    document.querySelectorAll('.mood-btn').forEach(b => {
      b.classList.toggle('active', b.textContent.toLowerCase() === mood);
    });
  }

  function deleteEntry() {
    // Show inline confirm in a banner
    const banner = document.getElementById('deleteBanner');
    banner.style.display = 'flex';
  }

  function confirmDelete(yes) {
    document.getElementById('deleteBanner').style.display = 'none';
    if (!yes) return;
    entries = entries.filter(e => e.id !== currentEntryId);
    currentEntryId = null;
    save();
    document.getElementById('editorArea').style.display = 'none';
    document.getElementById('welcomeScreen').style.display = 'flex';
    renderSidebar();
  }

  function autosave() {
    const idAtSchedule = currentEntryId;
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      if (currentEntryId === idAtSchedule) saveCurrentEntry();
    }, 800);
  }

  function saveCurrentEntry() {
    const entry = entries.find(e => e.id === currentEntryId);
    if (!entry) return;
    entry.title = document.getElementById('entryTitle').value;
    entry.body = document.getElementById('entryBody').value;
    entry.updated = Date.now();
    entry.mood = currentMood;
    save();
    renderSidebar();
    updateMetrics();
  }

  function save() {
    try {
      localStorage.setItem('thinkingJournal_entries', JSON.stringify(entries));
    } catch(e) {}
  }

  function esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // Event listeners
  document.getElementById('entryTitle').addEventListener('input', autosave);
  document.getElementById('entryBody').addEventListener('input', () => { autosave(); updateMetrics(); });

  // Init
  renderSidebar();
  if (entries.length > 0) openEntry(entries[0].id);