"use strict";

/**
 * Defense Grid - Phase 1: Foundation, Game Loop & Futuristic Battlefield
 */
(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const fpsEl = document.getElementById("fps-val");
  const resEl = document.getElementById("viewport-res");
  const hpEl = document.getElementById("reactor-hp");
  const shieldEl = document.getElementById("reactor-shield");
  const energyEl = document.getElementById("energy-val");
  const waveEl = document.getElementById("wave-val");
  const scoreEl = document.getElementById("score-val");
  const enemyCountEl = document.getElementById("enemy-count-val");
  const timerEl = document.getElementById("timer-val");
  const nodeStatusEl = document.getElementById("node-status");
  const gridCompletionEl = document.getElementById("grid-completion");
  const tutorialTextEl = document.getElementById("tutorial-text");
  const endOverlayEl = document.getElementById("end-overlay");
  const endTitleEl = document.getElementById("end-title");
  const endSubtitleEl = document.getElementById("end-subtitle");
  const endScoreEl = document.getElementById("end-score");
  const endHpEl = document.getElementById("end-hp");
  const restartBtn = document.getElementById("restart-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const endMenuBtn = document.getElementById("end-menu-btn");
  const hudSectorEl = document.getElementById("hud-sector");
  const muteBtn = document.getElementById("mute-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const menuOverlayEl = document.getElementById("menu-overlay");
  const pauseOverlayEl = document.getElementById("pause-overlay");
  const startGameBtn = document.getElementById("start-game-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const instructionsPanel = document.getElementById("instructions-panel");
  const menuAudioBtn = document.getElementById("menu-audio-btn");
  const selectLvl1Btn = document.getElementById("select-lvl-1");
  const selectLvl2Btn = document.getElementById("select-lvl-2");
  const resetProgressBtn = document.getElementById("reset-progress-btn");
  const menuHighScoreEl = document.getElementById("menu-high-score");
  const diffEasyBtn = document.getElementById("diff-easy");
  const diffMediumBtn = document.getElementById("diff-medium");
  const diffHardBtn = document.getElementById("diff-hard");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseRestartBtn = document.getElementById("pause-restart-btn");
  const mainMenuBtn = document.getElementById("main-menu-btn");

  const CONNECTION_COST = 40;
  const SAVE_KEY = "defenseGrid_save_v1";

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          highScore: Number(parsed.highScore) || 0,
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { highScore: 0, completedLevels: [] };
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }

  function updateMenuProgressUI() {
    const progress = loadProgress();
    if (menuHighScoreEl) {
      menuHighScoreEl.textContent = String(progress.highScore);
    }
    if (selectLvl1Btn) {
      selectLvl1Btn.textContent = progress.completedLevels.includes(1)
        ? "SECTOR 01 ✓"
        : "SECTOR 01";
    }
    if (selectLvl2Btn) {
      selectLvl2Btn.textContent = progress.completedLevels.includes(2)
        ? "SECTOR 02 ✓"
        : "SECTOR 02";
    }
  }

  // Web Audio API Sound System
  const audio = {
    ctx: null,
    muted: false,
    bgmGain: null,
    bgmStarted: false,
  };

  function ensureAudio() {
    if (!audio.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audio.ctx = new AudioCtx();
      }
    }
    if (audio.ctx && audio.ctx.state === "suspended") {
      audio.ctx.resume();
    }
    if (audio.ctx && !audio.bgmStarted && !audio.muted) {
      startBackgroundDrone();
    }
  }

  function startBackgroundDrone() {
    if (!audio.ctx || audio.bgmStarted) return;
    audio.bgmStarted = true;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 55;
    gain.gain.value = audio.muted ? 0 : 0.035;
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start();
    audio.bgmGain = gain;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, endFreq = null) {
    if (audio.muted || !audio.ctx) return;
    const now = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playConnectSound(connected) {
    if (connected) {
      playTone(440, 0.12, "triangle", 0.08, 660);
    } else {
      playTone(480, 0.12, "triangle", 0.06, 280);
    }
  }

  function playLaserSound() {
    playTone(720, 0.07, "sawtooth", 0.04, 260);
  }

  function playExplosionSound() {
    playTone(130, 0.18, "square", 0.06, 40);
  }

  function playWarningSound() {
    playTone(320, 0.1, "square", 0.06);
  }

  function playVictorySound() {
    playTone(523.25, 0.15, "triangle", 0.08);
    setTimeout(() => playTone(659.25, 0.15, "triangle", 0.08), 110);
    setTimeout(() => playTone(783.99, 0.25, "triangle", 0.09), 220);
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.bgmGain) {
      audio.bgmGain.gain.value = audio.muted ? 0 : 0.035;
    }
    if (!audio.muted) {
      ensureAudio();
    }
    if (muteBtn) {
      muteBtn.textContent = audio.muted ? "AUDIO: OFF" : "AUDIO: ON";
      muteBtn.classList.toggle("muted", audio.muted);
    }
    if (menuAudioBtn) {
      menuAudioBtn.textContent = audio.muted ? "AUDIO: OFF" : "AUDIO: ON";
    }
  }

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    score: 0,
    wave: 1,
    waveState: "ACTIVE",
    waveEnemiesToSpawn: 6,
    waveIntermissionTimer: 0,
    level: 1,
    survivalTarget: 60,
    victory: false,
    paused: true,
    menuOpen: true,
    selectedMenuLevel: 1,
    difficulty: "medium",
    lastFrameTime: 0,
    fpsAccumulator: 0,
    fpsFrames: 0,
    reactor: {
      x: 0,
      y: 0,
      baseRadius: 34,
      hp: 100,
      maxHp: 100,
      shield: 100,
      maxShield: 100,
      energy: 250,
      maxEnergy: 500,
      shieldRegenRate: 4,
      energyRegenRate: 6,
      pulsePhase: 0,
      damageFlash: 0,
      shieldFlash: 0,
      destroyed: false,
      destructionTime: 0,
    },
    particles: [],
    ambientDust: [],
    debris: [],
    nodes: [],
    connections: [],
    envSwitches: [],
    enemies: [],
    beams: [],
    explosions: [],
    enemySpawnTimer: 1.5,
    selectedNodeId: null,
    hoveredNodeId: null,
    hoveredSwitchId: null,
    mouseX: 0,
    mouseY: 0,
    radarAngle: 0,
    shockwaveRadius: 0,
  };

  function initParticles(count = 42) {
    state.particles = [];
    for (let i = 0; i < count; i++) {
      state.particles.push({
        angle: Math.random() * Math.PI * 2,
        distance: 90 + Math.random() * 360,
        speed: 14 + Math.random() * 26,
        size: 1 + Math.random() * 2,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }

    state.ambientDust = [];
    for (let i = 0; i < 55; i++) {
      state.ambientDust.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: (Math.random() - 0.5) * 0.012,
        size: 0.8 + Math.random() * 1.6,
        alpha: 0.15 + Math.random() * 0.35,
      });
    }
  }

  function initDefenseNodes(count = 6) {
    state.nodes = [];
    for (let i = 0; i < count; i++) {
      state.nodes.push({
        id: i + 1,
        angle: (i / count) * Math.PI * 2 - Math.PI * 0.5,
        x: 0,
        y: 0,
        radius: 16,
        hp: 100,
        maxHp: 100,
        active: true,
        destroyed: false,
        fireCooldown: 0,
      });
    }
    positionDefenseNodes();
  }

  function positionDefenseNodes() {
    const orbitRadius = Math.max(95, Math.min(state.width, state.height) * 0.22);
    for (const node of state.nodes) {
      node.x = state.reactor.x + Math.cos(node.angle) * orbitRadius;
      node.y = state.reactor.y + Math.sin(node.angle) * orbitRadius;
    }
    positionEnvSwitches();
  }

  function initEnvSwitches() {
    state.envSwitches = [
      { id: 1, label: "SW-01", angle: Math.PI, x: 0, y: 0, radius: 14, active: false, timer: 0, cooldown: 0 },
      { id: 2, label: "SW-02", angle: 0, x: 0, y: 0, radius: 14, active: false, timer: 0, cooldown: 0 },
    ];
    positionEnvSwitches();
  }

  function positionEnvSwitches() {
    const swDist = Math.max(150, Math.min(state.width, state.height) * 0.36);
    for (const sw of state.envSwitches) {
      sw.x = state.reactor.x + Math.cos(sw.angle) * swDist;
      sw.y = state.reactor.y + Math.sin(sw.angle) * swDist;
    }
  }

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = Math.max(1, Math.floor(rect.width));
    state.height = Math.max(1, Math.floor(rect.height));

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    state.reactor.x = state.width * 0.5;
    state.reactor.y = state.height * 0.5;
    positionDefenseNodes();

    if (resEl) {
      resEl.textContent = `RES: ${state.width}x${state.height}`;
    }
  }

  function updateHud() {
    const { reactor } = state;
    const hpPct = Math.max(0, Math.round((reactor.hp / reactor.maxHp) * 100));
    const shieldPct = Math.max(0, Math.round((reactor.shield / reactor.maxShield) * 100));

    if (hpEl) {
      hpEl.textContent = `${hpPct}%`;
      hpEl.classList.toggle("warning", hpPct <= 50 && hpPct > 25);
      hpEl.classList.toggle("critical", hpPct <= 25);
    }
    if (shieldEl) {
      shieldEl.textContent = `${shieldPct}%`;
      shieldEl.classList.toggle("warning", shieldPct <= 35 && shieldPct > 0);
      shieldEl.classList.toggle("critical", shieldPct === 0);
    }
    if (energyEl) {
      const currentEnergy = Math.floor(reactor.energy);
      energyEl.textContent = `${currentEnergy}/${reactor.maxEnergy}`;
      energyEl.classList.toggle("warning", currentEnergy < CONNECTION_COST && currentEnergy > 15);
      energyEl.classList.toggle("critical", currentEnergy <= 15);
    }
    if (waveEl) {
      waveEl.textContent = String(state.wave).padStart(2, "0");
    }
    if (scoreEl) {
      scoreEl.textContent = String(state.score);
    }
    if (enemyCountEl) {
      enemyCountEl.textContent = String(state.enemies.length);
    }
    if (timerEl) {
      const totalSec = Math.floor(state.time);
      const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
      const secs = String(totalSec % 60).padStart(2, "0");
      timerEl.textContent = `${mins}:${secs}`;
    }
    if (nodeStatusEl) {
      const selected = state.nodes.find((n) => n.id === state.selectedNodeId);
      if (selected) {
        const statusText = selected.active ? "ACTIVE" : "STANDBY";
        const linkCount = state.connections.filter(
          (c) => c.a === selected.id || c.b === selected.id
        ).length;
        nodeStatusEl.textContent = `NODE 0${selected.id}: ${selected.hp}% [${statusText}] | LINKS: ${linkCount}`;
      } else {
        nodeStatusEl.textContent = `NODE: NONE | LINKS: ${state.connections.length}`;
      }
    }
    if (gridCompletionEl) {
      const protectedCount = getProtectedSectorCount();
      const total = state.nodes.length || 6;
      const pct = Math.round((protectedCount / total) * 100);
      gridCompletionEl.textContent =
        protectedCount === total
          ? `GRID: ${protectedCount}/${total} (100% SEALED)`
          : `GRID: ${protectedCount}/${total} (${pct}%)`;
    }
    if (tutorialTextEl) {
      if (state.connections.length === 0) {
        tutorialTextEl.textContent =
          state.selectedNodeId === null
            ? "Click any defense node to select it."
            : "Click another node to connect an energy beam.";
      } else {
        const remaining = Math.max(0, Math.ceil(state.survivalTarget - state.time));
        tutorialTextEl.textContent =
          state.level === 2
            ? `Sector 02: Links cost ${CONNECTION_COST} energy. Press E to switch nodes. Survive ${remaining}s!`
            : `Connect nodes to seal the grid. Survive ${remaining}s to win!`;
      }
    }
  }

  function damageReactor(amount) {
    const { reactor } = state;
    if (reactor.destroyed || amount <= 0) return;

    reactor.damageFlash = 1.0;
    let remaining = amount;

    if (reactor.shield > 0) {
      reactor.shieldFlash = 1.0;
      const absorbed = Math.min(reactor.shield, remaining);
      reactor.shield -= absorbed;
      remaining -= absorbed;
    }

    if (remaining > 0) {
      reactor.hp = Math.max(0, reactor.hp - remaining);
    }

    if (reactor.hp <= 0 && !reactor.destroyed) {
      reactor.destroyed = true;
      reactor.destructionTime = 0;
      playWarningSound();
      showEndScreen(false);
      state.debris = [];
      for (let i = 0; i < 36; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 200;
        state.debris.push({
          x: reactor.x,
          y: reactor.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 4,
          life: 1.0,
        });
      }
    }

    updateHud();
  }

  function showEndScreen(isVictory) {
    const progress = loadProgress();
    if (state.score > progress.highScore) {
      progress.highScore = state.score;
    }
    if (isVictory && !progress.completedLevels.includes(state.level)) {
      progress.completedLevels.push(state.level);
    }
    saveProgress(progress);
    updateMenuProgressUI();

    if (!endOverlayEl) return;
    const card = endOverlayEl.querySelector(".end-card");
    if (card) {
      card.classList.toggle("defeat", !isVictory);
    }
    if (endTitleEl) {
      endTitleEl.textContent = isVictory
        ? `SECTOR 0${state.level} SECURED`
        : "REACTOR DESTROYED";
    }
    if (endSubtitleEl) {
      endSubtitleEl.textContent = isVictory
        ? `Level ${state.level} survival objective complete!`
        : "The central reactor has fallen.";
    }
    if (endScoreEl) endScoreEl.textContent = String(state.score);
    if (endHpEl) {
      const hpPct = Math.max(0, Math.round((state.reactor.hp / state.reactor.maxHp) * 100));
      endHpEl.textContent = `${hpPct}%`;
    }
    if (restartBtn) {
      restartBtn.textContent = isVictory ? "PLAY AGAIN" : "RETRY SECTOR";
    }
    if (nextLevelBtn) {
      nextLevelBtn.classList.toggle("hidden", !(isVictory && state.level === 1));
    }
    endOverlayEl.classList.remove("hidden");
  }

  function applyDifficultySettings() {
    if (state.difficulty === "easy") {
      state.reactor.energyRegenRate = 8;
      state.reactor.shieldRegenRate = 6;
    } else if (state.difficulty === "hard") {
      state.reactor.energyRegenRate = 4;
      state.reactor.shieldRegenRate = 2.5;
    } else {
      state.reactor.energyRegenRate = 6;
      state.reactor.shieldRegenRate = 4;
    }
  }

  function startLevel(levelNum) {
    state.level = levelNum;
    state.survivalTarget = levelNum === 2 ? 75 : 60;
    if (hudSectorEl) {
      hudSectorEl.textContent = `SECTOR 0${levelNum} // ${state.difficulty.toUpperCase()}`;
    }
    applyDifficultySettings();
    initDefenseNodes(levelNum === 2 ? 8 : 6);
    resetGame();
  }

  function resetGame() {
    state.time = 0;
    state.score = 0;
    state.wave = 1;
    state.waveState = "ACTIVE";
    state.waveEnemiesToSpawn = 6;
    state.waveIntermissionTimer = 0;
    state.victory = false;
    state.enemies = [];
    state.beams = [];
    state.explosions = [];
    state.debris = [];
    state.connections = [];
    state.selectedNodeId = null;
    state.enemySpawnTimer = 1.5;

    state.reactor.hp = state.reactor.maxHp;
    state.reactor.shield = state.reactor.maxShield;
    state.reactor.energy = 250;
    state.reactor.damageFlash = 0;
    state.reactor.shieldFlash = 0;
    state.reactor.destroyed = false;
    state.reactor.destructionTime = 0;

    for (const sw of state.envSwitches) {
      sw.active = false;
      sw.timer = 0;
      sw.cooldown = 0;
    }

    if (endOverlayEl) {
      endOverlayEl.classList.add("hidden");
    }
    updateHud();
  }

  function update(dt) {
    if (state.victory || state.paused || state.menuOpen) return;

    state.time += dt;
    state.reactor.pulsePhase += dt * 2.4;
    state.radarAngle = (state.radarAngle + dt * 0.55) % (Math.PI * 2);

    if (state.reactor.damageFlash > 0) {
      state.reactor.damageFlash = Math.max(0, state.reactor.damageFlash - dt * 3.2);
    }
    if (state.reactor.shieldFlash > 0) {
      state.reactor.shieldFlash = Math.max(0, state.reactor.shieldFlash - dt * 4.0);
    }

    if (state.reactor.destroyed) {
      state.reactor.destructionTime += dt;
      for (const d of state.debris) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vx *= 0.98;
        d.vy *= 0.98;
        d.life = Math.max(0, d.life - dt * 0.45);
      }
    } else {
      state.reactor.shield = Math.min(
        state.reactor.maxShield,
        state.reactor.shield + state.reactor.shieldRegenRate * dt
      );
      state.reactor.energy = Math.min(
        state.reactor.maxEnergy,
        state.reactor.energy + state.reactor.energyRegenRate * dt
      );

      updateEnemies(dt);
      updateCombat(dt);
      updateEnvSwitches(dt);

      if (state.time >= state.survivalTarget) {
        state.time = state.survivalTarget;
        state.victory = true;
        playVictorySound();
        showEndScreen(true);
      }
    }

    updateHud();

    const maxR = Math.min(state.width, state.height) * 0.48;
    state.shockwaveRadius += dt * 95;
    if (state.shockwaveRadius > maxR) {
      state.shockwaveRadius = state.reactor.baseRadius + 10;
    }

    const maxDist = Math.hypot(state.width, state.height) * 0.5;
    for (const p of state.particles) {
      p.distance -= p.speed * dt;
      p.angle += 0.12 * dt;
      if (p.distance < state.reactor.baseRadius + 10) {
        p.distance = Math.max(140, maxDist * (0.55 + Math.random() * 0.45));
        p.angle = Math.random() * Math.PI * 2;
      }
    }

    for (const d of state.ambientDust) {
      d.x = (d.x + d.vx * dt + 1) % 1;
      d.y = (d.y + d.vy * dt + 1) % 1;
    }
  }

  function drawBackground() {
    const { width, height, reactor, level } = state;
    const bgGrad = ctx.createRadialGradient(
      reactor.x,
      reactor.y,
      20,
      reactor.x,
      reactor.y,
      Math.max(width, height) * 0.65
    );
    if (level === 2) {
      bgGrad.addColorStop(0, "#1f1224");
      bgGrad.addColorStop(0.55, "#110a18");
      bgGrad.addColorStop(1, "#05040a");
    } else {
      bgGrad.addColorStop(0, "#0b1d33");
      bgGrad.addColorStop(0.55, "#06101f");
      bgGrad.addColorStop(1, "#030710");
    }

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawTacticalGrid() {
    const { width, height } = state;
    const gridSize = 48;

    ctx.save();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.06)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = (width * 0.5) % gridSize; x < width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (height * 0.5) % gridSize; y < height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Accentuate primary tactical axes
    ctx.strokeStyle = "rgba(0, 229, 255, 0.18)";
    ctx.shadowColor = "rgba(0, 229, 255, 0.35)";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(width * 0.5, 0);
    ctx.lineTo(width * 0.5, height);
    ctx.moveTo(0, height * 0.5);
    ctx.lineTo(width, height * 0.5);
    ctx.stroke();

    // Glowing grid node intersections
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(0, 229, 255, 0.22)";
    const startX = (width * 0.5) % gridSize;
    const startY = (height * 0.5) % gridSize;
    for (let x = startX; x < width; x += gridSize * 2) {
      for (let y = startY; y < height; y += gridSize * 2) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    ctx.restore();
  }

  function drawEnvironmentalEffects() {
    const { reactor, width, height, radarAngle, shockwaveRadius, ambientDust } = state;
    const maxR = Math.min(width, height) * 0.44;

    ctx.save();

    // Drifting ambient background particles
    for (const d of ambientDust) {
      ctx.fillStyle = `rgba(140, 220, 255, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x * width, d.y * height, d.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle rotating radar sweep
    const sweepGrad = ctx.createRadialGradient(
      reactor.x,
      reactor.y,
      reactor.baseRadius,
      reactor.x,
      reactor.y,
      maxR
    );
    sweepGrad.addColorStop(0, "rgba(0, 229, 255, 0.08)");
    sweepGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
    ctx.fillStyle = sweepGrad;
    ctx.beginPath();
    ctx.moveTo(reactor.x, reactor.y);
    ctx.arc(reactor.x, reactor.y, maxR, radarAngle, radarAngle + 0.38);
    ctx.closePath();
    ctx.fill();

    // Expanding reactor energy shockwave ring
    const waveAlpha = Math.max(0, 0.28 * (1 - shockwaveRadius / (maxR * 1.1)));
    ctx.strokeStyle = `rgba(0, 229, 255, ${waveAlpha})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(reactor.x, reactor.y, shockwaveRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawSectorRingsAndConduits() {
    const { reactor, width, height, time } = state;
    const maxR = Math.min(width, height) * 0.44;
    const ringRatios = [0.28, 0.52, 0.78, 1.0];

    ctx.save();
    for (let i = 0; i < ringRatios.length; i++) {
      const r = maxR * ringRatios[i];
      ctx.strokeStyle =
        i === ringRatios.length - 1
          ? "rgba(0, 229, 255, 0.2)"
          : "rgba(0, 229, 255, 0.1)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash(i % 2 === 0 ? [8, 10] : []);
      ctx.beginPath();
      ctx.arc(reactor.x, reactor.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 8 radial energy conduits leading to the central reactor
    const lanes = 8;
    for (let i = 0; i < lanes; i++) {
      const angle = (i / lanes) * Math.PI * 2;
      const innerR = reactor.baseRadius + 22;
      const outerR = maxR;
      const x1 = reactor.x + Math.cos(angle) * innerR;
      const y1 = reactor.y + Math.sin(angle) * innerR;
      const x2 = reactor.x + Math.cos(angle) * outerR;
      const y2 = reactor.y + Math.sin(angle) * outerR;

      ctx.strokeStyle = "rgba(0, 229, 255, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Animated energy pulse traveling inward along each conduit
      const pulseT = (time * 0.45 + i * 0.125) % 1;
      const px = x2 + (x1 - x2) * pulseT;
      const py = y2 + (y1 - y2) * pulseT;
      ctx.fillStyle = "rgba(0, 229, 255, 0.75)";
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles() {
    const { reactor, particles } = state;
    ctx.save();
    for (const p of particles) {
      const x = reactor.x + Math.cos(p.angle) * p.distance;
      const y = reactor.y + Math.sin(p.angle) * p.distance;
      ctx.fillStyle = `rgba(94, 232, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCentralReactor() {
    const { reactor, time, debris } = state;

    if (reactor.destroyed) {
      ctx.save();
      const blastRadius = Math.min(180, reactor.destructionTime * 190);
      const blastAlpha = Math.max(0, 0.85 - reactor.destructionTime * 0.55);
      if (blastAlpha > 0) {
        const blast = ctx.createRadialGradient(
          reactor.x,
          reactor.y,
          4,
          reactor.x,
          reactor.y,
          blastRadius
        );
        blast.addColorStop(0, `rgba(255, 240, 200, ${blastAlpha})`);
        blast.addColorStop(0.4, `rgba(255, 90, 50, ${blastAlpha * 0.7})`);
        blast.addColorStop(1, "rgba(255, 40, 20, 0)");
        ctx.fillStyle = blast;
        ctx.beginPath();
        ctx.arc(reactor.x, reactor.y, blastRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const d of debris) {
        if (d.life <= 0) continue;
        ctx.fillStyle = `rgba(255, 130, 60, ${d.life})`;
        ctx.fillRect(d.x - d.size * 0.5, d.y - d.size * 0.5, d.size, d.size);
      }

      ctx.fillStyle = "rgba(255, 71, 87, 0.92)";
      ctx.font = "bold 16px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("REACTOR DESTROYED", reactor.x, reactor.y + 6);
      ctx.restore();
      return;
    }

    const pulse = Math.sin(reactor.pulsePhase) * 0.5 + 0.5;
    const coreRadius = reactor.baseRadius + pulse * 4;
    const hpRatio = reactor.hp / reactor.maxHp;
    const isCritical = hpRatio <= 0.35;
    const warningFlash = isCritical ? Math.sin(time * 10) * 0.5 + 0.5 : 0;

    ctx.save();

    // Outer ambient glow (shifts toward red/amber on damage or critical HP)
    const glow = ctx.createRadialGradient(
      reactor.x,
      reactor.y,
      coreRadius * 0.2,
      reactor.x,
      reactor.y,
      coreRadius * 2.7
    );
    if (reactor.damageFlash > 0.1 || isCritical) {
      glow.addColorStop(0, `rgba(255, 90, 70, ${0.45 + warningFlash * 0.25})`);
      glow.addColorStop(0.5, "rgba(255, 70, 50, 0.18)");
      glow.addColorStop(1, "rgba(255, 40, 20, 0)");
    } else {
      glow.addColorStop(0, "rgba(0, 229, 255, 0.55)");
      glow.addColorStop(0.5, "rgba(0, 170, 255, 0.16)");
      glow.addColorStop(1, "rgba(0, 229, 255, 0)");
    }

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(reactor.x, reactor.y, coreRadius * 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Hexagonal containment housing
    ctx.save();
    ctx.translate(reactor.x, reactor.y);
    ctx.rotate(time * 0.15);
    ctx.strokeStyle = isCritical
      ? `rgba(255, 71, 87, ${0.55 + warningFlash * 0.4})`
      : "rgba(0, 229, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const hexR = reactor.baseRadius + 20;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Shield arc indicator
    if (reactor.shield > 0) {
      const shieldFrac = reactor.shield / reactor.maxShield;
      ctx.strokeStyle =
        reactor.shieldFlash > 0.1
          ? `rgba(180, 245, 255, ${0.7 + reactor.shieldFlash * 0.3})`
          : "rgba(80, 200, 255, 0.8)";
      ctx.lineWidth = reactor.shieldFlash > 0.1 ? 5 : 3;
      ctx.beginPath();
      ctx.arc(
        reactor.x,
        reactor.y,
        reactor.baseRadius + 26,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * shieldFrac
      );
      ctx.stroke();
    }

    // Rotating outer containment ring
    ctx.save();
    ctx.translate(reactor.x, reactor.y);
    ctx.rotate(time * 0.5);
    ctx.strokeStyle = isCritical ? "rgba(255, 95, 95, 0.85)" : "rgba(0, 229, 255, 0.7)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const start = i * (Math.PI * 0.5) + 0.18;
      const end = (i + 1) * (Math.PI * 0.5) - 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, reactor.baseRadius + 14, start, end);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating turbine blades
    ctx.save();
    ctx.translate(reactor.x, reactor.y);
    ctx.rotate(-time * 1.1);
    ctx.strokeStyle = isCritical ? "rgba(255, 176, 32, 0.85)" : "rgba(44, 245, 156, 0.85)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (reactor.baseRadius * 0.55), Math.sin(a) * (reactor.baseRadius * 0.55));
      ctx.lineTo(Math.cos(a) * (reactor.baseRadius + 6), Math.sin(a) * (reactor.baseRadius + 6));
      ctx.stroke();
    }
    ctx.restore();

    // Reactor core sphere
    const coreGrad = ctx.createRadialGradient(
      reactor.x - 6,
      reactor.y - 6,
      4,
      reactor.x,
      reactor.y,
      coreRadius
    );
    coreGrad.addColorStop(0, "#ffffff");
    coreGrad.addColorStop(0.35, isCritical ? "#ff8a80" : "#74f7ff");
    coreGrad.addColorStop(0.8, isCritical ? "#d50000" : "#0099cc");
    coreGrad.addColorStop(1, isCritical ? "#4a0000" : "#003d5c");

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(reactor.x, reactor.y, coreRadius * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function spawnEnemy(isBoss = false) {
    const { width, height, reactor, level, wave } = state;
    const angle = Math.random() * Math.PI * 2;
    const spawnDist = Math.hypot(width, height) * 0.52;
    const x = reactor.x + Math.cos(angle) * spawnDist;
    const y = reactor.y + Math.sin(angle) * spawnDist;
    const isHard = level === 2 || state.difficulty === "hard";
    const diffMult = state.difficulty === "easy" ? 0.75 : state.difficulty === "hard" ? 1.3 : 1.0;
    const speedScale = (wave - 1) * 5;
    const hpScale = (wave - 1) * 8;

    if (isBoss) {
      state.enemies.push({
        x,
        y,
        radius: 20,
        speed: (26 + wave * 1.5) * diffMult,
        hp: Math.round((180 + hpScale * 2) * diffMult),
        maxHp: Math.round((180 + hpScale * 2) * diffMult),
        damage: Math.round(28 * diffMult),
        phase: 0,
        isBoss: true,
        specialCooldown: 3.5,
      });
      return;
    }

    state.enemies.push({
      x,
      y,
      radius: 10,
      speed: ((isHard ? 55 + Math.random() * 23 : 38 + Math.random() * 14) + speedScale) * diffMult,
      hp: Math.round(((isHard ? 50 : 30) + hpScale) * diffMult),
      maxHp: Math.round(((isHard ? 50 : 30) + hpScale) * diffMult),
      damage: Math.round((isHard ? 16 : 10) * diffMult),
      phase: Math.random() * Math.PI * 2,
      isBoss: false,
    });
  }

  function distanceToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function updateEnemies(dt) {
    const { reactor, enemies, connections, nodes } = state;

    if (state.waveState === "INTERMISSION") {
      state.waveIntermissionTimer -= dt;
      if (state.waveIntermissionTimer <= 0) {
        state.wave += 1;
        state.waveState = "ACTIVE";
        state.waveEnemiesToSpawn = 4 + state.wave * 2;
        if (state.wave % 3 === 0) {
          spawnEnemy(true);
        }
      }
    } else {
      state.enemySpawnTimer -= dt;
      if (state.enemySpawnTimer <= 0 && state.waveEnemiesToSpawn > 0) {
        spawnEnemy(false);
        state.waveEnemiesToSpawn -= 1;
        const baseInterval = state.level === 2 ? 1.8 : 2.8;
        state.enemySpawnTimer = Math.max(0.75, baseInterval - (state.wave - 1) * 0.15);
      }

      if (state.waveEnemiesToSpawn <= 0 && enemies.length === 0) {
        state.waveState = "INTERMISSION";
        state.waveIntermissionTimer = 3.0;
      }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.phase += dt * 8;

      if (e.isBoss) {
        e.specialCooldown -= dt;
        if (e.specialCooldown <= 0) {
          e.specialCooldown = 3.5;
          damageReactor(6);
          spawnExplosion(e.x, e.y);
        }
      }

      const dx = reactor.x - e.x;
      const dy = reactor.y - e.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.001) {
        e.x += (dx / dist) * e.speed * dt;
        e.y += (dy / dist) * e.speed * dt;
      }

      // Collision with active defense grid beams
      for (const conn of connections) {
        const nodeA = nodes.find((n) => n.id === conn.a);
        const nodeB = nodes.find((n) => n.id === conn.b);
        if (!nodeA || !nodeB) continue;

        if (distanceToSegment(e.x, e.y, nodeA.x, nodeA.y, nodeB.x, nodeB.y) <= e.radius + 3) {
          e.hp -= 90 * dt;
        }
      }

      if (e.hp <= 0) {
        spawnExplosion(e.x, e.y);
        state.score += 100;
        enemies.splice(i, 1);
        continue;
      }

      // Collision with defense nodes
      let hitNode = false;
      for (const node of nodes) {
        if (node.destroyed) continue;
        if (Math.hypot(e.x - node.x, e.y - node.y) <= e.radius + node.radius) {
          node.hp = Math.max(0, node.hp - e.damage * 1.5);
          spawnExplosion(e.x, e.y);
          enemies.splice(i, 1);
          hitNode = true;

          if (node.hp <= 0) {
            node.destroyed = true;
            node.active = false;
            disconnectNodeLinks(node.id);
            spawnExplosion(node.x, node.y);
            if (tutorialTextEl) {
              tutorialTextEl.textContent = `ALERT: NODE 0${node.id} DESTROYED!`;
            }
          } else if (tutorialTextEl) {
            tutorialTextEl.textContent = `WARNING: NODE 0${node.id} UNDER ATTACK (${Math.ceil(node.hp)}%)`;
          }
          break;
        }
      }
      if (hitNode) continue;

      // Collision with central reactor
      if (dist <= reactor.baseRadius + e.radius) {
        damageReactor(e.damage);
        enemies.splice(i, 1);
      }
    }
  }

  function drawEnemies() {
    const { enemies, reactor } = state;
    if (enemies.length === 0) return;

    ctx.save();
    for (const e of enemies) {
      const angle = Math.atan2(reactor.y - e.y, reactor.x - e.x);
      const pulse = Math.sin(e.phase) * 0.5 + 0.5;

      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(angle);

      // Thruster glow
      ctx.fillStyle = `rgba(255, 140, 50, ${0.45 + pulse * 0.4})`;
      ctx.beginPath();
      ctx.arc(-e.radius * 0.9, 0, 3.5 + pulse * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Enemy hull (sleek diamond/chevron, or armored boss)
      ctx.fillStyle = e.isBoss ? "#ff2e63" : "#ff4757";
      ctx.strokeStyle = e.isBoss ? "#ffd166" : "#ffb8b8";
      ctx.lineWidth = e.isBoss ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(e.radius + 2, 0);
      ctx.lineTo(-e.radius * 0.7, -e.radius * 0.75);
      ctx.lineTo(-e.radius * 0.35, 0);
      ctx.lineTo(-e.radius * 0.7, e.radius * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Health bar if damaged
      if (e.hp < e.maxHp) {
        const barW = 22;
        const barH = 3;
        const bx = e.x - barW * 0.5;
        const by = e.y - e.radius - 8;
        ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = "#ff6b81";
        ctx.fillRect(bx, by, barW * Math.max(0, e.hp / e.maxHp), barH);
      }
    }
    ctx.restore();
  }

  function spawnExplosion(x, y) {
    playExplosionSound();
    const sparks = [];
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 1.5 + Math.random() * 2.5,
      });
    }
    state.explosions.push({
      x,
      y,
      radius: 4,
      maxRadius: 32,
      life: 1.0,
      sparks,
    });
  }

  function isNodeConnected(nodeId) {
    return state.connections.some((c) => c.a === nodeId || c.b === nodeId);
  }

  function updateCombat(dt) {
    const { nodes, enemies, beams, explosions } = state;
    const detectRange = 175;

    for (const node of nodes) {
      if (node.fireCooldown > 0) {
        node.fireCooldown = Math.max(0, node.fireCooldown - dt);
      }

      if (!node.active || !isNodeConnected(node.id) || node.fireCooldown > 0) {
        continue;
      }

      // Detect nearest enemy within range
      let target = null;
      let bestDist = detectRange;
      for (const e of enemies) {
        const d = Math.hypot(e.x - node.x, e.y - node.y);
        if (d <= bestDist) {
          bestDist = d;
          target = e;
        }
      }

      if (target) {
        node.fireCooldown = 0.45;
        target.hp -= 22;
        playLaserSound();
        beams.push({
          x1: node.x,
          y1: node.y,
          x2: target.x,
          y2: target.y,
          life: 1.0,
        });

        if (target.hp <= 0) {
          spawnExplosion(target.x, target.y);
          state.score += 100;
          const idx = enemies.indexOf(target);
          if (idx >= 0) enemies.splice(idx, 1);
        }
      }
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].life -= dt * 5.5;
      if (beams[i].life <= 0) beams.splice(i, 1);
    }

    for (let i = explosions.length - 1; i >= 0; i--) {
      const ex = explosions[i];
      ex.life -= dt * 2.4;
      ex.radius += dt * 70;
      for (const s of ex.sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
      }
      if (ex.life <= 0) explosions.splice(i, 1);
    }
  }

  function drawCombatEffects() {
    const { beams, explosions } = state;
    ctx.save();

    for (const b of beams) {
      ctx.strokeStyle = `rgba(44, 245, 156, ${b.life})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${b.life * 0.85})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }

    for (const ex of explosions) {
      ctx.strokeStyle = `rgba(255, 150, 60, ${ex.life})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Inner impact flash ring
      ctx.strokeStyle = `rgba(255, 245, 200, ${ex.life * 0.7})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.radius * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      for (const s of ex.sparks) {
        ctx.fillStyle = `rgba(255, 210, 100, ${ex.life})`;
        ctx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
      }
    }

    ctx.restore();
  }

  function updateEnvSwitches(dt) {
    const { envSwitches, enemies, reactor } = state;
    const barrierRadius = Math.max(150, Math.min(state.width, state.height) * 0.36);

    for (const sw of envSwitches) {
      if (sw.active) {
        sw.timer -= dt;
        if (sw.timer <= 0) {
          sw.active = false;
          sw.timer = 0;
          sw.cooldown = 4.0;
        } else {
          // Barrier blocks/damages enemies in this switch's 120-degree arc
          for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            const dist = Math.hypot(e.x - reactor.x, e.y - reactor.y);
            if (Math.abs(dist - barrierRadius) <= e.radius + 8) {
              const eAngle = Math.atan2(e.y - reactor.y, e.x - reactor.x);
              let diff = Math.abs(eAngle - sw.angle);
              if (diff > Math.PI) diff = Math.PI * 2 - diff;
              if (diff <= Math.PI / 3) {
                e.hp -= 140 * dt;
                if (e.hp <= 0) {
                  spawnExplosion(e.x, e.y);
                  state.score += 100;
                  enemies.splice(i, 1);
                }
              }
            }
          }
        }
      } else if (sw.cooldown > 0) {
        sw.cooldown = Math.max(0, sw.cooldown - dt);
      }
    }
  }

  function drawEnvSwitches() {
    const { envSwitches, reactor } = state;
    const barrierRadius = Math.max(150, Math.min(state.width, state.height) * 0.36);

    ctx.save();
    for (const sw of envSwitches) {
      // Active barrier arc
      if (sw.active) {
        ctx.strokeStyle = "rgba(44, 245, 156, 0.75)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(reactor.x, reactor.y, barrierRadius, sw.angle - Math.PI / 3, sw.angle + Math.PI / 3);
        ctx.stroke();

        ctx.strokeStyle = "rgba(44, 245, 156, 0.2)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(reactor.x, reactor.y, barrierRadius, sw.angle - Math.PI / 3, sw.angle + Math.PI / 3);
        ctx.stroke();
      }

      // Switch pad
      ctx.fillStyle = sw.active ? "#123d2e" : sw.cooldown > 0 ? "#241820" : "#0e2238";
      ctx.strokeStyle = sw.active
        ? "#2cf59c"
        : sw.cooldown > 0
          ? "rgba(255, 176, 32, 0.6)"
          : "rgba(0, 229, 255, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Timer or cooldown arc
      if (sw.active || sw.cooldown > 0) {
        const frac = sw.active ? sw.timer / 8.0 : 1 - sw.cooldown / 4.0;
        ctx.strokeStyle = sw.active ? "#2cf59c" : "#ffb020";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius + 4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
        ctx.stroke();
      }

      ctx.fillStyle = "#e4f4ff";
      ctx.font = "bold 9px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(sw.label, sw.x, sw.y + 3);
    }
    ctx.restore();
  }

  function isEdgeConnected(id1, id2) {
    const a = Math.min(id1, id2);
    const b = Math.max(id1, id2);
    return state.connections.some((c) => c.a === a && c.b === b);
  }

  function getProtectedSectorCount() {
    const { nodes } = state;
    if (nodes.length < 2) return 0;
    let count = 0;
    for (let i = 0; i < nodes.length; i++) {
      const n1 = nodes[i];
      const n2 = nodes[(i + 1) % nodes.length];
      if (isEdgeConnected(n1.id, n2.id)) {
        count += 1;
      }
    }
    return count;
  }

  function drawDefenseZones() {
    const { nodes, reactor } = state;
    if (nodes.length < 2) return;

    ctx.save();
    for (let i = 0; i < nodes.length; i++) {
      const n1 = nodes[i];
      const n2 = nodes[(i + 1) % nodes.length];
      const isProtected = isEdgeConnected(n1.id, n2.id);

      ctx.beginPath();
      ctx.moveTo(reactor.x, reactor.y);
      ctx.lineTo(n1.x, n1.y);
      ctx.lineTo(n2.x, n2.y);
      ctx.closePath();

      if (isProtected) {
        ctx.fillStyle = "rgba(44, 245, 156, 0.12)";
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(255, 71, 87, 0.06)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 71, 87, 0.25)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y);
        ctx.lineTo(n2.x, n2.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  function toggleNodeConnection(id1, id2) {
    if (id1 === id2) return;
    const a = Math.min(id1, id2);
    const b = Math.max(id1, id2);
    const existingIndex = state.connections.findIndex((c) => c.a === a && c.b === b);

    if (existingIndex >= 0) {
      state.connections.splice(existingIndex, 1);
      playConnectSound(false);
      state.reactor.energy = Math.min(
        state.reactor.maxEnergy,
        state.reactor.energy + CONNECTION_COST * 0.5
      );
    } else {
      if (state.reactor.energy < CONNECTION_COST) {
        playWarningSound();
        if (tutorialTextEl) {
          tutorialTextEl.textContent = `LOW ENERGY! Need ${CONNECTION_COST} energy to link nodes.`;
        }
        return;
      }
      state.reactor.energy -= CONNECTION_COST;
      state.connections.push({ a, b });
      playConnectSound(true);
    }
  }

  function drawNodeConnections() {
    const { connections, nodes, time } = state;
    if (connections.length === 0) return;

    ctx.save();
    for (let i = 0; i < connections.length; i++) {
      const conn = connections[i];
      const nodeA = nodes.find((n) => n.id === conn.a);
      const nodeB = nodes.find((n) => n.id === conn.b);
      if (!nodeA || !nodeB) continue;

      // Outer energy beam glow (pulsing shimmer)
      const beamPulse = 5 + Math.sin(time * 8 + i) * 1.8;
      ctx.strokeStyle = "rgba(0, 229, 255, 0.28)";
      ctx.lineWidth = beamPulse;
      ctx.beginPath();
      ctx.moveTo(nodeA.x, nodeA.y);
      ctx.lineTo(nodeB.x, nodeB.y);
      ctx.stroke();

      // Core energy beam
      ctx.strokeStyle = "rgba(116, 247, 255, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(nodeA.x, nodeA.y);
      ctx.lineTo(nodeB.x, nodeB.y);
      ctx.stroke();

      // Animated energy pulses traveling along the beam
      const t1 = (time * 0.8 + i * 0.2) % 1;
      const t2 = (t1 + 0.5) % 1;
      for (const t of [t1, t2]) {
        const px = nodeA.x + (nodeB.x - nodeA.x) * t;
        const py = nodeA.y + (nodeB.y - nodeA.y) * t;
        ctx.fillStyle = "#2cf59c";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawDefenseNodes() {
    const { nodes, selectedNodeId, reactor, time } = state;

    ctx.save();
    for (const node of nodes) {
      const isSelected = node.id === selectedNodeId;
      const hpFrac = Math.max(0, node.hp / node.maxHp);

      // Energy link to central reactor
      ctx.strokeStyle = isSelected
        ? "rgba(0, 229, 255, 0.6)"
        : node.active
          ? "rgba(0, 229, 255, 0.22)"
          : "rgba(108, 138, 166, 0.16)";
      ctx.lineWidth = isSelected ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(reactor.x, reactor.y);
      ctx.lineTo(node.x, node.y);
      ctx.stroke();

      // Glowing selection effect
      if (isSelected) {
        const pulse = Math.sin(time * 5) * 0.5 + 0.5;
        const haloR = node.radius + 10 + pulse * 4;
        const halo = ctx.createRadialGradient(
          node.x,
          node.y,
          node.radius * 0.4,
          node.x,
          node.y,
          haloR * 1.4
        );
        halo.addColorStop(0, "rgba(0, 229, 255, 0.45)");
        halo.addColorStop(1, "rgba(0, 229, 255, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(node.x, node.y, haloR * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Rotating selection reticle
        ctx.save();
        ctx.translate(node.x, node.y);
        ctx.rotate(time * 1.4);
        ctx.strokeStyle = "rgba(0, 229, 255, 0.9)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Node body
      ctx.fillStyle = node.destroyed ? "#1a0e14" : node.active ? "#0b2238" : "#111824";
      ctx.strokeStyle = node.destroyed
        ? "rgba(255, 71, 87, 0.45)"
        : isSelected
          ? "#00e5ff"
          : node.active
            ? "rgba(0, 229, 255, 0.75)"
            : "rgba(108, 138, 166, 0.5)";
      ctx.lineWidth = isSelected ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Activation core dot with subtle glow pulse
      const nodePulse = node.active ? 4.2 + Math.sin(time * 4 + node.id) * 1.1 : 4.0;
      ctx.fillStyle = node.destroyed ? "#ff4757" : node.active ? "#2cf59c" : "#6c8aa6";
      ctx.beginPath();
      ctx.arc(node.x, node.y, nodePulse, 0, Math.PI * 2);
      ctx.fill();

      // Node health arc
      ctx.strokeStyle = hpFrac > 0.4 ? "rgba(44, 245, 156, 0.85)" : "rgba(255, 71, 87, 0.9)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(
        node.x,
        node.y,
        node.radius + 4,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * hpFrac
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function render() {
    drawBackground();
    drawTacticalGrid();
    drawEnvironmentalEffects();
    drawSectorRingsAndConduits();
    drawParticles();
    drawDefenseZones();
    drawNodeConnections();
    drawDefenseNodes();
    drawEnvSwitches();
    drawEnemies();
    drawCombatEffects();
    drawCentralReactor();
    drawTooltip();
  }

  function gameLoop(timestamp) {
    if (!state.lastFrameTime) {
      state.lastFrameTime = timestamp;
    }

    const rawDt = (timestamp - state.lastFrameTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    state.lastFrameTime = timestamp;

    // Update FPS counter twice per second
    state.fpsAccumulator += rawDt;
    state.fpsFrames += 1;
    if (state.fpsAccumulator >= 0.5) {
      const fps = Math.round(state.fpsFrames / state.fpsAccumulator);
      if (fpsEl) {
        fpsEl.textContent = String(fps);
      }
      state.fpsAccumulator = 0;
      state.fpsFrames = 0;
    }

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  function disconnectNodeLinks(nodeId) {
    let removed = 0;
    for (let i = state.connections.length - 1; i >= 0; i--) {
      const c = state.connections[i];
      if (c.a === nodeId || c.b === nodeId) {
        state.connections.splice(i, 1);
        removed += 1;
      }
    }
    if (removed > 0) {
      state.reactor.energy = Math.min(
        state.reactor.maxEnergy,
        state.reactor.energy + removed * CONNECTION_COST * 0.5
      );
    }
  }

  function drawTooltip() {
    const { hoveredNodeId, hoveredSwitchId, nodes, envSwitches, mouseX, mouseY, width } = state;
    let text = null;

    if (hoveredNodeId !== null) {
      const node = nodes.find((n) => n.id === hoveredNodeId);
      if (node) {
        const status = node.active ? "ACTIVE" : "STANDBY";
        text = `NODE 0${node.id} [${status}] | Click: Link | E: Switch | Right-Click: Unlink`;
      }
    } else if (hoveredSwitchId !== null) {
      const sw = envSwitches.find((s) => s.id === hoveredSwitchId);
      if (sw) {
        const swState = sw.active
          ? `ACTIVE (${sw.timer.toFixed(1)}s)`
          : sw.cooldown > 0
            ? `COOLDOWN (${sw.cooldown.toFixed(1)}s)`
            : "READY - Click to Activate";
        text = `${sw.label}: ${swState}`;
      }
    }

    if (!text) return;

    ctx.save();
    ctx.font = "11px Consolas, monospace";
    const padX = 8;
    const boxW = ctx.measureText(text).width + padX * 2;
    const boxH = 22;
    const tx = Math.min(mouseX + 12, width - boxW - 10);
    const ty = Math.max(10, mouseY - 28);

    ctx.fillStyle = "rgba(8, 18, 34, 0.92)";
    ctx.strokeStyle = "rgba(0, 229, 255, 0.65)";
    ctx.lineWidth = 1;
    ctx.fillRect(tx, ty, boxW, boxH);
    ctx.strokeRect(tx, ty, boxW, boxH);

    ctx.fillStyle = "#e4f4ff";
    ctx.textAlign = "left";
    ctx.fillText(text, tx + padX, ty + 14);
    ctx.restore();
  }

  function handleMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = event.clientX - rect.left;
    state.mouseY = event.clientY - rect.top;

    state.hoveredNodeId = null;
    state.hoveredSwitchId = null;

    for (const node of state.nodes) {
      if (Math.hypot(state.mouseX - node.x, state.mouseY - node.y) <= node.radius + 8) {
        state.hoveredNodeId = node.id;
        return;
      }
    }

    for (const sw of state.envSwitches) {
      if (Math.hypot(state.mouseX - sw.x, state.mouseY - sw.y) <= sw.radius + 8) {
        state.hoveredSwitchId = sw.id;
        return;
      }
    }
  }

  function handleContextMenu(event) {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;

    for (const node of state.nodes) {
      if (Math.hypot(cx - node.x, cy - node.y) <= node.radius + 8) {
        disconnectNodeLinks(node.id);
        updateHud();
        return;
      }
    }
  }

  function handleCanvasClick(event) {
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // Check environmental switches first
    for (const sw of state.envSwitches) {
      if (Math.hypot(clickX - sw.x, clickY - sw.y) <= sw.radius + 8) {
        if (!sw.active && sw.cooldown <= 0) {
          sw.active = true;
          sw.timer = 8.0;
        }
        return;
      }
    }

    let hitNode = null;
    for (const node of state.nodes) {
      if (node.destroyed) continue;
      const dist = Math.hypot(clickX - node.x, clickY - node.y);
      if (dist <= node.radius + 8) {
        hitNode = node;
        break;
      }
    }

    if (!hitNode) {
      state.selectedNodeId = null;
    } else if (state.selectedNodeId === null) {
      state.selectedNodeId = hitNode.id;
    } else if (state.selectedNodeId === hitNode.id) {
      state.selectedNodeId = null;
    } else {
      toggleNodeConnection(state.selectedNodeId, hitNode.id);
      state.selectedNodeId = null;
    }

    updateHud();
  }

  function togglePause() {
    if (state.menuOpen || state.victory || state.reactor.destroyed) return;
    state.paused = !state.paused;
    if (pauseOverlayEl) {
      pauseOverlayEl.classList.toggle("hidden", !state.paused);
    }
    if (pauseBtn) {
      pauseBtn.textContent = state.paused ? "RESUME" : "PAUSE";
    }
  }

  function openMainMenu() {
    state.menuOpen = true;
    state.paused = true;
    if (pauseOverlayEl) pauseOverlayEl.classList.add("hidden");
    if (endOverlayEl) endOverlayEl.classList.add("hidden");
    if (menuOverlayEl) menuOverlayEl.classList.remove("hidden");
  }

  function startFromMenu() {
    ensureAudio();
    state.menuOpen = false;
    state.paused = false;
    if (menuOverlayEl) menuOverlayEl.classList.add("hidden");
    if (pauseBtn) pauseBtn.textContent = "PAUSE";
    startLevel(state.selectedMenuLevel);
  }

  function init() {
    resizeCanvas();
    initParticles();
    initDefenseNodes();
    initEnvSwitches();
    updateHud();
    window.addEventListener("resize", resizeCanvas);
    canvas.addEventListener("click", handleCanvasClick);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("contextmenu", handleContextMenu);
    if (restartBtn) {
      restartBtn.addEventListener("click", resetGame);
    }
    if (nextLevelBtn) {
      nextLevelBtn.addEventListener("click", () => startLevel(2));
    }
    if (endMenuBtn) {
      endMenuBtn.addEventListener("click", openMainMenu);
    }
    if (muteBtn) {
      muteBtn.addEventListener("click", toggleMute);
    }
    if (menuAudioBtn) {
      menuAudioBtn.addEventListener("click", toggleMute);
    }
    if (pauseBtn) {
      pauseBtn.addEventListener("click", togglePause);
    }
    if (startGameBtn) {
      startGameBtn.addEventListener("click", startFromMenu);
    }
    if (instructionsBtn && instructionsPanel) {
      instructionsBtn.addEventListener("click", () => {
        instructionsPanel.classList.toggle("hidden");
      });
    }
    if (selectLvl1Btn && selectLvl2Btn) {
      selectLvl1Btn.addEventListener("click", () => {
        state.selectedMenuLevel = 1;
        selectLvl1Btn.classList.add("active");
        selectLvl2Btn.classList.remove("active");
      });
      selectLvl2Btn.addEventListener("click", () => {
        state.selectedMenuLevel = 2;
        selectLvl2Btn.classList.add("active");
        selectLvl1Btn.classList.remove("active");
      });
    }
    const diffBtns = [
      { btn: diffEasyBtn, mode: "easy" },
      { btn: diffMediumBtn, mode: "medium" },
      { btn: diffHardBtn, mode: "hard" },
    ];
    for (const item of diffBtns) {
      if (item.btn) {
        item.btn.addEventListener("click", () => {
          state.difficulty = item.mode;
          for (const other of diffBtns) {
            if (other.btn) other.btn.classList.toggle("active", other.mode === item.mode);
          }
        });
      }
    }
    if (resumeBtn) {
      resumeBtn.addEventListener("click", togglePause);
    }
    if (pauseRestartBtn) {
      pauseRestartBtn.addEventListener("click", () => {
        state.paused = false;
        if (pauseOverlayEl) pauseOverlayEl.classList.add("hidden");
        if (pauseBtn) pauseBtn.textContent = "PAUSE";
        resetGame();
      });
    }
    if (mainMenuBtn) {
      mainMenuBtn.addEventListener("click", openMainMenu);
    }
    if (resetProgressBtn) {
      resetProgressBtn.addEventListener("click", () => {
        saveProgress({ highScore: 0, completedLevels: [] });
        updateMenuProgressUI();
      });
    }
    updateMenuProgressUI();
    window.addEventListener("keydown", (e) => {
      if (e.key === "k" || e.key === "K") {
        damageReactor(25);
      } else if (e.key === "Escape") {
        state.selectedNodeId = null;
        updateHud();
      } else if ((e.key === "e" || e.key === "E") && state.selectedNodeId !== null) {
        const node = state.nodes.find((n) => n.id === state.selectedNodeId);
        if (node) {
          node.active = !node.active;
          updateHud();
        }
      } else if ((e.key === "x" || e.key === "X") && state.selectedNodeId !== null) {
        disconnectNodeLinks(state.selectedNodeId);
        updateHud();
      } else if (e.key === "1" || e.key === "2") {
        const sw = state.envSwitches.find((s) => s.id === Number(e.key));
        if (sw && !sw.active && sw.cooldown <= 0) {
          sw.active = true;
          sw.timer = 8.0;
        }
      } else if ((e.key === "r" || e.key === "R") && (state.victory || state.reactor.destroyed)) {
        resetGame();
      } else if (e.key === "p" || e.key === "P") {
        togglePause();
      }
    });
    window.defenseGrid = { state, damageReactor, startLevel };
    requestAnimationFrame(gameLoop);
  }

  init();
})();
