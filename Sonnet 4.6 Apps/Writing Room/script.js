const editor = document.getElementById('editor');
  let timerInterval = null;
  let timerSeconds = 25 * 60;
  let timerRunning = false;
  let timerStartWordCount = 0;
  let sessionStart = Date.now();
  let versions = [];
  let lastSaveWordCount = 0;
  let freeWriteMode = false;
  let freeWriteDeadline = null;
  let currentTab = 'prompts';

  // Auto-save to localStorage
  const storageKey = 'writingRoom_' + (new URLSearchParams(location.search).get('id') || 'default');

  function loadSaved() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        editor.innerText = data.text || '';
        document.getElementById('docTitle').value = data.title || 'Untitled';
        versions = data.versions || [];
        renderVersions();
      }
    } catch (e) {}
  }

  function autosave() {
    try {
      const data = {
        text: getPlainText(),
        title: document.getElementById('docTitle').value,
        versions,
        saved: Date.now()
      };
      localStorage.setItem(storageKey, JSON.stringify(data));
      document.getElementById('bottomSaved').textContent = 'Auto-saved';
      setTimeout(() => { document.getElementById('bottomSaved').textContent = ''; }, 2000);
    } catch (e) {}
  }

  // Word count
  function countWords(text) {
    return (text.trim().match(/\S+/g) || []).length;
  }

  function getPlainText() {
    // innerText preserves line breaks from <div>/<br> elements that contenteditable inserts
    return editor.innerText || '';
  }

  function updateStats() {
    const text = getPlainText();
    const words = countWords(text);
    const chars = text.length;
    const sentences = (text.match(/[.!?]+/g) || []).length;
    const paras = text.split(/\n\n+/).filter(p => p.trim()).length;
    const avgSent = sentences > 0 ? Math.round(words / sentences) : 0;
    const readTime = Math.ceil(words / 200);

    document.getElementById('wordCount').textContent = `${words} word${words !== 1 ? 's' : ''}`;
    document.getElementById('bottomWords').textContent = `${words} word${words !== 1 ? 's' : ''}`;
    document.getElementById('statWords').textContent = words;
    document.getElementById('statChars').textContent = chars;
    document.getElementById('statSentences').textContent = sentences;
    document.getElementById('statParas').textContent = paras;
    document.getElementById('statAvgSent').textContent = avgSent > 0 ? `${avgSent} words` : '—';
    document.getElementById('statReadTime').textContent = words > 0 ? `${readTime} min` : '—';

    // Sentence variety
    if (sentences >= 3) {
      const sentLengths = text.split(/[.!?]+/).filter(s => s.trim()).map(s => countWords(s));
      const mean = sentLengths.reduce((a,b) => a+b, 0) / sentLengths.length;
      const variance = sentLengths.reduce((a,b) => a + Math.pow(b-mean,2), 0) / sentLengths.length;
      const stddev = Math.sqrt(variance);
      const variety = Math.min(100, Math.round(stddev * 10));
      document.getElementById('varietyScore').textContent = variety > 60 ? 'Good' : variety > 30 ? 'OK' : 'Uniform';
      document.getElementById('varietyBar').style.width = variety + '%';

      // Writing note
      const note = getWritingNote(avgSent, variety, words);
      document.getElementById('writingNote').textContent = note;
    } else {
      document.getElementById('writingNote').textContent = 'Write more to see analysis.';
    }

    // Update timer words
    document.getElementById('timerStartWords').textContent = timerStartWordCount;
  }

  function getWritingNote(avgSent, variety, words) {
    if (avgSent > 25) return 'Your sentences are running long. Try splitting some. Short sentences land harder.';
    if (avgSent < 8 && words > 100) return 'Very short sentences. Good for impact — make sure you also have some longer ones for flow.';
    if (variety < 20 && words > 100) return 'Your sentences are very similar in length. Try mixing short punchy ones with longer ones. Rhythm matters.';
    if (words > 1000 && variety > 60) return 'Good sentence variety. The writing has rhythm.';
    if (words > 500) return 'Looking good. Keep going.';
    return 'Keep writing.';
  }

  // Panel
  function togglePanel() {
    const panel = document.getElementById('sidePanel');
    const btn = document.getElementById('btnPanel');
    panel.classList.toggle('hidden');
    btn.classList.toggle('active');
  }

  function showTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.panel-tab').forEach((t, i) => {
      t.classList.toggle('active', ['prompts','timer','stats','versions'][i] === tab);
    });
    document.querySelectorAll('.panel-section').forEach(s => s.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
    if (tab === 'stats') updateStats();
  }

  // Focus mode
  function toggleFocus() {
    document.getElementById('shell').classList.toggle('focus-mode');
    document.getElementById('btnFocus').classList.toggle('active');
  }

  // Prompts
  function insertPrompt(text) {
    editor.focus();
    const sel = window.getSelection();
    const range = sel.getRangeAt(0);

    // Go to end if nothing selected
    const textNode = document.createTextNode('\n\n' + text + ' ');
    range.collapse(false);
    range.insertNode(textNode);
    range.setStartAfter(textNode);
    range.setEndAfter(textNode);
    sel.removeAllRanges();
    sel.addRange(range);
    editor.scrollTop = editor.scrollHeight;
    updateStats();
    const panel = document.getElementById('sidePanel');
    if (!panel.classList.contains('hidden')) togglePanel();
  }

  // Timer
  function setTimer(minutes) {
    timerSeconds = minutes * 60;
    timerRunning = false;
    clearInterval(timerInterval);
    document.getElementById('timerBtn').textContent = 'Start Writing';
    document.querySelectorAll('.timer-preset').forEach(b => {
      b.classList.toggle('active', b.textContent === minutes + 'm');
    });
    updateTimerDisplay();
  }

  function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    document.getElementById('timerNum').textContent =
      `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  function showBanner(msg, durationMs = 4000) {
    let banner = document.getElementById('writingBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'writingBanner';
      banner.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);background:var(--accent);color:#fff;padding:10px 24px;border-radius:24px;font-size:14px;z-index:50;transition:opacity 0.4s;pointer-events:none;white-space:nowrap;';
      document.body.appendChild(banner);
    }
    banner.textContent = msg;
    banner.style.opacity = '1';
    clearTimeout(banner._t);
    banner._t = setTimeout(() => { banner.style.opacity = '0'; }, durationMs);
  }

  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerInterval);
      timerRunning = false;
      document.getElementById('timerBtn').textContent = 'Resume';
    } else {
      if (timerSeconds <= 0) setTimer(25);
      timerStartWordCount = countWords(getPlainText());
      timerRunning = true;
      document.getElementById('timerBtn').textContent = 'Pause';
      timerInterval = setInterval(() => {
        timerSeconds--;
        updateTimerDisplay();
        if (timerSeconds <= 0) {
          clearInterval(timerInterval);
          timerRunning = false;
          document.getElementById('timerBtn').textContent = 'Start Writing';
          const wordsWritten = countWords(getPlainText()) - timerStartWordCount;
          showBanner(`Time's up. You wrote ${wordsWritten} words.`, 6000);
        }
      }, 1000);
    }
  }

  function startFreeWrite() {
    freeWriteMode = true;
    freeWriteDeadline = Date.now() + 5 * 60 * 1000;
    setTimer(5);
    toggleTimer();
    editor.focus();
    showBanner('5-minute free write. Do not stop. Do not backspace. Go.', 5000);
  }

  // Versions
  function saveVersion() {
    const text = getPlainText();
    if (!text.trim()) return;
    versions.unshift({
      time: new Date().toLocaleTimeString(),
      words: countWords(text),
      preview: text.substring(0, 60),
      text
    });
    if (versions.length > 20) versions.pop();
    renderVersions();
    document.getElementById('bottomSaved').textContent = 'Version saved';
    setTimeout(() => { document.getElementById('bottomSaved').textContent = ''; }, 2000);
    autosave();
  }

  function renderVersions() {
    const list = document.getElementById('versionList');
    if (!versions.length) {
      list.innerHTML = '<div style="color:var(--muted);font-size:13px;">Press Save to create a version.</div>';
      return;
    }
    list.innerHTML = versions.map((v, i) => `
      <div class="version-item" onclick="restoreVersion(${i})">
        <div class="version-time">${v.time}</div>
        <div class="version-words">${v.words} words</div>
        <div class="version-preview">${esc(v.preview)}…</div>
      </div>
    `).join('');
  }

  let _pendingRestore = null;
  function restoreVersion(i) {
    _pendingRestore = i;
    const v = versions[i];
    const list = document.getElementById('versionList');
    list.innerHTML = '';
    const box = document.createElement('div');
    box.style.cssText = 'padding:12px 0;font-size:13px;color:var(--text);line-height:1.6';
    box.textContent = `Restore version from ${v.time}? This replaces your current text.`;
    const btns = document.createElement('div');
    btns.style.cssText = 'display:flex;gap:8px;margin-top:10px';
    const yes = document.createElement('button');
    yes.className = 'timer-preset';
    yes.style.cssText = 'border-radius:6px;padding:7px 14px;cursor:pointer';
    yes.textContent = 'Yes, restore';
    yes.onclick = () => {
      editor.innerText = versions[_pendingRestore].text;
      updateStats();
      _pendingRestore = null;
      renderVersions();
    };
    const no = document.createElement('button');
    no.className = 'timer-preset';
    no.style.cssText = 'border-radius:6px;padding:7px 14px;cursor:pointer';
    no.textContent = 'Cancel';
    no.onclick = () => { _pendingRestore = null; renderVersions(); };
    btns.appendChild(yes);
    btns.appendChild(no);
    box.appendChild(btns);
    list.appendChild(box);
  }

  // Export
  function exportText() {
    const title = document.getElementById('docTitle').value || 'Untitled';
    const text = getPlainText();
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // Session time
  function updateSessionTime() {
    const mins = Math.floor((Date.now() - sessionStart) / 60000);
    document.getElementById('bottomTime').textContent =
      mins < 1 ? 'Started just now' : `Writing for ${mins} min`;
  }

  // Event listeners
  editor.addEventListener('input', () => {
    updateStats();
    updateHintVisibility();
    clearTimeout(editor._saveTimeout);
    editor._saveTimeout = setTimeout(autosave, 3000);
  });

  // Title triggers autosave too
  const titleInput = document.getElementById('docTitle');
  if (titleInput) titleInput.addEventListener('input', () => {
    clearTimeout(editor._saveTimeout);
    editor._saveTimeout = setTimeout(autosave, 1500);
  });

  // Flush autosave before page hides
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') autosave();
  });

  editor.addEventListener('keydown', e => {
    if (freeWriteMode && e.key === 'Backspace') {
      e.preventDefault();
      if (Date.now() > freeWriteDeadline) freeWriteMode = false;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '    ');
    }
  });

  // Opening prompts — rotate by day of year
  const OPENING_PROMPTS = [
    "Write about a time something small turned out to matter more than you expected.",
    "Describe a place you can still picture clearly even though you haven't been there in years.",
    "What's something you understand now that you didn't understand at 20?",
    "Write about a conversation that changed how you think about something.",
    "What's the thing you keep putting off, and what does that avoidance cost you?",
    "Describe a moment when you were wrong about someone.",
    "Write about something you've never told anyone and probably never will.",
    "What do you do when no one is watching?",
    "Write about a decision you made that you still aren't sure was right.",
    "What's the most important thing you've learned from failure?",
    "Describe the feeling of leaving a place for the last time.",
    "Write about someone who shaped who you are without knowing it.",
    "What's something you believe that most people around you don't?",
    "Write about a moment when you felt completely certain about something.",
    "What would you do differently if you had the last five years again?"
  ];

  function initHint() {
    const day = Math.floor(Date.now() / 86400000);
    const prompt = OPENING_PROMPTS[day % OPENING_PROMPTS.length];
    document.getElementById('hintText').textContent = `"${prompt}"`;
    updateHintVisibility();
  }

  function updateHintVisibility() {
    const hint = document.getElementById('promptHint');
    const empty = !getPlainText().trim();
    hint.classList.toggle('visible', empty);
  }

  function useHintPrompt() {
    const text = document.getElementById('hintText').textContent.replace(/^"|"$/g, '');
    editor.focus();
    document.execCommand('insertText', false, text + ' ');
    updateStats();
    updateHintVisibility();
  }

  // Init
  loadSaved();
  updateStats();
  updateTimerDisplay();
  initHint();
  setInterval(updateSessionTime, 10000);