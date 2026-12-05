<script>
  let { value = 0, max = 40 } = $props();

  const clamped = $derived(Math.min(max, Math.max(0, value)));
  const angle = $derived(-120 + (clamped / max) * 240);

  const ticks = Array.from({ length: 13 }, (_, i) => {
    const turn = (-120 + (i / 12) * 240) * (Math.PI / 180);
    const major = i % 4 === 0;
    const outer = 46;
    const inner = major ? 38 : 41;
    return {
      major,
      x1: 60 + Math.sin(turn) * inner,
      y1: 60 - Math.cos(turn) * inner,
      x2: 60 + Math.sin(turn) * outer,
      y2: 60 - Math.cos(turn) * outer
    };
  });
</script>

<div class="speedometer" data-speedometer data-speed={Math.round(value)} aria-hidden="true">
  <svg viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="56" fill="#2a1710" />
    <circle cx="60" cy="60" r="50" fill="#f7ecd2" stroke="#c49a6c" stroke-width="2.5" />
    <circle cx="60" cy="60" r="44" fill="none" stroke="#e3cfa8" stroke-width="1" />

    {#each ticks as tick}
      <line
        x1={tick.x1}
        y1={tick.y1}
        x2={tick.x2}
        y2={tick.y2}
        stroke={tick.major ? '#3a1e08' : '#8a6a48'}
        stroke-width={tick.major ? 3 : 1.6}
        stroke-linecap="round"
      />
    {/each}

    <g transform={`rotate(${angle} 60 60)`}>
      <path d="M56.5 64 L60 22 L63.5 64 Z" fill="#e2573d" stroke="#2a1710" stroke-width="1.6" />
    </g>
    <circle cx="60" cy="60" r="6" fill="#d99a45" stroke="#2a1710" stroke-width="2" />
    <circle cx="60" cy="60" r="2" fill="#6d451a" />
  </svg>
  <div class="readout">
    <span>{Math.round(value)}</span>
    <small>km/h</small>
  </div>
</div>

<style>
  .speedometer {
    position: relative;
    width: 104px;
    height: 104px;
    filter: drop-shadow(0 4px 0 rgba(0, 0, 0, 0.35)) drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35));
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  .readout {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 15px;
    text-align: center;
    color: #2a1710;
    line-height: 1;
    pointer-events: none;
  }
  .readout span {
    display: block;
    font-size: 20px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .readout small {
    display: block;
    margin-top: 1px;
    color: #6d4a2d;
    font-size: 7px;
    font-weight: 700;
    letter-spacing: 0.06em;
  }
  @media (max-height: 640px) {
    .speedometer { width: 88px; height: 88px; }
    .readout { bottom: 11px; }
    .readout span { font-size: 17px; }
    .readout small { font-size: 6px; }
  }
</style>
