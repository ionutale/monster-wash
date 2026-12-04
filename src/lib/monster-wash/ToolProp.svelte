<script>
  let { name = 'suds', size = 64 } = $props();
</script>

<span
  class="prop"
  data-tool-prop={name}
  style="width:{size}px;height:{size}px"
  aria-hidden="true"
>
  <svg viewBox="0 0 64 64" width={size} height={size} fill="none" focusable="false">
    {#if name === 'suds'}
      <g stroke="#2a1a18" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <rect x="11" y="22" width="42" height="28" rx="8" fill="#ffd166" />
        <path d="M11 30h42" stroke="#f2a93b" />
        <path d="M18 22c2-7 8-10 14-10s12 3 14 10" fill="#f6b73c" />
        <circle cx="23" cy="38" r="2.5" fill="#fff6dd" stroke="none" />
        <circle cx="33" cy="40" r="2" fill="#fff6dd" stroke="none" />
        <circle cx="41" cy="35" r="2.5" fill="#fff6dd" stroke="none" />
        <circle cx="50" cy="16" r="4" fill="#d9f6ff" />
        <circle cx="55" cy="25" r="2.5" fill="#d9f6ff" />
        <circle cx="13" cy="17" r="3" fill="#d9f6ff" />
      </g>
    {:else if name === 'scrub'}
      <g stroke="#2a1a18" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <rect x="9" y="20" width="46" height="12" rx="6" fill="#b5652e" />
        <rect x="13" y="31" width="38" height="8" rx="3" fill="#f4d35e" />
        <path d="M17 39v13M25 39v15M33 39v14M41 39v15M49 39v13" stroke="#7dd3fc" stroke-width="3.5" />
        <path d="M23 18c1-5 4-8 8-9" stroke="#ffcf5c" />
      </g>
    {:else if name === 'rinse'}
      <g stroke="#2a1a18" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M10 24h18l6 6h9v10h-9l-6 6H10z" fill="#2a9d8f" />
        <rect x="43" y="27" width="10" height="16" rx="4" fill="#7dd3fc" />
        <path d="M53 30l7-5M53 38l7 5M55 34h9" stroke="#bdefff" stroke-width="3" />
        <path d="M15 17c2-4 6-6 10-5" stroke="#ffcf5c" />
      </g>
    {:else if name === 'dry'}
      <g stroke="#2a1a18" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <rect x="8" y="22" width="26" height="20" rx="8" fill="#ffb74d" />
        <path d="M34 25h10l8-6v26l-8-6H34z" fill="#ef6f6c" />
        <path d="M52 22h7M52 32h9M52 42h7" stroke="#bdefff" stroke-width="3" />
        <circle cx="20" cy="32" r="3" fill="#fff6dd" stroke="none" />
      </g>
    {:else}
      <g stroke="#2a1a18" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M13 25c8-8 20-10 30-7l9 4-6 12c-2 5-7 8-12 9l-15 3-6-12z" fill="#b39ddb" />
        <path d="M20 28c7-5 16-6 24-4" stroke="#e9ddff" />
        <path d="M17 40c7 3 15 2 21-2" stroke="#8e74c9" />
        <path d="M45 12l1.5 3.5L50 17l-3.5 1.5L45 22l-1.5-3.5L40 17l3.5-1.5z" fill="#ffe082" stroke="#8a5a1f" stroke-width="1.5" />
        <path d="M54 25l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill="#ffe082" stroke="#8a5a1f" stroke-width="1.2" />
      </g>
    {/if}
  </svg>
</span>

<style>
  .prop {
    display: block;
    pointer-events: none;
    filter: drop-shadow(0 5px 8px rgba(0, 0, 0, 0.42));
    transform-origin: 50% 100%;
  }
  svg {
    display: block;
    overflow: visible;
  }
</style>
