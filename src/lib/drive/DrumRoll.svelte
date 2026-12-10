<script>
  import { onMount } from 'svelte';

  let { src, active = false, reduced = false } = $props();
  let canvas = $state(null);

  onMount(() => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = src;

    const stampCanvas = document.createElement('canvas');
    const stampCtx = stampCanvas.getContext('2d');
    const tileCanvas = document.createElement('canvas');
    const tileCtx = tileCanvas.getContext('2d');
    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');

    let frame = 0;
    let alive = true;
    let ready = false;
    let built = false;
    let cleared = true;
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let scale = 1;
    let tileW = 1;
    let tileH = 1;
    let overlap = 1;
    let period = 1;
    let phase = 0;
    let speed = 0;
    let last = performance.now();

    img.onload = () => {
      ready = true;
    };

    // Drum body only: inside the outer rim, above the frame and pipe.
    const mask = [
      [0.207, 0.12], [0.255, 0.09], [0.32, 0.072], [0.40, 0.064],
      [0.49, 0.07], [0.555, 0.09], [0.595, 0.13], [0.612, 0.19],
      [0.616, 0.275], [0.607, 0.35], [0.587, 0.41], [0.552, 0.455],
      [0.507, 0.49], [0.452, 0.51], [0.39, 0.515], [0.325, 0.50],
      [0.272, 0.47], [0.238, 0.43], [0.215, 0.375], [0.207, 0.30],
      [0.206, 0.22], [0.207, 0.16]
    ];

    // Interior panel pair; each stamp fades in over the previous one.
    const sx = 300;
    const sy = 48;
    const sw = 440;
    const sh = 424;

    function resize() {
      const rectW = canvas.clientWidth;
      const rectH = canvas.clientHeight;
      if (!rectW || !rectH) return false;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (Math.round(rectW) === cssW && Math.round(rectH) === cssH && nextDpr === dpr) {
        return false;
      }
      cssW = Math.round(rectW);
      cssH = Math.round(rectH);
      dpr = nextDpr;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      stampCanvas.width = canvas.width;
      stampCanvas.height = canvas.height;
      tileCanvas.width = canvas.width;
      tileCanvas.height = canvas.height;
      maskCanvas.width = canvas.width;
      maskCanvas.height = canvas.height;

      scale = canvas.width / 1200;
      tileW = Math.max(2, Math.round(sw * scale));
      tileH = Math.max(2, Math.round(sh * scale));
      overlap = Math.max(2, Math.round(40 * scale));
      period = Math.max(2, tileW - overlap);
      stampCanvas.width = tileW;
      stampCanvas.height = tileH;
      built = false;
      return true;
    }

    function build() {
      stampCtx.setTransform(1, 0, 0, 1, 0, 0);
      stampCtx.clearRect(0, 0, tileW, tileH);
      stampCtx.drawImage(img, sx, sy, sw, sh, 0, 0, tileW, tileH);
      stampCtx.globalCompositeOperation = 'destination-in';
      const fade = stampCtx.createLinearGradient(0, 0, tileW, 0);
      fade.addColorStop(0, 'rgba(0,0,0,0)');
      fade.addColorStop(Math.min(0.9, overlap / tileW), 'rgba(0,0,0,1)');
      fade.addColorStop(1, 'rgba(0,0,0,1)');
      stampCtx.fillStyle = fade;
      stampCtx.fillRect(0, 0, tileW, tileH);
      stampCtx.globalCompositeOperation = 'source-over';

      maskCtx.setTransform(1, 0, 0, 1, 0, 0);
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      maskCtx.drawImage(img, 0, 0, maskCanvas.width, maskCanvas.height);
      maskCtx.globalCompositeOperation = 'destination-in';
      maskCtx.beginPath();
      mask.forEach(([mx, my], i) => {
        if (i === 0) maskCtx.moveTo(mx * maskCanvas.width, my * maskCanvas.height);
        else maskCtx.lineTo(mx * maskCanvas.width, my * maskCanvas.height);
      });
      maskCtx.closePath();
      maskCtx.fillStyle = '#fff';
      maskCtx.fill();
      maskCtx.globalCompositeOperation = 'source-over';
      built = true;
    }

    function draw() {
      if (!ready) return;
      if (resize() || !built) build();

      const py = sy * scale;
      tileCtx.setTransform(1, 0, 0, 1, 0, 0);
      tileCtx.clearRect(0, 0, tileCanvas.width, tileCanvas.height);
      for (let k = -2; k <= 3; k += 1) {
        tileCtx.drawImage(stampCanvas, k * period - phase, py);
      }

      const light = tileCtx.createLinearGradient(0, py, 0, py + tileH);
      light.addColorStop(0, 'rgba(255, 242, 210, 0.10)');
      light.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
      light.addColorStop(1, 'rgba(16, 26, 36, 0.26)');
      tileCtx.fillStyle = light;
      tileCtx.fillRect(0, 0, tileCanvas.width, tileCanvas.height);

      tileCtx.globalCompositeOperation = 'destination-in';
      tileCtx.filter = `blur(${Math.max(1, 1.5 * dpr)}px)`;
      tileCtx.drawImage(maskCanvas, 0, 0);
      tileCtx.filter = 'none';
      tileCtx.globalCompositeOperation = 'source-over';

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tileCanvas, 0, 0);
      cleared = false;
    }

    function tick(now) {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (reduced) {
        speed = 0;
        if (active) {
          phase = period * 0.42;
          draw();
          canvas.dataset.drumRollPhase = phase.toFixed(1);
        } else if (!cleared) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          cleared = true;
        }
      } else {
        const goal = active ? 1 : 0;
        speed += (goal - speed) * Math.min(1, dt * 6);
        if (speed > 0.004) {
          phase = (phase + dt * period * 0.82 * speed) % period;
          draw();
          canvas.dataset.drumRollPhase = phase.toFixed(1);
        } else if (!cleared) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          cleared = true;
        }
      }

      frame = requestAnimationFrame(tick);
    }

    resize();
    frame = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  });
</script>

<canvas
  bind:this={canvas}
  class="drum-roll"
  class:on={active}
  data-drum-roll
  data-drum-roll-active={active}
  aria-hidden="true"
></canvas>

<style>
  .drum-roll {
    position: absolute;
    inset: 0;
    z-index: 4;
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.18s ease;
  }
  .drum-roll.on {
    opacity: 1;
  }
</style>
