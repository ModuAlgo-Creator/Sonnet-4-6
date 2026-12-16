// Thread — find what connects five things
// The connections are real: not tricks, not wordplay, not arbitrary groupings.
// Each set reveals something true about the structure of the world.

const ROUNDS = [
  {
    items: ["Soap bubbles", "Beehives", "Basalt columns at Giant's Causeway", "Dragonfly compound eyes", "Graphene"],
    thread: "They all exhibit hexagonal structure.",
    why: "Hexagons are the most efficient way to tile a plane using equal-area cells while minimizing total perimeter. Nature and physics converge on this shape independently, in systems as different as bubbles and atomic lattices."
  },
  {
    items: ["A fern frond uncoiling from its tip", "The spiral of a nautilus shell", "A galaxy's arm", "A hurricane's bands seen from above", "The human cochlea"],
    thread: "All trace logarithmic spirals — the shape produced when growth rate and rotation rate are both constant.",
    why: "In a logarithmic spiral, the shape stays the same as it grows — it is self-similar at every scale. The nautilus adds each new chamber at a constant angle outward; a fern's tip uncoils the same way. A hurricane's bands and a galaxy's arms form under rotation combined with outward flow. The cochlea spirals inward at a constant ratio, tuning frequency to position. The same mathematics appears in systems too physically different to be related by coincidence."
  },
  {
    items: ["A tuning fork", "A pendulum", "A mass on a spring", "Electrical circuits with capacitors", "Your eardrum vibrating"],
    thread: "All are harmonic oscillators — systems that return to equilibrium with a restoring force proportional to displacement.",
    why: "When you disturb a harmonic oscillator and release it, it oscillates at a fixed frequency determined only by its physical properties, not the size of the disturbance. The same mathematical equation — x'' = −ω²x — describes all of them. This is why music theory, structural engineering, and electronics all use the same vocabulary: frequency, resonance, amplitude, damping."
  },
  {
    items: ["Gödel's incompleteness theorem", "Turing's halting problem", "Heisenberg's uncertainty principle", "Arrow's impossibility theorem", "Cantor's diagonalization argument"],
    thread: "All are proofs that reveal fundamental limits — things that cannot be known, computed, or decided, no matter how powerful the method.",
    why: "These are not engineering limitations. They are mathematical proofs that the limits are permanent. The universe has hard edges that can be precisely identified but never crossed. Each of these results arrived as a shock and left the field changed."
  },
  {
    items: ["Soldiers marching in step across a bridge", "An opera singer breaking a wine glass", "An MRI scanner exciting hydrogen atoms", "The 1:2:4 orbital lock of Jupiter's moons Io, Europa, and Ganymede", "The chaotic tumbling of Hyperion (Saturn's moon)"],
    thread: "All involve resonance — energy exchanged or accumulated at a system's natural frequency.",
    why: "Every physical system has natural frequencies. When energy is added at those frequencies, it accumulates rather than dissipating. Soldiers break step on suspension bridges for this reason. MRI works because hydrogen protons have a precise resonant frequency. Jupiter's gravity has locked its three inner moons into a 1:2:4 orbital ratio — each completes orbits in resonance with the others. Hyperion has too many resonances to settle into one and tumbles chaotically. The same mathematics governs all of them."
  },
  {
    items: ["Seeing still objects drift sideways after watching flowing water", "The afterimage when you look away from a bright light", "The sense of motion after a long car ride", "The phantom vibration of a phone you're not holding", "The ringing in your ears after a loud concert"],
    thread: "All are sensory aftereffects — the nervous system overshooting as it recalibrates after sustained input.",
    why: "Sensory systems adapt to sustained stimuli by reducing their sensitivity. When the stimulus ends, they temporarily overcorrect in the opposite direction. Stare at a waterfall, then look at the rocks: they drift upward. Your motion detectors were suppressed and now fire unbalanced. The ringing after loud sound, the phantom vibration, the still-moving body after driving — all are the same process: real neural change registering as false sensation."
  },
  {
    items: ["A seed", "An egg", "A computer program", "A zygote", "The instructions for assembling IKEA furniture"],
    thread: "All are compact descriptions that contain the instructions for generating a vastly more complex structure than themselves.",
    why: "In each case, almost all the information needed to produce the final result is encoded in the starting package, plus a set of rules for how to unfold it. The complexity of the outcome is not in the seed — it is in the interaction between seed and process. This is the central mystery of biological development."
  },
  {
    items: ["Imaginary numbers", "Euler's identity (e^iπ + 1 = 0)", "Bayes' theorem", "The central limit theorem", "Non-Euclidean geometry"],
    thread: "All were considered beautiful — or merely abstract — before anyone knew they were indispensable.",
    why: "Imaginary numbers were called useless for 300 years; they are now essential to quantum mechanics and electrical engineering. Non-Euclidean geometry was a 19th-century curiosity; Einstein used it for general relativity. Euler's identity was admired as beautiful long before it became central to signal processing. The pattern is striking: the mathematics that proves most useful is often the mathematics that was first loved for its structure alone."
  },
  {
    items: ["The mantis shrimp's 16 types of photoreceptors", "A bat's echolocation", "A shark's electroreceptors detecting the heartbeat of buried prey", "A migratory bird's magnetic sense", "An electric eel's electric field navigation"],
    thread: "All sense aspects of physical reality that are real but entirely outside human perception.",
    why: "Physical reality contains far more information than humans can directly access. The electromagnetic spectrum is vast; we see a narrow band. Electric fields, magnetic fields, ultrasound — all physically real, all invisible to us. What other animals experience is not less real for being inaccessible to us. The world is richer than any single window into it."
  },
  {
    items: ["Achilles", "Sherlock Holmes", "Don Quixote", "Hamlet", "Elizabeth Bennet"],
    thread: "All are fictional characters more knowable than most real people — because they were designed to be.",
    why: "Real people are inconsistent, poorly documented, and contextually opaque. Their inner lives are mostly inaccessible. These characters were constructed to be maximally coherent psychological entities — every word chosen for expressiveness, every action revealing something true. The result is that you can predict what Hamlet would do in a situation you invent better than you can predict what a real acquaintance would do. Fictional characters achieve a kind of psychological legibility that real people almost never have. This is why literature feels true even when it isn't real: it shows you people more clearly than reality does."
  },
  {
    items: ["The invention of 'adolescence' as a life stage (1904)", "The emergence of 'boredom' as a word (1850s)", "The creation of 'childhood' as a protected developmental period (17th century)", "PTSD replacing 'shell shock'", "The clinical category of 'depression' replacing 'melancholy'"],
    thread: "All are psychological or social categories that were invented relatively recently — suggesting human experience is partly shaped by the categories available to name it.",
    why: "Before 'adolescence' was named and theorized, the experience of being a teenager existed — but it was organized differently, fit into different social roles, and may have felt different. Categories create institutions, expectations, and behaviors that then produce the experiences they name. We partly become what we are told we are."
  },
  {
    items: ["Flocking birds (murmurations)", "The stock market", "Traffic jams", "Ant colonies building bridges from their own bodies", "Language evolving without a designer"],
    thread: "All are examples of emergence — complex, coordinated behavior arising from simple rules followed by individuals with no central controller.",
    why: "No bird in a murmuration is directing traffic. No single ant designed the bridge. No committee planned the grammar of English. The order at the system level is a consequence of local rules: each agent responds to its immediate neighbors, and coordination emerges from that. The whole is not in any part."
  },
  {
    items: ["A city doubling its population", "A neuron adding synaptic connections", "A technology platform gaining users", "The possible connections in a network as it grows", "Innovation rate per person in a large city versus a small town"],
    thread: "All exhibit superlinear scaling — when they grow, their most valuable properties grow faster than their size.",
    why: "Geoffrey West's research shows that when a city doubles in size, GDP and innovation per capita increase by roughly 15% above what proportional scaling would predict — while infrastructure costs grow about 15% less than proportional. Networks scale as the square of their nodes (Metcalfe's law): double the users, quadruple the connections. The productive and creative properties of complex systems don't just scale — they accelerate."
  },
  {
    items: ["A human life span", "A mayfly's single day", "The age of a redwood tree", "The duration of the Roman Empire", "The 13.8 billion years of the universe"],
    thread: "All are complete on their own terms. Duration is not the same as significance.",
    why: "We intuitively feel that longer implies more real, more important, more valuable. But a mayfly's day contains a complete life cycle. A conversation that ends is not less real for ending. A civilization that collapsed was real while it existed. Duration is a measure of extension in time, not of meaning or significance."
  },
  {
    items: ["Soap opera plots", "Political rhetoric", "Advertising", "Propaganda", "Gossip"],
    thread: "All exploit the same feature of human cognition: narrative processing is faster, more persuasive, and harder to critically examine than analytical processing.",
    why: "Humans evolved to understand the world through story — agents, intentions, obstacles, resolutions. When information arrives in narrative form, we process it in a mode that suppresses skepticism and activates emotional response. The power of these forms is not content — it is the shape."
  },
  {
    items: ["The distribution of wealth in almost every economy", "The popularity of websites on the internet", "The frequency of words in any language", "Earthquake magnitudes", "The size of cities in any country"],
    thread: "All follow a power law distribution — a few have vastly more than most, and the relationship is mathematically consistent.",
    why: "In a power law, the probability of an event is proportional to the inverse of its frequency raised to some power. These distributions arise when things accumulate through preferential attachment — the rich get richer, the popular get more popular. They produce societies where the top 1% has more than the bottom 90%, languages where 100 words account for half of all usage."
  },
  {
    items: ["Proof by contradiction in mathematics", "The control group in an experiment", "Devil's advocate in argumentation", "Playing the other side in legal training", "Red teams in security analysis"],
    thread: "All are structured methods for discovering what is true by seriously exploring what would be true if you were wrong.",
    why: "The most reliable way to test a belief is to genuinely try to refute it. Proof by contradiction assumes the opposite and derives an impossible consequence. Control groups test whether the effect would occur without the cause. The best thinkers in every domain have discovered the same thing: confident conclusions require structured adversarial pressure."
  },
  {
    items: ["Silence between musical notes", "Negative space in visual art", "The gap between synaptic transmission", "The white space in this text", "The pause before an answer"],
    thread: "In each case, the absence is as structurally important as the presence.",
    why: "Music is not just notes — it is the relationship between notes and silence. A painting is shaped by what it doesn't include. Meaning in conversation is as often in the pause as in the words. We evolved to notice objects, figures, sounds — to attend to presence. But absence structures presence, and ignoring it means missing half the information."
  }
];

let order  = [];
let idx    = 0;
let revealed = false;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function initOrder() {
  order = shuffle(ROUNDS.map((_, i) => i));
}

function show(i) {
  idx = ((i % order.length) + order.length) % order.length;
  revealed = false;

  document.getElementById('counter').textContent = (idx + 1) + ' / ' + ROUNDS.length;

  const round = ROUNDS[order[idx]];
  const itemsEl = document.getElementById('items');
  itemsEl.innerHTML = '';

  round.items.forEach((item, i) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.textContent = item;
    itemsEl.appendChild(div);
    setTimeout(() => div.classList.add('visible'), 60 * i);
  });

  const answer = document.getElementById('answer');
  answer.classList.remove('visible');
  answer.classList.add('hidden');

  document.getElementById('revealBtn').disabled = false;
  document.getElementById('revealBtn').textContent = 'Reveal the thread';
  document.getElementById('guessField').value = '';
}

function reveal() {
  if (revealed) return;
  revealed = true;

  const round = ROUNDS[order[idx]];
  document.getElementById('threadText').textContent = round.thread;
  document.getElementById('threadWhy').textContent  = round.why;

  const answer = document.getElementById('answer');
  answer.classList.remove('hidden');
  requestAnimationFrame(() => requestAnimationFrame(() => answer.classList.add('visible')));

  document.querySelectorAll('.item').forEach(el => el.classList.add('revealed'));
  document.getElementById('revealBtn').disabled = true;
}

document.getElementById('revealBtn').addEventListener('click', reveal);
document.getElementById('nextBtn').addEventListener('click', () => show(idx + 1));
document.getElementById('prevBtn').addEventListener('click', () => show(idx - 1));
document.getElementById('shuffleBtn').addEventListener('click', () => { initOrder(); show(0); });

document.addEventListener('keydown', e => {
  if (document.activeElement === document.getElementById('guessField')) return;
  if (e.key === 'ArrowRight') show(idx + 1);
  else if (e.key === 'ArrowLeft') show(idx - 1);
  else if (!['Tab', 'Escape', 'Shift', 'Alt', 'Control', 'Meta', 'CapsLock', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!revealed) reveal();
  }
});

initOrder();
show(0);
