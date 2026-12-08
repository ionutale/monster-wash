<script>
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/state';
  import Confetti from '#lib/components/Confetti.svelte';
  import SoundButton from '#lib/components/ui/SoundButton.svelte';
  import SettingsPanel from '#lib/components/ui/SettingsPanel.svelte';
  import { _ } from '#lib/stores/locale.js';
  import { reducedMotion } from '#lib/stores/reducedMotion.js';
  import { seedFromUrl, makeSeed } from '#lib/game/seed.js';
  import {
    STEPS, HINT_MS, HINT_REDUCED_MS, RUB_HINT_MS, RUB_HINT_REDUCED_MS,
    idleTimeout, rubDistance, vehicleById
  } from '#lib/monster-wash/config.js';
  import {
    createWash, activeStep, tapTool, addWork, finishStep, resetWash, statusKey,
    instructionKey
  } from '#lib/monster-wash/washMachine.js';
  import { createWashSound } from '#lib/monster-wash/sound.js';
  import { startMusic } from '#lib/sounds/music.js';
  import ToolDock from '#lib/monster-wash/ToolDock.svelte';
  import WashScene from '#lib/monster-wash/WashScene.svelte';
  import VehiclePicker from '#lib/monster-wash/VehiclePicker.svelte';
  import DriveScene from '#lib/drive/DriveScene.svelte';
  import { MAIN_COURSE, TEST_COURSE } from '#lib/drive/course.js';

  const seed = seedFromUrl(page.url) ?? makeSeed();
  let hydrated = $state(false);
  let settingsOpen = $state(false);
  let mode = $state('wash');
  let driveRun = $state(0);
  let driveFinished = $state(false);
  let vehicleId = $state(null);
  const vehicle = $derived(vehicleById(vehicleId));
  const driveCourse = $derived(
    page.url.searchParams.get('drive') === 'test' ? TEST_COURSE : MAIN_COURSE
  );
  let wash = $state(createWash(seed));
  let effectNonce = $state(0);
  let finishNonce = $state(0);
  let finishedId = $state(null);
  let resetNonce = $state(0);
  let restoreNonce = $state(0);
  let paused = $state(false);
  let showHint = $state(false);
  let lastInput = $state(0);
  const reduced = $derived($reducedMotion);
  const sound = createWashSound();
  const current = $derived(activeStep(wash));
  const liveText = $derived(
    instructionKey(wash)
      ? `${$_(statusKey(wash))}. ${$_(instructionKey(wash))}`
      : $_(statusKey(wash))
  );

  let idleTimer = null;
  let victoryPlayed = false;
  let firstPick = true;

  function clearIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
  }

  function armIdle() {
    clearIdle();
    if (paused || wash.phase !== 'working') return;
    const step = STEPS[wash.index];
    if (!step) return;
    idleTimer = setTimeout(() => {
      idleTimer = null;
      finishCurrent();
    }, idleTimeout(step, reduced));
  }

  function touchHint() {
    lastInput += 1;
    showHint = false;
  }

  function touch() {
    touchHint();
    armIdle();
  }

  function finishCurrent() {
    if (wash.phase !== 'working') return;
    const step = STEPS[wash.index];
    clearIdle();
    finishedId = step.id;
    finishNonce += 1;
    wash = finishStep(wash);
    showHint = false;
    sound.stepDone(step.id);
    touch();
  }

  function onRub(travel) {
    if (wash.phase !== 'working' || !(travel > 0)) return;
    const step = STEPS[wash.index];
    if (!step) return;
    wash = addWork(wash, travel / rubDistance(step, reduced));
    sound.rub(step.id);
    touch();
    if (wash.work >= 1) finishCurrent();
  }

  function onRubStart() {
    touchHint();
  }

  function onRubEnd() {
    touchHint();
  }

  function tap(id) {
    const before = wash;
    const next = tapTool(wash, id);
    if (next === before) return;

    wash = next;
    sound.tap();
    if (next.nudge !== before.nudge) {
      sound.nudge();
      touch();
      return;
    }

    effectNonce += 1;
    touch();
  }

  function playAgain() {
    sound.splat();
    clearIdle();
    wash = resetWash(wash, makeSeed());
    finishedId = null;
    effectNonce += 1;
    resetNonce += 1;
    touch();
  }

  function pickVehicle(id) {
    if (!vehicleById(id)) return;
    sound.unlock();
    sound.tap();
    clearIdle();
    wash = resetWash(wash, firstPick ? seed : makeSeed());
    firstPick = false;
    finishedId = null;
    showHint = false;
    victoryPlayed = false;
    driveFinished = false;
    driveRun += 1;
    effectNonce += 1;
    resetNonce += 1;
    vehicleId = id;
    touch();
  }

  function chooseAnother() {
    clearIdle();
    finishedId = null;
    showHint = false;
    vehicleId = null;
  }

  function setMode(next) {
    mode = next;
    driveFinished = false;
  }

  function backToGarage() {
    driveFinished = false;
    vehicleId = null;
  }

  function driveAgain() {
    driveFinished = false;
    driveRun += 1;
  }

  function finishDrive() {
    driveFinished = true;
    sound.victory();
  }

  function driveCue(cue) {
    if (cue === 'jump') sound.jump();
    else if (cue === 'land') sound.land();
    else if (cue === 'mud') sound.mud();
    else if (cue.startsWith('action:')) sound.action(cue.slice(7));
  }

  function washThisTruck() {
    mode = 'wash';
    driveFinished = false;
    wash = resetWash(wash, makeSeed());
    finishedId = null;
    effectNonce += 1;
    resetNonce += 1;
  }

  function pausePlay() {
    paused = true;
    clearIdle();
    showHint = false;
  }

  function resumePlay() {
    paused = false;
    if (wash.phase === 'working') restoreNonce += 1;
    touch();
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

  // Reset the idle hint clock on every touch, and let the hint follow the
  // phase: a tool tap while waiting, a rub while the tool is in hand.
  $effect(() => {
    lastInput;
    const phase = wash.phase;
    if (paused || phase === 'victory') {
      showHint = false;
      return;
    }

    const wait = phase === 'working'
      ? (reduced ? RUB_HINT_REDUCED_MS : RUB_HINT_MS)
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
    hydrated = true;
    paused = document.hidden;
    const unlock = () => {
      sound.unlock();
      startMusic();
    };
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
    clearIdle();
    sound.dispose();
  });
</script>

<div class="game-root" data-hydrated={hydrated}>
  <div class="top-bar">
    <button
      type="button"
      class="settings-btn"
      data-action="settings"
      aria-label={$_('settings')}
      onclick={() => (settingsOpen = true)}
    >
      <svg viewBox="0 0 32 32" width="24" height="24" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="5" stroke="currentColor" stroke-width="2.4" />
        <path
          d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      </svg>
    </button>
    <SoundButton />
  </div>

  {#if settingsOpen}
    <SettingsPanel onClose={() => (settingsOpen = false)} />
  {/if}
  {#if vehicle}
    {#if mode === 'drive'}
      <div class="drive-shell" data-vehicle={vehicle.id} data-phase="drive">
        {#key driveRun}
          <DriveScene
            {vehicle}
            course={driveCourse}
            {reduced}
            onCue={driveCue}
            onFinish={finishDrive}
            onExit={backToGarage}
          />
        {/key}
        {#if driveFinished}
          <div class="victory-bar">
            {#if !reduced}<Confetti />{/if}
            <p class="victory-line">{$_('mwDriveDone')}</p>
            <div class="victory-actions">
              <button
                type="button"
                class="again"
                data-action="drive-again"
                aria-label={$_('mwDriveAgain')}
                onclick={driveAgain}
              >
                <span class="again-icon" aria-hidden="true">↻</span>
              </button>
              <button
                type="button"
                class="next"
                data-action="wash-this-truck"
                onclick={washThisTruck}
              >
                <span>{$_('mwWashThisTruck')}</span>
                <span class="next-icon" aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        {/if}
      </div>
    {:else}
    <div
      class="monster-wash"
      data-vehicle={vehicle.id}
      data-phase={wash.phase}
      data-step={current?.id ?? 'done'}
      data-dirt={wash.dirt.toFixed(2)}
      data-work={wash.work.toFixed(2)}
      data-washes={wash.washes}
    >
      <WashScene
        {vehicle}
        {wash}
        {reduced}
        {effectNonce}
        {finishNonce}
        {finishedId}
        {resetNonce}
        {restoreNonce}
        {showHint}
        onRubStart={onRubStart}
        onRub={onRub}
        onRubEnd={onRubEnd}
      />

      {#if wash.phase === 'victory'}
        <div class="victory-bar">
          {#if !reduced}<Confetti />{/if}
          <p class="victory-line">{$_('mwAllClean')}</p>
          <div class="victory-actions">
            <button
              type="button"
              class="again"
              data-action="again"
              aria-label={$_('mwAgain')}
              onclick={playAgain}
            >
              <span class="again-icon" aria-hidden="true">↻</span>
            </button>
            <button
              type="button"
              class="next"
              data-action="next"
              onclick={chooseAnother}
            >
              <span>{$_('mwNextTruck')}</span>
              <span class="next-icon" aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      {:else}
        <ToolDock {wash} showHint={showHint && wash.phase === 'idle'} onTap={tap} />
      {/if}

      <p class="sr-only" data-testid="live" aria-live="polite">{liveText}</p>
    </div>
    {/if}
  {:else}
    <VehiclePicker mode={mode} onMode={setMode} onPick={pickVehicle} />
  {/if}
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
    gap: 8px;
  }
  .settings-btn {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    color: var(--text-hi);
    background: rgba(10, 17, 40, 0.62);
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(6px);
  }
  .settings-btn:active {
    transform: scale(0.94);
  }
  .settings-btn:focus-visible {
    outline: 3px solid var(--mw-spark, #ffe082);
    outline-offset: 3px;
  }
  .monster-wash {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
  .drive-shell {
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
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(160deg, #ffe082, #f2a93b);
    color: #3a1e08;
    box-shadow: 0 4px 0 #7a4a2e, 0 8px 18px rgba(0, 0, 0, 0.4);
  }
  .victory-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 10px 14px;
  }
  .next {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 64px;
    padding: 0 22px;
    border: 3px solid #ffe082;
    border-radius: 32px;
    background: linear-gradient(160deg, #3a2a58, #22163a);
    color: #ffe9b0;
    font-size: 20px;
    font-weight: 700;
    white-space: nowrap;
    box-shadow: 0 5px 0 #120a20, 0 8px 18px rgba(0, 0, 0, 0.4);
  }
  .next-icon {
    font-size: 26px;
    line-height: 1;
  }
  .next:active { transform: translateY(2px); }
  .next:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }
  @media (max-width: 360px) {
    .again { width: 64px; height: 64px; }
    .again-icon { font-size: 40px; }
    .next {
      min-height: 56px;
      padding: 0 14px;
      font-size: 16px;
      gap: 6px;
    }
    .next-icon { font-size: 20px; }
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
