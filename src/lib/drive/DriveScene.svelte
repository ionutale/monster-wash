<script>
  import { onMount, onDestroy } from 'svelte';
  import { _ } from '#lib/stores/locale.js';
  import Eye from '../monster-wash/Eye.svelte';
  import { driveProfile } from './stats.js';
  import { SURFACES } from './course.js';
  import { heightAt, surfaceAt, slopeAt, progressAt } from './terrain.js';
  import { createDriveState, stepDrive } from './physics.js';

  let { vehicle, course, reduced = false, onFinish, onExit } = $props();

  const profile = $derived(driveProfile(vehicle.id));
  const VIEW_UNITS = 700;
  const STEP = 1 / 60;

  let rootEl = $state(null);
  let canvasEl = $state(null);
  let vehicleEl = $state(null);
  let progressEl = $state(null);
  let ready = $state(false);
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
  let cameraX = 0;
  let vehicleScreenY = 0;
  let announced = false;
  let width = 0;
  let height = 0;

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
    cameraX = clamp(sim.x - VIEW_UNITS * 0.35, 0, Math.max(0, course.length - VIEW_UNITS));
    const screenX = (sim.x - cameraX) * scale;
    const artWidth = 300 * scale;
    const artHeight = artWidth * (800 / 1200);
    const top = vehicleScreenY - artHeight * 0.975;

    if (vehicleEl) {
      vehicleEl.style.width = `${artWidth}px`;
      vehicleEl.style.height = `${artHeight}px`;
      vehicleEl.style.transform = `translate3d(${screenX - artWidth / 2}px, ${top}px, 0) rotate(${sim.pitch}rad) scaleX(-1)`;
    }

    if (progressEl) progressEl.style.width = `${progressAt(course, sim.x) * 100}%`;

    if (rootEl) {
      rootEl.dataset.driveX = sim.x.toFixed(1);
      rootEl.dataset.driveSpeed = sim.vx.toFixed(1);
      rootEl.dataset.driveSurface = surfaceAt(course, sim.x);
      rootEl.dataset.driveAirborne = sim.airborne ? 'true' : 'false';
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

  function drawGround() {
    const left = cameraX - 40;
    const right = cameraX + VIEW_UNITS + 40;
    const points = [];
    for (let sx = -40; sx <= width + 40; sx += 8) {
      const wx = cameraX + sx / scale;
      points.push([sx, screenGround(wx), wx]);
    }

    ctx.fillStyle = '#14202a';
    ctx.beginPath();
    ctx.moveTo(points[0][0], height);
    for (const [sx, sy] of points) ctx.lineTo(sx, sy);
    ctx.lineTo(width + 40, height);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (let i = 0; i < points.length - 1; i += 1) {
      const [sx, sy, wx] = points[i];
      const color = surfaceAt(course, wx);
      ctx.strokeStyle = color === 'mud' ? '#4b3322'
        : color === 'ice' ? '#a8e3ef'
        : color === 'grass' ? '#50744a'
        : color === 'wood' ? '#a06a35'
        : '#454b56';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(points[i + 1][0], points[i + 1][1]);
      ctx.stroke();
    }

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
    drawSky();
    drawHills(0.18, '#12283b', 46, vehicleScreenY - 110);
    drawHills(0.36, '#1a3444', 28, vehicleScreenY - 55);
    drawGround();
  }

  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 6) {
      sim = stepDrive(sim, { go, brake }, STEP, course, profile);
      acc -= STEP;
      guard += 1;
    }
    update();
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
    ready = true;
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
  <canvas bind:this={canvasEl} aria-hidden="true"></canvas>

  <div class="vehicle-layer" bind:this={vehicleEl} class:reduced>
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
    background: #081026;
    touch-action: none;
  }
  canvas {
    position: absolute;
    inset: 0;
    display: block;
  }
  .vehicle-layer {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 50% 97.5%;
    pointer-events: none;
    will-change: transform;
    filter: drop-shadow(0 10px 10px rgba(0, 0, 0, 0.45));
  }
  .vehicle-layer.reduced {
    filter: none;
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
