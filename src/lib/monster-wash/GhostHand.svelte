<script>
  let { mode = 'tap' } = $props();
</script>

<svg class={mode} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <g class="hand">
    <path
      d="M20 8 Q20 4 26 4 L40 4 Q46 4 46 10 L46 26 Q46 34 38 34 L28 34 Q20 34 20 26 Z"
      fill="#ffd9b3"
      stroke="#3a2118"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path
      d="M28 32 L36 32 L36 55 Q36 60 32 60 Q28 60 28 55 Z"
      fill="#ffd9b3"
      stroke="#3a2118"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path
      d="M20 28 Q14 28 14 23 Q14 18 20 18 L24 18 L24 30 Z"
      fill="#ffd9b3"
      stroke="#3a2118"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <rect x="26" y="28" width="12" height="4" rx="2" fill="#ffe082" stroke="#8a5a1f" stroke-width="1.5" />
  </g>
</svg>

<style>
  svg {
    width: 100%;
    height: 100%;
    overflow: visible;
    filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.35));
  }
  .hand { transform-origin: 50% 100%; }
  .tap .hand { animation: tapHand 1.2s ease-in-out infinite; }
  .rub .hand { animation: rubHand 1.2s ease-in-out infinite; }
  @keyframes tapHand {
    0%, 100% { transform: translateY(-6px); }
    45% { transform: translateY(5px); }
    60% { transform: translateY(1px); }
  }
  @keyframes rubHand {
    0%, 100% { transform: translateX(-7px) rotate(-5deg); }
    50% { transform: translateX(7px) rotate(5deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .tap .hand, .rub .hand { animation: none; }
  }
</style>
