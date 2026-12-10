<script>
  import { onMount, onDestroy } from 'svelte';
  import { _ } from '#lib/stores/locale.js';
  import DriveWheel from './DriveWheel.svelte';
  import DrumRoll from './DrumRoll.svelte';
  import Speedometer from './Speedometer.svelte';
  import PedalIcon from './PedalIcon.svelte';
  import { driveProfile } from './stats.js';
  import { MAIN_COURSE } from './course.js';
  import { heightAt, surfaceAt, progressAt } from './terrain.js';
  import { createDriveSim } from './physics.js';
  import { createEngineSound } from './engineSound.js';
  import { isSpin, poseAt } from './actions.js';

  let { vehicle, course = MAIN_COURSE, reduced = false, onFinish, onExit, onCue = () => {} } = $props();

  const profile = $derived(driveProfile(vehicle.id));

  function actionClip(action) {
    const clip = action?.clip;
    if (!clip) return null;
    const top = clip.y * 100;
    const right = (1 - clip.x - clip.w) * 100;
    const bottom = (1 - clip.y - clip.h) * 100;
    const left = clip.x * 100;
    return `inset(${top}% ${right}% ${bottom}% ${left}%)`;
  }

  const VIEW_UNITS = 600;
  const STEP = 1 / 60;
  // The full wheel is a little larger than the hub anchor so it covers the
  // painted tyre underneath completely.
  const WHEEL_COVER = 1.10;

  let rootEl = $state(null);
  let canvasEl = $state(null);
  let vehicleEl = $state(null);
  let bodyEl = $state(null);
  let bodyImgEl = $state(null);
  let partEl = $state(null);
  let mudCanvasEl = $state(null);
  let progressEl = $state(null);
  let backdropEl = $state(null);
  let finished = $state(false);
  let speedKmh = $state(0);

  let ctx = null;
  let mudCtx = null;
  let drive = null;
  let engine = null;
  let sim = null;
  let go = false;
  let brake = false;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let scale = 1;
  let cameraX = -210;
  let vehicleScreenY = 0;
  let chassisScreenY = 0;
  let artWidth = 0;
  let artHeight = 0;
  let wheelEls = [];
  let wheelAngles = [];
  let bob = 0;
  let bobPhase = 0;
  let landingPulse = 0;
  let announced = false;
  let width = 0;
  let height = 0;
  let particles = [];
  let lastDust = 0;
  let lastMud = 0;
  let lastMudClod = 0;
  let mudSink = 0;
  let mudDirt = $state(0);
  let actionActive = $state(false);
  let actionHint = $state(false);
  let actionHintTimer = 0;
  let actionProgress = 0;
  let actionAngle = 0;
  let actionBounce = 0;
  let actionFxAcc = 0;
  let vehicleScreenX = 0;
  let vehicleTop = 0;
  let actionNudgeX = 0;
  let actionNudgeY = 0;
  let actionSpinSpeed = 0;
  let lastActionAt = 0;
  let seenThisSession = new Set();
  let fxCanvasEl = $state(null);
  let fxCtx = null;
  let fxParticles = [];

  const ACTION_HINT_KEY = 'mw:action-hint';

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  function readSeenActions() {
    const seen = new Set(seenThisSession);
    try {
      const raw = localStorage.getItem(ACTION_HINT_KEY);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) for (const id of list) seen.add(id);
    } catch {
      // Fall back to the per-session set below.
    }
    return seen;
  }

  function markActionSeen(id) {
    seenThisSession.add(id);
    try {
      const seen = readSeenActions();
      seen.add(id);
      localStorage.setItem(ACTION_HINT_KEY, JSON.stringify([...seen]));
    } catch {
      // Storage can be unavailable in private mode; the session set still works.
    }
  }

  function startActionHint() {
    if (!vehicle.action) return;
    if (readSeenActions().has(vehicle.id)) return;
    actionHint = true;
    markActionSeen(vehicle.id);
    actionHintTimer = window.setTimeout(() => {
      actionHint = false;
    }, 2500);
  }

  function toggleAction() {
    if (finished || !vehicle.action) return;
    const now = performance.now();
    if (now - lastActionAt < 120) return;
    lastActionAt = now;
    actionActive = !actionActive;
    if (actionActive && vehicle.action.effect && vehicle.action.effect.kind !== 'lights') {
      spawnFx(
        vehicle.action.effect.kind,
        vehicle.action.effect.anchor,
        vehicle.action.effect.amount ?? 14,
        vehicle.action.effect.dir ?? 1
      );
    }
    onCue(`action:${vehicle.action.sound}`);
    engine?.duck?.(420);
  }

  function updateAction(dt) {
    if (!vehicle.action) return;
    const roll = vehicle.action.roll === true;
    if (reduced) {
      if (!isSpin(vehicle.action)) actionProgress = actionActive ? 1 : 0;
      actionAngle = isSpin(vehicle.action) && !roll && actionActive ? 45 : 0;
      actionSpinSpeed = 0;
    } else if (isSpin(vehicle.action) && !roll) {
      actionSpinSpeed = actionActive ? 540 : actionSpinSpeed * Math.pow(0.015, dt);
      actionAngle += actionSpinSpeed * dt;
    } else {
      const step = (dt * 1000) / vehicle.action.duration;
      actionProgress = clamp(actionProgress + (actionActive ? step : -step), 0, 1);
    }
    actionBounce = !reduced && vehicle.action.kind === 'bounce' && actionActive
      ? Math.sin(actionProgress * Math.PI * 4) * 6 * (1 - actionProgress)
      : 0;
    if (vehicle.action.body === 'kneel' && actionActive) {
      actionBounce = reduced ? 0 : actionProgress * 10;
    }
    if (vehicle.action.nudge && actionActive) {
      const nudge = reduced ? 0 : Math.sin(actionProgress * Math.PI * 6) * 2.5 * (1 - actionProgress);
      actionNudgeX = nudge;
      actionNudgeY = nudge * 0.5;
    } else {
      actionNudgeX = 0;
      actionNudgeY = 0;
    }
    if (actionActive && vehicle.action.effect?.continuous) {
      actionFxAcc += dt;
      if (actionFxAcc >= 0.08) {
        spawnFx(
          vehicle.action.effect.kind,
          vehicle.action.effect.anchor,
          vehicle.action.effect.amount ?? 6,
          vehicle.action.effect.dir ?? 1
        );
        actionFxAcc = 0;
      }
    }
    if (!partEl) return;
    const pose = poseAt(vehicle.action, actionProgress);
    const angle = vehicle.action.roll
      ? 0
      : isSpin(vehicle.action)
        ? actionAngle
        : pose.angle;
    partEl.style.transformOrigin =
      `${vehicle.action.pivot.x * 100}% ${vehicle.action.pivot.y * 100}%`;
    partEl.style.transform =
      `translate(${pose.dx * artWidth}px, ${pose.dy * artWidth}px) rotate(${angle}deg)`;
  }

  function spawnFx(kind, anchor, count = 14, dir = 1) {
    if (reduced || !fxCtx || !anchor) return;
    const palettes = {
      dust: ['#c9a06a', '#a97a4a', '#e0c08a'],
      smoke: ['#9aa0a6', '#c4c8cc', '#6e747a'],
      water: ['#9fe3ff', '#d7f6ff', '#6cc8e8'],
      flame: ['#ffd166', '#ff8c42', '#ff5d3a'],
      sparkle: ['#fff6d6', '#ffe082', '#ffffff'],
      leaf: ['#7fa650', '#c9a13b', '#5f7d3a'],
      gravel: ['#b88a5a', '#8d6b46', '#d4b07a'],
      trash: ['#8fa06a', '#c9b27a', '#6f8a5a'],
      snow: ['#f7fbff', '#d8efff', '#ffffff']
    };
    const colors = palettes[kind] ?? palettes.dust;
    const cx = vehicleScreenX + (anchor.x - 0.5) * artWidth;
    const cy = vehicleTop + anchor.y * artHeight;
    for (let i = 0; i < count; i += 1) {
      const color = colors[(Math.random() * colors.length) | 0];
      const life = 0.35 + Math.random() * 0.7;
      if (kind === 'leaf') {
        const theta = Math.random() * Math.PI * 2;
        const dist = artWidth * (0.06 + Math.random() * 0.1);
        fxParticles.push({
          x: cx + Math.cos(theta) * dist,
          y: cy + Math.sin(theta) * dist,
          vx: -Math.cos(theta) * dist * 2.2,
          vy: -Math.sin(theta) * dist * 2.2,
          g: 0,
          r: 2 + Math.random() * 3,
          color,
          life,
          maxLife: life
        });
        continue;
      }
      const speed = kind === 'water' ? 90 + Math.random() * 120 : 20 + Math.random() * 50;
      fxParticles.push({
        x: cx + (Math.random() - 0.5) * artWidth * 0.04,
        y: cy + (Math.random() - 0.5) * artHeight * 0.04,
        vx: kind === 'water' ? dir * speed : (Math.random() - 0.5) * speed,
        vy: kind === 'smoke' ? -20 - Math.random() * 40 : -10 - Math.random() * 40,
        g: kind === 'water' ? 260 : kind === 'snow' ? 40 : kind === 'gravel' ? 180 : kind === 'trash' ? 120 : kind === 'smoke' || kind === 'flame' || kind === 'sparkle' ? -20 : 80,
        r: 2 + Math.random() * (kind === 'smoke' ? 5 : 3),
        color,
        life,
        maxLife: life
      });
    }
    if (fxParticles.length > 70) fxParticles.splice(0, fxParticles.length - 70);
  }

  function updateFx(dt) {
    for (const p of fxParticles) {
      p.life -= dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    fxParticles = fxParticles.filter((p) => p.life > 0);
    if (rootEl) rootEl.dataset.fx = String(fxParticles.length);
  }

  function drawFx() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, width, height);
    for (const p of fxParticles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      fxCtx.globalAlpha = alpha;
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.r * alpha + 0.5, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;
  }

  $effect(() => {
    vehicle.id;
    actionActive = false;
    actionHint = false;
    actionProgress = 0;
    actionAngle = 0;
    if (actionHintTimer) clearTimeout(actionHintTimer);
    startActionHint();
    return () => {
      if (actionHintTimer) clearTimeout(actionHintTimer);
    };
  });

  function layout() {
    if (!rootEl || !canvasEl) return;
    const rect = rootEl.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvasEl.width = Math.round(width * dpr);
    canvasEl.height = Math.round(height * dpr);
    canvasEl.style.width = `${width}px`;
    canvasEl.style.height = `${height}px`;
    ctx = canvasEl.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mudCanvasEl) {
      mudCanvasEl.width = Math.round(width * dpr);
      mudCanvasEl.height = Math.round(height * dpr);
      mudCanvasEl.style.width = `${width}px`;
      mudCanvasEl.style.height = `${height}px`;
      mudCtx = mudCanvasEl.getContext('2d');
      mudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (fxCanvasEl) {
      fxCanvasEl.width = Math.round(width * dpr);
      fxCanvasEl.height = Math.round(height * dpr);
      fxCanvasEl.style.width = `${width}px`;
      fxCanvasEl.style.height = `${height}px`;
      fxCtx = fxCanvasEl.getContext('2d');
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    scale = width / VIEW_UNITS;
    vehicleScreenY = Math.round(height * 0.62);
    artWidth = 340 * scale;
    artHeight = artWidth * (800 / 1200);
    // The art's wheel line sits at groundOffset; put the chassis centre where
    // the physics body sits so the body and the drawn art share a pivot.
    chassisScreenY = vehicleScreenY - (vehicle.side.groundOffset - 0.5) * artHeight;
  }

  function setPedal(which, down) {
    if (finished) return;
    if (which === 'go') {
      go = down;
      if (down) engine?.start();
    }
    if (which === 'brake') brake = down;
  }

  function onPointerDown(which, event) {
    event.preventDefault();
    setPedal(which, true);
  }

  function clearPedals() {
    go = false;
    brake = false;
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      event.preventDefault();
      setPedal('go', true);
    }
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      event.preventDefault();
      setPedal('brake', true);
    }
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') setPedal('go', false);
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') setPedal('brake', false);
  }

  function update(dt = 0) {
    if (!sim) return;
    const target = clamp(
      sim.x - VIEW_UNITS * 0.35,
      -VIEW_UNITS * 0.35,
      course.finishX - VIEW_UNITS * 0.35
    );
    cameraX = reduced ? target : cameraX + (target - cameraX) * 0.2;
    const screenX = (sim.x - cameraX) * scale;
    const poses = drive ? drive.wheelPose() : [];
    // Let the drawn body ride the real suspension: line the painted wheels up
    // with the physical wheel centres so no static tyre peeks out.
    let artLift = 0;
    if (poses.length) {
      let sum = 0;
      for (let i = 0; i < poses.length; i += 1) {
        const wheel = vehicle.side.wheels[i];
        if (!wheel) continue;
        sum += poses[i].dy - (0.5 - wheel.y) * (340 * (800 / 1200));
      }
      artLift = sum / poses.length;
    }
    const surface = surfaceAt(course, sim.x);
    const inMud = surface === 'mud' && !sim.airborne;
    const mudWheel = Math.max(...vehicle.side.wheels.map((wheel) => wheel.size * 340 * WHEEL_COVER));
    const targetSink = inMud ? mudWheel * 0.1 : 0;
    mudSink += (targetSink - mudSink) * Math.min(1, dt * 9);
    if (inMud && Math.abs(sim.vx) > 15) {
      mudDirt = Math.min(1, mudDirt + dt * 1.1);
    }
    const top = chassisScreenY - artHeight / 2 - artLift * scale + mudSink * scale;
    vehicleScreenX = screenX + actionNudgeX;
    vehicleTop = top + actionNudgeY;

    if (vehicleEl) {
      vehicleEl.style.width = `${artWidth}px`;
      vehicleEl.style.height = `${artHeight}px`;
      vehicleEl.style.transform = `translate3d(${screenX + actionNudgeX - artWidth / 2}px, ${top + actionNudgeY}px, 0) rotate(${-sim.pitch}rad)`;
    }

    if (bodyEl) {
      const squashX = 1 + 0.07 * landingPulse;
      const squashY = 1 - 0.09 * landingPulse;
      bodyEl.style.transform = `translateY(${bob + actionBounce}px) scale(${squashX}, ${squashY})`;
    }
    if (bodyImgEl) {
      bodyImgEl.style.filter = mudDirt > 0.01
        ? `sepia(${(mudDirt * 0.7).toFixed(3)}) saturate(${(1 - mudDirt * 0.35).toFixed(3)}) brightness(${(1 - mudDirt * 0.18).toFixed(3)})`
        : '';
    }

    if (drive) {
      for (let i = 0; i < wheelEls.length; i += 1) {
        const el = wheelEls[i];
        const wheel = vehicle.side.wheels[i];
        if (!el || !wheel) continue;
        // Pure rolling: the tyre turns with the truck's ground speed, never
        // with motor slip, and stops dead when the truck stops.
        const radius = (wheel.size * 340) / 2;
        wheelAngles[i] = (wheelAngles[i] ?? 0) + (sim.vx / radius) * dt;
        el.style.transform = `rotate(${wheelAngles[i]}rad)`;
        el.style.filter = mudDirt > 0.01
          ? `sepia(${(mudDirt * 0.65).toFixed(3)}) brightness(${(1 - mudDirt * 0.16).toFixed(3)})`
          : '';
      }
    }

    if (backdropEl) {
      // Scale the parallax to the level so the image's extra width lasts the
      // whole course instead of running out and exposing the sky at the end.
      const parallax = Math.max(0, (width * 0.4 - 6) / course.finishX);
      backdropEl.style.transform = `translate3d(${-cameraX * parallax}px, 0, 0)`;
    }

    if (progressEl) progressEl.style.width = `${progressAt(course, sim.x) * 100}%`;

    speedKmh = Math.abs(sim.vx) * 0.072;

    if (rootEl) {
      rootEl.dataset.driveX = sim.x.toFixed(1);
      rootEl.dataset.driveSpeed = sim.vx.toFixed(1);
      rootEl.dataset.driveSpeedKmh = speedKmh.toFixed(1);
      rootEl.dataset.driveSurface = surfaceAt(course, sim.x);
      rootEl.dataset.driveAirborne = sim.airborne ? 'true' : 'false';
      rootEl.dataset.driveProgress = progressAt(course, sim.x).toFixed(3);
      rootEl.dataset.driveDirt = mudDirt.toFixed(2);
      rootEl.dataset.driveSink = (mudSink * scale).toFixed(1);
    }
  }

  function screenGround(worldX) {
    return chassisScreenY + (sim.y - heightAt(course, worldX)) * scale;
  }

  function spawnDust(now) {
    if (reduced || !sim) return;
    const surface = surfaceAt(course, sim.x);

    if (surface === 'mud' && !sim.airborne && Math.abs(sim.vx) > 15) {
      if (now - lastMudClod < 55) return;
      lastMudClod = now;
      for (let i = 0; i < 4; i += 1) {
        particles.push({
          x: sim.x - 78 + Math.random() * 28,
          y: sim.y - 96,
          vx: -45 - Math.random() * 75,
          vy: 30 + Math.random() * 58,
          life: 0.65,
          max: 0.65,
          size: 2.5 + Math.random() * 3.5,
          color: i % 2 === 0 ? '#6d4726' : '#8a5f33',
          g: 420
        });
      }
      if (particles.length > 70) particles.splice(0, particles.length - 70);
      return;
    }

    if (sim.vx < 20) return;
    if (now - lastDust < 80) return;
    lastDust = now;
    const color = surface === 'ice' ? '#dff4f7'
      : surface === 'grass' ? '#6b8b56'
      : surface === 'wood' ? '#c9a06f'
      : surface === 'mud' ? '#7a5232'
      : '#c9a06f';
    for (let i = 0; i < 2; i += 1) {
      particles.push({
        x: sim.x - 38,
        y: sim.y - 95,
        vx: -30 - Math.random() * 22,
        vy: 12 + Math.random() * 24,
        life: 0.5,
        max: 0.5,
        size: 2 + Math.random() * 2.5,
        color
      });
    }
    if (particles.length > 70) particles.splice(0, particles.length - 70);
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= (p.g ?? 18) * dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  function drawParticles() {
    for (const p of particles) {
      const sx = (p.x - cameraX) * scale;
      const sy = chassisScreenY + (sim.y - p.y) * scale;
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.65;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMud() {
    if (!mudCtx) return;
    mudCtx.clearRect(0, 0, width, height);
    if (!sim) return;

    const runs = [];
    let run = [];
    for (let sx = -4; sx <= width + 4; sx += 4) {
      const wx = cameraX + sx / scale;
      const sy = screenGround(wx);
      if (surfaceAt(course, wx) === 'mud') {
        run.push([sx, sy]);
      } else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);

    for (const points of runs) {
      if (points.length < 2) continue;
      const [firstX, firstY] = points[0];
      const gradient = mudCtx.createLinearGradient(0, firstY, 0, firstY + 24);
      gradient.addColorStop(0, 'rgba(96, 62, 34, 0.94)');
      gradient.addColorStop(1, 'rgba(56, 34, 19, 0.98)');

      mudCtx.beginPath();
      mudCtx.moveTo(firstX, firstY);
      for (const [x, y] of points) mudCtx.lineTo(x, y);
      for (let i = points.length - 1; i >= 0; i -= 1) {
        const [x, y] = points[i];
        mudCtx.lineTo(x, y + 20 + Math.sin(x * 0.08) * 2);
      }
      mudCtx.closePath();
      mudCtx.fillStyle = gradient;
      mudCtx.fill();

      mudCtx.beginPath();
      mudCtx.moveTo(firstX, firstY);
      for (const [x, y] of points) mudCtx.lineTo(x, y);
      mudCtx.strokeStyle = 'rgba(44, 26, 14, 0.85)';
      mudCtx.lineWidth = 3;
      mudCtx.stroke();

      for (let i = 2; i < points.length - 1; i += 7) {
        const [x, y] = points[i];
        mudCtx.fillStyle = 'rgba(120, 78, 42, 0.55)';
        mudCtx.beginPath();
        mudCtx.arc(x, y + 5, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
        mudCtx.fill();
      }
    }
  }

  function drawGround() {
    const points = [];
    for (let sx = -40; sx <= width + 40; sx += 4) {
      const wx = cameraX + sx / scale;
      points.push([sx, screenGround(wx), wx]);
    }
    const bottom = height + 40;
    const first = points[0];
    const last = points[points.length - 1];

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(first[0], bottom);
    for (const [sx, sy] of points) ctx.lineTo(sx, sy);
    ctx.lineTo(last[0], bottom);
    ctx.closePath();
    ctx.clip();

    const kraft = ctx.createLinearGradient(0, vehicleScreenY, 0, height);
    kraft.addColorStop(0, '#c49a6c');
    kraft.addColorStop(0.55, '#a97b4f');
    kraft.addColorStop(1, '#6d4a2d');
    ctx.fillStyle = kraft;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < points.length - 1; i += 1) {
      const [sx, sy, wx] = points[i];
      const [nx, ny] = points[i + 1];
      const surface = surfaceAt(course, wx);
      const tint = surface === 'mud' ? 'rgba(82, 50, 28, 0.45)'
        : surface === 'ice' ? 'rgba(170, 220, 225, 0.4)'
        : surface === 'grass' ? 'rgba(74, 116, 64, 0.4)'
        : 'rgba(120, 122, 124, 0.16)';
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(nx, ny);
      ctx.lineTo(nx, bottom);
      ctx.lineTo(sx, bottom);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(90, 58, 33, 0.16)';
    ctx.lineWidth = 1;
    for (let y = Math.max(0, vehicleScreenY - 20); y < height; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(70, 44, 24, 0.08)';
    for (let x = 0; x < width; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, vehicleScreenY - 20);
      ctx.lineTo(x + 5, height);
      ctx.stroke();
    }

    const step = 46;
    const start = Math.floor((cameraX - 40) / step) * step;
    for (let wx = start; wx < cameraX + VIEW_UNITS + 40; wx += step) {
      if (surfaceAt(course, wx) === 'mud' || surfaceAt(course, wx) === 'grass') continue;
      const sx = (wx - cameraX) * scale;
      const sy = screenGround(wx) + 58;
      ctx.fillStyle = 'rgba(78, 80, 82, 0.55)';
      ctx.fillRect(sx, sy, 16 * scale, 4);
    }

    for (let wx = Math.floor((cameraX - 200) / 320) * 320; wx < cameraX + VIEW_UNITS + 200; wx += 320) {
      const sx = (wx - cameraX) * scale;
      const sy = screenGround(wx) + 96;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(((wx / 320) % 3 - 1) * 0.06);
      ctx.fillStyle = 'rgba(238, 218, 170, 0.34)';
      ctx.fillRect(-28, -6, 56, 12);
      ctx.strokeStyle = 'rgba(120, 90, 60, 0.25)';
      ctx.strokeRect(-28, -6, 56, 12);
      ctx.restore();
    }

    const shade = ctx.createLinearGradient(0, vehicleScreenY, 0, height);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(30, 16, 8, 0.38)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, vehicleScreenY, width, height - vehicleScreenY);
    ctx.restore();

    ctx.strokeStyle = '#5c3a22';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 1) {
      const [sx, sy] = points[i];
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.strokeStyle = '#d8b083';
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let wx = Math.floor(cameraX / 42) * 42; wx < cameraX + VIEW_UNITS; wx += 42) {
      const sx = (wx - cameraX) * scale;
      const sy = screenGround(wx);
      ctx.fillStyle = Math.floor(wx / 42) % 3 === 0 ? '#2e7254' : '#3f8a63';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 3);
      ctx.lineTo(sx + 4, sy - 16);
      ctx.lineTo(sx + 8, sy - 3);
      ctx.fill();
    }

    for (let wx = Math.floor(cameraX / 260) * 260; wx < cameraX + VIEW_UNITS + 260; wx += 260) {
      const sx = (wx - cameraX) * scale;
      if (sx < -60 || sx > width + 60) continue;
      const sy = screenGround(wx);
      ctx.fillStyle = '#6b3f22';
      ctx.fillRect(sx - 3, sy - 48, 6, 46);
      ctx.fillStyle = '#25644b';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 120);
      ctx.lineTo(sx + 34, sy - 48);
      ctx.lineTo(sx - 34, sy - 48);
      ctx.fill();
      ctx.fillStyle = '#2f7a59';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 150);
      ctx.lineTo(sx + 26, sy - 82);
      ctx.lineTo(sx - 26, sy - 82);
      ctx.fill();
    }

    for (let wx = Math.floor((cameraX + 120) / 420) * 420; wx < cameraX + VIEW_UNITS; wx += 420) {
      const sx = (wx - cameraX) * scale;
      const sy = screenGround(wx);
      ctx.fillStyle = '#d9792f';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 9, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c3a1c';
      ctx.fillRect(sx - 1, sy - 16, 2, 5);
    }

    for (const ramp of course.ramps ?? [course.ramp]) {
      if (ramp.height <= 0 || ramp.width <= 0) continue;
      const rx0 = (ramp.x - cameraX) * scale;
      const rx1 = (ramp.x + ramp.width - cameraX) * scale;
      if (rx1 <= -60 || rx0 >= width + 60) continue;

      const trace = () => {
        ctx.beginPath();
        for (let sx = Math.max(-20, rx0); sx <= Math.min(width + 20, rx1); sx += 4) {
          const wx = cameraX + sx / scale;
          const sy = screenGround(wx) - 2;
          if (sx === Math.max(-20, rx0)) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
      };

      // A wooden plank band that follows the curved ramp, never a floating
      // wedge over the terrain.
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#5c3a22';
      ctx.lineWidth = 13;
      trace();
      ctx.stroke();
      ctx.strokeStyle = '#a86a33';
      ctx.lineWidth = 9;
      trace();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(70, 44, 24, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let wx = ramp.x; wx < ramp.x + ramp.width; wx += 12) {
        const sx = (wx - cameraX) * scale;
        if (sx < -10 || sx > width + 10) continue;
        const sy = screenGround(wx);
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(sx, sy + 7);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const bridge of course.bridges ?? []) {
      const bx0 = (bridge.x - cameraX) * scale;
      const bx1 = (bridge.x + bridge.width - cameraX) * scale;
      if (bx1 <= -60 || bx0 >= width + 60) continue;

      const traceDeck = () => {
        ctx.beginPath();
        for (let sx = Math.max(-20, bx0); sx <= Math.min(width + 20, bx1); sx += 4) {
          const wx = cameraX + sx / scale;
          const sy = screenGround(wx) - 2;
          if (sx === Math.max(-20, bx0)) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
      };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#5c3a22';
      ctx.lineWidth = 14;
      traceDeck();
      ctx.stroke();
      ctx.strokeStyle = '#b07a3f';
      ctx.lineWidth = 10;
      traceDeck();
      ctx.stroke();

      // Planks.
      ctx.strokeStyle = 'rgba(70, 44, 24, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let wx = bridge.x; wx < bridge.x + bridge.width; wx += 13) {
        const sx = (wx - cameraX) * scale;
        if (sx < -10 || sx > width + 10) continue;
        const sy = screenGround(wx);
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx, sy + 7);
      }
      ctx.stroke();

      // Far-side railing: posts and a low top rail.
      ctx.strokeStyle = '#6b3f22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let wx = bridge.x; wx <= bridge.x + bridge.width; wx += 30) {
        const sx = (wx - cameraX) * scale;
        if (sx < -10 || sx > width + 10) continue;
        const sy = screenGround(wx);
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx, sy - 29);
      }
      ctx.stroke();
      ctx.strokeStyle = '#8a5a30';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let sx = Math.max(-20, bx0); sx <= Math.min(width + 20, bx1); sx += 4) {
        const wx = cameraX + sx / scale;
        const sy = screenGround(wx) - 29;
        if (sx === Math.max(-20, bx0)) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    }

    const arch = (course.archX - cameraX) * scale;
    if (arch > -120 && arch < width + 120) {
      const gy = screenGround(course.archX);
      ctx.strokeStyle = '#c49a6c';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(arch - 42, gy);
      ctx.lineTo(arch - 42, gy - 120);
      ctx.lineTo(arch + 42, gy - 120);
      ctx.lineTo(arch + 42, gy);
      ctx.stroke();
      ctx.fillStyle = '#e9d9b0';
      ctx.fillRect(arch - 50, gy - 132, 100, 16);
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#f7f2df' : '#3a2a1a';
        ctx.fillRect(arch - 42 + i * 10.5, gy - 116, 10.5, 12);
      }
    }

    const finish = (course.finishX - cameraX) * scale;
    if (finish > -20 && finish < width + 20) {
      const gy = screenGround(course.finishX);
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#f7f2df' : '#3a2a1a';
        ctx.fillRect(finish - 16, gy - 8 + i * 4, 32, 5);
      }
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    drawGround();
    drawParticles();
    drawMud();
  }

  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let guard = 0;
    const wasAirborne = sim.airborne;
    while (acc >= STEP && guard < 6) {
      drive.step({ go, brake }, STEP);
      acc -= STEP;
      guard += 1;
    }
    sim = drive.state();
    engine?.update(Math.abs(sim.vx), go, surfaceAt(course, sim.x), profile?.maxSpeed ?? 420);
    if (!sim.finished && (sim.y < -300 || Math.abs(sim.pitch) > 1.45)) {
      // Last-resort no-fail: a solver blow-up restarts the run rather than
      // losing the truck off the world.
      drive = createDriveSim(course, profile, vehicle);
      sim = drive.state();
      announced = false;
      particles = [];
    }
    if (!wasAirborne && sim.airborne) {
      onCue('jump');
    }
    if (wasAirborne && !sim.airborne) {
      onCue('land');
      landingPulse = 1;
    }
    if (!reduced && !sim.airborne) {
      bobPhase += dt * (7 + sim.vx * 0.02);
      bob = Math.sin(bobPhase) * Math.min(2.2, sim.vx / 40);
    } else {
      bob = 0;
    }
    landingPulse = Math.max(0, landingPulse - dt * 3);
    if (sim.vx > 10 && surfaceAt(course, sim.x) === 'mud' && now - lastMud > 350) {
      lastMud = now;
      onCue('mud');
    }
    update(dt);
    updateAction(dt);
    spawnDust(now);
    updateParticles(dt);
    updateFx(dt);
    draw();
    drawFx();

    if (sim.finished && !announced) {
      announced = true;
      finished = true;
      actionActive = false;
      actionHint = false;
      engine?.stop();
      clearPedals();
      onFinish?.();
    }
    raf = requestAnimationFrame(frame);
  }

  onMount(() => {
    layout();
    drive = createDriveSim(course, profile, vehicle);
    engine = createEngineSound();
    sim = drive.state();
    wheelAngles = [];
    update();
    draw();
    if (rootEl) rootEl.dataset.driveReady = 'true';
    const resize = () => layout();
    window.addEventListener('resize', resize);
    const observer = new ResizeObserver(() => layout());
    if (rootEl) observer.observe(rootEl);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', clearPedals);
    window.addEventListener('pointercancel', clearPedals);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', clearPedals);
      window.removeEventListener('pointercancel', clearPedals);
    };
  });

  onDestroy(() => {
    cancelAnimationFrame(raf);
    engine?.dispose();
  });
</script>

<div class="drive-scene" bind:this={rootEl} data-drive>
  <img class="backdrop" bind:this={backdropEl} src="/art/drive/cardboard.webp" alt="" draggable="false" />
  <canvas bind:this={canvasEl} aria-hidden="true"></canvas>

  <div class="vehicle-layer" bind:this={vehicleEl} data-action-effect={vehicle.action?.effect?.kind}>
    <div class="vehicle-body" bind:this={bodyEl}>
      <img bind:this={bodyImgEl} src={vehicle.side.art} alt="" draggable="false" data-side />
      <div class="mud-stains" style:opacity={mudDirt} aria-hidden="true"></div>
    </div>
    {#each vehicle.side.wheels as wheel, index (index)}
      <span
        class="drive-wheel"
        data-wheel={index}
        bind:this={wheelEls[index]}
        style:left="{(wheel.x - (wheel.size * WHEEL_COVER) / 2) * 100}%"
        style:top="{(wheel.y - wheel.size * WHEEL_COVER * 0.75) * 100}%"
        style:width="{wheel.size * WHEEL_COVER * 100}%"
        aria-hidden="true"
      >
        <DriveWheel id={index} />
      </span>
    {/each}
    {#if vehicle.action?.effect?.kind === 'lights' || vehicle.action?.effect?.kind === 'interior'}
      {#each vehicle.action.effect.anchors as anchor}
        <span
          class="action-glow"
          class:on={actionActive}
          class:interior={vehicle.action.effect.kind === 'interior'}
          class:flash={actionActive && vehicle.action.effect.flash && !reduced}
          class:amber={vehicle.action.effect.tint === 'amber'}
          data-action-glow
          style:left="{anchor.x * 100}%"
          style:top="{anchor.y * 100}%"
        ></span>
      {/each}
    {/if}
    {#if vehicle.action?.part}
      <img
        class="action-socket"
        src={vehicle.action.socket}
        alt=""
        aria-hidden="true"
        data-action-socket
      />
      {#if vehicle.action.clip}
        <div class="action-clip" data-action-clip style:clip-path={actionClip(vehicle.action)}>
          <img
            class="action-part"
            bind:this={partEl}
            src={vehicle.action.part}
            alt=""
            aria-hidden="true"
            data-action-part
          />
        </div>
      {:else}
        <img
          class="action-part"
          bind:this={partEl}
          src={vehicle.action.part}
          alt=""
          aria-hidden="true"
          data-action-part
        />
      {/if}
    {/if}
    {#if vehicle.action?.clamp}
      <img
        class="action-clamp"
        src={vehicle.action.clamp}
        alt=""
        aria-hidden="true"
        data-action-clamp
      />
    {/if}
    {#if vehicle.action?.roll}
      <DrumRoll src={vehicle.action.part} active={actionActive} {reduced} />
    {/if}
  </div>

  <canvas class="mud-layer" bind:this={mudCanvasEl} aria-hidden="true"></canvas>
  <canvas class="fx-layer" bind:this={fxCanvasEl} aria-hidden="true"></canvas>

  <div class="progress" aria-hidden="true">
    <div class="progress-fill" bind:this={progressEl}></div>
    <span class="flag">⚑</span>
  </div>

  {#if !finished}
    <div class="speedometer-wrap">
      <Speedometer value={speedKmh} />
    </div>
  {/if}

  <button
    type="button"
    class="garage"
    data-action="garage"
    aria-label={$_('mwGarage')}
    onclick={onExit}
  >⌂</button>

  {#if !finished}
    <div class="pedals">
      <button
        type="button"
        class="pedal brake"
        data-pedal="brake"
        aria-label={$_('mwBrake')}
        onpointerdown={(e) => onPointerDown('brake', e)}
        onpointerup={() => setPedal('brake', false)}
        onpointercancel={() => setPedal('brake', false)}
        onpointerleave={() => setPedal('brake', false)}
      >
        <span class="pedal-icon" aria-hidden="true"><PedalIcon name="brake" /></span>
        <span class="pedal-label">{$_('mwBrake')}</span>
      </button>
      <button
        type="button"
        class="pedal go"
        data-pedal="go"
        aria-label={$_('mwGo')}
        onpointerdown={(e) => onPointerDown('go', e)}
        onpointerup={() => setPedal('go', false)}
        onpointercancel={() => setPedal('go', false)}
        onpointerleave={() => setPedal('go', false)}
      >
        <span class="pedal-icon" aria-hidden="true"><PedalIcon name="go" /></span>
        <span class="pedal-label">{$_('mwGo')}</span>
      </button>
    </div>
  {/if}

  {#if !finished && vehicle.action}
    <button
      type="button"
      class="vehicle-action"
      class:hint={actionHint}
      data-vehicle-action
      data-vehicle-action-active={actionActive ? 'true' : 'false'}
      data-vehicle-action-hint={actionHint ? 'true' : 'false'}
      aria-label={vehicle.action.label}
      aria-pressed={actionActive}
      onclick={toggleAction}
      onpointerup={(e) => e.stopPropagation()}
      onpointercancel={(e) => e.stopPropagation()}
    >
      <img src={vehicle.action.icon} alt="" draggable="false" />
    </button>
  {/if}
</div>

<style>
  .drive-scene {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    background: linear-gradient(180deg, #081026 0%, #173a5a 55%, #0c2230 100%);
    touch-action: none;
  }
  .backdrop {
    position: absolute;
    inset: -10% -40%;
    width: 180%;
    height: 120%;
    object-fit: cover;
    pointer-events: none;
    will-change: transform;
  }
  canvas {
    position: absolute;
    inset: 0;
    display: block;
    z-index: 1;
  }
  .vehicle-layer {
    position: absolute;
    z-index: 2;
    top: 0;
    left: 0;
    transform-origin: 50% 50%;
    pointer-events: none;
    will-change: transform;
    filter: drop-shadow(0 10px 10px rgba(0, 0, 0, 0.45));
  }
  .vehicle-layer img {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
    position: relative;
    z-index: 1;
  }
  .vehicle-body {
    position: absolute;
    inset: 0;
    transform-origin: 50% 50%;
    will-change: transform;
  }
  .mud-layer {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: block;
    pointer-events: none;
  }
  .fx-layer {
    position: absolute;
    inset: 0;
    z-index: 4;
    display: block;
    pointer-events: none;
  }
  .mud-stains {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    mix-blend-mode: multiply;
    background:
      radial-gradient(ellipse 9% 6% at 23% 69%, rgba(84, 52, 28, 0.95), transparent 70%),
      radial-gradient(ellipse 7% 5% at 32% 78%, rgba(72, 44, 24, 0.9), transparent 72%),
      radial-gradient(ellipse 11% 7% at 45% 73%, rgba(92, 58, 32, 0.9), transparent 70%),
      radial-gradient(ellipse 8% 5% at 58% 80%, rgba(70, 42, 22, 0.92), transparent 72%),
      radial-gradient(ellipse 10% 6% at 71% 71%, rgba(86, 54, 30, 0.9), transparent 70%),
      radial-gradient(ellipse 6% 4% at 80% 63%, rgba(74, 46, 26, 0.85), transparent 72%),
      radial-gradient(ellipse 5% 3% at 38% 60%, rgba(92, 58, 32, 0.7), transparent 75%),
      radial-gradient(ellipse 7% 4% at 64% 62%, rgba(82, 50, 28, 0.75), transparent 75%);
  }
  .drive-wheel {
    position: absolute;
    z-index: 2;
    aspect-ratio: 1;
    transform-origin: 50% 50%;
    will-change: transform;
  }
  .drive-wheel :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }
  .vehicle-layer .action-socket,
  .vehicle-layer .action-part {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
  }
  .vehicle-layer .action-socket { z-index: 1; }
  .vehicle-layer .action-clip {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
  }
  .vehicle-layer .action-glow {
    position: absolute;
    width: 18%;
    height: 18%;
    border-radius: 50%;
    pointer-events: none;
    transform: translate(-50%, -50%);
    background: radial-gradient(circle, rgba(255, 66, 48, 0.9), rgba(255, 66, 48, 0) 70%);
    filter: blur(2px);
    opacity: 0;
    transition: opacity 0.15s ease;
    z-index: 4;
    mix-blend-mode: screen;
  }
  .vehicle-layer .action-glow.on { opacity: 1; }
  .vehicle-layer .action-glow.interior,
  .vehicle-layer .action-glow.amber {
    background: radial-gradient(circle, rgba(255, 214, 120, 0.95), rgba(255, 214, 120, 0) 70%);
  }
  .vehicle-layer .action-glow.flash.on {
    animation: action-flash 0.55s steps(1, end) infinite;
  }
  @keyframes action-flash {
    0%, 49% { opacity: 1; }
    50%, 100% { opacity: 0.25; }
  }
  .vehicle-layer .action-part {
    z-index: 3;
    will-change: transform;
    filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.45));
  }
  .vehicle-layer .action-clamp {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
    z-index: 4;
  }
  .progress {
    position: absolute;
    top: calc(14px + var(--safe-top));
    left: 22%;
    right: 22%;
    height: 9px;
    border-radius: 6px;
    background: rgba(10, 8, 20, 0.7);
    border: 2px solid rgba(255, 224, 130, 0.5);
    z-index: 5;
    pointer-events: none;
  }
  .progress-fill {
    height: 100%;
    width: 0;
    border-radius: 4px;
    background: linear-gradient(90deg, #f2a93b, #ffe082);
  }
  .flag {
    position: absolute;
    right: -12px;
    top: -13px;
    color: #ffe082;
    font-size: 18px;
  }
  .garage {
    position: absolute;
    top: calc(10px + var(--safe-top));
    left: 14px;
    z-index: 12;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border: 2px solid rgba(255, 224, 130, 0.55);
    border-radius: 50%;
    background: rgba(12, 10, 26, 0.8);
    color: #ffe6a8;
    font-size: 24px;
    line-height: 1;
  }
  .garage:active { transform: translateY(2px); }
  .speedometer-wrap {
    position: absolute;
    left: 50%;
    bottom: calc(18px + var(--safe-bottom));
    z-index: 7;
    transform: translateX(-50%);
    pointer-events: none;
  }
  .pedals {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: calc(14px + var(--safe-bottom));
    z-index: 8;
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .pedal {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    width: 86px;
    height: 86px;
    border-radius: 50%;
    border: 3px solid rgba(255, 224, 130, 0.7);
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.45), 0 8px 18px rgba(0, 0, 0, 0.4);
    color: #ffe6a8;
    background: rgba(24, 14, 38, 0.92);
    touch-action: none;
  }
  .pedal:active {
    transform: translateY(3px);
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.45);
  }
  .pedal.go {
    color: #3a1e08;
    background: linear-gradient(160deg, #ffe082, #f2a93b);
    border-color: #fff0bb;
  }
  .pedal.brake {
    background: linear-gradient(160deg, #35505a, #1b2f36);
  }
  .pedal-icon { display: grid; place-items: center; font-size: 26px; line-height: 1; }
  .pedal-label { font-size: 14px; font-weight: 700; }
  .vehicle-action {
    position: absolute;
    right: 14px;
    bottom: calc(112px + var(--safe-bottom));
    z-index: 9;
    display: grid;
    place-items: center;
    width: 68px;
    height: 68px;
    padding: 0;
    border: 3px solid rgba(255, 224, 130, 0.75);
    border-radius: 50%;
    background: rgba(24, 14, 38, 0.94);
    box-shadow: 0 5px 0 rgba(0, 0, 0, 0.45), 0 8px 18px rgba(0, 0, 0, 0.4);
    touch-action: none;
  }
  .vehicle-action img {
    width: 42px;
    height: 42px;
    object-fit: contain;
    pointer-events: none;
  }
  .vehicle-action:active {
    transform: translateY(3px);
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.45);
  }
  .vehicle-action[aria-pressed='true'] {
    border-color: #ffe082;
    box-shadow: 0 0 0 4px rgba(255, 224, 130, 0.35), 0 5px 0 rgba(0, 0, 0, 0.45);
  }
  .vehicle-action::after {
    content: '';
    position: absolute;
    inset: -6px;
    border: 3px solid rgba(255, 224, 130, 0);
    border-radius: 50%;
    pointer-events: none;
  }
  .vehicle-action.hint::after {
    animation: action-ring 1.1s ease-out infinite;
  }
  @keyframes action-ring {
    0% { transform: scale(0.9); border-color: rgba(255, 224, 130, 0.65); }
    100% { transform: scale(1.35); border-color: rgba(255, 224, 130, 0); }
  }
  @media (prefers-reduced-motion: reduce) {
    .vehicle-action.hint::after {
      animation: none;
      border-color: rgba(255, 224, 130, 0.5);
    }
    .vehicle-layer .action-glow.flash {
      animation: none;
    }
  }
  @media (max-height: 640px) {
    .pedal { width: 72px; height: 72px; }
    .vehicle-layer { transform-origin: 50% 50%; }
  }
</style>
