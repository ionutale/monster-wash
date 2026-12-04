<script>
  import { _ } from '#lib/stores/locale.js';
  import ToolIcon from './ToolIcon.svelte';

  let { step, state = 'locked', onTap } = $props();
</script>

<button
  type="button"
  class="tool {state}"
  data-tool={step.id}
  data-state={state}
  aria-label={$_(step.key)}
  aria-disabled={state === 'locked'}
  onclick={() => onTap?.(step.id)}
>
  <span class="icon"><ToolIcon name={step.icon} /></span>
  {#if state === 'done'}<span class="check" aria-hidden="true">✓</span>{/if}
</button>

<style>
  .tool {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--touch-min);
    height: var(--touch-min);
    border-radius: 50%;
    color: var(--text-hi);
    background:
      radial-gradient(circle at 32% 26%, rgba(255, 255, 255, 0.24), transparent 46%),
      linear-gradient(160deg, #4b2459, #26112e);
    border: 2px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 4px 0 #150818, 0 6px 16px rgba(0, 0, 0, 0.4);
    transition: transform 0.12s ease, opacity 0.2s ease, box-shadow 0.2s ease;
  }
  .tool:active { transform: translateY(2px) scale(0.97); }
  .tool:focus-visible {
    outline: 3px solid var(--mw-spark, #ffe082);
    outline-offset: 3px;
  }
  .icon {
    display: grid;
    place-items: center;
    filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.35));
  }
  .active {
    color: #ffe082;
    border-color: rgba(255, 224, 130, 0.75);
    box-shadow:
      0 0 0 3px rgba(255, 224, 130, 0.18),
      0 0 24px rgba(255, 224, 130, 0.55),
      0 4px 0 #150818;
    animation: toolPulse 1.6s ease-in-out infinite;
  }
  .locked {
    opacity: 0.68;
    filter: grayscale(0.22);
  }
  .done {
    color: #6ee7b7;
    background:
      radial-gradient(circle at 32% 26%, rgba(255, 255, 255, 0.18), transparent 46%),
      linear-gradient(160deg, #173f3a, #10241f);
    border-color: rgba(110, 231, 183, 0.45);
  }
  .check {
    position: absolute;
    right: -3px;
    bottom: -3px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #6ee7b7;
    color: #05231c;
    font-size: 14px;
    font-weight: 800;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
  @keyframes toolPulse {
    0%, 100% { transform: translateY(0) scale(1); }
    50% { transform: translateY(-2px) scale(1.04); }
  }
  @media (prefers-reduced-motion: reduce) {
    .active { animation: none; }
  }
</style>
