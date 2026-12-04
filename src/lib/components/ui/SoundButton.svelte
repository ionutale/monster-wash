<script>
  import { settings } from '#lib/stores/settings.js';
</script>

<button
  type="button"
  class="sound-btn"
  aria-label={$settings.soundEnabled ? 'Sound on' : 'Sound off'}
  aria-pressed={$settings.soundEnabled}
  onclick={() => settings.toggleSound()}
>
  <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
    <path d="M6 12h5l7-6v20l-7-6H6z" fill="currentColor" />
    {#if $settings.soundEnabled}
      <path d="M22 11c1.7 1.4 2.7 3.1 2.7 5s-1 3.6-2.7 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
      <path d="M25.5 7.5c2.9 2.3 4.5 5.2 4.5 8.5s-1.6 6.2-4.5 8.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".65" />
    {:else}
      <path d="M22 12l7 8M29 12l-7 8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    {/if}
  </svg>
</button>

<style>
  .sound-btn {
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
    transition: transform 0.12s ease, background 0.2s ease;
  }
  .sound-btn:active { transform: scale(0.94); }
  .sound-btn:focus-visible {
    outline: 3px solid var(--mw-spark, #ffe082);
    outline-offset: 3px;
  }
</style>
