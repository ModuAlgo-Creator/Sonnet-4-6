const state = {
    currentStep: 0,
    options: [],
    criteria: [],
    scores: {},
    gut: null
  };

  // Default criteria to get started
  const defaultCriteria = [
    { name: 'Aligns with my values', weight: 8 },
    { name: 'Practical / financially viable', weight: 7 },
    { name: 'Learning & growth', weight: 6 },
    { name: 'Impact on people I care about', weight: 7 }
  ];

  // Default criteria are set by loadFromStorage fallback; no onload override needed

  let optionId = 0;
  let criterionId = defaultCriteria.length;

  function addOption() {
    const name = document.getElementById('newOptionName').value.trim();
    if (!name) return;
    // Sync upsides/downsides from live DOM before renderOptions wipes them
    state.options.forEach(o => {
      const upEl = document.getElementById(`up_${o.id}`);
      const downEl = document.getElementById(`down_${o.id}`);
      if (upEl) o.upside = upEl.value;
      if (downEl) o.downside = downEl.value;
    });
    state.options.push({ id: optionId++, name });
    document.getElementById('newOptionName').value = '';
    renderOptions();
    saveToStorage();
  }

  function removeOption(id) {
    // Sync upsides/downsides before destroying the DOM nodes
    state.options.forEach(o => {
      const upEl = document.getElementById(`up_${o.id}`);
      const downEl = document.getElementById(`down_${o.id}`);
      if (upEl) o.upside = upEl.value;
      if (downEl) o.downside = downEl.value;
    });
    state.options = state.options.filter(o => o.id !== id);
    renderOptions();
    saveToStorage();
  }

  function renderOptions() {
    const grid = document.getElementById('optionsGrid');
    grid.innerHTML = state.options.map(o => `
      <div class="option-card">
        <div class="option-card-header">
          <div class="option-name">${esc(o.name)}</div>
          <button class="remove-btn" onclick="removeOption(${o.id})">×</button>
        </div>
        <div class="field">
          <label>Key upside</label>
          <input type="text" id="up_${o.id}" placeholder="Best thing about this option" value="${esc(o.upside||'')}">
        </div>
        <div class="field" style="margin-bottom:0">
          <label>Key downside</label>
          <input type="text" id="down_${o.id}" placeholder="Biggest risk or cost" value="${esc(o.downside||'')}">
        </div>
      </div>
    `).join('');
  }

  function addCriterion() {
    const name = document.getElementById('newCriterionName').value.trim();
    if (!name) return;
    state.criteria.push({ id: criterionId++, name, weight: 5 });
    document.getElementById('newCriterionName').value = '';
    renderCriteria();
    saveToStorage();
  }

  function removeCriterion(id) {
    state.criteria = state.criteria.filter(c => c.id !== id);
    renderCriteria();
    saveToStorage();
  }

  function renderCriteria() {
    const list = document.getElementById('criteriaList');
    list.innerHTML = state.criteria.map(c => `
      <div class="criterion-row">
        <div class="criterion-label">${esc(c.name)}</div>
        <label style="margin:0;text-transform:none;font-size:12px;color:var(--muted)">Weight</label>
        <input type="number" class="weight-input" id="w_${c.id}" min="1" max="10" value="${c.weight}"
          onchange="updateWeight(${c.id}, this.value)">
        <button class="remove-btn" onclick="removeCriterion(${c.id})">×</button>
      </div>
    `).join('');
  }

  function updateWeight(id, val) {
    const c = state.criteria.find(c => c.id === id);
    if (c) c.weight = Math.max(1, Math.min(10, parseInt(val) || 5));
    saveToStorage();
  }

  function buildScoreMatrix() {
    if (!state.options.length || !state.criteria.length) return;
    const matrix = document.getElementById('scoreMatrix');
    const header = `<tr><th>Option</th>${state.criteria.map(c => `<th>${esc(c.name)}</th>`).join('')}</tr>`;
    const rows = state.options.map(o => {
      const cells = state.criteria.map(c => {
        const existing = state.scores[`${o.id}_${c.id}`] || 5;
        return `<td><input type="number" min="1" max="10" value="${existing}"
          onchange="setScore(${o.id}, ${c.id}, this.value)" id="s_${o.id}_${c.id}"></td>`;
      }).join('');
      return `<tr><td><strong>${esc(o.name)}</strong></td>${cells}</tr>`;
    }).join('');
    matrix.innerHTML = `<table><thead>${header}</thead><tbody>${rows}</tbody></table>`;
  }

  function setScore(oid, cid, val) {
    state.scores[`${oid}_${cid}`] = Math.max(1, Math.min(10, parseInt(val) || 5));
    saveToStorage();
  }

  function computeResults() {
    return state.options.map(o => {
      let total = 0;
      let maxPossible = 0;
      const breakdown = state.criteria.map(c => {
        const score = state.scores[`${o.id}_${c.id}`] || 5;
        const weighted = score * c.weight;
        total += weighted;
        maxPossible += 10 * c.weight;
        return { criterion: c.name, score, weighted };
      });
      return { option: o, total, maxPossible, pct: total / maxPossible, breakdown };
    }).sort((a, b) => b.total - a.total);
  }

  function renderResults() {
    const results = computeResults();
    const maxScore = results[0]?.total || 1;
    const cards = document.getElementById('resultCards');
    cards.innerHTML = results.map((r, i) => `
      <div class="result-card ${i === 0 ? 'winner' : ''}">
        <div class="result-rank">${i === 0 ? '★' : i + 1}</div>
        <div class="result-info">
          <div class="result-name">${esc(r.option.name)}</div>
          <div class="result-breakdown">${r.breakdown.map(b => `${esc(b.criterion)}: ${b.score}/10`).join(' · ')}</div>
          <div class="bar-container">
            <div class="bar-fill" style="width:${(r.total/maxScore*100).toFixed(1)}%"></div>
          </div>
        </div>
        <div class="result-score">${r.total}</div>
      </div>
    `).join('');
    if (state.criteria.length >= 3) drawRadarChart(results);
  }

  function drawRadarChart(results) {
    const wrap = document.getElementById('radarWrap');
    const canvas = document.getElementById('radarChart');
    if (!canvas || !results.length) return;
    wrap.style.display = 'block';

    const n = state.criteria.length;
    const SIZE = Math.min(380, window.innerWidth - 80);
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    const cx = SIZE / 2, cy = SIZE / 2;
    const R = SIZE * 0.38;
    const angleStep = (2 * Math.PI) / n;

    ctx.clearRect(0, 0, SIZE, SIZE);

    // Grid rings
    for (let ring = 2; ring <= 10; ring += 2) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + i * angleStep;
        const r = R * ring / 10;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(126,122,180,0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Spokes
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * angleStep;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a));
      ctx.strokeStyle = 'rgba(126,122,180,0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Labels
    ctx.font = `11px -apple-system, system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(136,136,160,0.9)';
    ctx.textAlign = 'center';
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * angleStep;
      const lR = R + 20;
      const lx = cx + lR * Math.cos(a);
      const ly = cy + lR * Math.sin(a);
      const label = state.criteria[i].name.length > 14
        ? state.criteria[i].name.substring(0, 13) + '…'
        : state.criteria[i].name;
      ctx.textBaseline = ly < cy - 4 ? 'bottom' : ly > cy + 4 ? 'top' : 'middle';
      ctx.fillText(label, lx, ly);
    }

    // Option colors
    const COLORS = [
      'rgba(124,106,247,0.6)',
      'rgba(76,175,120,0.55)',
      'rgba(240,160,64,0.55)',
      'rgba(224,85,85,0.5)'
    ];

    results.forEach((r, ri) => {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + i * angleStep;
        const score = r.breakdown[i]?.score || 5;
        const rr = R * score / 10;
        const x = cx + rr * Math.cos(a);
        const y = cy + rr * Math.sin(a);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = COLORS[ri % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = COLORS[ri % COLORS.length].replace('0.6','1').replace('0.55','1').replace('0.5','1');
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Legend
    const legendY = SIZE - 18;
    const totalW = results.length * 90;
    let lx = cx - totalW / 2 + 15;
    ctx.font = '11px -apple-system, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    results.forEach((r, ri) => {
      ctx.fillStyle = COLORS[ri % COLORS.length].replace('0.6','1').replace('0.55','1').replace('0.5','1');
      ctx.fillRect(lx - 12, legendY - 5, 10, 10);
      ctx.fillStyle = 'rgba(136,136,160,0.9)';
      ctx.textAlign = 'left';
      const name = r.option.name.length > 10 ? r.option.name.substring(0,9)+'…' : r.option.name;
      ctx.fillText(name, lx, legendY);
      lx += 90;
    });
  }

  function setGut(val) {
    state.gut = val;
    document.querySelectorAll('.gut-btn').forEach(b => b.classList.remove('selected'));
    event.target.classList.add('selected');
    saveToStorage();

    const results = computeResults();
    const winner = results[0]?.option.name || 'the top option';
    const advice = document.getElementById('finalAdvice');
    advice.style.display = 'block';

    if (val === 'right') {
      advice.className = 'final-advice aligned';
      advice.innerHTML = `<strong>Gut and analysis agree.</strong> When both your analytical framework and your intuition point the same way, that's usually a good sign. You've thought this through. You can decide with confidence — but do the pre-mortem below before you finalize.`;
    } else if (val === 'uneasy') {
      advice.className = 'final-advice misaligned';
      advice.innerHTML = `<strong>Trust the unease.</strong> Your gut is picking up something the numbers aren't capturing. Look at what you're not measuring. It might be a criterion you underweighted, a risk you've suppressed, or something about one option that doesn't fit in a score. Find it before you decide.`;
    } else if (val === 'wrong') {
      advice.className = 'final-advice misaligned';
      advice.innerHTML = `<strong>The numbers are wrong, or your criteria are.</strong> When your gut strongly rejects the analytical outcome, two things might be true: (1) you've underweighted something important, or (2) you've already decided and you're looking for confirmation. Look at your criteria weights — do they actually reflect your values? Adjust them honestly. If the result still feels wrong, the answer might already be in you.`;
    } else {
      advice.className = 'final-advice';
      advice.style.border = '1px solid var(--border)';
      advice.innerHTML = `<strong>Sit with the uncertainty.</strong> Not every decision needs to be made right now. If you have time, give it another day. Talk to someone who knows you well. Sleep on it. Clarity often comes from rest, not from more analysis.`;
    }
  }

  function nextStep(current) {
    // Save option upsides/downsides
    if (current === 1) {
      state.options.forEach(o => {
        const upEl = document.getElementById(`up_${o.id}`);
        const downEl = document.getElementById(`down_${o.id}`);
        if (upEl) o.upside = upEl.value;
        if (downEl) o.downside = downEl.value;
      });
      // Save criteria weights
    }
    if (current === 2) {
      state.criteria.forEach(c => {
        const el = document.getElementById(`w_${c.id}`);
        if (el) c.weight = parseInt(el.value) || 5;
      });
    }
    if (current === 3) {
      // Scores already tracked live
    }

    // Validation
    if (current === 0) {
      const dec = document.getElementById('decisionText').value.trim();
      if (!dec) { showErr(0, 'Please describe the decision first.'); return; }
    }
    if (current === 1 && state.options.length < 2) {
      showErr(1, 'Add at least 2 options to compare.'); return;
    }
    if (current === 2 && state.criteria.length < 1) {
      showErr(2, 'Add at least 1 criterion.'); return;
    }

    // Mark done
    const stepEl = document.getElementById(`step${current}`);
    stepEl.classList.remove('active');
    stepEl.classList.add('done');

    // Update summary
    const summaries = {
      0: document.getElementById('decisionText').value.trim().substring(0, 60),
      1: `${state.options.length} options`,
      2: `${state.criteria.length} criteria`,
      3: 'Scored'
    };
    const sumEl = document.getElementById(`summary${current}`);
    if (sumEl && summaries[current]) sumEl.textContent = summaries[current];

    // Show next
    const next = current + 1;
    state.currentStep = next;
    document.getElementById(`step${next}`).classList.add('active');
    updateProgress();

    if (next === 3) buildScoreMatrix();
    if (next === 4) renderResults();

    document.getElementById(`step${next}`).scrollIntoView({ behavior: 'smooth', block: 'start' });
    saveToStorage();
  }

  function prevStep(current) {
    document.getElementById(`step${current}`).classList.remove('active');
    const prev = current - 1;
    state.currentStep = prev;
    const prevEl = document.getElementById(`step${prev}`);
    prevEl.classList.remove('done');
    prevEl.classList.add('active');
    updateProgress();
    prevEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function updateProgress() {
    for (let i = 0; i < 5; i++) {
      const el = document.getElementById(`pb${i}`);
      el.className = 'progress-step';
      if (i < state.currentStep) el.classList.add('done');
      else if (i === state.currentStep) el.classList.add('active');
    }
  }

  function exportSummary() {
    const results = computeResults();
    const dec = document.getElementById('decisionText').value;
    const preMortem = document.getElementById('preMortem').value;
    const unmeasured = document.getElementById('unmeasured').value;

    let text = `DECISION SUMMARY\n${'='.repeat(40)}\n\n`;
    text += `Decision: ${dec}\n\n`;
    text += `OPTIONS RANKED:\n`;
    results.forEach((r, i) => {
      text += `${i+1}. ${r.option.name} — Score: ${r.total} (${(r.pct*100).toFixed(0)}%)\n`;
    });
    text += `\nCRITERIA:\n`;
    state.criteria.forEach(c => {
      text += `• ${c.name} (weight: ${c.weight}/10)\n`;
    });
    if (preMortem) text += `\nPRE-MORTEM:\n${preMortem}\n`;
    if (unmeasured) text += `\nUNMEASURED FACTORS:\n${unmeasured}\n`;
    text += `\nGenerated ${new Date().toLocaleDateString()} by Clear Thinking (Claude Sonnet 4.6)`;

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'decision-summary.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  let _confirmCallback = null;
  function showConfirm(msg, okLabel, cb) {
    document.getElementById('confirmMsg').textContent = msg;
    document.getElementById('confirmOk').textContent = okLabel;
    document.getElementById('confirmDialog').classList.add('open');
    _confirmCallback = cb;
  }
  function closeConfirm(ok) {
    document.getElementById('confirmDialog').classList.remove('open');
    if (ok && _confirmCallback) _confirmCallback();
    _confirmCallback = null;
  }

  function showErr(step, msg) {
    const el = document.getElementById(`err${step}`);
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('visible'), 4000);
  }

  function saveToStorage() {
    try {
      // Sync live input values into state before saving
      state.options.forEach(o => {
        const upEl = document.getElementById(`up_${o.id}`);
        const downEl = document.getElementById(`down_${o.id}`);
        if (upEl) o.upside = upEl.value;
        if (downEl) o.downside = downEl.value;
      });
      state.criteria.forEach(c => {
        const el = document.getElementById(`w_${c.id}`);
        if (el) c.weight = Math.max(1, Math.min(10, parseInt(el.value) || 5));
      });
      const data = {
        currentStep: state.currentStep,
        options: state.options,
        criteria: state.criteria,
        scores: state.scores,
        gut: state.gut,
        decisionText: document.getElementById('decisionText').value,
        whyMatters: document.getElementById('whyMatters').value,
        deadline: document.getElementById('deadline').value,
        realQuestion: document.getElementById('realQuestion').value,
        preMortem: document.getElementById('preMortem') ? document.getElementById('preMortem').value : '',
        unmeasured: document.getElementById('unmeasured') ? document.getElementById('unmeasured').value : '',
        doNothingConsider: document.getElementById('doNothingConsider') ? document.getElementById('doNothingConsider').value : '',
      };
      localStorage.setItem('clearThinking_v1', JSON.stringify(data));
    } catch(e) {}
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem('clearThinking_v1');
      if (!raw) {
        state.criteria = defaultCriteria.map((c,i) => ({id:i,...c}));
        renderCriteria();
        return;
      }
      const data = JSON.parse(raw);
      state.options = data.options || [];
      state.criteria = data.criteria || defaultCriteria.map((c,i) => ({id:i,...c}));
      state.scores = data.scores || {};
      state.gut = data.gut || null;
      document.getElementById('decisionText').value = data.decisionText || '';
      document.getElementById('whyMatters').value = data.whyMatters || '';
      document.getElementById('deadline').value = data.deadline || '';
      document.getElementById('realQuestion').value = data.realQuestion || '';
      document.getElementById('preMortem').value = data.preMortem || '';
      document.getElementById('unmeasured').value = data.unmeasured || '';
      if (document.getElementById('doNothingConsider')) document.getElementById('doNothingConsider').value = data.doNothingConsider || '';
      optionId = Math.max(0, ...state.options.map(o => o.id)) + 1;
      criterionId = Math.max(0, ...state.criteria.map(c => c.id)) + 1;
      renderOptions();
      renderCriteria();
      // Restore step state
      const step = Math.min(data.currentStep || 0, 4);
      for (let i = 0; i <= step; i++) {
        const el = document.getElementById(`step${i}`);
        el.classList.remove('active', 'done');
        if (i < step) el.classList.add('done');
        else el.classList.add('active');
      }
      state.currentStep = step;
      updateProgress();
      if (step >= 3) buildScoreMatrix();
      if (step >= 4) renderResults();
      // Restore step summary labels for completed steps
      const summaryTexts = {
        0: (data.decisionText || '').trim().substring(0, 60),
        1: `${state.options.length} option${state.options.length !== 1 ? 's' : ''}`,
        2: `${state.criteria.length} ${state.criteria.length === 1 ? 'criterion' : 'criteria'}`,
        3: 'Scored'
      };
      for (let i = 0; i < step; i++) {
        const sumEl = document.getElementById(`summary${i}`);
        if (sumEl && summaryTexts[i]) sumEl.textContent = summaryTexts[i];
      }
    } catch(e) {}
  }

  function resetAll() {
    showConfirm('Start over? This will clear everything.', 'Yes, start over', doReset);
  }
  function doReset() {
    state.options = [];
    state.criteria = defaultCriteria.map((c, i) => ({ id: i, ...c }));
    state.scores = {};
    state.gut = null;
    state.currentStep = 0;
    optionId = 0;
    criterionId = defaultCriteria.length;

    for (let i = 0; i < 5; i++) {
      const el = document.getElementById(`step${i}`);
      el.classList.remove('active', 'done');
      if (i === 0) el.classList.add('active');
    }
    updateProgress();
    renderOptions();
    renderCriteria();
    document.getElementById('decisionText').value = '';
    document.getElementById('whyMatters').value = '';
    document.getElementById('deadline').value = '';
    document.getElementById('realQuestion').value = '';
    if (document.getElementById('preMortem')) document.getElementById('preMortem').value = '';
    if (document.getElementById('unmeasured')) document.getElementById('unmeasured').value = '';
    if (document.getElementById('doNothingConsider')) document.getElementById('doNothingConsider').value = '';
    document.querySelectorAll('.gut-btn').forEach(b => b.classList.remove('selected'));
    const finalAdvice = document.getElementById('finalAdvice');
    if (finalAdvice) { finalAdvice.style.display = 'none'; finalAdvice.textContent = ''; }
    document.querySelectorAll('.step-summary').forEach(el => el.textContent = '');
    document.querySelector('.app').scrollIntoView({ behavior: 'smooth' });
    localStorage.removeItem('clearThinking_v1');
  }

  function esc(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // Auto-save on input changes
  document.addEventListener('input', e => {
    if (['decisionText','whyMatters','deadline','realQuestion','preMortem','unmeasured','doNothingConsider'].includes(e.target.id)) {
      clearTimeout(document._saveT);
      document._saveT = setTimeout(saveToStorage, 1000);
    }
  });

  // Allow Enter in option/criterion inputs
  document.addEventListener('keydown', e => {
    if (e.target.id === 'newOptionName' && e.key === 'Enter') addOption();
    if (e.target.id === 'newCriterionName' && e.key === 'Enter') addCriterion();
  });

  // Load saved state on startup
  loadFromStorage();