const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  let W, H;
  let stars = [];
  let shootingStars = [];
  let thoughts = [];
  let frame = 0;

  // Fragments — small observations, not instructions, not wisdom.
  // Just things worth noticing.
  const fragments = [
    "Every star you can see died before you were born.",
    "Light takes eight minutes to reach us from the sun.",
    "The same atoms have been here since the beginning.",
    "Nothing in the universe is stationary.",
    "We are made of the remnants of other stars.",
    "The Milky Way contains more stars than grains of sand on all Earth's beaches.",
    "Somewhere right now it is completely dark and completely silent.",
    "Most of space is not empty — it is full of things we cannot see.",
    "Time passes differently at different distances from mass.",
    "The universe is older than any mind that has tried to understand it.",
    "What we call darkness is just the absence of what our eyes can detect.",
    "Some of these stars no longer exist. We just haven't received the news yet.",
    "The light reaching you from the furthest star left before humans existed.",
    "Everything you see in the sky is history, not news.",
    "A neutron star contains more mass than the sun in a space the size of a city.",
    "The universe appears to be accelerating away from itself.",
    "There are more stars than words ever spoken by all humans combined.",
    "The moon moves a little further away from Earth every year.",
    "We have explored less of the ocean floor than we have of the Moon.",
    "An electron can be in two places at once until you look.",
    "The longest silence is in deep space, between galaxies.",
    "In four billion years, the Andromeda galaxy will collide with ours.",
    "Every sunrise is a rotation, not a rising.",
    "The universe is mostly hydrogen with a little helium and a trace of everything else.",
    "You have never touched anything. Electrons repel before contact.",
    "Radio waves from Earth's first broadcasts are now 100 light-years away.",
    "The void between stars is not nothing — it has texture, temperature, history.",
    "What we see is what was, not what is.",
    "Every moment passes through here exactly once.",
    "To exist at all is statistically extraordinary.",
  ];

  let fragmentIndex = Math.floor(Math.random() * fragments.length);

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    generateStars();
  }

  function rand(min, max) { return min + Math.random() * (max - min); }
  function randInt(min, max) { return Math.floor(rand(min, max)); }

  function generateStars() {
    stars = [];
    const count = Math.floor((W * H) / 1800);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.2, 1.4),
        brightness: rand(0.2, 1),
        twinkleSpeed: rand(0.003, 0.012),
        twinkleOffset: rand(0, Math.PI * 2),
        color: randomStarColor()
      });
    }
  }

  function randomStarColor() {
    const r = Math.random();
    if (r < 0.1) return { r: 160, g: 180, b: 255 }; // blue-white
    if (r < 0.25) return { r: 200, g: 210, b: 255 }; // blue
    if (r < 0.5) return { r: 255, g: 255, b: 240 }; // white-yellow
    if (r < 0.75) return { r: 255, g: 240, b: 200 }; // yellow
    if (r < 0.9) return { r: 255, g: 210, b: 180 }; // orange
    return { r: 255, g: 160, b: 150 }; // red
  }

  function drawSky() {
    // Deep sky gradient
    const grad = ctx.createRadialGradient(W/2, H*0.3, 0, W/2, H/2, Math.max(W,H)*0.8);
    grad.addColorStop(0, '#060a18');
    grad.addColorStop(0.4, '#030810');
    grad.addColorStop(1, '#000005');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Faint Milky Way band
    const mw = ctx.createLinearGradient(0, H*0.2, W, H*0.8);
    mw.addColorStop(0, 'rgba(100,120,200,0)');
    mw.addColorStop(0.3, 'rgba(100,120,200,0.03)');
    mw.addColorStop(0.5, 'rgba(140,160,220,0.05)');
    mw.addColorStop(0.7, 'rgba(100,120,200,0.03)');
    mw.addColorStop(1, 'rgba(100,120,200,0)');
    ctx.fillStyle = mw;
    ctx.fillRect(0, 0, W, H);
  }

  function drawStars() {
    stars.forEach(s => {
      const twinkle = Math.sin(frame * s.twinkleSpeed + s.twinkleOffset);
      const alpha = s.brightness * (0.7 + 0.3 * twinkle);
      const r = s.r * (0.9 + 0.1 * twinkle);

      // Glow for brighter stars
      if (s.brightness > 0.7) {
        const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 4);
        glow.addColorStop(0, `rgba(${s.color.r},${s.color.g},${s.color.b},${alpha * 0.3})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = `rgba(${s.color.r},${s.color.g},${s.color.b},${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Shooting stars
  function spawnShootingStar() {
    const startX = rand(W * 0.1, W * 0.9);
    const startY = rand(-20, H * 0.4);
    const angle = rand(0.3, 0.9); // radians
    const speed = rand(8, 20);
    const length = rand(60, 200);
    const brightness = rand(0.5, 1);

    shootingStars.push({
      x: startX, y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length, brightness,
      life: 1, decay: rand(0.015, 0.04),
      trail: []
    });
  }

  function drawShootingStars() {
    shootingStars = shootingStars.filter(s => s.life > 0);

    shootingStars.forEach(s => {
      s.trail.unshift({ x: s.x, y: s.y });
      if (s.trail.length > 20) s.trail.pop();

      s.x += s.vx;
      s.y += s.vy;
      s.life -= s.decay;

      // Draw trail
      ctx.save();
      for (let i = 0; i < s.trail.length - 1; i++) {
        const alpha = s.life * s.brightness * (1 - i / s.trail.length);
        ctx.strokeStyle = `rgba(255, 250, 240, ${alpha})`;
        ctx.lineWidth = (1 - i / s.trail.length) * 2;
        ctx.beginPath();
        ctx.moveTo(s.trail[i].x, s.trail[i].y);
        ctx.lineTo(s.trail[i+1].x, s.trail[i+1].y);
        ctx.stroke();
      }

      // Head glow
      const headGrad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 3);
      headGrad.addColorStop(0, `rgba(255,250,240,${s.life * s.brightness})`);
      headGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Thoughts
  function showThought(text, x, y) {
    const el = document.createElement('div');
    el.className = 'thought';
    el.textContent = text;
    el.style.left = Math.min(W - 320, Math.max(10, x - 150)) + 'px';
    el.style.top = Math.max(20, y - 80) + 'px';
    el.style.cursor = 'pointer';
    el.title = 'click to recall';
    document.body.appendChild(el);

    el.addEventListener('click', e => {
      e.stopPropagation();
      el.style.transition = 'opacity 1.2s ease';
      el.style.opacity = '0';
      const idx = thoughts.findIndex(t => t.el === el);
      if (idx !== -1) thoughts.splice(idx, 1);
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1200);
      typeInput.classList.add('visible');
      thoughtField.value = text;
      thoughtField.focus();
      thoughtField.setSelectionRange(text.length, text.length);
      const overlay = document.getElementById('overlay');
      overlay.style.opacity = '0';
      setTimeout(() => overlay.style.display = 'none', 2000);
    });

    setTimeout(() => el.classList.add('visible'), 50);
    setTimeout(() => {
      el.classList.remove('visible');
      el.classList.add('fading');
      setTimeout(() => {
        el.classList.remove('fading');
        el.classList.add('ghost');
      }, 3000);
    }, 8000);

    thoughts.push({ el, born: Date.now() });
    // Cap ghost accumulation at 35 — remove the oldest when over
    const ghosts = thoughts.filter(t => t.el.classList.contains('ghost'));
    if (ghosts.length > 35) {
      const oldest = ghosts[0];
      oldest.el.style.transition = 'opacity 2s ease';
      oldest.el.style.opacity = '0';
      setTimeout(() => { if (oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el); }, 2000);
      thoughts.splice(thoughts.indexOf(oldest), 1);
    }
  }

  // Auto-show thoughts periodically
  let lastAutoThought = 0;
  function autoThought() {
    if (Date.now() - lastAutoThought < 15000) return;
    lastAutoThought = Date.now();
    fragmentIndex = (fragmentIndex + 1) % fragments.length;
    const x = rand(W * 0.15, W * 0.85);
    const y = rand(H * 0.1, H * 0.7);
    showThought(fragments[fragmentIndex], x, y);
  }

  // Click handler
  canvas.addEventListener('click', e => {
    fragmentIndex = (fragmentIndex + 1) % fragments.length;
    showThought(fragments[fragmentIndex], e.clientX, e.clientY);
    lastAutoThought = Date.now();

    // Fade the overlay hint
    const overlay = document.getElementById('overlay');
    overlay.style.opacity = '0';
    setTimeout(() => overlay.style.display = 'none', 2000);

    // Shoot a star from the click point
    shootingStars.push({
      x: e.clientX, y: e.clientY,
      vx: rand(-3, 3),
      vy: rand(-8, -3),
      length: rand(40, 120),
      brightness: 0.9,
      life: 1, decay: 0.025,
      trail: []
    });
  });

  // Custom thought input
  const typeInput = document.getElementById('typeInput');
  const thoughtField = document.getElementById('thoughtField');

  document.addEventListener('keydown', e => {
    if (typeInput.classList.contains('visible')) return;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    typeInput.classList.add('visible');
    thoughtField.value = e.key;
    thoughtField.focus();
    const overlay = document.getElementById('overlay');
    overlay.style.opacity = '0';
    setTimeout(() => overlay.style.display = 'none', 2000);
  });

  thoughtField.addEventListener('blur', () => {
    if (typeInput.classList.contains('visible')) {
      typeInput.classList.remove('visible');
    }
  });

  thoughtField.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      const text = thoughtField.value.trim();
      if (text) {
        const x = rand(W * 0.2, W * 0.8);
        const y = rand(H * 0.2, H * 0.72);
        showThought(text, x, y);
        shootingStars.push({
          x: W / 2, y: H,
          vx: rand(-2, 2), vy: rand(-10, -5),
          length: rand(80, 160), brightness: 1,
          life: 1, decay: 0.018, trail: []
        });
        lastAutoThought = Date.now();
      }
      thoughtField.value = '';
      typeInput.classList.remove('visible');
    } else if (e.key === 'Escape') {
      thoughtField.value = '';
      typeInput.classList.remove('visible');
    }
  });

  // Auto shooting stars
  let lastShoot = 0;
  function maybeShoot() {
    if (Date.now() - lastShoot > rand(4000, 12000)) {
      spawnShootingStar();
      lastShoot = Date.now();
    }
  }

  function loop() {
    frame++;
    drawSky();
    drawStars();
    drawShootingStars();
    maybeShoot();
    if (frame % 400 === 0) autoThought();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  resize();

  // Show first thought after a delay
  setTimeout(() => {
    autoThought();
    lastAutoThought = Date.now() - 10000; // allow next one sooner
  }, 4000);

  loop();