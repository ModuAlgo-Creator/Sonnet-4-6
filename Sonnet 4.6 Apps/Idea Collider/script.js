let currentMode = 'connection';
  let saved = JSON.parse(localStorage.getItem('ideaCollider2_saved') || '[]');

  renderSaved();

  function setMode(m) {
    currentMode = m;
    document.querySelectorAll('.mode-chip').forEach(c => c.classList.toggle('active', c.dataset.mode === m));
  }

  function showContext() {
    const a = document.getElementById('idea1').value.trim();
    const b = document.getElementById('idea2').value.trim();
    if (!a || !b) { showIdeaError('Enter two ideas first.'); return; }

    document.getElementById('label1').textContent = a;
    document.getElementById('label2').textContent = b;
    document.getElementById('contextSection').classList.add('visible');
    document.getElementById('ctx1a').focus();
  }

  function suggest(a, b) {
    document.getElementById('idea1').value = a;
    document.getElementById('idea2').value = b;
    showContext();
  }

  function showIdeaError(msg) {
    const el = document.getElementById('ideaError');
    if (!el) {
      const div = document.createElement('div');
      div.id = 'ideaError';
      div.style.cssText = 'color:#c06060;font-size:13px;margin-top:6px;padding:6px 10px;background:rgba(192,96,96,0.1);border-radius:6px;';
      document.getElementById('idea1').parentNode.appendChild(div);
      div.textContent = msg;
      setTimeout(() => div.remove(), 4000);
    }
  }

  let thirdActive = false;

  function toggleThird() {
    thirdActive = !thirdActive;
    document.getElementById('thirdRow').classList.toggle('visible', thirdActive);
    document.getElementById('toggleThirdBtn').textContent = thirdActive ? '− Remove third idea' : '+ Add a third idea';
    if (thirdActive) document.getElementById('idea3').focus();
  }

  function downloadSparks() {
    if (!saved.length) return;
    const lines = saved.map(s => `${s.a} × ${s.b}${s.c ? ' × ' + s.c : ''} — ${s.type}\n${s.text}`);
    const a = document.createElement('a');
    a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(lines.join('\n\n---\n\n'));
    a.download = 'idea-collider-sparks.txt';
    a.click();
  }

  function collide() {
    const a = esc(document.getElementById('idea1').value.trim());
    const b = esc(document.getElementById('idea2').value.trim());
    const c = thirdActive ? esc(document.getElementById('idea3').value.trim()) : '';
    if (!a || !b) return;

    const ctx = {
      a1: document.getElementById('ctx1a').value.trim(),
      a2: document.getElementById('ctx1b').value.trim(),
      b1: document.getElementById('ctx2a').value.trim(),
      b2: document.getElementById('ctx2b').value.trim()
    };

    document.getElementById('loading').classList.add('visible');
    document.getElementById('resultsArea').style.opacity = '0.2';

    setTimeout(() => {
      if (c) {
        const results = generateThreeway(a, b, c);
        renderThreeway(a, b, c, results);
      } else {
        const results = generate(a, b, ctx, currentMode);
        render(a, b, results);
      }
      document.getElementById('loading').classList.remove('visible');
      document.getElementById('resultsArea').style.opacity = '1';
    }, 700 + Math.random() * 500);
  }

  function generateThreeway(a, b, c) {
    const cards = [];

    const pivots = [
      {
        type: 'The triangle',
        text: `<em>${cap(a)}</em>, <em>${cap(b)}</em>, and <em>${cap(c)}</em>. ` +
          `Each pair connects, but the triangle they form together suggests something that no pair can. ` +
          `${cap(a)} and ${b} share one kind of logic. ${cap(b)} and ${c} share another. ` +
          `The question is: what does ${a} and ${c} share that only becomes visible once ${b} is in the frame?`,
        pushQs: ['What does the third idea unlock in the other two?', 'Which two are most surprising together?']
      },
      {
        type: 'The missing concept',
        text: `You can describe <em>${a}</em> using the language of <em>${b}</em>. ` +
          `You can describe <em>${b}</em> using the language of <em>${c}</em>. ` +
          `But what happens when you try to describe <em>${a}</em> using the language of <em>${c}</em> — skipping the middle? ` +
          `That translation, the one that skips <em>${b}</em>, usually reveals a concept that doesn't have a name yet.`,
        pushQs: ['What concept is missing?', 'What would you call it?']
      },
      {
        type: 'The third party',
        text: `Imagine <em>${a}</em> and <em>${b}</em> are in conflict — not dramatically, just pulling in different directions. ` +
          `Then <em>${c}</em> arrives. ` +
          `Does ${c} resolve the conflict, or does it reveal that the conflict was the wrong frame? ` +
          `The most interesting third parties don't take sides — they change what the sides are.`,
        pushQs: ['Does the third idea take sides?', 'What conflict does it dissolve?']
      },
      {
        type: 'The synthesis',
        text: `A practice, discipline, or way of working that draws equally from <em>${a}</em>, <em>${b}</em>, and <em>${c}</em>. ` +
          `Not a compromise between them — an actual method that requires all three. ` +
          `Most fields are built on two organizing ideas. What would a field built on these three look like? ` +
          `Who would work in it, and what problems would only they be able to see?`,
        pushQs: ['What would this field study?', 'What tools would it use?', 'What would it call itself?']
      },
    ];

    const pool = [...pivots];
    // Pick 3 without repeats
    while (cards.length < 3 && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      cards.push(pool.splice(idx, 1)[0]);
    }
    return cards;
  }

  function renderThreeway(a, b, c, cards) {
    const area = document.getElementById('resultsArea');
    area.innerHTML = `
      <div class="regen-row">
        <div class="pair-label"><em>${a}</em> × <em>${b}</em> × <em style="color:var(--accent3)">${c}</em></div>
        <button class="regen-btn" onclick="collide()">↻ Different angle</button>
      </div>

      <div class="synthesis-card">
        <div class="synthesis-label">Three-way collision</div>
        <div class="synthesis-text">Three ideas in the same frame reveal connections that no two of them could. The triangle is usually more interesting than any of its sides.</div>
      </div>

      ${cards.map((card, i) => `
        <div class="result-card" id="rc${i}">
          <div class="result-type">${esc(card.type)}</div>
          <div class="result-text">${card.text}</div>
          <div class="result-footer">
            <div class="push-qs">
              ${(card.pushQs || []).map(q => `<div class="push-q" onclick="pushQ('${esc2(q)}', '${esc2(a)}', '${esc2(b)}')">${esc(q)}</div>`).join('')}
            </div>
            <div class="card-actions">
              <button class="card-btn" onclick="saveCard3(${i})">Save</button>
              <button class="card-btn" onclick="copyCard(${i})">Copy</button>
            </div>
          </div>
        </div>
      `).join('')}
    `;

    window._currentCards = cards;
    window._currentA = a;
    window._currentB = b;
    window._currentC = c;
    area.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function saveCard3(i) {
    const card = window._currentCards?.[i];
    if (!card) return;
    const text = card.text.replace(/<[^>]+>/g, '');
    saved.unshift({
      a: window._currentA, b: window._currentB, c: window._currentC,
      type: card.type, text
    });
    localStorage.setItem('ideaCollider2_saved', JSON.stringify(saved));
    renderSaved();
    const btn = document.querySelectorAll('.card-btn')[i * 2];
    if (btn) { const orig = btn.textContent; btn.textContent = 'Saved'; setTimeout(() => btn.textContent = orig, 1500); }
  }

  // ——————————————————————————————————————————————
  // The generative engine. This uses the specific context
  // the user provides to build observations, not just templates.
  // ——————————————————————————————————————————————

  function generate(a, b, ctx, mode) {
    const hasCtx = ctx.a1 || ctx.a2 || ctx.b1 || ctx.b2;

    // Build specific observations using context if available
    const aDesc = buildDesc(a, ctx.a1, ctx.a2);
    const bDesc = buildDesc(b, ctx.b1, ctx.b2);

    const cards = [];

    if (mode === 'connection') {
      cards.push(specificConnection(a, b, aDesc, bDesc, ctx, hasCtx));
      cards.push(sharedStructure(a, b, aDesc, bDesc, ctx));
      cards.push(hiddenDependency(a, b, aDesc, bDesc, ctx));
    }

    if (mode === 'tension') {
      cards.push(coreTension(a, b, aDesc, bDesc, ctx));
      cards.push(usefulContradiction(a, b, aDesc, bDesc, ctx));
      cards.push(whatGetsLost(a, b, ctx));
    }

    if (mode === 'hybrid') {
      cards.push(hybridPractice(a, b, aDesc, bDesc, ctx));
      cards.push(thirdThing(a, b, aDesc, bDesc, ctx));
    }

    if (mode === 'question') {
      cards.push(...generateQuestions(a, b, aDesc, bDesc, ctx));
    }

    if (mode === 'story') {
      cards.push(...generateStories(a, b, aDesc, bDesc, ctx));
    }

    // Add a synthesis card
    cards.unshift(synthesize(a, b, aDesc, bDesc, ctx, mode));

    return cards;
  }

  function buildDesc(name, unusual, problem) {
    const parts = [];
    if (unusual) parts.push(unusual);
    if (problem) parts.push(problem);
    return { name, unusual, problem, full: parts.join('; ') || null };
  }

  // ── angle tracking to avoid repeats ──
  const _used = {};
  function pick(key, pool) {
    if (!_used[key]) _used[key] = [];
    const avail = pool.map((_, i) => i).filter(i => !_used[key].includes(i));
    const choices = avail.length ? avail : pool.map((_, i) => i);
    const idx = choices[Math.floor(Math.random() * choices.length)];
    _used[key] = [...(_used[key] || []).slice(-2), idx];
    return pool[idx];
  }

  function synthesize(a, b, aDesc, bDesc, ctx, mode) {
    const intros = [
      aDesc.full && bDesc.full
        ? `<em>${cap(a)}</em> (${aDesc.full.toLowerCase()}) and <em>${cap(b)}</em> (${bDesc.full.toLowerCase()}) don't usually share a conversation.`
        : `<em>${cap(a)}</em> and <em>${cap(b)}</em> don't usually share a conversation.`,
      `Most people who work with <em>${a}</em> have never seriously thought about <em>${b}</em>, and vice versa.`,
      `Put <em>${a}</em> and <em>${b}</em> in the same frame and something shifts — not in either one, but in how you see both.`,
      `<em>${cap(a)}</em> and <em>${cap(b)}</em>: two different names for things that might be more entangled than they appear.`,
    ];
    const modeLines = {
      connection: [
        `The connection isn't metaphorical. Each one reveals something the other can't see from inside its own domain.`,
        `They illuminate each other. What's invisible in one becomes visible when you bring the other alongside it.`,
        `Held together, they describe something neither can describe alone.`,
      ],
      tension: [
        `They pull in opposite directions. That tension is usually where the useful things live.`,
        `They want different things from the same situation. That conflict is productive once you stop trying to resolve it.`,
        `The friction between them is information. Something true lives in the place where they disagree.`,
      ],
      hybrid: [
        `What would a practice look like that drew equally from both? Not a metaphor — an actual method.`,
        `A hybrid isn't a compromise. It's a third thing that neither one could become on its own.`,
        `The interesting question isn't which is better. It's what you can build that requires both.`,
      ],
      question: [
        `The most interesting questions about either one tend to come from the other's direction.`,
        `Putting them together doesn't give you answers — it gives you better questions, the kind that could actually be investigated.`,
        `The right question often comes from someone who doesn't belong to either domain.`,
      ],
      story: [
        `There's a story here, and probably more than one.`,
        `The collision suggests a character: someone who lives at the intersection of both and can't fully explain why.`,
        `The interesting fiction isn't about either one — it's about what happens when someone tries to live inside both at once.`,
      ],
    };
    const intro = pick(`synth_intro_${a}_${b}`, intros);
    const outro = pick(`synth_mode_${mode}`, modeLines[mode] || modeLines.connection);
    return { isSynthesis: true, text: `${intro} ${outro}` };
  }

  function specificConnection(a, b, aDesc, bDesc, ctx) {
    const type = 'The specific connection';
    const ctx_a = aDesc.unusual ? `You said <em>${a}</em> "${aDesc.unusual.toLowerCase()}." ` : '';
    const ctx_b = bDesc.unusual ? `You said <em>${b}</em> "${bDesc.unusual.toLowerCase()}." ` : '';
    const angles = [
      {
        text: ctx_a + ctx_b +
          (aDesc.unusual && bDesc.unusual
            ? `Both of those properties describe the same underlying situation: something that operates below the level where normal intervention lands. The place where you'd expect to apply force turns out to be the wrong place. The leverage, in both cases, is somewhere else — quieter, less obvious, usually upstream of where people are looking.`
            : `The connection between <em>${a}</em> and <em>${b}</em> isn't superficial. Both describe systems where the visible layer is a proxy for something less visible that actually drives outcomes. You can work at the proxy level and get results — temporarily. But the deeper thing reasserts itself. The practitioners who understand both have learned to look for the less visible layer first.`),
        pushQs: ['Where does the leverage actually live?', 'What would it mean to intervene at the right level?', 'Who already works at this intersection?']
      },
      {
        text: `The interesting thing about <em>${a}</em> and <em>${b}</em> is that experts in each tend to misread the other. ` +
          (ctx_a ? ctx_a : '') +
          `Someone who understands <em>${a}</em> deeply will look at <em>${b}</em> and see the wrong problem — ` +
          `not because they're wrong in general, but because their expertise gives them a specific blind spot. ` +
          `The flip side: naive questions from the wrong domain are often exactly the right questions, ` +
          `because they come without the assumptions that stop specialists from asking them.`,
        pushQs: ['What does expertise in one hide about the other?', 'What naive question would be most useful?', 'Who asks the right questions here?']
      },
      {
        text: `<em>${cap(a)}</em> and <em>${cap(b)}</em> share a timing problem. ` +
          `Both are most legible at the wrong moment: you understand them fully only after the fact, ` +
          `when the conditions that generated the outcome are already gone. ` +
          (ctx_b ? `You noted ${b} "${bDesc.unusual.toLowerCase()}" — that's a timing signature. ` : '') +
          `This is not just an epistemological inconvenience. It means the people making decisions in real time ` +
          `are always working with incomplete models of both. ` +
          `The question is how much that matters, and in which direction it distorts things.`,
        pushQs: ['What do you lose by knowing this only after the fact?', 'How do practitioners compensate?', 'What signals are available in real time?']
      },
      {
        text: `Here's a test: take the core logic of <em>${a}</em> and apply it, literally, to <em>${b}</em>. ` +
          `Not as a metaphor — as an actual analytical frame. ` +
          (ctx_a ? `If ${a} "${aDesc.unusual.toLowerCase()}", then what in ${b} has that same property? ` : `What in ${b} behaves the way ${a} behaves? `) +
          `The places where the analogy holds exactly are interesting. ` +
          `The places where it breaks down are more interesting — ` +
          `because the breakdown tells you something precise about where the two systems actually differ.`,
        pushQs: ['Where does the analogy hold exactly?', 'Where does it break, and why?', 'What does the breakdown reveal?']
      },
      {
        text: `<em>${cap(a)}</em> and <em>${cap(b)}</em> both have the property of being obvious in retrospect and invisible in real time. ` +
          `Once you've seen how they interact, you can't unsee it. ` +
          `Before that, the connection seems forced — the kind of thing that sounds interesting at a conference but doesn't cash out. ` +
          (ctx_b ? `The thing you said about ${b} — "${bDesc.unusual.toLowerCase()}" — ` +
          `is a clue that there's something real here, not just an analogy. ` : '') +
          `The test for whether a cross-domain connection is real: does it generate predictions? ` +
          `If what you know about ${a} lets you predict something about ${b} that ${b}'s own practitioners would miss, it's real.`,
        pushQs: ['What would it predict?', 'Has it already predicted something?', 'How would you test it?']
      }
    ];
    const { text, pushQs } = pick(`conn_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function sharedStructure(a, b, aDesc, bDesc, ctx) {
    const type = 'Shared failure mode';
    const angles = [
      {
        text: (aDesc.problem && bDesc.problem
          ? `${cap(a)} fails when "${aDesc.problem.toLowerCase()}." ${cap(b)} fails when "${bDesc.problem.toLowerCase()}." Same root: a system that optimizes for the conditions it was built in, then finds those conditions have changed, and can't adapt because the adaptations themselves were optimized away. Understanding how one collapses is almost certainly useful for preventing the other from collapsing the same way.`
          : `Both <em>${a}</em> and <em>${b}</em> tend to fail at scale in the same direction: they work beautifully in small, legible environments and become fragile exactly when they need to be robust. The conditions that made them successful are the conditions that make it hard to see the failure coming.`),
        pushQs: ["What's the early warning sign?", "What prevents the adaptation?", "What's the smallest version of the failure?"]
      },
      {
        text: (aDesc.problem
          ? `${cap(a)}'s characteristic failure — "${aDesc.problem.toLowerCase()}" — appears in <em>${b}</em> too, just under different names. `
          : `<em>${cap(a)}</em> and <em>${cap(b)}</em> fail in similar ways, even though practitioners of each would describe the failure completely differently. `) +
          `The pattern: a system that works well inside a narrow band of conditions mistakes that band for the full space of possibilities. ` +
          `When conditions shift, the system doesn't adapt — it fails suddenly, in ways that seem inexplicable from inside. ` +
          `The people who saw it coming were usually people who had seen the same failure in a different domain.`,
        pushQs: ['What does the failure look like from inside?', 'Who already saw this coming?', 'What would adaptation have required?']
      },
      {
        text: `The brittleness in both <em>${a}</em> and <em>${b}</em> comes from the same source: ` +
          `the most robust-looking part is usually the first thing to fail. ` +
          `What makes it look robust — its apparent stability, its track record, its legibility — ` +
          `is exactly what makes the failure surprising. ` +
          (bDesc.problem ? `You noted ${b} "${bDesc.problem.toLowerCase()}" — that's the brittleness showing through before the failure arrives. ` : '') +
          `The hardest thing about this kind of failure is that the warning signs look like strengths until they don't.`,
        pushQs: ["What looks most robust right now?", "What's the stress test that would reveal the brittleness?", "Who benefits from not looking?"]
      },
      {
        text: `Both <em>${a}</em> and <em>${b}</em> share what might be called the expertise trap: ` +
          `the more skilled you are inside the domain, the harder it is to see the domain's characteristic failure mode coming. ` +
          `Expertise optimizes for the dominant problem. It doesn't prepare you for the second-order consequences ` +
          `of solving that problem really well. ` +
          (aDesc.problem ? `${cap(a)}'s failure "${aDesc.problem.toLowerCase()}" is a second-order consequence. ` : '') +
          `The failures that look inexplicable are usually just success taken past its useful range.`,
        pushQs: ["What does success here set up?", "What can outsiders see that insiders can't?", "When does expertise become a liability?"]
      }
    ];
    const { text, pushQs } = pick(`struct_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function hiddenDependency(a, b, aDesc, bDesc, ctx) {
    const type = 'The hidden dependency';
    const angles = [
      {
        text: `<em>${cap(b)}</em> requires something like <em>${a}</em> to function, but the dependency is invisible in ordinary operation — ` +
          `it only becomes visible when <em>${a}</em> is absent or damaged. ` +
          (aDesc.unusual ? `The fact that ${a} "${aDesc.unusual.toLowerCase()}" is exactly what makes it invisible as infrastructure — you don't notice what happens quietly. ` : '') +
          `The question worth asking: what in <em>${b}</em> would stop working, or work very differently, if <em>${a}</em> degraded over the next decade? Nobody is tracking that.`,
        pushQs: ["What's already degrading?", "Who should be tracking this?", "What's the last time it was visible in its absence?"]
      },
      {
        text: `<em>${cap(a)}</em> is the commons that <em>${b}</em> draws on without accounting for. ` +
          `Commons problems are invisible until the commons is gone — ` +
          `at which point everything that depended on it fails simultaneously, ` +
          `and everyone is surprised because nobody was measuring the right thing. ` +
          (bDesc.unusual ? `${cap(b)} "${bDesc.unusual.toLowerCase()}" — which makes it a heavy commons-user, not a commons producer. ` : '') +
          `The incentive to invest in <em>${a}</em> is weak because the return is diffuse. ` +
          `The incentive to consume it is strong because the cost is shared. Classic.`,
        pushQs: ["Who's consuming without contributing?", "What would investment in the commons look like?", "What's the tipping point?"]
      },
      {
        text: `<em>${cap(b)}</em> treats <em>${a}</em> as a substrate — ` +
          `the thing it runs on rather than the thing it thinks about. ` +
          `Substrates are invisible by design; the whole point is that they don't require attention. ` +
          `But when a substrate changes, everything built on it changes too, ` +
          `in ways that are hard to predict because the builders never thought about the substrate. ` +
          (aDesc.unusual ? `${cap(a)} "${aDesc.unusual.toLowerCase()}" — which means the substrate is less stable than it looks. ` : '') +
          `The question is whether <em>${b}</em>'s practitioners know what they're standing on.`,
        pushQs: [`Does ${b} know what it's standing on?`, "What happens when the substrate shifts?", "Who is watching the substrate?"]
      },
      {
        text: `At some point in the past, <em>${a}</em> and <em>${b}</em> were more visibly connected — ` +
          `the dependency was legible, tracked, managed. ` +
          `Then one of two things happened: either the connection was severed (and the dependency became a vulnerability) ` +
          `or the connection became so reliable that it dropped below the threshold of attention. ` +
          `The second is more dangerous. Invisible reliability is what breaks catastrophically. ` +
          (bDesc.problem ? `${cap(b)} "${bDesc.problem.toLowerCase()}" — which is usually what happens when invisible reliability finally fails. ` : '') +
          `When did these two stop being tracked together?`,
        pushQs: ["When did they stop being tracked together?", "What would reconnecting the tracking look like?", "Who remembers the original dependency?"]
      }
    ];
    const { text, pushQs } = pick(`dep_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function coreTension(a, b, aDesc, bDesc, ctx) {
    const type = 'The core tension';
    const angles = [
      {
        text: (aDesc.unusual && bDesc.unusual
          ? `<em>${cap(a)}</em> "${aDesc.unusual.toLowerCase()}" — which means it resists being frozen in place. <em>${cap(b)}</em> "${bDesc.unusual.toLowerCase()}" — which means it needs stable ground. Put them together and they're immediately in conflict: one requires change as a condition of its existence; the other requires stability. You can't resolve this. But you can design around it — and designs that account for the tension are more robust than designs that pretend it doesn't exist.`
          : `<em>${cap(a)}</em> and <em>${cap(b)}</em> want different things from the same system. The systems that handle both tend to be layered: fast and responsive at the surface, slow and stable at the core. Most systems are poorly layered — which is why they fail in predictable ways when the balance shifts.`),
        pushQs: ['What does the layered version look like?', 'Which side tends to win? At what cost?', 'When does the tension become productive?']
      },
      {
        text: `The tension between <em>${a}</em> and <em>${b}</em> is a resource allocation problem: ` +
          `any investment in one comes at a cost to the other, ` +
          `and the right balance shifts depending on context. ` +
          `The mistake most systems make is optimizing for one at the expense of the other ` +
          `during a period when the dominant problem rewards that choice — ` +
          `then finding themselves with no capacity for the other when conditions change. ` +
          (aDesc.unusual ? `${cap(a)} "${aDesc.unusual.toLowerCase()}" makes it the more volatile of the two, which means it tends to dominate attention in a crisis. ` : '') +
          `The question isn't which matters more. It's what the right ratio is, right now, ` +
          `and whether anyone is tracking it.`,
        pushQs: ["What's the current ratio?", "What would rebalancing require?", "What's the cost of the current imbalance?"]
      },
      {
        text: `<em>${cap(a)}</em> and <em>${b}</em> operate on different timescales, and the tension is mostly about that. ` +
          `${cap(a)} is a slow variable — it changes over years or decades. ` +
          `${cap(b)} is a fast variable — it responds in days or weeks. ` +
          `Fast variables tend to dominate short-term decisions. Slow variables tend to determine long-term outcomes. ` +
          `The classic failure: optimizing fast variables in a way that slowly degrades the slow ones, ` +
          `until the slow ones reach a threshold and the fast variable can no longer compensate. ` +
          `This is not unusual. It's the dominant mode of institutional failure.`,
        pushQs: ["What's the slow variable that's being degraded?", "What would slow-variable thinking look like here?", "When does the threshold arrive?"]
      },
      {
        text: `The tension between <em>${a}</em> and <em>${b}</em> is generative rather than paralyzing — ` +
          `but only if you hold both in view at the same time rather than resolving it in favor of one. ` +
          `Most attempts to resolve this tension choose a winner, then spend energy defending the choice. ` +
          `The more interesting approach: use the tension as a diagnostic. ` +
          (bDesc.problem ? `When ${b} fails at "${bDesc.problem.toLowerCase()}", that's usually a sign the tension was resolved prematurely. ` : '') +
          `When both sides are uncomfortable with a proposed solution, that's often evidence the solution is correct.`,
        pushQs: ["What would it look like to hold both?", "What solution would make both sides uncomfortable?", "Where has this tension been productive before?"]
      }
    ];
    const { text, pushQs } = pick(`tension_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function usefulContradiction(a, b, aDesc, bDesc, ctx) {
    const type = 'The useful contradiction';
    const angles = [
      {
        text: `Taken seriously, <em>${b}</em> calls into question something <em>${a}</em> depends on — ` +
          `not to destroy it, ` + (aDesc.full ? `${a} (${aDesc.full.toLowerCase()}) is load-bearing — ` : '') +
          `but to find the assumption that's been treated as bedrock when it isn't. ` +
          `The question <em>${b}</em> forces: under what conditions does the core logic of <em>${a}</em> actually hold? ` +
          `Mapping the boundary conditions doesn't weaken <em>${a}</em>. It makes it precise — ` +
          `which is what you need before you can extend it.`,
        pushQs: ["What's the hidden assumption?", `Where does the logic of ${a} stop holding?`, "What becomes possible once you name the boundary?"]
      },
      {
        text: `<em>${cap(a)}</em> and <em>${cap(b)}</em> are in contradiction — ` +
          `but the contradiction is useful rather than fatal. ` +
          `A contradiction that you've named is a tool. ` +
          `A contradiction you haven't named is just confusion. ` +
          (bDesc.unusual ? `${cap(b)} "${bDesc.unusual.toLowerCase()}" — that's a direct challenge to something ${a} assumes is stable. ` : '') +
          `The productive move isn't to resolve the contradiction (pick one, discard the other) ` +
          `or to dissolve it (claim they're not really contradictory). ` +
          `It's to find the question the contradiction is pointing at.`,
        pushQs: ["What question is the contradiction pointing at?", "What breaks if you take both seriously?", "Who benefits from not resolving this?"]
      },
      {
        text: `The assumption that <em>${a}</em> makes about <em>${b}</em> — ` +
          `the implicit one, the one that's never stated because it seems obvious — ` +
          `turns out to be wrong in an interesting way. ` +
          (aDesc.full ? `If ${a} "${aDesc.full.toLowerCase()}", then it's assuming ${b} is stable enough to take for granted. ` : '') +
          `When that assumption breaks, everything built on it has to be rebuilt. ` +
          `The question is not whether the assumption breaks — it does, eventually — ` +
          `but whether you find out before or after you need the structure it was supporting.`,
        pushQs: ["What's the implicit assumption?", "When does it break?", "What's built on top of it?"]
      }
    ];
    const { text, pushQs } = pick(`contra_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function whatGetsLost(a, b, ctx) {
    const type = 'What each obscures about the other';
    const angles = [
      {
        text: `Framing things in terms of <em>${a}</em> makes certain questions obvious and certain questions invisible. Same for <em>${b}</em>. ` +
          `When you're inside either frame, you can't easily see what the other frame sees. ` +
          `The interesting question isn't which frame is right — it's: what becomes visible when you hold both simultaneously, ` +
          `even though they're not fully compatible? Binocular vision works because two slightly different images, superimposed, produce depth. ` +
          `Two partially incompatible frames do something similar to understanding.`,
        pushQs: [`What does ${a} make invisible?`, `What does ${b} make invisible?`, "What only appears in the gap?"]
      },
      {
        text: `<em>${cap(a)}</em> practitioners have a word for the phenomenon — ` +
          `they just don't know that's what they're describing when they use it. ` +
          `<em>${cap(b)}</em> practitioners have a different word for the same phenomenon. ` +
          `The two communities probably don't read each other's literature. ` +
          `So the same insight gets rediscovered repeatedly, in isolated silos, ` +
          `and each silo thinks it's doing something novel. ` +
          `The lost thing is the conversation that would let them build on each other instead of around each other.`,
        pushQs: ["What's the rediscovered insight?", "What would the conversation look like?", "Who is best positioned to start it?"]
      },
      {
        text: `The language of <em>${a}</em> makes <em>${b}</em> look like a special case. ` +
          `The language of <em>${b}</em> makes <em>${a}</em> look like a special case. ` +
          `Both framings are partially right and partially distorting. ` +
          `What gets lost in each is the same thing: the aspect of the other that doesn't translate cleanly ` +
          `into the dominant vocabulary. ` +
          `That untranslatable residue is usually the most interesting part. ` +
          `The question is: what would you have to give up — in terms of precision, in terms of clarity — ` +
          `to hold both vocabularies at once?`,
        pushQs: ["What's the untranslatable residue?", "What would a combined vocabulary require?", "What clarity would you lose? What clarity would you gain?"]
      }
    ];
    const { text, pushQs } = pick(`lost_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function hybridPractice(a, b, aDesc, bDesc, ctx) {
    const type = 'The hybrid practice';
    const angles = [
      {
        text: (aDesc.full && bDesc.full
          ? `A practice that takes <em>${a}</em> seriously (${aDesc.full.toLowerCase()}) and applies <em>${b}</em>'s organizing logic (${bDesc.full.toLowerCase()}): it would look strange from inside either field. The people most likely to invent it are probably not specialists in either — they're someone who stumbled into both from an odd angle and noticed what the specialists couldn't see because they knew too much.`
          : `The hybrid isn't a metaphor — a metaphor leaves both things intact. A real hybrid changes both. <em>${cap(a)}</em> practiced through the methods of <em>${b}</em> would no longer be recognizable as either. The question is what it would gain that neither has alone — and what it would have to give up.`) +
          ` What would its practitioners actually do day to day?`,
        pushQs: ["What would its methods look like?", "What would it be called?", "What problem would it solve that neither can?"]
      },
      {
        text: `The hybrid practice already exists, probably. It just hasn't been named yet. ` +
          `Somewhere there are people who work at the intersection of <em>${a}</em> and <em>${b}</em> ` +
          `and have independently converged on similar approaches. ` +
          `They probably don't know about each other. ` +
          (aDesc.unusual ? `The fact that ${a} "${aDesc.unusual.toLowerCase()}" is likely one of the things they all discovered first, ` +
          `because it's the thing that makes the standard ${a} approaches inadequate. ` : '') +
          `The hybrid practice is probably more practical than it looks from outside, ` +
          `because it was invented by people solving real problems, not by people theorizing about interesting connections.`,
        pushQs: ["Where does this practice already exist, unnamed?", "Who's already doing it?", "What would naming it change?"]
      },
      {
        text: `Designing a tool that requires both <em>${a}</em> and <em>${b}</em> to understand: ` +
          `what would that look like? ` +
          `Not a tool that serves both communities separately, but one that is only useful ` +
          `if you hold both frames simultaneously. ` +
          (bDesc.full ? `Given that ${b} "${bDesc.full.toLowerCase()}", the tool would need to account for that — ` +
          `which immediately rules out most standard ${a} approaches. ` : '') +
          `The constraint is a feature: a tool that requires synthesis to use ` +
          `is a tool that teaches synthesis as a side effect of using it.`,
        pushQs: ["What would this tool do?", "Who would use it?", "What would it teach people who used it?"]
      }
    ];
    const { text, pushQs } = pick(`hybrid_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function thirdThing(a, b, aDesc, bDesc, ctx) {
    const type = 'The third thing they point toward';
    const angles = [
      {
        text: `<em>${cap(a)}</em> and <em>${cap(b)}</em> aren't pointing at each other — ` +
          `they're both pointing at a third thing that neither can quite name from inside its own domain. ` +
          (aDesc.unusual || bDesc.unusual
            ? `${aDesc.unusual ? `The fact that ${a} "${aDesc.unusual.toLowerCase()}"` : ''} ` +
              `${aDesc.unusual && bDesc.unusual ? 'and ' : ''}` +
              `${bDesc.unusual ? `the fact that ${b} "${bDesc.unusual.toLowerCase()}"` : ''} ` +
              `— both are symptoms of something neither concept fully captures. ` : '') +
          `The third thing usually doesn't have a good name yet. That's not a problem — it's an invitation. ` +
          `What would you call the thing that <em>${a}</em> and <em>${b}</em> are both trying to describe?`,
        pushQs: ["What is the third thing?", "What would naming it change?", "Who else is circling this without naming it?"]
      },
      {
        text: `The overlap between <em>${a}</em> and <em>${b}</em> isn't the interesting part. ` +
          `The interesting part is the shadow — the region that neither covers, ` +
          `but that you can only locate by triangulating from both. ` +
          `That shadow region is usually where the unrecognized problems are. ` +
          `It's also where the unrecognized opportunities are. ` +
          `The people who find these opportunities first are almost always people ` +
          `who had reasons to look at both ${a} and ${b} and noticed what fell between them.`,
        pushQs: ["What's in the shadow region?", "Who has reasons to look at both?", "What unrecognized problem lives there?"]
      },
      {
        text: `If you had to name the field that would eventually synthesize <em>${a}</em> and <em>${b}</em> — ` +
          `the discipline that doesn't exist yet, but that would treat both as special cases of a more general thing — ` +
          `what would it study? ` +
          (aDesc.full ? `${cap(a)} (${aDesc.full.toLowerCase()}) suggests it would have to account for processes that ` +
          `operate below normal observational resolution. ` : '') +
          (bDesc.full ? `${cap(b)} (${bDesc.full.toLowerCase()}) suggests it would have to handle ` +
          `systems that resist stable definition. ` : '') +
          `The field that handles both probably has more practical applications than either one alone.`,
        pushQs: ["What would this field study?", "What would its methods look like?", "Who would fund it and why?"]
      }
    ];
    const { text, pushQs } = pick(`third_${a}_${b}`, angles);
    return { type, text, pushQs };
  }

  function generateQuestions(a, b, aDesc, bDesc, ctx) {
    const pool = [
      {
        type: 'The question that matters most',
        text: `Not "how are ${a} and ${b} related?" — that's too broad to answer usefully. ` +
          (aDesc.full
            ? `Given that ${a} "${aDesc.full.toLowerCase()}", the specific question worth asking is: what in ${b}'s domain has the same property, and does it behave the same way, or differently, and why? `
            : `The question that matters: what would you have to believe about ${b} for ${a}'s logic to apply to it cleanly? And is that belief true? `) +
          `That's the question that could actually be investigated, not just thought about.`,
        pushQs: ['How would you investigate this?', 'What would falsify it?', 'Who would care about the answer?']
      },
      {
        type: 'The historical question',
        text: `Before <em>${b}</em> existed as a named concept, how did people relate to what it describes? ` +
          `And what happened to those relationships when <em>${b}</em> got named and formalized? Something was gained. Something was lost. ` +
          (aDesc.full ? `${cap(a)} (${aDesc.full.toLowerCase()}) might be one of the things that got reclassified when ${b} became a category — which would explain why they feel related but keep slipping out of each other's grasp. ` : '') +
          `The question is what the reclassification obscured.`,
        pushQs: ['What got reclassified?', 'What was the cost of naming?', 'What was invisible before the word existed?']
      },
      {
        type: 'The design question',
        text: `If you were designing <em>${b}</em> from scratch, knowing everything we know about <em>${a}</em>, ` +
          (bDesc.unusual ? `and taking seriously that ${b} "${bDesc.unusual.toLowerCase()}", ` : '') +
          `what would you do differently? ` +
          `The gap between "what we have" and "what this question suggests" is usually where the most interesting work is. ` +
          `Most people haven't asked this question because they're inside ${b} and ${a} seems like a different subject. ` +
          `The fact that it seems like a different subject is exactly why the answer would be surprising.`,
        pushQs: ['What would you change first?', 'Who would resist the change?', 'What does this question assume?']
      },
      {
        type: 'The measurement question',
        text: `What are we not measuring about <em>${a}</em> because <em>${b}</em> doesn't give us the right tools to measure it? ` +
          `And vice versa? ` +
          `The things that go unmeasured don't stop mattering — they just stop being legible. ` +
          (aDesc.unusual ? `${cap(a)} "${aDesc.unusual.toLowerCase()}" — which almost certainly means it's being measured at the wrong resolution or in the wrong units. ` : '') +
          `The question isn't just what to measure but what measurement presupposes, ` +
          `and whether those presuppositions are accurate.`,
        pushQs: ["What's going unmeasured?", 'What would the right measurement tool look like?', 'What would you find if you measured it?']
      },
      {
        type: 'The scale question',
        text: `The relationship between <em>${a}</em> and <em>${b}</em> probably changes at different scales — ` +
          `they interact differently at the individual level than at the institutional level, ` +
          `differently locally than globally. ` +
          (bDesc.unusual ? `${cap(b)} "${bDesc.unusual.toLowerCase()}" — that property is probably scale-dependent. ` : '') +
          `The question worth asking: at what scale is the relationship between them most consequential? ` +
          `And is that the scale where people are currently paying attention?`,
        pushQs: ['At what scale does this matter most?', 'What changes at scale?', 'Is anyone looking at the right scale?']
      },
    ];
    // Pick 3 without repeating
    const picked = [];
    const usedIdxs = [];
    while (picked.length < 3 && usedIdxs.length < pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      if (!usedIdxs.includes(idx)) { usedIdxs.push(idx); picked.push(pool[idx]); }
    }
    return picked;
  }

  function generateStories(a, b, aDesc, bDesc, ctx) {
    const pool = [
      {
        type: 'Story seed: the expert in the wrong domain',
        text: `Someone who understands <em>${b}</em> deeply ` +
          (bDesc.full ? `— specifically, "${bDesc.full.toLowerCase()}" — ` : '') +
          `is asked to solve a problem everyone assumes belongs to <em>${a}</em>. ` +
          `They find the solution quickly, because from their angle, it's obvious. ` +
          `But they can't convince anyone, because the solution comes from the wrong domain. ` +
          `The story is about whether a true answer can survive being expressed in an unfamiliar language.`,
        pushQs: ['What do they lose?', 'What do they gain?', 'Does the solution ever land?']
      },
      {
        type: 'Story seed: what gets lost in translation',
        text: `Two people — one who thinks in terms of <em>${a}</em>, one in terms of <em>${b}</em>. ` +
          (aDesc.unusual ? `The first: someone for whom ${a} "${aDesc.unusual.toLowerCase()}" is obvious, a fact of life. ` : '') +
          (bDesc.unusual ? `The second: someone for whom ${b} "${bDesc.unusual.toLowerCase()}" is the same kind of obvious. ` : '') +
          `They're trying to solve the same problem. They keep almost understanding each other. ` +
          `The story is about the gap between almost and actually, and what — if anything — can bridge it.`,
        pushQs: ['What do they never quite say?', 'What would bridging the gap cost each of them?', 'Is the gap closeable?']
      },
      {
        type: 'Story seed: the person who crossed over',
        text: `Someone trained in <em>${a}</em> spends years working in <em>${b}</em>. ` +
          `They become genuinely good at ${b}. ` +
          `Then they go back to ${a} — ` +
          `and find that they can no longer think about it the way they used to. ` +
          (aDesc.problem ? `The thing that ${a} "${aDesc.problem.toLowerCase()}" — they can see it now, clearly, ` +
          `in a way they couldn't before. ` : '') +
          `The story is about what you gain by crossing over and what you lose, ` +
          `and whether you can ever fully belong to either side again.`,
        pushQs: ['What do they see that others miss?', 'What do they lose by crossing?', 'Can they go back?']
      },
      {
        type: "Story seed: the system that worked until it didn't",
        text: `A system built on the assumption that <em>${a}</em> and <em>${b}</em> could be kept separate. ` +
          `For years, that assumption held. The system worked well — ` +
          (bDesc.unusual ? `even given that ${b} "${bDesc.unusual.toLowerCase()}", ` : '') +
          `the separation was maintained through careful management. ` +
          `Then one day, the management required to maintain the separation exceeded the capacity of the system to provide it. ` +
          `The failure wasn't dramatic. It was quiet. The story is about what happens in the silence before anyone admits it.`,
        pushQs: ['What was the first sign?', 'Who noticed and said nothing?', 'What would have been required to prevent it?']
      },
      {
        type: 'Story seed: the thing that survived',
        text: `When everything that depended on the connection between <em>${a}</em> and <em>${b}</em> collapsed, ` +
          `one thing survived. ` +
          `The story is about what that thing was, and why it was the one that survived, ` +
          `and what it means that it was that one and not another. ` +
          (aDesc.full ? `The surviving thing probably had the property that ${a} "${aDesc.full.toLowerCase()}" ` +
          `— which turned out to be a source of resilience no one had thought to plan for. ` : '') +
          `Resilience is usually accidental. That's what makes it interesting to write about.`,
        pushQs: ['What survived?', 'Why that one?', 'What does the survival reveal about what was lost?']
      },
    ];
    const picked = [];
    const usedIdxs = [];
    while (picked.length < 2 && usedIdxs.length < pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      if (!usedIdxs.includes(idx)) { usedIdxs.push(idx); picked.push(pool[idx]); }
    }
    return picked;
  }

  // ——————————————————————————————————————————————
  // Rendering
  // ——————————————————————————————————————————————

  function render(a, b, results) {
    const area = document.getElementById('resultsArea');
    const synthesis = results[0];
    const cards = results.slice(1);

    area.innerHTML = `
      <div class="regen-row">
        <div class="pair-label"><em>${a}</em> × <em>${b}</em></div>
        <button class="regen-btn" onclick="collide()">↻ Different angle</button>
      </div>

      <div class="synthesis-card">
        <div class="synthesis-label">Reading the collision</div>
        <div class="synthesis-text">${synthesis.text}</div>
      </div>

      ${cards.map((c, i) => `
        <div class="result-card" id="rc${i}">
          <div class="result-type">${esc(c.type)}</div>
          <div class="result-text">${c.text}</div>
          <div class="result-footer">
            <div class="push-qs">
              ${(c.pushQs || []).map(q => `<div class="push-q" onclick="pushQ('${esc2(q)}', '${esc2(a)}', '${esc2(b)}')">${esc(q)}</div>`).join('')}
            </div>
            <div class="card-actions">
              <button class="card-btn" onclick="saveCard(${i})">Save</button>
              <button class="card-btn" onclick="copyCard(${i})">Copy</button>
            </div>
          </div>
        </div>
      `).join('')}
    `;

    window._currentCards = cards;
    window._currentA = a;
    window._currentB = b;
    area.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function pushQ(q, a, b) {
    document.getElementById('pqTitle').textContent = q;
    document.getElementById('pqPair').textContent = `${a} × ${b}`;
    document.getElementById('pqArea').value = '';
    document.getElementById('pqOverlay').classList.add('open');
    setTimeout(() => document.getElementById('pqArea').focus(), 50);
  }

  function closePQ(e) {
    if (!e || e.target === document.getElementById('pqOverlay')) {
      document.getElementById('pqOverlay').classList.remove('open');
    }
  }

  function saveCard(i) {
    const c = window._currentCards?.[i];
    if (!c) return;
    const text = c.text.replace(/<[^>]+>/g, '');
    saved.unshift({
      a: window._currentA, b: window._currentB,
      type: c.type, text,
      saved: new Date().toLocaleString()
    });
    if (saved.length > 50) saved.pop();
    localStorage.setItem('ideaCollider2_saved', JSON.stringify(saved));
    renderSaved();
    const btn = event.target;
    const orig = btn.textContent;
    btn.textContent = 'Saved ✓';
    setTimeout(() => btn.textContent = orig, 1500);
  }

  function copyCard(i) {
    const c = window._currentCards?.[i];
    if (!c) return;
    const text = `${c.type}\n${c.text.replace(/<[^>]+>/g, '')}`;
    navigator.clipboard?.writeText(text).then(() => {
      const btn = event.target;
      const orig = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(() => btn.textContent = orig, 1500);
    });
  }

  function renderSaved() {
    const sec = document.getElementById('savedSection');
    const list = document.getElementById('savedList');
    if (!saved.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    list.innerHTML = saved.map((s, i) => {
      const pair = s.c ? `${s.a} × ${s.b} × ${s.c}` : `${s.a} × ${s.b}`;
      return `<div class="saved-item">
        <div style="flex:1">
          <div class="saved-pair">${pair} — ${esc(s.type)}</div>
          <div class="saved-text">${esc(s.text)}</div>
        </div>
        <button class="del-btn" onclick="del(${i})">×</button>
      </div>`;
    }).join('');
  }

  function del(i) { saved.splice(i,1); localStorage.setItem('ideaCollider2_saved', JSON.stringify(saved)); renderSaved(); }

  function esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function esc2(s) {
    return String(s||'').replace(/'/g,"\\'").replace(/"/g,'&quot;');
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // Enter key
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.target.id === 'idea1' || e.target.id === 'idea2')) showContext();
    if (e.key === 'Enter' && e.target.closest('#contextSection')) {
      if (e.ctrlKey || e.metaKey) collide();
    }
  });