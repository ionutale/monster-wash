<script>
  import { _ } from '#lib/stores/locale.js';
  import { STEPS } from './config.js';
  import { washProgress } from './washMachine.js';

  let { wash } = $props();
  const segments = $derived(washProgress(wash));
</script>

<div class="progress" data-wash-progress role="group" aria-label={$_('mwProgress')}>
  {#each STEPS as step, index (step.id)}
    {@const segment = segments[index]}
    <div
      class="track"
      role="progressbar"
      aria-label={$_(step.key)}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(segment.value * 100)}
      data-segment={step.id}
      data-segment-state={segment.state}
      data-segment-value={segment.value.toFixed(2)}
    >
      <span
        class="fill"
        class:done={segment.state === 'done'}
        style:width={`${segment.value * 100}%`}
        aria-hidden="true"
      ></span>
    </div>
  {/each}
</div>

<style>
  .progress {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    width: 100%;
  }
  .track {
    position: relative;
    height: 8px;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.45);
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: #ffe082;
    transition: background-color 220ms ease;
  }
  .fill.done { background: #6ee7b7; }
  @media (prefers-reduced-motion: reduce) {
    .fill { transition: none; }
  }
</style>
