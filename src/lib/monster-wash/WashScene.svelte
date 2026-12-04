<script>
  import { onMount, onDestroy, untrack } from 'svelte';
  import { settings } from '#lib/stores/settings.js';
  import { EYE_ANCHOR, STEPS, particleBudget } from './config.js';
  import { brushPath, brushRadius, makeSplats } from './dirt.js';
  import { maskGridFromAlpha, isOnMask } from './mask.js';
  import { createParticleField } from './particles.js';
  import Eye from './Eye.svelte';
  import GhostHand from './GhostHand.svelte';
  import ToolProp from './ToolProp.svelte';

  let {
    wash,
    reduced = false,
    effectNonce = 0,
    finishNonce = 0,
    finishedId = null,
    resetNonce = 0,
    restoreNonce = 0,
    showHint = false,
    onRubStart,
    onRub,
    onRubEnd
  } = $props();

  let sceneEl = $state(null);
  let worldEl = $state(null);
  let bgEl = $state(null);
  let truckEl = $state(null);
  let truckStack = $state(null);
  let dirtCanvas = $state(null);
  let foamCanvas = $state(null);
  let detailCanvas = $state(null);
  let particleCanvas = $state(null);

  let ready = $state(false);
  let dirtFade = $state(1);
  let foamOpacity = $state(0);
  let shine = $state(false);
  let shower = $state(false);
  let shiver = $state(false);
  let eyeMood = $state('idle');

  let maskImg = null;
  let maskGrid = null;
  let field = null;
  let observer = null;
  let alive = true;
  let lastNonce = -1;
  let lastFinish = -1;
  let lastRestore = 0;
  let sawReset = false;
  let lastPoint = null;
  let activePointer = null;
  let wasOver = false;
  let lastBurstAt = 0;
  let lastFoamAt = 0;
  let lastSparkleAt = 0;
  let toolX = $state(62);
  let toolY = $state(62);
  let toolTilt = $state(0);
  const timers = new Set();

  const activeStep = $derived(STEPS[wash.index]);
  const toolVisible = $derived(wash.phase === 'working');
  const glossOpacity = $derived(
    wash.shine ? 1
      : wash.phase === 'working' && activeStep?.mode === 'polish' ? wash.work
        : 0
  );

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

  function resizeCanvasPreserving(canvas, width, height) {
    if (!canvas) return;
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (canvas.width === w && canvas.height === h) return;

    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    if (canvas.width && canvas.height) copy.getContext('2d')?.drawImage(canvas, 0, 0);

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx && copy.width && copy.height) ctx.drawImage(copy, 0, 0, w, h);
  }

  function resizeLayers() {
    if (!ready) return;
    const dpr = dprNow();
    layoutWorld();

    if (sceneEl && particleCanvas && field) {
      const rect = sceneEl.getBoundingClientRect();
      field.resize(rect.width, rect.height, dpr);
    }

    // A resize, an orientation change or a viewport-height change must not
    // repaint the procedural layers: that would show full foam or mud at 20%
    // work. Scale the pixels the child already changed.
    if (truckStack && dirtCanvas && foamCanvas) {
      const rect = truckStack.getBoundingClientRect();
      const w = rect.width * dpr;
      const h = rect.height * dpr;
      for (const canvas of [dirtCanvas, foamCanvas, detailCanvas].filter(Boolean)) {
        resizeCanvasPreserving(canvas, w, h);
      }
    }
  }

  function maskReady() {
    return !!maskImg && maskImg.naturalWidth > 0;
  }

  // One small alpha grid is enough for the whole game: pointer coordinates are
  // normalised, so it survives a resize without re-reading the mask.
  function buildMaskGrid() {
    if (!maskReady()) return null;
    try {
      const cols = 48;
      const rows = 32;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(maskImg, 0, 0, cols, rows);
      return maskGridFromAlpha(ctx.getImageData(0, 0, cols, rows).data, cols, rows);
    } catch {
      return null;
    }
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

  function clearDetail() {
    if (!detailCanvas) return;
    const ctx = detailCanvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, detailCanvas.width, detailCanvas.height);
  }

  function drawDroplets() {
    if (!detailCanvas || !maskReady()) return;
    const w = detailCanvas.width;
    const h = detailCanvas.height;
    const ctx = detailCanvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);

    for (const drop of makeSplats(wash.seed + 7, 40)) {
      const rx = Math.max(1.4, drop.rx * w * 0.06);
      const ry = rx * 1.55;
      ctx.save();
      ctx.translate(drop.x * w, drop.y * h);
      ctx.rotate(drop.rot * 0.35);
      ctx.fillStyle = 'rgba(186,236,255,0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(-rx * 0.25, -ry * 0.3, Math.max(0.6, rx * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskImg, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  function eraseDetailAt(point) {
    eraseCanvasAt(detailCanvas, point, 0.92, 0.85);
  }

  function paintSparkleAt(point) {
    if (!detailCanvas || !maskReady() || !point.width || !point.height) return;
    const now = performance.now();
    if (now - lastSparkleAt < 55) return;
    lastSparkleAt = now;
    const dpr = dprNow();
    const x = point.x * dpr;
    const y = point.y * dpr;
    const size = brushRadius(point.width) * dpr * 0.5;
    const ctx = detailCanvas.getContext('2d');

    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    const star = (radius, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.lineTo(radius * 0.22, -radius * 0.22);
      ctx.lineTo(radius, 0);
      ctx.lineTo(radius * 0.22, radius * 0.22);
      ctx.lineTo(0, radius);
      ctx.lineTo(-radius * 0.22, radius * 0.22);
      ctx.lineTo(-radius, 0);
      ctx.lineTo(-radius * 0.22, -radius * 0.22);
      ctx.closePath();
      ctx.fill();
    };
    star(size, 'rgba(255,196,77,0.92)');
    star(size * 0.58, 'rgba(255,255,255,0.96)');
    ctx.restore();

    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskImg, 0, 0, detailCanvas.width, detailCanvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  function clearFoam() {
    if (!foamCanvas) return;
    const ctx = foamCanvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, foamCanvas.width, foamCanvas.height);
  }

  function beginStep(step) {
    if (!step) return;
    clearTimers();
    shine = false;
    shower = false;
    shiver = false;
    toolX = 62;
    toolY = 62;
    toolTilt = 0;
    if (step.mode !== 'dry') clearDetail();

    if (step.mode === 'soap') {
      clearFoam();
      lastFoamAt = 0;
      foamOpacity = 1;
      dirtFade = 1;
      eyeMood = 'idle';
      return;
    }

    if (step.mode === 'scrub') {
      foamOpacity = 1;
      dirtFade = 1;
      eyeMood = 'scrub';
      return;
    }

    if (step.mode === 'rinse') {
      foamOpacity = 1;
      eyeMood = 'rinse';
      return;
    }

    if (step.mode === 'dry') {
      drawDroplets();
      eyeMood = 'dry';
      shiver = true;
      later(() => { shiver = false; }, 700);
      return;
    }

    lastSparkleAt = 0;
    clearDetail();
    eyeMood = 'idle';
  }

  function completeStep(id) {
    clearTimers();
    if (id === 'suds') {
      drawFoam();
      foamOpacity = 1;
      field?.burst('foam', { x: 0.5, y: 0.38, count: 24 });
      later(() => field?.burst('foam', { x: 0.34, y: 0.44, count: 14 }), 180);
      later(() => field?.burst('foam', { x: 0.66, y: 0.44, count: 14 }), 360);
      return;
    }

    if (id === 'scrub') {
      dirtFade = 0.7;
      field?.burst('mud', { x: 0.5, y: 0.46, count: 12 });
      return;
    }

    if (id === 'rinse') {
      foamOpacity = 0;
      dirtFade = 0;
      shower = true;
      later(() => { shower = false; }, 600);
      return;
    }

    if (id === 'dry') {
      clearDetail();
      shiver = false;
      eyeMood = 'idle';
      return;
    }

    if (id === 'shine') {
      shine = true;
      clearDetail();
      eyeMood = 'happy';
      field?.burst('sparkle', { x: 0.5, y: 0.4, count: 28 });
      later(() => field?.burst('sparkle', { x: 0.35, y: 0.32, count: 18 }), 180);
      later(() => field?.burst('sparkle', { x: 0.66, y: 0.34, count: 18 }), 360);
    }
  }

  function pointFrom(event) {
    const rect = truckStack.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return {
      x,
      y,
      u: x / rect.width,
      v: y / rect.height,
      width: rect.width,
      height: rect.height
    };
  }

  function updateTool(event, dx = 0) {
    if (!sceneEl) return;
    const rect = sceneEl.getBoundingClientRect();
    toolX = ((event.clientX - rect.left) / rect.width) * 100;
    toolY = ((event.clientY - rect.top) / rect.height) * 100;
    if (!reduced) toolTilt = Math.max(-7, Math.min(7, dx * 0.4));
  }

  function eraseCanvasAt(canvas, point, strength, scale = 1) {
    if (!canvas || !point.width || !point.height) return;
    const dpr = dprNow();
    const x = point.x * dpr;
    const y = point.y * dpr;
    const radius = brushRadius(point.width) * dpr;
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

  function eraseDirtAt(point) {
    eraseCanvasAt(dirtCanvas, point, 0.96);
  }

  function eraseFoamAt(point) {
    eraseCanvasAt(foamCanvas, point, 0.62, 0.82);
  }

  function paintFoamAt(point) {
    if (!foamCanvas || !maskReady() || !point.width || !point.height) return;
    const now = performance.now();
    if (now - lastFoamAt < 45) return;
    lastFoamAt = now;
    const dpr = dprNow();
    const x = point.x * dpr;
    const y = point.y * dpr;
    const radius = brushRadius(point.width) * dpr * 0.92;
    const ctx = foamCanvas.getContext('2d');

    ctx.globalCompositeOperation = 'source-over';
    const foam = ctx.createRadialGradient(x, y, 0, x, y, radius);
    foam.addColorStop(0, 'rgba(255,255,255,0.46)');
    foam.addColorStop(0.45, 'rgba(226,248,255,0.34)');
    foam.addColorStop(0.8, 'rgba(190,236,255,0.16)');
    foam.addColorStop(1, 'rgba(174,230,255,0)');
    ctx.fillStyle = foam;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(maskImg, 0, 0, foamCanvas.width, foamCanvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  function burstAt(kind, point) {
    const now = performance.now();
    if (now - lastBurstAt < 80) return;
    lastBurstAt = now;
    field?.burst(kind, { x: point.u, y: point.v, count: 1 });
  }

  function paintAt(point) {
    const step = STEPS[wash.index];
    if (!step) return;

    if (step.mode === 'soap') {
      paintFoamAt(point);
      burstAt('foam', point);
      return;
    }

    if (step.mode === 'scrub') {
      eraseDirtAt(point);
      eraseFoamAt(point);
      burstAt('mud', point);
      return;
    }

    if (step.mode === 'rinse') {
      eraseFoamAt(point);
      burstAt('water', point);
      return;
    }

    if (step.mode === 'dry') {
      eraseDetailAt(point);
      burstAt('dry', point);
      return;
    }

    paintSparkleAt(point);
    burstAt('sparkle', point);
  }

  function down(event) {
    if (wash.phase !== 'working') return;
    const point = pointFrom(event);
    activePointer = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    lastPoint = point;
    updateTool(event);
    wasOver = isOnMask(maskGrid, point.u, point.v);
    if (wasOver) {
      onRubStart?.();
      paintAt(point);
    }
  }

  function move(event) {
    if (activePointer !== event.pointerId) return;
    if (wash.phase !== 'working') return;
    const point = pointFrom(event);
    const dx = lastPoint ? point.x - lastPoint.x : 0;
    updateTool(event, dx);

    if (lastPoint) {
      const previousOver = isOnMask(maskGrid, lastPoint.u, lastPoint.v);
      const over = isOnMask(maskGrid, point.u, point.v);
      for (const step of brushPath(lastPoint.x, lastPoint.y, point.x, point.y, 6)) {
        const along = {
          ...point,
          x: step.x,
          y: step.y,
          u: step.x / point.width,
          v: step.y / point.height
        };
        if (isOnMask(maskGrid, along.u, along.v)) paintAt(along);
      }
      if (over && !wasOver) onRubStart?.();
      if (previousOver && over) {
        const travel = Math.hypot(dx, point.y - lastPoint.y) / point.width;
        if (travel > 0) onRub?.(travel);
      }
      wasOver = over;
    }

    lastPoint = point;
  }

  function up(event) {
    if (activePointer !== event.pointerId) return;
    activePointer = null;
    lastPoint = null;
    wasOver = false;
    onRubEnd?.();
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  $effect(() => {
    resetNonce;
    if (!ready) return;
    // Work updates replace the wash object on every rub. Keep this reset tied
    // to the replay nonce, not to the seed read inside the draw helpers.
    untrack(() => {
      clearTimers();
      activePointer = null;
      lastPoint = null;
      wasOver = false;
      drawDirt();
      drawFoam();
      clearDetail();
      dirtFade = 1;
      foamOpacity = 0;
      shine = false;
      shower = false;
      shiver = false;
      eyeMood = 'idle';
      toolX = 62;
      toolY = 62;
      toolTilt = 0;
      lastBurstAt = 0;
      lastFoamAt = 0;
      lastSparkleAt = 0;

      if (sawReset) {
        field?.burst('mud', { x: 0.5, y: 0.32, count: 22 });
      }
      sawReset = true;
    });
  });

  // A hidden tab that comes back mid-rub must keep the work and the pixels the
  // child already changed. Only the in-flight pointer is dropped.
  $effect(() => {
    const nonce = restoreNonce;
    if (!ready || nonce === lastRestore) return;
    lastRestore = nonce;
    activePointer = null;
    lastPoint = null;
    wasOver = false;
  });

  $effect(() => {
    const nonce = effectNonce;
    const phase = wash.phase;
    const index = wash.index;
    if (!ready || nonce === lastNonce) return;
    lastNonce = nonce;
    if (phase !== 'working') return;
    beginStep(STEPS[index]);
  });

  $effect(() => {
    const nonce = finishNonce;
    const id = finishedId;
    if (!ready || nonce === lastFinish || !id) return;
    lastFinish = nonce;
    completeStep(id);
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

      maskGrid = buildMaskGrid();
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

<div
  class="scene"
  bind:this={sceneEl}
  data-ready={ready}
  class:working={wash.phase === 'working'}
>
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
    data-rub-surface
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
    <canvas class="detail" bind:this={detailCanvas}></canvas>
    <div class="gloss" style:opacity={glossOpacity} aria-hidden="true"></div>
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

  {#if toolVisible && activeStep}
    <span
      class="tool-follow"
      data-tool-follow
      style="left:{toolX}%;top:{toolY}%;--tilt:{toolTilt}deg"
      aria-hidden="true"
    >
      <ToolProp name={activeStep.icon} size={64} />
    </span>
  {/if}

  <div class="vignette" aria-hidden="true"></div>

  <div class="water-sheet" class:on={shower} aria-hidden="true"></div>
  <canvas class="particles" bind:this={particleCanvas} aria-hidden="true"></canvas>

  {#if showHint && wash.phase === 'working'}
    <span class="scrub-hint" data-hint="rub" aria-hidden="true">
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
  .working .truck-stack { cursor: grabbing; }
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
  .foam,
  .detail {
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
  .tool-follow {
    position: absolute;
    z-index: 3;
    transform: translate(-50%, -115%) rotate(var(--tilt, 0deg));
    transform-origin: 50% 100%;
    pointer-events: none;
    transition: left 80ms linear, top 80ms linear, transform 80ms ease-out;
  }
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
    .tool-follow { transition: none; transform: translate(-50%, -115%); }
  }
</style>
