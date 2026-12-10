<script>
  import { onDestroy } from 'svelte';
  import { createEngineSound } from '#lib/drive/engineSound.js';
  import { enginePose } from '#lib/drive/enginePose.js';

  const presets = [
    { id: 'warm', name: 'Warm chug' },
    { id: 'smooth', name: 'Smooth hum' },
    { id: 'gruff', name: 'Gruff' }
  ];

  let speed = $state(0);
  let throttle = $state(false);
  let surface = $state('asphalt');
  let preset = $state('warm');
  let running = $state(false);
  let pose = $state(enginePose({ speed: 0 }));
  let engine = null;
  let raf = 0;

  function loop() {
    const value = Number(speed);
    engine?.update(value, throttle, surface, 420);
    pose = enginePose({ speed: value, maxSpeed: 420, throttle, surface, preset });
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;
    engine = createEngineSound({ preset });
    engine.start();
    running = true;
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    engine?.stop();
    engine?.dispose();
    engine = null;
  }

  function choose(id) {
    preset = id;
    if (!running) return;
    engine?.dispose();
    engine = createEngineSound({ preset });
    engine.start();
  }

  function toggleThrottle() {
    throttle = !throttle;
  }

  function toggleSurface() {
    surface = surface === 'mud' ? 'asphalt' : 'mud';
  }

  onDestroy(() => {
    cancelAnimationFrame(raf);
    engine?.dispose();
  });
</script>

<svelte:head><title>PROTOTYPE — Engine sound</title></svelte:head>

<main data-engine-audition data-audition={running ? 'started' : 'idle'}>
  <header>
    <p class="tag">PROTOTYPE</p>
    <h1>Engine sound</h1>
    <p class="intro">
      A layered procedural motor: low putt + harmonic body + air, with a soft idle
      and a throttle blip. Pick a character, then set the speed.
    </p>
  </header>

  <section class="panel">
    <div class="row start-row">
      <button class="start" type="button" onclick={running ? stop : start} data-audition-start>
        {running ? 'Stop engine' : 'Start engine'}
      </button>
      <span class="status" class:on={running}>{running ? 'auditioning' : 'idle'}</span>
    </div>

    <div class="presets" role="group" aria-label="Engine character">
      {#each presets as option}
        <button
          type="button"
          class:active={preset === option.id}
          onclick={() => choose(option.id)}
          data-preset={option.id}
        >
          {option.name}
        </button>
      {/each}
    </div>

    <label class="slider">
      <span>Speed</span>
      <input type="range" min="0" max="420" step="5" bind:value={speed} data-engine-speed />
      <output>{Math.round(Number(speed))}</output>
    </label>

    <div class="row">
      <button
        type="button"
        class:active={throttle}
        aria-pressed={throttle}
        onclick={toggleThrottle}
        data-engine-throttle
      >
        Throttle
      </button>
      <button
        type="button"
        class:active={surface === 'mud'}
        aria-pressed={surface === 'mud'}
        onclick={toggleSurface}
        data-engine-surface
      >
        Mud
      </button>
    </div>

    <dl class="readout">
      <div><dt>speed</dt><dd>{pose.norm.toFixed(2)}</dd></div>
      <div><dt>putt</dt><dd>{pose.freq.toFixed(0)} Hz</dd></div>
      <div><dt>chug</dt><dd>{pose.chugRate.toFixed(1)} Hz</dd></div>
      <div><dt>cutoff</dt><dd>{pose.cutoff.toFixed(0)} Hz</dd></div>
      <div><dt>gain</dt><dd>{pose.gain.toFixed(3)}</dd></div>
    </dl>

    <p class="note">Uses the saved effects volume. If it is silent, raise Effects in Settings.</p>
  </section>
</main>

<style>
  main {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    padding: 24px 16px calc(24px + var(--safe-bottom));
    background:
      radial-gradient(circle at 50% 30%, rgba(71, 96, 145, 0.35), transparent 55%),
      linear-gradient(180deg, #0b1230 0%, #14556e 62%, #143b3f 100%);
    color: #fff;
  }
  header {
    max-width: 640px;
    text-align: center;
  }
  .tag {
    margin: 0 0 6px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.18em;
    color: #ffe082;
  }
  h1 {
    margin: 0 0 8px;
    font-size: clamp(24px, 5vw, 38px);
  }
  .intro {
    margin: 0;
    color: #d9e6f2;
    font-size: 15px;
    line-height: 1.4;
  }
  .panel {
    width: min(92vw, 560px);
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px;
    border-radius: 16px;
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(8, 10, 18, 0.62);
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.4);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .start-row {
    justify-content: space-between;
  }
  button {
    min-height: 44px;
    padding: 8px 14px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.28);
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    font: inherit;
    font-weight: 700;
  }
  button:active {
    transform: scale(0.97);
  }
  button.active {
    border-color: #ffe082;
    background: rgba(255, 224, 130, 0.2);
    color: #ffe082;
  }
  .start {
    background: #ffe082;
    border-color: #ffe082;
    color: #231b05;
  }
  .status {
    color: #9fb3c8;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .status.on {
    color: #6ee7b7;
  }
  .presets {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .slider {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 10px;
    color: #d9e6f2;
    font-size: 13px;
    font-weight: 700;
  }
  .slider input {
    width: 100%;
    accent-color: #ffe082;
  }
  .slider output {
    min-width: 42px;
    text-align: right;
    color: #ffe082;
  }
  .readout {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 8px;
    margin: 0;
    padding: 10px 0 0;
    border-top: 1px solid rgba(255, 255, 255, 0.14);
  }
  .readout div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .readout dt {
    color: #9fb3c8;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .readout dd {
    margin: 0;
    color: #ffe082;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .note {
    margin: 0;
    color: #9fb3c8;
    font-size: 12px;
    line-height: 1.4;
  }
  @media (max-width: 420px) {
    .readout {
      grid-template-columns: repeat(3, 1fr);
    }
  }
</style>
