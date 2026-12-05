<script>
  import { _ } from '#lib/stores/locale.js';
  import { VEHICLES } from './config.js';

  let { mode = 'wash', onMode = () => {}, onPick } = $props();
</script>

<section class="picker" data-testid="vehicle-picker" aria-labelledby="picker-title">
  <img
    class="bg"
    data-picker-bg
    src="/art/monster-wash/background.webp"
    alt=""
    draggable="false"
  />
  <div class="veil" aria-hidden="true"></div>

  <div class="modes" role="group">
    <button
      type="button"
      data-mode="wash"
      aria-pressed={mode === 'wash'}
      onclick={() => onMode('wash')}
    >{$_('mwWashTab')}</button>
    <button
      type="button"
      data-mode="drive"
      aria-pressed={mode === 'drive'}
      onclick={() => onMode('drive')}
    >{$_('mwDriveTab')}</button>
  </div>

  <h1 id="picker-title" class="title">
    {mode === 'drive' ? $_('mwDrivePickTitle') : $_('mwPickTitle')}
  </h1>

  <div class="cards">
    {#each VEHICLES as vehicle (vehicle.id)}
      <button
        type="button"
        class="card"
        data-vehicle={vehicle.id}
        aria-label={vehicle.label}
        onclick={() => onPick(vehicle.id)}
      >
        <span class="art">
          <img src={vehicle.art} alt="" width="1200" height="800" draggable="false" />
        </span>
        <span class="name">{vehicle.name}</span>
      </button>
    {/each}
  </div>
</section>

<style>
  .picker {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: clamp(16px, 3.5vh, 24px);
    padding: calc(66px + var(--safe-top)) 18px calc(26px + var(--safe-bottom));
    overflow: hidden;
    isolation: isolate;
  }
  .bg {
    position: absolute;
    inset: 0;
    z-index: -2;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .veil {
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      radial-gradient(ellipse at 50% 46%, rgba(9, 12, 32, 0.12) 20%, rgba(5, 7, 20, 0.72) 100%),
      linear-gradient(180deg, rgba(6, 9, 26, 0.35), rgba(14, 8, 24, 0.55));
  }
  .modes {
    display: flex;
    gap: 6px;
    padding: 5px;
    border: 3px solid #c98f3e;
    border-radius: 22px;
    background: rgba(24, 13, 9, 0.86);
    box-shadow: 0 5px 0 #210f06;
  }
  .modes button {
    min-width: 108px;
    padding: 8px 18px;
    border-radius: 16px;
    color: #d8b98a;
    font-size: 18px;
    font-weight: 700;
    line-height: 1;
  }
  .modes button[aria-pressed="true"] {
    color: #3a1e08;
    background: linear-gradient(160deg, #ffe082, #f2a93b);
    box-shadow: 0 3px 0 #7a4a2e;
  }
  .modes button:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }
  .title {
    margin: 0;
    padding: 10px 24px 12px;
    color: #ffe6a8;
    font-size: clamp(26px, 7.4vw, 38px);
    line-height: 1.05;
    text-align: center;
    text-shadow: 0 3px 0 #3d2410, 0 0 22px rgba(255, 210, 110, 0.45);
    background: linear-gradient(170deg, #5c3a22, #38210f);
    border: 3px solid #c98f3e;
    border-radius: 18px;
    box-shadow: 0 7px 0 #210f06, 0 12px 26px rgba(0, 0, 0, 0.5);
    transform: rotate(-1.2deg);
  }
  .cards {
    display: grid;
    gap: 10px;
    width: min(92%, 420px);
    max-height: calc(100vh - 250px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 4px 4px 8px;
  }
  .card {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    align-items: center;
    min-height: 92px;
    padding: 6px 10px 6px 6px;
    border: 3px solid #e9b949;
    border-radius: 26px;
    background: linear-gradient(165deg, #2e1d43, #140d22);
    box-shadow: 0 8px 0 #0a0715, 0 14px 26px rgba(0, 0, 0, 0.45);
    transition: transform 0.12s ease, box-shadow 0.12s ease;
  }
  .card:active {
    transform: translateY(4px);
    box-shadow: 0 4px 0 #0a0715, 0 8px 16px rgba(0, 0, 0, 0.45);
  }
  .card:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
  }
  .art {
    display: grid;
    place-items: center;
    min-width: 0;
  }
  .art img {
    width: 100%;
    max-height: 82px;
    object-fit: contain;
    filter: drop-shadow(0 7px 7px rgba(0, 0, 0, 0.55));
  }
  .name {
    padding-right: 6px;
    color: #ffe6a8;
    font-size: clamp(22px, 6vw, 30px);
    font-weight: 700;
    line-height: 1;
    text-align: center;
    text-shadow: 0 2px 0 #3d2410, 0 0 16px rgba(255, 210, 110, 0.35);
  }
  @media (max-height: 640px) {
    .picker {
      justify-content: flex-start;
      gap: 12px;
      padding-top: calc(66px + var(--safe-top));
      padding-bottom: calc(14px + var(--safe-bottom));
    }
    .title { font-size: 24px; padding: 8px 18px 9px; }
    .cards {
      gap: 10px;
      max-height: calc(100vh - 210px);
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 4px 4px 8px;
    }
    .modes button { min-width: 92px; padding: 7px 14px; font-size: 16px; }
    .card { min-height: 90px; }
    .art img { max-height: 78px; }
  }
</style>
