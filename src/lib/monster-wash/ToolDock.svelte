<script>
  import { _ } from '#lib/stores/locale.js';
  import { STEPS } from './config.js';
  import { toolState } from './washMachine.js';
  import ToolButton from './ToolButton.svelte';
  import GhostHand from './GhostHand.svelte';
  import WashProgress from './WashProgress.svelte';

  let { wash, showHint = false, onTap } = $props();
</script>

<div class="dock" role="group" aria-label={$_('monsterWash')}>
  <WashProgress {wash} />
  <div class="tools">
    {#each STEPS as step (step.id)}
      {@const state = toolState(wash, step.id)}
      <div class="slot" class:active={state === 'active'}>
        <ToolButton {step} {state} {onTap} />
        {#if showHint && state === 'active'}
          <span class="hint-hand" data-hint="tool" aria-hidden="true">
            <GhostHand mode="tap" />
          </span>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .dock {
    position: relative;
    z-index: 5;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 10px 10px calc(10px + var(--safe-bottom));
    background:
      linear-gradient(180deg, rgba(43, 16, 48, 0.94), rgba(24, 8, 28, 0.98));
    border-top: 2px solid var(--mw-tray-rim, #ff4fa3);
    box-shadow: 0 -10px 28px rgba(0, 0, 0, 0.45), 0 -2px 18px rgba(255, 79, 163, 0.3);
  }
  .tools {
    display: grid;
    grid-template-columns: repeat(5, var(--touch-min));
    justify-content: center;
    gap: 8px;
  }
  .slot {
    position: relative;
    width: var(--touch-min);
    height: var(--touch-min);
  }
  .hint-hand {
    position: absolute;
    left: 50%;
    top: -13px;
    width: 48px;
    height: 48px;
    transform: translateX(-50%);
    z-index: 3;
    opacity: 0.95;
    pointer-events: none;
  }
  @media (max-width: 360px) {
    .tools { grid-template-columns: repeat(3, var(--touch-min)); }
  }
  @media (min-width: 700px) {
    .dock { --touch-min: 88px; }
  }

</style>
