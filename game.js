"use strict";

/**
 * Defense Grid - Phase 1: Foundation, Game Loop & Futuristic Battlefield
 */
(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const fpsEl = document.getElementById("fps-val");
  const resEl = document.getElementById("viewport-res");

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastFrameTime: 0,
    fpsAccumulator: 0,
    fpsFrames: 0,
    reactor: {
      x: 0,
      y: 0,
      baseRadius: 34,
      hp: 100,
      maxHp: 100,
      pulsePhase: 0,
    },
    particles: [],
    ambientDust: [],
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

    if (resEl) {
      resEl.textContent = `RES: ${state.width}x${state.height}`;
    }
  }

  function update(dt) {
    state.time += dt;
    state.reactor.pulsePhase += dt * 2.4;
    state.radarAngle = (state.radarAngle + dt * 0.55) % (Math.PI * 2);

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
    const { width, height, reactor } = state;
    const bgGrad = ctx.createRadialGradient(
      reactor.x,
      reactor.y,
      20,
      reactor.x,
      reactor.y,
      Math.max(width, height) * 0.65
    );
    bgGrad.addColorStop(0, "#0b1d33");
    bgGrad.addColorStop(0.55, "#06101f");
    bgGrad.addColorStop(1, "#030710");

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
    const { reactor, time } = state;
    const pulse = Math.sin(reactor.pulsePhase) * 0.5 + 0.5;
    const coreRadius = reactor.baseRadius + pulse * 4;

    ctx.save();

    // Outer ambient glow
    const glow = ctx.createRadialGradient(
      reactor.x,
      reactor.y,
      coreRadius * 0.2,
      reactor.x,
      reactor.y,
      coreRadius * 2.6
    );
    glow.addColorStop(0, "rgba(0, 229, 255, 0.55)");
    glow.addColorStop(0.5, "rgba(0, 170, 255, 0.16)");
    glow.addColorStop(1, "rgba(0, 229, 255, 0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(reactor.x, reactor.y, coreRadius * 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Rotating outer containment ring
    ctx.save();
    ctx.translate(reactor.x, reactor.y);
    ctx.rotate(time * 0.5);
    ctx.strokeStyle = "rgba(0, 229, 255, 0.7)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const start = i * (Math.PI * 0.5) + 0.18;
      const end = (i + 1) * (Math.PI * 0.5) - 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, reactor.baseRadius + 14, start, end);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating inner ring
    ctx.save();
    ctx.translate(reactor.x, reactor.y);
    ctx.rotate(-time * 0.9);
    ctx.strokeStyle = "rgba(44, 245, 156, 0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, reactor.baseRadius + 5, 0, Math.PI * 2);
    ctx.stroke();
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
    coreGrad.addColorStop(0.35, "#74f7ff");
    coreGrad.addColorStop(0.8, "#0099cc");
    coreGrad.addColorStop(1, "#003d5c");

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(reactor.x, reactor.y, coreRadius * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render() {
    drawBackground();
    drawTacticalGrid();
    drawEnvironmentalEffects();
    drawSectorRingsAndConduits();
    drawParticles();
    drawCentralReactor();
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

  function init() {
    resizeCanvas();
    initParticles();
    window.addEventListener("resize", resizeCanvas);
    requestAnimationFrame(gameLoop);
  }

  init();
})();
