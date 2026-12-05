<script>
  import { onMount, onDestroy } from 'svelte';
  import { _ } from '#lib/stores/locale.js';
  import Eye from '../monster-wash/Eye.svelte';
  import { driveProfile } from './stats.js';
  import { MAIN_COURSE } from './course.js';
  import { heightAt, surfaceAt, progressAt } from './terrain.js';
  import { createDriveState, stepDrive } from './physics.js';

  let { vehicle, course = MAIN_COURSE, reduced = false, onFinish, onExit, onCue = () => {} } = $props();

  const profile = $derived(driveProfile(vehicle.id));
  const VIEW_UNITS = 600;
  const STEP = 1 / 60;

  let rootEl = $state(null);
  let canvasEl = $state(null);
  let vehicleEl = $state(null);
  let progressEl = $state(null);
  let backdropEl = $state(null);
  let finished = $state(false);
  let eyeMood = $state('idle');

  let ctx = null;
  let sim = null;
  let go = false;
  let brake = false;
  let raf = 0;
  let last = 0;
  let acc = 0;
  let scale = 1;
  let cameraX = -210;
  let vehicleScreenY = 0;
  let bob = 0;
  let bobPhase = 0;
  let landingPulse = 0;
  let announced = false;
  let width = 0;
  let height = 0;
  let particles = [];
  let lastDust = 0;
  let lastMud = 0;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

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
    scale = width / VIEW_UNITS;
    vehicleScreenY = Math.round(height * 0.62);
  }

  function setPedal(which, down) {
    if (finished) return;
    if (which === 'go') go = down;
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

  function update() {
    const target = clamp(
      sim.x - VIEW_UNITS * 0.35,
      -VIEW_UNITS * 0.35,
      course.finishX - VIEW_UNITS * 0.35
    );
    cameraX = reduced ? target : cameraX + (target - cameraX) * 0.2;
    const screenX = (sim.x - cameraX) * scale;
    const artWidth = 300 * scale;
    const artHeight = artWidth * (800 / 1200);
    const top = vehicleScreenY - artHeight * 0.975;

    if (vehicleEl) {
      vehicleEl.style.width = `${artWidth}px`;
      vehicleEl.style.height = `${artHeight}px`;
      const squashX = 1 + 0.07 * landingPulse;
      const squashY = 1 - 0.09 * landingPulse;
      vehicleEl.style.transform = `translate3d(${screenX - artWidth / 2}px, ${top + bob}px, 0) rotate(${-sim.pitch}rad) scaleX(-1) scale(${squashX}, ${squashY})`;
    }

    if (backdropEl) {
      backdropEl.style.transform = `translate3d(${-cameraX * 0.02}px, 0, 0)`;
    }

    if (progressEl) progressEl.style.width = `${progressAt(course, sim.x) * 100}%`;

    if (rootEl) {
      rootEl.dataset.driveX = sim.x.toFixed(1);
      rootEl.dataset.driveSpeed = sim.vx.toFixed(1);
      rootEl.dataset.driveSurface = surfaceAt(course, sim.x);
      rootEl.dataset.driveAirborne = sim.airborne ? 'true' : 'false';
      rootEl.dataset.driveProgress = progressAt(course, sim.x).toFixed(3);
    }
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, '#081026');
    g.addColorStop(0.55, '#173a5a');
    g.addColorStop(1, '#0c2230');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255, 244, 205, 0.92)';
    ctx.beginPath();
    ctx.arc(width * 0.72, height * 0.2, Math.min(width, height) * 0.13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 26; i += 1) {
      const sx = ((i * 97) % 100) / 100 * width;
      const sy = ((i * 53) % 45) / 100 * height;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }

  function drawHills(parallax, color, amplitude, base) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width; sx += 10) {
      const wx = cameraX * parallax + sx;
      const y = base - Math.sin(wx / 240) * amplitude - Math.sin(wx / 97) * amplitude * 0.35;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  function screenGround(worldX) {
    return vehicleScreenY - (heightAt(course, worldX) - sim.y) * scale;
  }

  function spawnDust(now) {
    if (reduced || !sim || sim.vx < 20) return;
    if (now - lastDust < 80) return;
    lastDust = now;
    const surface = surfaceAt(course, sim.x);
    const color = surface === 'mud' ? '#6b4a30'
      : surface === 'ice' ? '#d8f6ff'
      : surface === 'grass' ? '#6b8b56'
      : '#8b8f99';
    for (let i = 0; i < 2; i += 1) {
      particles.push({
        x: sim.x - 38,
        y: sim.y + 1,
        vx: -30 - Math.random() * 22,
        vy: 12 + Math.random() * 24,
        life: 0.5,
        max: 0.5,
        size: 2 + Math.random() * 2.5,
        color
      });
    }
    if (particles.length > 54) particles.splice(0, particles.length - 54);
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 18 * dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  function drawParticles() {
    for (const p of particles) {
      const sx = (p.x - cameraX) * scale;
      const sy = vehicleScreenY - (p.y - sim.y) * scale;
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.65;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGround() {
    const bandBottom = height + 40;
    const points = [];
    for (let sx = -40; sx <= width + 40; sx += 8) {
      const wx = cameraX + sx / scale;
      points.push([sx, screenGround(wx), wx]);
    }

    const earth = ctx.createLinearGradient(0, points[0][1], 0, height);
    earth.addColorStop(0, '#142128');
    earth.addColorStop(1, '#070c10');
    ctx.fillStyle = earth;
    ctx.beginPath();
    ctx.moveTo(points[0][0], height);
    for (const [sx, sy] of points) ctx.lineTo(sx, sy);
    ctx.lineTo(width + 40, height);
    ctx.closePath();
    ctx.fill();

    const bandColor = (surface) => {
      if (surface === 'mud') return '#4b3322';
      if (surface === 'ice') return '#9fdce8';
      if (surface === 'grass') return '#3f5f3a';
      if (surface === 'wood') return '#8a582c';
      return '#343b44';
    };

    for (let i = 0; i < points.length - 1; i += 1) {
      const [sx, sy, wx] = points[i];
      const [nx, ny] = points[i + 1];
      ctx.fillStyle = bandColor(surfaceAt(course, wx));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(nx, ny);
      ctx.lineTo(nx, bandBottom);
      ctx.lineTo(sx, bandBottom);
      ctx.closePath();
      ctx.fill();
    }

    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.2)';
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 1) {
      const [sx, sy] = points[i];
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Asphalt lane dashes give the surface a sense of speed.
    const step = 46;
    const start = Math.floor((cameraX - 40) / step) * step;
    for (let wx = start; wx < cameraX + VIEW_UNITS + 40; wx += step) {
      if (surfaceAt(course, wx) !== 'asphalt') continue;
      const sx = (wx - cameraX) * scale;
      const sy = screenGround(wx) + 58;
      ctx.fillStyle = 'rgba(255, 240, 200, 0.32)';
      ctx.fillRect(sx, sy, 16 * scale, 3);
    }

    const shade = ctx.createLinearGradient(0, vehicleScreenY, 0, height);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, vehicleScreenY, width, height - vehicleScreenY);

    // Ramp deck.
    const ramp = course.ramp;
    if (ramp.height > 0) {
      const rx0 = (ramp.x - cameraX) * scale;
      const rx1 = ((ramp.x + ramp.width) - cameraX) * scale;
      if (rx1 > -60 && rx0 < width + 60) {
        ctx.strokeStyle = '#a86a33';
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(rx0, screenGround(ramp.x));
        ctx.lineTo(rx1, screenGround(ramp.x + ramp.width));
        ctx.stroke();
      }
    }

    // Finish arch and checkered line.
    const arch = (course.archX - cameraX) * scale;
    if (arch > -120 && arch < width + 120) {
      const gy = screenGround(course.archX);
      ctx.strokeStyle = '#e9d9b0';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(arch - 42, gy);
      ctx.lineTo(arch - 42, gy - 120);
      ctx.lineTo(arch + 42, gy - 120);
      ctx.lineTo(arch + 42, gy);
      ctx.stroke();
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(arch - 48, gy - 130, 96, 14);
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#f7f2df' : '#1b1b1b';
        ctx.fillRect(arch - 42 + i * 10.5, gy - 116, 10.5, 12);
      }
    }

    const finish = (course.finishX - cameraX) * scale;
    if (finish > -20 && finish < width + 20) {
      const gy = screenGround(course.finishX);
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#f7f2df' : '#1b1b1b';
        ctx.fillRect(finish - 16, gy - 8 + i * 4, 32, 5);
      }
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    drawGround();
    drawParticles();
  }

  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let guard = 0;
    const wasAirborne = sim.airborne;
    while (acc >= STEP && guard < 6) {
      sim = stepDrive(sim, { go, brake }, STEP, course, profile);
      acc -= STEP;
      guard += 1;
    }
    if (!wasAirborne && sim.airborne) {
      onCue('jump');
      if (!finished) eyeMood = 'happy';
    }
    if (wasAirborne && !sim.airborne) {
      onCue('land');
      landingPulse = 1;
      if (!finished) eyeMood = 'idle';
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
    update();
    spawnDust(now);
    updateParticles(dt);
    draw();

    if (sim.finished && !announced) {
      announced = true;
      finished = true;
      eyeMood = 'happy';
      clearPedals();
      onFinish?.();
    }
    raf = requestAnimationFrame(frame);
  }

  onMount(() => {
    layout();
    sim = createDriveState(course, profile);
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
  });
</script>

<div class="drive-scene" bind:this={rootEl} data-drive>
  <img class="backdrop" bind:this={backdropEl} src="/art/drive/road.webp" alt="" draggable="false" />
  <canvas bind:this={canvasEl} aria-hidden="true"></canvas>

  <div class="vehicle-layer" bind:this={vehicleEl}>
    <img src={vehicle.art} alt="" draggable="false" />
    <div
      class="eye-wrap"
      style:left="{vehicle.eye.left * 100}%"
      style:top="{vehicle.eye.top * 100}%"
      style:width="{vehicle.eye.width * 100}%"
    >
      <Eye mood={eyeMood} />
    </div>
  </div>

  <div class="progress" aria-hidden="true">
    <div class="progress-fill" bind:this={progressEl}></div>
    <span class="flag">⚑</span>
  </div>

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
        <span class="pedal-icon" aria-hidden="true">■</span>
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
        <span class="pedal-icon" aria-hidden="true">▶</span>
        <span class="pedal-label">{$_('mwGo')}</span>
      </button>
    </div>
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
    inset: -10% -20%;
    width: 140%;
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
    transform-origin: 50% 97.5%;
    pointer-events: none;
    will-change: transform;
    filter: drop-shadow(0 10px 10px rgba(0, 0, 0, 0.45));
  }
  .vehicle-layer img {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .eye-wrap {
    position: absolute;
    aspect-ratio: 1;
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
  .pedal-icon { font-size: 26px; line-height: 1; }
  .pedal-label { font-size: 14px; font-weight: 700; }
  @media (max-height: 640px) {
    .pedal { width: 72px; height: 72px; }
    .vehicle-layer { transform-origin: 50% 97.5%; }
  }
</style>
