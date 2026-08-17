/* ==========================================================================
   game.js — Nova Harvest main engine
   GameCraft 2026 — canvas gameplay, screen flow, input, audio, effects.
   Depends on: player.js, timer.js, score.js, leaderboard.js
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  DOM references
   * ------------------------------------------------------------------ */
  const $ = (id) => document.getElementById(id);

  const screens = {
    welcome: $('welcome-screen'),
    instructions: $('instructions-screen'),
    game: $('game-screen'),
    handover: $('handover-screen'),
    results: $('results-screen'),
  };

  const canvas = $('game-canvas');
  const ctx = canvas.getContext('2d');
  const canvasWrap = canvas.parentElement;

  const dom = {
    playerForm: $('player-form'),
    playerInput: $('player-name'),
    player2Input: $('player2-name'),
    player2Wrap: $('player2-wrap'),
    modeSolo: $('mode-solo'),
    modeDuo: $('mode-duo'),
    resumeSaveBtn: $('resume-save-btn'),
    endGameBtn: $('end-game-btn'),
    handoverP1: $('handover-p1'),
    handoverP2: $('handover-p2'),
    handoverScore: $('handover-score'),
    handoverStartBtn: $('handover-start-btn'),
    duoResult: $('duo-result'),
    duoWinner: $('duo-winner'),
    duoP1Name: $('duo-p1-name'),
    duoP1Score: $('duo-p1-score'),
    duoP2Name: $('duo-p2-name'),
    duoP2Score: $('duo-p2-score'),
    ecoFact: $('eco-fact'),
    nameError: $('name-error'),
    pilotName: $('pilot-name'),
    beginBtn: $('begin-btn'),
    hudPlayer: $('hud-player'),
    powerupBanner: $('powerup-banner'),
    pauseBtn: $('pause-btn'),
    pauseOverlay: $('pause-overlay'),
    resumeBtn: $('resume-btn'),
    resultName: $('result-name'),
    finalScore: $('final-score'),
    bestScore: $('best-score'),
    newBestBadge: $('new-best-badge'),
    statStars: $('stat-stars'),
    statComets: $('stat-comets'),
    statCombo: $('stat-combo'),
    statHits: $('stat-hits'),
    completionStatus: $('completion-status'),
    replayBtn: $('replay-btn'),
    changePlayerBtn: $('change-player-btn'),
    lbModal: $('leaderboard-modal'),
    lbList: $('leaderboard-list'),
    lbCloseBtn: $('close-leaderboard-btn'),
    lbClearBtn: $('clear-leaderboard-btn'),
    lbBtnWelcome: $('view-leaderboard-welcome'),
    lbBtnResults: $('view-leaderboard-results'),
    muteBtns: [...document.querySelectorAll('.mute-btn')],
  };

  /* ------------------------------------------------------------------ *
   *  Audio — lightweight Web Audio synth (no external files, mutable)
   * ------------------------------------------------------------------ */
  const AudioFX = (() => {
    let ctxA = null;
    let muted = false;

    function ensure() {
      if (!ctxA) {
        try { ctxA = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ }
      }
      if (ctxA && ctxA.state === 'suspended') ctxA.resume();
    }

    function tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null) {
      if (muted || !ctxA) return;
      const osc = ctxA.createOscillator();
      const gain = ctxA.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctxA.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctxA.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctxA.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctxA.currentTime + dur);
      osc.connect(gain).connect(ctxA.destination);
      osc.start();
      osc.stop(ctxA.currentTime + dur);
    }

    return {
      ensure,
      star: () => tone(660, 0.12, 'triangle', 0.14, 990),
      comet: () => { tone(520, 0.1, 'triangle', 0.16, 880); setTimeout(() => tone(780, 0.14, 'triangle', 0.14, 1180), 70); },
      hit: () => tone(160, 0.25, 'sawtooth', 0.18, 60),
      powerup: () => { tone(440, 0.08, 'square', 0.1, 660); setTimeout(() => tone(660, 0.1, 'square', 0.1, 880), 80); },
      warn: () => tone(880, 0.18, 'square', 0.12),
      tick: () => tone(1100, 0.06, 'square', 0.08),
      over: () => { tone(440, 0.2, 'sine', 0.16, 220); setTimeout(() => tone(330, 0.35, 'sine', 0.16, 165), 180); },
      shield: () => tone(300, 0.2, 'sine', 0.16, 600),
      toggleMute() { muted = !muted; return muted; },
      isMuted: () => muted,
    };
  })();

  /* ------------------------------------------------------------------ *
   *  Game state
   * ------------------------------------------------------------------ */
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    phase: 'welcome',   // welcome | instructions | playing | paused | over
    W: 0, H: 0, dpr: 1,
    ship: { x: 0, y: 0, vx: 0, vy: 0, r: 16, angle: -Math.PI / 2, invuln: 0 },
    entities: [],        // stars, comets, asteroids, powerups
    particles: [],
    trail: [],
    keys: {},
    pointer: { active: false, x: 0, y: 0 },
    powers: { shield: false, magnetUntil: 0, doubleUntil: 0 },
    spawnTimers: { star: 0, comet: 0, asteroid: 0, power: 0 },
    lastFrame: 0,
    elapsed: 0,
    rafId: null,
  };

  /* Session: solo or local 2-player turn-based (bonus 8.2 multiplayer) */
  const session = {
    mode: 'solo',            // 'solo' | 'duo'
    players: [],             // player names
    current: 0,              // whose turn (0 or 1)
    results: [],             // { name, score } per completed turn
  };

  /* Educational mission facts shown on the result screen (bonus 8.2:
     social impact — space sustainability & clean energy awareness) */
  const ECO_FACTS = [
    '🌍 Mission fact: over 30,000 tracked pieces of space debris orbit Earth today — keeping orbits clean keeps satellites, weather forecasts and GPS alive.',
    '☀ Mission fact: the sunlight hitting Earth in ~90 minutes carries more energy than humanity uses in a whole year.',
    '🛰 Mission fact: a paint fleck travelling at orbital speed (~28,000 km/h) can crack a spacecraft window — small debris, big impact.',
    '♻ Mission fact: space agencies now design satellites to de-orbit and burn up after use — sustainability matters beyond Earth too.',
    '🔋 Mission fact: renewable sources produced roughly a third of the world’s electricity in recent years — and the share keeps growing.',
    '🤝 Mission fact: cleaning up Earth’s orbit needs global collaboration — no single nation can do it alone. Teamwork powers progress.',
  ];

  const SHIP_SPEED = 340;      // px/s
  const SHIP_ACCEL = 2600;
  const SHIP_FRICTION = 6.5;

  /* ------------------------------------------------------------------ *
   *  Screen management
   * ------------------------------------------------------------------ */
  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove('active'));
    screens[name].classList.add('active');
  }

  /* ------------------------------------------------------------------ *
   *  Canvas sizing
   * ------------------------------------------------------------------ */
  function resizeCanvas() {
    const rect = canvasWrap.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.W = Math.max(320, rect.width);
    state.H = Math.max(240, rect.height);
    canvas.width = state.W * state.dpr;
    canvas.height = state.H * state.dpr;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }
  window.addEventListener('resize', () => {
    if (state.phase === 'playing' || state.phase === 'paused') resizeCanvas();
  });

  /* ------------------------------------------------------------------ *
   *  Entity spawning
   * ------------------------------------------------------------------ */
  function rand(min, max) { return min + Math.random() * (max - min); }

  function spawnStar() {
    state.entities.push({
      type: 'STAR', x: rand(30, state.W - 30), y: -20,
      vy: rand(70, 130), r: 11,
      spin: rand(0, Math.PI * 2), spinSpeed: rand(1, 3),
      pulse: rand(0, Math.PI * 2),
    });
  }

  function spawnComet() {
    const fromLeft = Math.random() < 0.5;
    state.entities.push({
      type: 'COMET',
      x: fromLeft ? -30 : state.W + 30, y: rand(40, state.H * 0.5),
      vx: (fromLeft ? 1 : -1) * rand(220, 320), vy: rand(30, 80),
      r: 13,
    });
  }

  function spawnAsteroid() {
    // difficulty ramps with elapsed time
    const speedBoost = 1 + Math.min(state.elapsed / 60, 1) * 0.7;
    state.entities.push({
      type: 'ASTEROID', x: rand(25, state.W - 25), y: -30,
      vy: rand(110, 190) * speedBoost, vx: rand(-40, 40),
      r: rand(15, 26),
      spin: rand(0, Math.PI * 2), spinSpeed: rand(-2, 2),
      verts: makeAsteroidShape(),
    });
  }

  function makeAsteroidShape() {
    const n = 9;
    const verts = [];
    for (let i = 0; i < n; i++) {
      verts.push(rand(0.72, 1.05));
    }
    return verts;
  }

  function spawnPowerup() {
    const kinds = ['SHIELD', 'MAGNET', 'DOUBLE'];
    state.entities.push({
      type: 'POWER', kind: kinds[Math.floor(Math.random() * kinds.length)],
      x: rand(40, state.W - 40), y: -20,
      vy: rand(80, 110), r: 14, pulse: 0,
    });
  }

  /* ------------------------------------------------------------------ *
   *  Particles
   * ------------------------------------------------------------------ */
  function burst(x, y, color, count = 14, speed = 190) {
    if (reducedMotion) count = Math.min(count, 5);
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      state.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rand(0.3, 0.7), age: 0, color, size: rand(1.5, 4),
      });
    }
  }

  function floatScore(x, y, text, color) {
    const elFloat = document.createElement('div');
    elFloat.className = 'float-score';
    elFloat.textContent = text;
    elFloat.style.left = `${x}px`;
    elFloat.style.top = `${y}px`;
    elFloat.style.color = color;
    canvasWrap.appendChild(elFloat);
    setTimeout(() => elFloat.remove(), 820);
  }

  /* ------------------------------------------------------------------ *
   *  Power-up handling
   * ------------------------------------------------------------------ */
  function activatePower(kind) {
    const now = state.elapsed;
    AudioFX.powerup();
    if (kind === 'SHIELD') state.powers.shield = true;
    if (kind === 'MAGNET') state.powers.magnetUntil = now + 5;
    if (kind === 'DOUBLE') { state.powers.doubleUntil = now + 5; Score.setDouble(true); }
    renderPowerBanner();
  }

  function renderPowerBanner() {
    const chips = [];
    if (state.powers.shield) chips.push('🛡 SHIELD');
    if (state.powers.magnetUntil > state.elapsed) chips.push('🧲 MAGNET');
    if (state.powers.doubleUntil > state.elapsed) chips.push('✦ DOUBLE PTS');
    dom.powerupBanner.innerHTML = chips
      .map((c) => `<span class="powerup-chip">${c}</span>`).join('');
  }

  /* ------------------------------------------------------------------ *
   *  Update loop
   * ------------------------------------------------------------------ */
  function update(dt) {
    state.elapsed += dt;
    const s = state.ship;

    /* --- ship movement: keyboard --- */
    let ax = 0, ay = 0;
    if (state.keys.ArrowLeft || state.keys.a) ax -= 1;
    if (state.keys.ArrowRight || state.keys.d) ax += 1;
    if (state.keys.ArrowUp || state.keys.w) ay -= 1;
    if (state.keys.ArrowDown || state.keys.s) ay += 1;

    if (ax || ay) {
      const len = Math.hypot(ax, ay);
      s.vx += (ax / len) * SHIP_ACCEL * dt;
      s.vy += (ay / len) * SHIP_ACCEL * dt;
    }

    /* --- ship movement: pointer follow --- */
    if (state.pointer.active) {
      const dx = state.pointer.x - s.x;
      const dy = state.pointer.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        s.vx += (dx / dist) * SHIP_ACCEL * dt;
        s.vy += (dy / dist) * SHIP_ACCEL * dt;
      }
    }

    // friction + clamp speed
    s.vx -= s.vx * SHIP_FRICTION * dt;
    s.vy -= s.vy * SHIP_FRICTION * dt;
    const spd = Math.hypot(s.vx, s.vy);
    if (spd > SHIP_SPEED) {
      s.vx = (s.vx / spd) * SHIP_SPEED;
      s.vy = (s.vy / spd) * SHIP_SPEED;
    }
    s.x = Math.max(s.r, Math.min(state.W - s.r, s.x + s.vx * dt));
    s.y = Math.max(s.r, Math.min(state.H - s.r, s.y + s.vy * dt));
    if (spd > 24) s.angle = Math.atan2(s.vy, s.vx);
    if (s.invuln > 0) s.invuln -= dt;

    // engine trail
    if (!reducedMotion && spd > 60) {
      state.trail.push({ x: s.x - Math.cos(s.angle) * 14, y: s.y - Math.sin(s.angle) * 14, age: 0, life: 0.35 });
    }
    state.trail = state.trail.filter((t) => (t.age += dt) < t.life);

    /* --- spawning (difficulty ramps over the 60s) --- */
    const t = state.spawnTimers;
    const ramp = Math.min(state.elapsed / 60, 1);
    t.star -= dt; t.comet -= dt; t.asteroid -= dt; t.power -= dt;
    if (t.star <= 0) { spawnStar(); t.star = rand(0.45, 0.8) - ramp * 0.15; }
    if (t.comet <= 0) { spawnComet(); t.comet = rand(4.5, 7.5); }
    if (t.asteroid <= 0) { spawnAsteroid(); t.asteroid = rand(0.9, 1.6) - ramp * 0.45; }
    if (t.power <= 0) { spawnPowerup(); t.power = rand(8, 12); }

    /* --- entities --- */
    const magnet = state.powers.magnetUntil > state.elapsed;
    if (state.powers.doubleUntil <= state.elapsed) Score.setDouble(false);

    for (let i = state.entities.length - 1; i >= 0; i--) {
      const e = state.entities[i];
      e.x += (e.vx || 0) * dt;
      e.y += (e.vy || 0) * dt;
      if (e.spin !== undefined) e.spin += (e.spinSpeed || 0) * dt;
      if (e.pulse !== undefined) e.pulse += dt * 4;

      // magnet pull on stars/comets
      if (magnet && (e.type === 'STAR' || e.type === 'COMET')) {
        const dx = s.x - e.x, dy = s.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d < 260) {
          e.x += (dx / d) * 320 * dt;
          e.y += (dy / d) * 320 * dt;
        }
      }

      // off-screen cull
      if (e.y > state.H + 50 || e.x < -60 || e.x > state.W + 60) {
        state.entities.splice(i, 1);
        continue;
      }

      // collision with ship
      const dist = Math.hypot(e.x - s.x, e.y - s.y);
      if (dist < e.r + s.r) {
        state.entities.splice(i, 1);
        handleCollision(e);
      }
    }

    /* --- particles --- */
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.age += dt;
      if (p.age >= p.life) { state.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    renderPowerBanner();
  }

  function handleCollision(e) {
    const s = state.ship;
    if (e.type === 'STAR') {
      const pts = Score.apply('STAR');
      AudioFX.star();
      burst(e.x, e.y, '#fbbf24', 12);
      floatScore(e.x, e.y, `+${pts}`, '#fbbf24');
    } else if (e.type === 'COMET') {
      const pts = Score.apply('COMET');
      AudioFX.comet();
      burst(e.x, e.y, '#f472b6', 20, 260);
      floatScore(e.x, e.y, `+${pts}`, '#f472b6');
    } else if (e.type === 'ASTEROID') {
      if (s.invuln > 0) return;
      if (state.powers.shield) {
        state.powers.shield = false;
        AudioFX.shield();
        burst(e.x, e.y, '#22d3ee', 18, 240);
        floatScore(e.x, e.y, 'SHIELDED!', '#22d3ee');
        s.invuln = 0.8;
        return;
      }
      const pts = Score.apply('ASTEROID');
      AudioFX.hit();
      burst(e.x, e.y, '#f87171', 22, 280);
      floatScore(e.x, e.y, `${pts}`, '#f87171');
      s.invuln = 1.0;
      if (!reducedMotion) {
        canvasWrap.classList.remove('canvas-shake');
        void canvasWrap.offsetWidth; // restart animation
        canvasWrap.classList.add('canvas-shake');
      }
    } else if (e.type === 'POWER') {
      activatePower(e.kind);
      burst(e.x, e.y, '#a78bfa', 16);
      floatScore(e.x, e.y, e.kind, '#a78bfa');
    }
  }

  /* ------------------------------------------------------------------ *
   *  Rendering
   * ------------------------------------------------------------------ */
  function draw() {
    ctx.clearRect(0, 0, state.W, state.H);

    // subtle parallax dots
    ctx.save();
    ctx.globalAlpha = 0.5;
    const off = (state.elapsed * 22) % state.H;
    ctx.fillStyle = '#3b4370';
    for (let i = 0; i < 26; i++) {
      const px = (i * 137.5) % state.W;
      const py = ((i * 97.3) + off) % state.H;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.restore();

    // trail
    for (const tr of state.trail) {
      const a = 1 - tr.age / tr.life;
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 5 * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // entities
    for (const e of state.entities) {
      if (e.type === 'STAR') drawStar(e);
      else if (e.type === 'COMET') drawComet(e);
      else if (e.type === 'ASTEROID') drawAsteroid(e);
      else if (e.type === 'POWER') drawPower(e);
    }

    // particles
    for (const p of state.particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawShip();
  }

  function drawStar(e) {
    const glow = 0.75 + Math.sin(e.pulse) * 0.25;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.spin);
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 14 * glow;
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const aOut = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const aIn = aOut + Math.PI / 5;
      ctx.lineTo(Math.cos(aOut) * e.r, Math.sin(aOut) * e.r);
      ctx.lineTo(Math.cos(aIn) * e.r * 0.45, Math.sin(aIn) * e.r * 0.45);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawComet(e) {
    ctx.save();
    const dir = Math.atan2(e.vy, e.vx);
    // tail
    const grad = ctx.createLinearGradient(
      e.x, e.y,
      e.x - Math.cos(dir) * 60, e.y - Math.sin(dir) * 60
    );
    grad.addColorStop(0, 'rgba(244,114,182,0.7)');
    grad.addColorStop(1, 'rgba(244,114,182,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x - Math.cos(dir) * 60, e.y - Math.sin(dir) * 60);
    ctx.stroke();
    // head
    ctx.shadowColor = '#f472b6';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAsteroid(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.spin);
    ctx.fillStyle = '#4b5271';
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const n = e.verts.length;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = e.r * e.verts[i];
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPower(e) {
    const icons = { SHIELD: '🛡', MAGNET: '🧲', DOUBLE: '✦' };
    ctx.save();
    ctx.translate(e.x, e.y);
    const pulse = 1 + Math.sin(e.pulse) * 0.12;
    ctx.scale(pulse, pulse);
    ctx.shadowColor = '#a78bfa';
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(167,139,250,0.22)';
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8ecff';
    ctx.fillText(icons[e.kind] || '?', 0, 1);
    ctx.restore();
  }

  function drawShip() {
    const s = state.ship;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle + Math.PI / 2);

    // invulnerability flicker
    if (s.invuln > 0 && Math.floor(s.invuln * 12) % 2 === 0) ctx.globalAlpha = 0.35;

    // shield aura
    if (state.powers.shield) {
      ctx.strokeStyle = 'rgba(34,211,238,0.8)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, s.r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // hull
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 16;
    const grad = ctx.createLinearGradient(0, -s.r, 0, s.r);
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(1, '#22d3ee');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -s.r - 3);
    ctx.lineTo(s.r * 0.8, s.r * 0.8);
    ctx.quadraticCurveTo(0, s.r * 0.35, -s.r * 0.8, s.r * 0.8);
    ctx.closePath();
    ctx.fill();

    // cockpit
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0e1330';
    ctx.beginPath();
    ctx.ellipse(0, -s.r * 0.22, s.r * 0.3, s.r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // engine glow
    const spd = Math.hypot(s.vx, s.vy);
    if (spd > 40) {
      ctx.fillStyle = 'rgba(251,191,36,0.85)';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-s.r * 0.35, s.r * 0.7);
      ctx.lineTo(0, s.r * (1.1 + Math.random() * 0.5) * Math.min(spd / SHIP_SPEED + 0.4, 1));
      ctx.lineTo(s.r * 0.35, s.r * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ *
   *  Main loop
   * ------------------------------------------------------------------ */
  function loop(ts) {
    if (state.phase !== 'playing') return;
    const dt = Math.min((ts - state.lastFrame) / 1000, 0.05);
    state.lastFrame = ts;
    update(dt);
    draw();
    state.rafId = requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ *
   *  Game lifecycle
   * ------------------------------------------------------------------ */
  function startRound(resume) {
    showScreen('game');
    resizeCanvas();

    // reset state
    state.entities = [];
    state.particles = [];
    state.trail = [];
    state.powers = { shield: false, magnetUntil: 0, doubleUntil: 0 };
    state.spawnTimers = { star: 0.2, comet: 3, asteroid: 1.4, power: 6 };
    state.elapsed = 0;
    state.ship.x = state.W / 2;
    state.ship.y = state.H * 0.75;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.invuln = 0;
    state.pointer.active = false;
    dom.powerupBanner.innerHTML = '';
    dom.pauseOverlay.classList.add('hidden');

    Player.setName(session.players[session.current]);

    if (resume) {
      // restore a saved unfinished attempt
      Score.restore(resume);
      if (resume.powers) {
        state.powers.shield = !!resume.powers.shield;
        state.powers.magnetUntil = Math.max(0, Number(resume.powers.magnetLeft) || 0);
        state.powers.doubleUntil = Math.max(0, Number(resume.powers.doubleLeft) || 0);
        Score.setDouble(state.powers.doubleUntil > 0);
      }
    } else {
      Score.reset();
    }

    dom.hudPlayer.textContent = Player.getName();

    state.phase = 'playing';
    GameTimer.start({
      onExpire: () => endRound(false),
      onWarning: () => AudioFX.warn(),
      onCriticalTick: () => AudioFX.tick(),
    }, resume ? resume.remaining : undefined);

    state.lastFrame = performance.now();
    state.rafId = requestAnimationFrame(loop);
  }

  /* --- save & resume (bonus 8.2) --- */
  function snapshotRound() {
    const stats = Score.getStats();
    SaveGame.save({
      mode: session.mode,
      players: session.players,
      current: session.current,
      results: session.results,
      name: Player.getName(),
      score: Score.get(),
      streak: Score.getStreak(),
      stats,
      remaining: GameTimer.remaining(),
      powers: {
        shield: state.powers.shield,
        magnetLeft: Math.max(0, state.powers.magnetUntil - state.elapsed),
        doubleLeft: Math.max(0, state.powers.doubleUntil - state.elapsed),
      },
    });
    refreshResumeButton();
  }

  function refreshResumeButton() {
    dom.resumeSaveBtn.classList.toggle('hidden', !SaveGame.exists());
  }

  function resumeSavedMission() {
    const save = SaveGame.load();
    if (!save) { refreshResumeButton(); return; }
    AudioFX.ensure();
    SaveGame.clear();
    session.mode = save.mode === 'duo' ? 'duo' : 'solo';
    session.players = Array.isArray(save.players) && save.players.length ? save.players : [save.name];
    session.current = Math.min(Math.max(save.current || 0, 0), session.players.length - 1);
    session.results = Array.isArray(save.results) ? save.results : [];
    startRound(save);
  }

  function endRound(early) {
    state.phase = 'over';
    Score.lock(); // requirement 4.3/4.4: freeze score the moment the round ends
    GameTimer.stop();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    SaveGame.clear(); // finished attempts cannot be resumed
    refreshResumeButton();
    AudioFX.over();

    const name = Player.getName();
    const final = Score.get();
    const stats = Score.getStats();

    const isNewBest = Leaderboard.updateBest(name, final);
    const best = Leaderboard.getBest(name);
    const rank = Leaderboard.submit(name, final);

    session.results[session.current] = { name, score: final };

    /* --- 2-player: hand over to player 2 after player 1's turn --- */
    if (session.mode === 'duo' && session.current === 0) {
      dom.handoverP1.textContent = name;
      dom.handoverScore.textContent = final;
      dom.handoverP2.textContent = session.players[1];
      session.current = 1;
      setTimeout(() => showScreen('handover'), 450);
      return;
    }

    dom.resultName.textContent = name;
    dom.finalScore.textContent = final;
    dom.bestScore.textContent = best;
    dom.newBestBadge.classList.toggle('hidden', !isNewBest);
    dom.statStars.textContent = stats.stars;
    dom.statComets.textContent = stats.comets;
    dom.statCombo.textContent = `×${stats.maxCombo}`;
    dom.statHits.textContent = stats.hits;

    /* --- 2-player: versus summary --- */
    if (session.mode === 'duo' && session.results.length === 2) {
      const [p1, p2] = session.results;
      dom.duoP1Name.textContent = p1.name;
      dom.duoP1Score.textContent = p1.score;
      dom.duoP2Name.textContent = p2.name;
      dom.duoP2Score.textContent = p2.score;
      dom.duoWinner.textContent =
        p1.score === p2.score ? "🤝 IT'S A DRAW!" :
        p1.score > p2.score ? `🏆 ${p1.name} WINS!` : `🏆 ${p2.name} WINS!`;
      dom.duoResult.classList.remove('hidden');
    } else {
      dom.duoResult.classList.add('hidden');
    }

    const status = early ? 'MISSION ENDED EARLY' : 'MISSION COMPLETE';
    dom.completionStatus.textContent = rank ? `${status} — LOCAL RANK #${rank}` : status;

    dom.ecoFact.textContent = ECO_FACTS[Math.floor(Math.random() * ECO_FACTS.length)];

    // small delay so the last frame is visible
    setTimeout(() => showScreen('results'), 450);
  }

  function pauseGame() {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    GameTimer.pause();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    snapshotRound(); // auto-save the unfinished attempt (bonus 8.2)
    dom.pauseOverlay.classList.remove('hidden');
    dom.resumeBtn.focus();
  }

  function resumeGame() {
    if (state.phase !== 'paused') return;
    dom.pauseOverlay.classList.add('hidden');
    state.phase = 'playing';
    GameTimer.resume();
    state.lastFrame = performance.now();
    state.rafId = requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ *
   *  Input
   * ------------------------------------------------------------------ */
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    state.keys[k] = true;

    if (state.phase === 'playing' || state.phase === 'paused') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (k === 'p') state.phase === 'playing' ? pauseGame() : resumeGame();
      if (k === 'm') toggleMute();
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    state.keys[k] = false;
  });

  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (state.phase !== 'playing') return;
    canvas.setPointerCapture(e.pointerId);
    state.pointer.active = true;
    Object.assign(state.pointer, pointerPos(e));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.pointer.active) return;
    Object.assign(state.pointer, pointerPos(e));
  });
  canvas.addEventListener('pointerup', () => { state.pointer.active = false; });
  canvas.addEventListener('pointercancel', () => { state.pointer.active = false; });

  // auto-pause if the tab is hidden (keeps the 60s window fair)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') pauseGame();
  });

  // save the attempt if the page is closed mid-round (resume on next visit)
  window.addEventListener('pagehide', () => {
    if (state.phase === 'playing' || state.phase === 'paused') snapshotRound();
  });

  /* ------------------------------------------------------------------ *
   *  Mute
   * ------------------------------------------------------------------ */
  function toggleMute() {
    const muted = AudioFX.toggleMute();
    dom.muteBtns.forEach((b) => {
      b.textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
      b.setAttribute('aria-pressed', String(muted));
    });
    SaveGame.savePrefs({ muted }); // persist preference (bonus 8.2)
  }
  dom.muteBtns.forEach((b) => b.addEventListener('click', toggleMute));

  /* ------------------------------------------------------------------ *
   *  Leaderboard modal
   * ------------------------------------------------------------------ */
  let lbReturnFocus = null;
  function openLeaderboard(triggerBtn) {
    lbReturnFocus = triggerBtn || null;
    Leaderboard.render(dom.lbList, Player.getName());
    dom.lbModal.classList.remove('hidden');
    dom.lbCloseBtn.focus();
  }
  function closeLeaderboard() {
    dom.lbModal.classList.add('hidden');
    if (lbReturnFocus) lbReturnFocus.focus();
  }
  dom.lbBtnWelcome.addEventListener('click', (e) => openLeaderboard(e.currentTarget));
  dom.lbBtnResults.addEventListener('click', (e) => openLeaderboard(e.currentTarget));
  dom.lbCloseBtn.addEventListener('click', closeLeaderboard);
  dom.lbClearBtn.addEventListener('click', () => {
    if (confirm('Clear ALL local Nova Harvest data on this device? (leaderboard, personal bests, saved mission and preferences)')) {
      SaveGame.resetAll();
      Leaderboard.render(dom.lbList, Player.getName());
      refreshResumeButton();
    }
  });
  dom.lbModal.addEventListener('click', (e) => {
    if (e.target === dom.lbModal) closeLeaderboard();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.lbModal.classList.contains('hidden')) closeLeaderboard();
  });

  /* ------------------------------------------------------------------ *
   *  Screen flow wiring
   * ------------------------------------------------------------------ */
  /* --- game mode selection --- */
  function setMode(mode) {
    session.mode = mode;
    dom.modeSolo.classList.toggle('active', mode === 'solo');
    dom.modeDuo.classList.toggle('active', mode === 'duo');
    dom.modeSolo.setAttribute('aria-checked', String(mode === 'solo'));
    dom.modeDuo.setAttribute('aria-checked', String(mode === 'duo'));
    dom.player2Wrap.classList.toggle('hidden', mode !== 'duo');
  }
  dom.modeSolo.addEventListener('click', () => setMode('solo'));
  dom.modeDuo.addEventListener('click', () => setMode('duo'));

  dom.playerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    AudioFX.ensure(); // unlock audio on user gesture
    const result = Player.validate(dom.playerInput.value);
    if (!result.valid) {
      dom.nameError.textContent = result.error;
      dom.playerInput.classList.add('invalid');
      dom.playerInput.focus();
      return;
    }

    const players = [result.name];
    if (session.mode === 'duo') {
      const result2 = Player.validate(dom.player2Input.value);
      if (!result2.valid) {
        dom.nameError.textContent = `Player 2: ${result2.error}`;
        dom.player2Input.focus();
        return;
      }
      if (result2.name.toLowerCase() === result.name.toLowerCase()) {
        dom.nameError.textContent = 'Player 2 must use a different name.';
        dom.player2Input.focus();
        return;
      }
      players.push(result2.name);
    }

    dom.nameError.textContent = '';
    dom.playerInput.classList.remove('invalid');

    session.players = players;
    session.current = 0;
    session.results = [];
    Player.setName(players[0]);
    dom.pilotName.textContent = session.mode === 'duo' ? `${players[0]} & ${players[1]}` : players[0];
    showScreen('instructions');
    dom.beginBtn.focus();
  });

  dom.resumeSaveBtn.addEventListener('click', resumeSavedMission);

  dom.handoverStartBtn.addEventListener('click', () => {
    AudioFX.ensure();
    startRound();
  });

  /* --- End Game control: finish the mission early, score becomes final --- */
  dom.endGameBtn.addEventListener('click', () => {
    if (state.phase !== 'playing' && state.phase !== 'paused') return;
    const wasPaused = state.phase === 'paused';
    if (!wasPaused) pauseGame();
    if (confirm('End the mission now? Your current score will be final.')) {
      dom.pauseOverlay.classList.add('hidden');
      endRound(true);
    } else if (!wasPaused) {
      resumeGame();
    }
  });

  dom.playerInput.addEventListener('input', () => {
    dom.nameError.textContent = '';
    dom.playerInput.classList.remove('invalid');
  });

  dom.beginBtn.addEventListener('click', () => {
    AudioFX.ensure();
    startRound();
  });

  dom.pauseBtn.addEventListener('click', pauseGame);
  dom.resumeBtn.addEventListener('click', resumeGame);

  dom.replayBtn.addEventListener('click', () => {
    GameTimer.reset(); // requirement 4.3: replay resets timer to 60s + fresh state
    session.current = 0; // duo replay restarts from player 1
    session.results = [];
    startRound();
  });

  dom.changePlayerBtn.addEventListener('click', () => {
    GameTimer.reset();
    dom.playerInput.value = '';
    dom.player2Input.value = '';
    dom.duoResult.classList.add('hidden');
    refreshResumeButton();
    showScreen('welcome');
    dom.playerInput.focus();
  });

  /* ------------------------------------------------------------------ *
   *  Init
   * ------------------------------------------------------------------ */
  const prefs = SaveGame.loadPrefs();
  if (prefs.muted) toggleMute(); // restore persisted sound preference
  refreshResumeButton();
  showScreen('welcome');
  dom.playerInput.focus();
})();
