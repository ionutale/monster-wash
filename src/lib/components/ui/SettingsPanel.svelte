<script>
  import { onMount } from 'svelte';
  import { _ , locale } from '#lib/stores/locale.js';
  import { settings } from '#lib/stores/settings.js';

  let { onClose } = $props();
  let closeEl = $state(null);

  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'it', label: 'Italiano' },
    { code: 'ro', label: 'Română' },
    { code: 'de', label: 'Deutsch' },
    { code: 'fr', label: 'Français' },
    { code: 'zh', label: '中文' }
  ];

  const masterValue = $derived($settings.soundEnabled ? Math.round($settings.soundVolume * 100) : 0);
  const musicValue = $derived(Math.round($settings.musicVolume * 100));
  const sfxValue = $derived(Math.round($settings.sfxVolume * 100));

  function onKeyDown(event) {
    if (event.key === 'Escape') onClose();
  }

  onMount(() => closeEl?.focus());
</script>

<svelte:window onkeydown={onKeyDown} />

<div class="settings-backdrop" data-settings-backdrop>
  <button
    type="button"
    class="backdrop-hit"
    aria-label={$_('close')}
    onclick={onClose}
  ></button>
  <div
    class="settings-panel"
    data-settings
    role="dialog"
    aria-modal="true"
    aria-label={$_('settings')}
  >
    <header>
      <h2>{$_('settings')}</h2>
      <button
        type="button"
        class="close"
        bind:this={closeEl}
        data-action="settings-close"
        aria-label={$_('close')}
        onclick={onClose}
      >×</button>
    </header>

    <label class="slider-row">
      <span class="slider-label">{$_('sound')}</span>
      <span class="slider-value">{masterValue}%</span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={masterValue}
        data-setting="master"
        aria-label={$_('sound')}
        oninput={(event) => settings.setSoundVolume(Number(event.currentTarget.value) / 100)}
      />
    </label>

    <label class="slider-row">
      <span class="slider-label">{$_('music')}</span>
      <span class="slider-value">{musicValue}%</span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={musicValue}
        data-setting="music"
        aria-label={$_('music')}
        oninput={(event) => settings.setMusicVolume(Number(event.currentTarget.value) / 100)}
      />
    </label>

    <label class="slider-row">
      <span class="slider-label">{$_('soundEffects')}</span>
      <span class="slider-value">{sfxValue}%</span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={sfxValue}
        data-setting="sfx"
        aria-label={$_('soundEffects')}
        oninput={(event) => settings.setSfxVolume(Number(event.currentTarget.value) / 100)}
      />
    </label>

    <fieldset class="language-block">
      <legend>{$_('language')}</legend>
      <div class="language-grid">
        {#each LANGUAGES as language (language.code)}
          <button
            type="button"
            class:active={$locale === language.code}
            data-language={language.code}
            aria-pressed={$locale === language.code}
            onclick={() => locale.setLang(language.code)}
          >{language.label}</button>
        {/each}
      </div>
    </fieldset>

    <button type="button" class="done" data-action="settings-done" onclick={onClose}>
      {$_('done')}
    </button>
  </div>
</div>

<style>
  .settings-backdrop {
    position: fixed;
    inset: 0;
    z-index: 90;
    display: grid;
    place-items: center;
    padding: 18px;
    background: rgba(4, 7, 16, 0.72);
    backdrop-filter: blur(5px);
    animation: fade-in 160ms ease-out;
  }
  .backdrop-hit {
    position: absolute;
    inset: 0;
    border: 0;
    background: transparent;
  }
  .settings-panel {
    position: relative;
    z-index: 1;
    width: min(380px, 100%);
    max-height: calc(100dvh - 36px);
    overflow-y: auto;
    padding: 18px 18px 20px;
    border: 2px solid rgba(255, 224, 130, 0.55);
    border-radius: 22px;
    background: linear-gradient(180deg, #f8edd3, #e7d3a8);
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5), inset 0 0 0 3px rgba(90, 58, 33, 0.12);
    color: #3a2414;
    animation: panel-in 180ms ease-out;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }
  h2 {
    margin: 0;
    font-size: 22px;
    letter-spacing: 0.01em;
  }
  .close {
    width: 40px;
    height: 40px;
    border: 2px solid rgba(90, 58, 33, 0.28);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.35);
    color: #3a2414;
    font-size: 24px;
    line-height: 1;
  }
  .slider-row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 4px 10px;
    margin: 14px 0;
  }
  .slider-label {
    font-size: 15px;
    font-weight: 700;
  }
  .slider-value {
    color: #7a5232;
    font-size: 13px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  input[type='range'] {
    grid-column: 1 / -1;
    width: 100%;
    height: 28px;
    margin: 0;
    accent-color: #c96b2e;
    cursor: pointer;
  }
  .language-block {
    margin: 18px 0 0;
    padding: 12px;
    border: 2px solid rgba(90, 58, 33, 0.18);
    border-radius: 14px;
  }
  legend {
    padding: 0 6px;
    font-size: 14px;
    font-weight: 700;
  }
  .language-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .language-grid button {
    min-height: 42px;
    border: 2px solid rgba(90, 58, 33, 0.2);
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.4);
    color: #3a2414;
    font-size: 14px;
    font-weight: 700;
  }
  .language-grid button.active {
    border-color: #7a4a1d;
    background: #f2a93b;
    box-shadow: inset 0 0 0 2px rgba(255, 240, 187, 0.7);
  }
  .done {
    width: 100%;
    min-height: 48px;
    margin-top: 18px;
    border: 2px solid #7a4a1d;
    border-radius: 14px;
    background: linear-gradient(160deg, #ffe082, #f2a93b);
    box-shadow: 0 4px 0 rgba(90, 58, 33, 0.35);
    color: #3a1e08;
    font-size: 16px;
    font-weight: 800;
  }
  .done:active,
  .language-grid button:active,
  .close:active {
    transform: translateY(2px);
  }
  button:focus-visible,
  input:focus-visible {
    outline: 3px solid #c96b2e;
    outline-offset: 2px;
  }
  @keyframes fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes panel-in {
    from { opacity: 0; transform: translateY(10px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .settings-backdrop,
    .settings-panel { animation: none; }
  }
</style>
