<script>
  import { onMount, onDestroy } from 'svelte';
  import { settings } from '#lib/stores/settings.js';
  import { EYE_ANCHOR, STEPS, particleBudget } from './config.js';
  import { brushPath, brushRadius, makeSplats } from './dirt.js';
  import { createParticleField } from './particles.js';
  import Eye from './Eye.svelte';
  import GhostHand from './GhostHand.svelte';

  let {
    wash,
    reduced = false,
    effectNonce = 0,
    resetNonce = 0,
    restoreNonce = 0,
    showHint = false,
    onScrubStart,
    onScrubMove,
    onScrubEnd
  } = $props();

  let sceneEl = $state(null);
  let worldEl = $state(null);
  let bgEl = $state(null);
  let truckEl = $state(null);
  let truckStack = $state(null);
  let dirtCanvas = $state(null);
  let foamCanvas = $state(null);
  let particleCanvas = $state(null);

  let ready = $state(false);
  let dirtFade = $state(1);
  let foamOpacity = $state(0);
  let shine = $state(false);
  let shower = $state(false);
  let shiver = $state(false);
  let eyeMood = $state('idle');

  let maskImg = null;
  let field = null;
  let observer = null;
  let alive = true;
  let lastNonce = -1;
  let lastRestore = 0;
  let sawReset = false;
  let lastPoint = null;
  let activePointer = null;
  let lastMudAt = 0;
  const timers = new Set();

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (alive) fn();
    }, ms);
    timers.add(id);
  }

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
  }

  function dprNow() {
    return Math.min(window.devicePixelRatio || 1, 2);
  }

  // The farm is 9:16 while the stage is not, so the truck must be positioned
  // in the image's coordinate space, not the stage's. The world is the
  // cover-sized image rect; growing/cropping it moves the truck with the pond.
  function layoutWorld() {
    if (!sceneEl || !worldEl) return;
    const rect = sceneEl.getBoundingClientRect();
    const imageAspect = 9 / 16;
    let width = rect.width;
    let height = rect.height;
    let left = 0;
    let top = 0;

    if (rect.width / rect.height > imageAspect) {
      height = rect.width / imageAspect;
      top = (rect.height - height) / 2;
    } else {
      width = rect.height * imageAspect;
      left = (rect.width - width) / 2;
    }

    worldEl.style.width = `${width}px`;
    worldEl.style.height = `${height}px`;
    worldEl.style.left = `${left}px`;
    worldEl.style.top = `${top}px`;
  }

  function resizeLayers() {
    if (!ready) return;
    const dpr = dprNow();
    layoutWorld();

    if (sceneEl && particleCanvas && field) {
      const rect = sceneEl.getBoundingClientRect();
      field.resize(rect.width, rect.height, dpr);
    }

    if (truckStack && dirtCanvas && foamCanvas) {
      const rect = truckStack.getBoundingClientRect();
      for (const canvas of [dirtCanvas, foamCanvas]) {
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
      }
      drawDirt();
      drawFoam();
    }
  }

  function maskReady() {
    return !!maskImg && maskImg.naturalWidth > 0;
  }

  function drawDirt() {
    if (!dirtCanvas || !maskReady()) return;
    const w = dirtCanvas.width;
    const h = dirtCanvas.height;
    if (!w || !h) return;

    const ctx = dirtCanvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(31, 39, 21, 0.1)';
    ctx.fillRect(0, 0, w, h);

    const band = ctx.createLinearGradient(0, h * 0.3, 0, h);
    band.addColorStop(0, 'rgba(39, 25, 14, 0)');
    band.addColorStop(0.55, 'rgba(39, 25, 14, 0.36)');
    band.addColorStop(1, 'rgba(29, 17, 9, 0.7)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, w, h);

    for (const splat of makeSplats(wash.seed)) {
      const rx = splat.rx * w * 1.1;
      ctx.save();
      ctx.translate(splat.x * w, splat.y * h);
      ctx.rotate(splat.rot);
      ctx.scale(1, splat.ry / splat.rx);
      const alpha = Math.min(1, splat.alpha * 0.95);
      const mud = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      mud.addColorStop(0, `rgba(42, 26, 13, ${alpha})`);
      mud.addColorStop(0.6, `rgba(38, 24, 12, ${alpha * 0.85})`);
      mud.addColorStop(1, 'rgba(38, 24, 12, 0)');
      ctx.fillStyle = mud;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskImg, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawFoam() {
    if (!foamCanvas || !maskReady()) return;
    const w = foamCanvas.width;
    const h = foamCanvas.height;
    if (!w || !h) return;

    const ctx = foamCanvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // A soft foam blanket first, then individual bubbles on top. This keeps
    // the truck readable under the suds instead of turning it into a cloud.
    for (const blob of makeSplats(wash.seed + 99, 8)) {
      const rx = (0.08 + (blob.rx - 0.06) * 0.9) * w;
      ctx.save();
      ctx.translate(blob.x * w, blob.y * h);
      ctx.rotate(blob.rot);
      ctx.scale(1, blob.ry / blob.rx);
      const base = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      base.addColorStop(0, 'rgba(240, 252, 255, 0.34)');
      base.addColorStop(0.7, 'rgba(214, 245, 255, 0.18)');
      base.addColorStop(1, 'rgba(196, 238, 255, 0)');
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const blob of makeSplats(wash.seed + 123, 30)) {
      const rx = (0.02 + (blob.rx - 0.06) * 0.34) * w;
      ctx.save();
      ctx.translate(blob.x * w, blob.y * h);
      ctx.rotate(blob.rot);
      ctx.scale(1, blob.ry / blob.rx);
      const bubble = ctx.createRadialGradient(-rx * 0.25, -rx * 0.3, 0, 0, 0, rx);
      bubble.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      bubble.addColorStop(0.42, 'rgba(235, 250, 255, 0.75)');
      bubble.addColorStop(0.8, 'rgba(190, 236, 255, 0.32)');
      bubble.addColorStop(1, 'rgba(174, 230, 255, 0)');
      ctx.fillStyle = bubble;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = Math.max(1, rx * 0.07);
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskImg, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  function runEffect(step) {
    if (!step) return;
    clearTimers();

    if (step.id === 'suds') {
      foamOpacity = 1;
      dirtFade = 1;
      field?.burst('foam', { x: 0.5, y: 0.38, count: 24 });
      later(() => field?.burst('foam', { x: 0.34, y: 0.44, count: 14 }), 220);
      later(() => field?.burst('foam', { x: 0.66, y: 0.44, count: 14 }), 420);
      return;
    }

    if (step.id === 'scrub') {
      foamOpacity = 1;
      dirtFade = 1;
      return;
    }

    if (step.id === 'rinse') {
      eyeMood = 'rinse';
      foamOpacity = 0;
      shower = true;
      field?.burst('water', { x: 0.5, y: 0.1, count: 30 });
      later(() => field?.burst('water', { x: 0.32, y: 0.1, count: 20 }), 260);
      later(() => field?.burst('water', { x: 0.68, y: 0.1, count: 20 }), 480);
      later(() => { dirtFade = 0; }, 300);
      later(() => { shower = false; }, 1250);
      return;
    }

    if (step.id === 'dry') {
      eyeMood = 'idle';
      shower = false;
      shiver = true;
      field?.burst('dry', { x: 0.46, y: 0.42, count: 26 });
      later(() => field?.burst('dry', { x: 0.62, y: 0.42, count: 20 }), 180);
      later(() => { shiver = false; }, 700);
      return;
    }

    if (step.id === 'shine') {
      eyeMood = 'idle';
      shine = true;
      field?.burst('sparkle', { x: 0.5, y: 0.4, count: 28 });
      later(() => field?.burst('sparkle', { x: 0.35, y: 0.32, count: 18 }), 220);
      later(() => field?.burst('sparkle', { x: 0.66, y: 0.34, count: 18 }), 420);
    }
  }

  function pointFrom(event) {
    const rect = truckStack.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      width: rect.width,
      height: rect.height
    };
  }

  function eraseAt(point) {
    if (!dirtCanvas || !foamCanvas || !point.width || !point.height) return;
    const dpr = dprNow();
    const x = point.x * dpr;
    const y = point.y * dpr;
    const radius = brushRadius(point.width) * dpr;

    for (const [canvas, strength, scale] of [
      [dirtCanvas, 0.96, 1],
      [foamCanvas, 0.62, 0.82]
    ]) {
      const ctx = canvas.getContext('2d');
      ctx.globalCompositeOperation = 'destination-out';
      const clear = ctx.createRadialGradient(x, y, 0, x, y, radius * scale);
      clear.addColorStop(0, `rgba(0,0,0,${strength})`);
      clear.addColorStop(0.55, `rgba(0,0,0,${strength * 0.55})`);
      clear.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = clear;
      ctx.beginPath();
      ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    const now = performance.now();
    if (now - lastMudAt > 120) {
      lastMudAt = now;
      field?.burst('mud', {
        x: point.x / point.width,
        y: point.y / point.height,
        count: 1
      });
    }
  }

  function down(event) {
    if (wash.phase !== 'scrubbing') return;
    activePointer = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    lastPoint = pointFrom(event);
    eraseAt(lastPoint);
    onScrubStart?.(event);
  }

  function move(event) {
    if (activePointer !== event.pointerId) return;
    const point = pointFrom(event);
    if (lastPoint) {
      for (const step of brushPath(lastPoint.x, lastPoint.y, point.x, point.y, 6)) {
        eraseAt({ ...point, x: step.x, y: step.y });
      }
    } else {
      eraseAt(point);
    }
    lastPoint = point;
    onScrubMove?.(event);
  }

  function up(event) {
    if (activePointer !== event.pointerId) return;
    activePointer = null;
    lastPoint = null;
    onScrubEnd?.(event);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  $effect(() => {
    resetNonce;
    const seed = wash.seed;
    if (!ready) return;
    clearTimers();
    activePointer = null;
    lastPoint = null;
    drawDirt();
    drawFoam();
    dirtFade = 1;
    foamOpacity = 0;
    shine = false;
    shower = false;
    shiver = false;
    eyeMood = 'idle';

    if (sawReset) {
      field?.burst('mud', { x: 0.5, y: 0.32, count: 22 });
    }
    sawReset = true;
  });

  // A hidden tab that comes back mid-Scrub must not look like a new round:
  // keep the foam, redraw the coarse dirt, and never fire the replay splash.
  $effect(() => {
    const nonce = restoreNonce;
    if (!ready || nonce === lastRestore) return;
    lastRestore = nonce;
    activePointer = null;
    lastPoint = null;
    drawDirt();
    drawFoam();
    dirtFade = 1;
    foamOpacity = 1;
    shine = false;
  });

  $effect(() => {
    const nonce = effectNonce;
    const phase = wash.phase;
    if (!ready || nonce === lastNonce) return;
    lastNonce = nonce;

    if (phase === 'scrubbing') {
      foamOpacity = 1;
      dirtFade = 1;
      return;
    }
    if (phase !== 'washing') return;
    runEffect(STEPS[wash.index]);
  });

  onMount(() => {
    const dpr = dprNow();
    alive = true;

    (async () => {
      maskImg = new Image();
      maskImg.src = '/art/monster-wash/truck-mask.png';

      await Promise.allSettled([
        maskImg.decode?.(),
        bgEl?.decode?.(),
        truckEl?.decode?.()
      ]);
      if (!alive) return;

      field = createParticleField(particleCanvas, {
        reduced,
        budget: particleBudget($settings.ageLevel)
      });
      observer = new ResizeObserver(() => resizeLayers());
      if (sceneEl) observer.observe(sceneEl);
      if (truckStack) observer.observe(truckStack);

      ready = true;
      resizeLayers();
    })();

    return () => {
      alive = false;
      clearTimers();
      observer?.disconnect();
      field?.stop();
      if (particleCanvas) {
        const ctx = particleCanvas.getContext('2d');
        ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx?.clearRect(0, 0, particleCanvas.width / dpr, particleCanvas.height / dpr);
      }
    };
  });

  onDestroy(() => {
    alive = false;
    clearTimers();
    observer?.disconnect();
    field?.stop();
  });

  const eyeMoodForScene = $derived(
    wash.phase === 'victory' ? 'happy' : eyeMood
  );
</script>

<div class="scene" bind:this={sceneEl} class:scrubbing={wash.phase === 'scrubbing'}>
  <div class="world" bind:this={worldEl}>
    <img
      class="bg"
      data-bg
      bind:this={bgEl}
      src="/art/monster-wash/background.webp"
      alt=""
      draggable="false"
    />

    <div
      class="truck-stack"
    bind:this={truckStack}
    data-scrub-surface
    role="img"
    aria-label="Grumble the monster truck"
    class:shiver
    class:clean={shine}
    class:victory={wash.phase === 'victory' && !reduced}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
  >
    <div class="truck-shadow" aria-hidden="true"></div>
    <img
      class="truck"
      data-truck
      bind:this={truckEl}
      src="/art/monster-wash/truck.webp"
      alt=""
      draggable="false"
    />
    <canvas class="dirt" bind:this={dirtCanvas} style:opacity={dirtFade}></canvas>
    <canvas class="foam" bind:this={foamCanvas} style:opacity={foamOpacity}></canvas>
    <div class="gloss" class:on={shine} aria-hidden="true"></div>
    <div class="headlight one" class:on={shine} aria-hidden="true"></div>
    <div class="headlight two" class:on={shine} aria-hidden="true"></div>
    <div
      class="eye-wrap"
      style:left="{EYE_ANCHOR.left * 100}%"
      style:top="{EYE_ANCHOR.top * 100}%"
      style:width="{EYE_ANCHOR.width * 100}%"
    >
      <Eye mood={eyeMoodForScene} />
      </div>
    </div>
  </div>
  <div class="vignette" aria-hidden="true"></div>

  <div class="water-sheet" class:on={shower} aria-hidden="true"></div>
  <canvas class="particles" bind:this={particleCanvas} aria-hidden="true"></canvas>

  {#if showHint && wash.phase === 'scrubbing'}
    <span class="scrub-hint" data-hint="scrub" aria-hidden="true">
      <GhostHand mode="rub" />
    </span>
  {/if}
</div>

<style>
  .scene {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    touch-action: none;
    background: linear-gradient(180deg, #0b1230 0%, #14556e 62%, #143b3f 100%);
  }
  .world {
    position: absolute;
    z-index: 1;
  }
  .bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: fill;
  }
  .vignette {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    background: radial-gradient(ellipse at 50% 45%, transparent 46%, rgba(4, 8, 24, 0.42) 100%);
  }
  .truck-stack {
    position: absolute;
    left: 50%;
    top: 43.5%;
    width: 70%;
    aspect-ratio: 3 / 2;
    transform: translateX(-50%);
    touch-action: none;
  }
  .scrubbing .truck-stack { cursor: grabbing; }
  .truck-shadow {
    position: absolute;
    left: 12%;
    right: 12%;
    bottom: 1%;
    height: 9%;
    border-radius: 50%;
    background: rgba(3, 10, 14, 0.55);
    filter: blur(8px);
    pointer-events: none;
  }
  .truck {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: fill;
    pointer-events: none;
    filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.35));
    transition: filter 0.6s ease;
  }
  .clean .truck {
    filter: drop-shadow(0 10px 22px rgba(255, 224, 130, 0.35)) saturate(1.08) brightness(1.06);
  }
  .dirt,
  .foam {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .dirt { transition: opacity 0.8s ease; }
  .foam { transition: opacity 0.5s ease; }
  .gloss {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
    mix-blend-mode: screen;
    background: linear-gradient(118deg, transparent 28%, rgba(255, 255, 255, 0.34) 46%, transparent 58%);
    transition: opacity 0.4s ease;
  }
  .gloss.on { opacity: 1; }
  .headlight {
    position: absolute;
    width: 6%;
    aspect-ratio: 1;
    border-radius: 50%;
    opacity: 0;
    pointer-events: none;
    background: radial-gradient(circle, #fff9d6 0 28%, rgba(255, 248, 200, 0.5) 46%, transparent 70%);
    transition: opacity 0.3s ease;
  }
  .headlight.on { opacity: 1; }
  .headlight.one { left: 7%; top: 50%; }
  .headlight.two { left: 15%; top: 49%; }
  .eye-wrap {
    position: absolute;
    aspect-ratio: 1;
    pointer-events: none;
  }
  .water-sheet {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    opacity: 0;
    background: repeating-linear-gradient(
      90deg,
      transparent 0 14px,
      rgba(111, 216, 255, 0.24) 14px 16px
    );
  }
  .water-sheet.on { animation: pour 1.15s ease-out forwards; }
  .particles {
    position: absolute;
    inset: 0;
    z-index: 4;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .shiver { animation: shiver 0.45s ease-in-out; }
  .scrub-hint {
    position: absolute;
    z-index: 5;
    left: 35%;
    top: 62%;
    width: 76px;
    height: 76px;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .truck-stack.victory { animation: victoryLap 1.4s ease-in-out; }
  @keyframes pour {
    0% { opacity: 0; transform: translateY(-100%); }
    15% { opacity: 1; }
    75% { opacity: 0.8; }
    100% { opacity: 0; transform: translateY(0); }
  }
  @keyframes shiver {
    0%, 100% { transform: translateX(-50%) rotate(0); }
    25% { transform: translateX(calc(-50% - 4px)) rotate(-0.7deg); }
    75% { transform: translateX(calc(-50% + 4px)) rotate(0.7deg); }
  }
  @keyframes victoryLap {
    0%, 100% { transform: translateX(-50%) translateY(0) rotate(0); }
    25% { transform: translateX(calc(-50% - 10px)) translateY(-12px) rotate(-1.5deg); }
    60% { transform: translateX(calc(-50% + 14px)) translateY(-4px) rotate(1.5deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .water-sheet.on { animation-duration: 0.01ms; }
    .shiver { animation: none; }
    .truck-stack.victory { animation: none; }
  }
</style>
