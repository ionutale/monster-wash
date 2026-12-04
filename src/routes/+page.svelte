<script>
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/state';
  import Confetti from '#lib/components/Confetti.svelte';
  import SoundButton from '#lib/components/ui/SoundButton.svelte';
  import { _ } from '#lib/stores/locale.js';
  import { reducedMotion } from '#lib/stores/reducedMotion.js';
  import { seedFromUrl, makeSeed } from '#lib/game/seed.js';
  import {
    STEPS, SCRUB, HINT_MS, HINT_REDUCED_MS, SCRUB_HINT_MS, SCRUB_HINT_REDUCED_MS,
    stepDuration
  } from '#lib/monster-wash/config.js';
  import {
    createWash, activeStep, tapTool, finishStep, resetWash, statusKey
  } from '#lib/monster-wash/washMachine.js';
  import { createWashSound } from '#lib/monster-wash/sound.js';
  import ToolDock from '#lib/monster-wash/ToolDock.svelte';
  import WashScene from '#lib/monster-wash/WashScene.svelte';

  const seed = seedFromUrl(page.url) ?? makeSeed();
  let wash = $state(createWash(seed));
  let effectNonce = $state(0);
  let resetNonce = $state(0);
  let restoreNonce = $state(0);
  let paused = $state(false);
  let showHint = $state(false);
  let lastInput = $state(0);
  const reduced = $derived($reducedMotion);
  const sound = createWashSound();
  const current = $derived(activeStep(wash));
  const liveText = $derived($_(statusKey(wash)));

  let washTimer = null;
  let capTimer = null;
  let contactTimer = null;
  let victoryPlayed = false;

  function clearWashTimer() {
    if (washTimer) clearTimeout(washTimer);
    washTimer = null;
  }

  function clearScrubTimers() {
    if (capTimer) clearTimeout(capTimer);
    if (contactTimer) clearTimeout(contactTimer);
    capTimer = null;
    contactTimer = null;
  }

  function scheduleWash() {
    clearWashTimer();
    if (paused || wash.phase !== 'washing') return;
    const step = STEPS[wash.index];
    if (!step) return;
    washTimer = setTimeout(() => {
      washTimer = null;
      if (paused) return;
      wash = finishStep(wash);
    }, stepDuration(step, reduced));
  }

  function finishScrub() {
    clearScrubTimers();
    if (paused || wash.phase !== 'scrubbing') return;
    wash = finishStep(wash);
  }

  function armScrub() {
    clearScrubTimers();
    const cap = reduced ? SCRUB.reducedCapMs : SCRUB.capMs;
    capTimer = setTimeout(finishScrub, cap);
  }

  function touch() {
    lastInput += 1;
    showHint = false;
  }

  function onScrubStart() {
    touch();
    if (wash.phase !== 'scrubbing' || contactTimer) return;
    const contact = reduced ? SCRUB.reducedContactMs : SCRUB.contactMs;
    contactTimer = setTimeout(finishScrub, contact);
  }

  function onScrubMove() {
    touch();
    sound.scrub();
  }

  function onScrubEnd() {
    touch();
  }

  function tap(id) {
    touch();
    const before = wash;
    const next = tapTool(wash, id);
    if (next === before) return;

    wash = next;
    sound.tap();
    if (next.nudge !== before.nudge) {
      sound.nudge();
      return;
    }

    effectNonce += 1;
    if (id !== 'scrub' && typeof sound[id] === 'function') sound[id]();
    if (next.phase === 'washing') scheduleWash();
    if (next.phase === 'scrubbing') armScrub();
  }

  function playAgain() {
    sound.splat();
    clearWashTimer();
    clearScrubTimers();
    wash = resetWash(wash, makeSeed());
    effectNonce += 1;
    resetNonce += 1;
    touch();
  }

  function pausePlay() {
    paused = true;
    clearWashTimer();
    clearScrubTimers();
    showHint = false;
  }

  function resumePlay() {
    paused = false;
    if (wash.phase === 'washing') {
      effectNonce += 1;
      scheduleWash();
    } else if (wash.phase === 'scrubbing') {
      armScrub();
      restoreNonce += 1;
      showHint = false;
    }
  }

  function onVisibility() {
    if (document.hidden) pausePlay();
    else resumePlay();
  }

  function onPageShow(event) {
    if (event.persisted) resumePlay();
  }

  function onPageHide() {
    pausePlay();
  }

  // Reset the idle clock on every touch, and let the hint follow the phase:
  // a tool tap while waiting, a rub while scrubbing.
  $effect(() => {
    lastInput;
    const phase = wash.phase;
    if (paused || phase === 'washing' || phase === 'victory') {
      showHint = false;
      return;
    }

    const wait = phase === 'scrubbing'
      ? (reduced ? SCRUB_HINT_REDUCED_MS : SCRUB_HINT_MS)
      : (reduced ? HINT_REDUCED_MS : HINT_MS);
    showHint = false;
    const id = setTimeout(() => {
      showHint = true;
    }, wait);
    return () => clearTimeout(id);
  });

  $effect(() => {
    if (wash.phase === 'victory') {
      if (!victoryPlayed) {
        victoryPlayed = true;
        sound.victory();
      }
    } else {
      victoryPlayed = false;
    }
  });

  onMount(() => {
    paused = document.hidden;
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('pagehide', onPageHide);
    };
  });

  onDestroy(() => {
    clearWashTimer();
    clearScrubTimers();
    sound.dispose();
  });
</script>

<div class="game-root">
  <div class="top-bar"><SoundButton /></div>
  <div
    class="monster-wash"
    data-phase={wash.phase}
    data-step={current?.id ?? 'done'}
    data-dirt={wash.dirt.toFixed(2)}
    data-washes={wash.washes}
  >
    <WashScene
      {wash}
      {reduced}
      {effectNonce}
      {resetNonce}
      {restoreNonce}
      {showHint}
      onScrubStart={onScrubStart}
      onScrubMove={onScrubMove}
      onScrubEnd={onScrubEnd}
    />

    {#if wash.phase === 'victory'}
      <div class="victory-bar">
        {#if !reduced}<Confetti />{/if}
        <p class="victory-line">{$_('mwAllClean')}</p>
        <button
          type="button"
          class="again"
          data-action="again"
          aria-label={$_('mwAgain')}
          onclick={playAgain}
        >
          <span class="again-icon" aria-hidden="true">↻</span>
        </button>
      </div>
    {:else}
      <ToolDock {wash} showHint={showHint && wash.phase === 'idle'} onTap={tap} />
    {/if}

    <p class="sr-only" data-testid="live" aria-live="polite">{liveText}</p>
  </div>
</div>

<style>
  .game-root {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
  .top-bar {
    position: absolute;
    top: calc(10px + var(--safe-top));
    right: 14px;
    z-index: 20;
    display: flex;
    justify-content: flex-end;
  }
  .monster-wash {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
  .victory-bar {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px 16px calc(12px + var(--safe-bottom));
    background: linear-gradient(180deg, rgba(43, 16, 48, 0.92), rgba(24, 8, 28, 0.98));
    border-top: 2px solid var(--mw-spark, #ffe082);
    box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.4);
  }
  .victory-line {
    color: var(--mw-spark, #ffe082);
    font-size: 20px;
    font-weight: 700;
    text-shadow: 0 0 14px rgba(255, 224, 130, 0.5);
  }
  .again {
    display: grid;
    place-items: center;
    width: 76px;
    height: 76px;
    border-radius: 50%;
    background: linear-gradient(160deg, #ffe082, #f2a93b);
    color: #3a1e08;
    box-shadow: 0 4px 0 #7a4a2e, 0 8px 18px rgba(0, 0, 0, 0.4);
  }
  .again-icon {
    display: block;
    margin-top: -4px;
    font-size: 48px;
    font-weight: 800;
    line-height: 1;
  }
  .again:active { transform: translateY(2px); }
  .again:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
