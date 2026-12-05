<script>
  import { onMount, onDestroy } from 'svelte';
  import { _ } from '#lib/stores/locale.js';
  import DriveWheel from './DriveWheel.svelte';
  import Speedometer from './Speedometer.svelte';
  import PedalIcon from './PedalIcon.svelte';
  import { driveProfile } from './stats.js';
  import { MAIN_COURSE } from './course.js';
  import { heightAt, surfaceAt, progressAt } from './terrain.js';
  import { createDriveSim } from './physics.js';

  let { vehicle, course = MAIN_COURSE, reduced = false, onFinish, onExit, onCue = () => {} } = $props();

  const profile = $derived(driveProfile(vehicle.id));
  const VIEW_UNITS = 600;
  const STEP = 1 / 60;
  // The full wheel is a little larger than the hub anchor so it covers the
  // painted tyre underneath completely.
  const WHEEL_COVER = 1.10;

  let rootEl = $state(null);
  let canvasEl = $state(null);
  let vehicleEl = $state(null);
  let bodyEl = $state(null);
  let progressEl = $state(null);
  let backdropEl = $state(null);
  let finished = $state(false);
  let speedKmh = $state(0);

  let ctx = null;
  let drive = null;
  let sim = null;
  let go = false;
  let brake = false;
  let auto = false;
  let lastInput = 0;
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
    artWidth = 340 * scale;
    artHeight = artWidth * (800 / 1200);
    // The art's wheel line sits at groundOffset; put the chassis centre where
    // the physics body sits so the body and the drawn art share a pivot.
    chassisScreenY = vehicleScreenY - (vehicle.side.groundOffset - 0.5) * artHeight;
  }

  function setPedal(which, down) {
    if (finished) return;
    lastInput = performance.now();
    auto = false;
    if (which === 'go') go = down;
    if (which === 'brake') brake = down;
  }

  function onPointerDown(which, event) {
    event.preventDefault();
    setPedal(which, true);
  }

  function clearPedals() {
    if (go || brake) lastInput = performance.now();
    go = false;
    brake = false;
    auto = false;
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
    const top = chassisScreenY - artHeight / 2 - artLift * scale;

    if (vehicleEl) {
      vehicleEl.style.width = `${artWidth}px`;
      vehicleEl.style.height = `${artHeight}px`;
      vehicleEl.style.transform = `translate3d(${screenX - artWidth / 2}px, ${top}px, 0) rotate(${-sim.pitch}rad)`;
    }

    if (bodyEl) {
      const squashX = 1 + 0.07 * landingPulse;
      const squashY = 1 - 0.09 * landingPulse;
      bodyEl.style.transform = `translateY(${bob}px) scale(${squashX}, ${squashY})`;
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
      }
    }

    if (backdropEl) {
      backdropEl.style.transform = `translate3d(${-cameraX * 0.02}px, 0, 0)`;
    }

    if (progressEl) progressEl.style.width = `${progressAt(course, sim.x) * 100}%`;

    speedKmh = Math.abs(sim.vx) * 0.072;

    if (rootEl) {
      rootEl.dataset.driveX = sim.x.toFixed(1);
      rootEl.dataset.driveSpeed = sim.vx.toFixed(1);
      rootEl.dataset.driveSpeedKmh = speedKmh.toFixed(1);
      rootEl.dataset.driveSurface = surfaceAt(course, sim.x);
      rootEl.dataset.driveAuto = auto ? 'true' : 'false';
      rootEl.dataset.driveAirborne = sim.airborne ? 'true' : 'false';
      rootEl.dataset.driveProgress = progressAt(course, sim.x).toFixed(3);
    }
  }

  function screenGround(worldX) {
    return chassisScreenY + (sim.y - heightAt(course, worldX)) * scale;
  }

  function spawnDust(now) {
    if (reduced || !sim || sim.vx < 20) return;
    if (now - lastDust < 80) return;
    lastDust = now;
    const surface = surfaceAt(course, sim.x);
    const color = surface === 'mud' ? '#7a5232'
      : surface === 'ice' ? '#dff4f7'
      : surface === 'grass' ? '#6b8b56'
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
      const sy = chassisScreenY + (sim.y - p.y) * scale;
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.65;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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

    const ramp = course.ramp;
    if (ramp.height > 0 && ramp.width > 0) {
      const rx0 = (ramp.x - cameraX) * scale;
      const rx1 = (ramp.x + ramp.width - cameraX) * scale;
      if (rx1 > -60 && rx0 < width + 60) {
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
  }

  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!go && !brake && !finished && now - lastInput >= 4000) auto = true;
    acc += dt;
    let guard = 0;
    const wasAirborne = sim.airborne;
    while (acc >= STEP && guard < 6) {
      drive.step({ go, brake, auto }, STEP);
      acc -= STEP;
      guard += 1;
    }
    sim = drive.state();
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
    spawnDust(now);
    updateParticles(dt);
    draw();

    if (sim.finished && !announced) {
      announced = true;
      finished = true;
      clearPedals();
      onFinish?.();
    }
    raf = requestAnimationFrame(frame);
  }

  onMount(() => {
    layout();
    lastInput = performance.now();
    drive = createDriveSim(course, profile, vehicle);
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
  });
</script>

<div class="drive-scene" bind:this={rootEl} data-drive>
  <img class="backdrop" bind:this={backdropEl} src="/art/drive/cardboard.webp" alt="" draggable="false" />
  <canvas bind:this={canvasEl} aria-hidden="true"></canvas>

  <div class="vehicle-layer" bind:this={vehicleEl}>
    <div class="vehicle-body" bind:this={bodyEl}>
      <img src={vehicle.side.art} alt="" draggable="false" data-side />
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
  </div>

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
  @media (max-height: 640px) {
    .pedal { width: 72px; height: 72px; }
    .vehicle-layer { transform-origin: 50% 50%; }
  }
</style>
