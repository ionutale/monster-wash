<script>
  import { onMount, onDestroy } from 'svelte';
  import { prefersReducedMotion } from '#lib/stores/reducedMotion.js';

  let { mood = 'idle' } = $props();

  let lookX = $state(0);
  let lookY = $state(0);
  let blink = $state(false);
  let targetX = 0;
  let targetY = 0;
  let raf = 0;
  let blinkTimer = null;
  let closeTimer = null;
  let alive = true;

  function scheduleBlink() {
    if (!alive) return;
    blinkTimer = setTimeout(() => {
      if (!alive) return;
      blink = true;
      closeTimer = setTimeout(() => {
        if (!alive) return;
        blink = false;
        scheduleBlink();
      }, 120);
    }, 4000 + Math.random() * 4000);
  }

  function onPointerMove(event) {
    if (prefersReducedMotion()) return;
    targetX = Math.max(-1, Math.min(1, (event.clientX / window.innerWidth - 0.5) * 2));
    targetY = Math.max(-1, Math.min(1, (event.clientY / window.innerHeight - 0.5) * 2));
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      lookX = targetX;
      lookY = targetY;
    });
  }

  onMount(() => {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    scheduleBlink();
    return () => {
      alive = false;
      window.removeEventListener('pointermove', onPointerMove);
      if (raf) cancelAnimationFrame(raf);
      if (blinkTimer) clearTimeout(blinkTimer);
      if (closeTimer) clearTimeout(closeTimer);
    };
  });

  onDestroy(() => {
    alive = false;
  });
</script>

<div
  class="eye"
  class:blink
  class:scrub={mood === 'scrub'}
  class:dry={mood === 'dry'}
  class:rinse={mood === 'rinse'}
  class:happy={mood === 'happy'}
  style="--look-x: {lookX}; --look-y: {lookY}"
  aria-hidden="true"
>
  <svg viewBox="0 0 100 100">
    <ellipse cx="50" cy="50" rx="44" ry="41" fill="#fff6dd" stroke="#2a1a18" stroke-width="4" />
    <ellipse cx="50" cy="50" rx="41" ry="38" fill="#f7e9c8" opacity=".55" />
    <g class="pupil-group">
      <circle cx="50" cy="51" r="22" fill="#d9822b" />
      <circle cx="50" cy="51" r="15" fill="#2a1710" />
      <circle cx="55" cy="45" r="5.5" fill="#fff" opacity=".9" />
      <circle cx="44" cy="58" r="2.4" fill="#fff" opacity=".45" />
    </g>
    <path d="M8 31 Q50 8 92 31" fill="none" stroke="#2a1a18" stroke-width="4" stroke-linecap="round" />
  </svg>
</div>

<style>
  .eye {
    width: 100%;
    height: 100%;
    transform-origin: 50% 50%;
    transition: transform 0.09s ease;
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.35));
  }
  .eye.blink { transform: scaleY(0.08); }
  .eye.scrub { transform: scaleY(0.72); }
  .eye.dry { transform: scale(1.04); }
  .eye.rinse { transform: scaleY(0.58); }
  .eye.happy { transform: scaleY(0.55) translateY(2px); }
  .pupil-group {
    transform: translate(calc(var(--look-x, 0) * 7px), calc(var(--look-y, 0) * 5px));
  }
  @media (prefers-reduced-motion: reduce) {
    .eye { transition: none; }
  }
</style>
