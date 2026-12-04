<script>
  let { name = 'suds', size = 30 } = $props();
</script>

<svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true" focusable="false">
  {#if name === 'suds'}
    <path d="M11 9h10v3H11z" fill="currentColor" opacity=".85" />
    <path d="M12 12h8l1.5 10.7a2 2 0 0 1-2 2.3h-7a2 2 0 0 1-2-2.3L12 12Z" fill="currentColor" opacity=".55" />
    <path d="M16 9V5h4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
    <circle cx="24" cy="7" r="2" fill="currentColor" opacity=".65" />
    <circle cx="27" cy="11" r="1.4" fill="currentColor" opacity=".5" />
  {:else if name === 'scrub'}
    <rect x="7" y="9" width="18" height="6" rx="3" fill="currentColor" />
    <path d="M9 15v6M13 15v8M17 15v7M21 15v6M25 15v8" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".7" />
  {:else if name === 'rinse'}
    <path d="M6 12a10 10 0 0 1 20 0" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    <path d="M16 12v6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    <path d="M10 21v3M16 22v4M22 21v3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".7" />
  {:else if name === 'dry'}
    <circle cx="13" cy="16" r="6" fill="currentColor" opacity=".55" />
    <path d="M18 12l6-3v14l-6-3" fill="currentColor" />
    <path d="M26 12h4M26 16h5M26 20h4" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".65" />
  {:else}
    <path d="M6 18c4-8 12-12 20-10-1 8-6 15-14 17l-6-7Z" fill="currentColor" opacity=".55" />
    <path d="M21 6l1.2 2.8L25 10l-2.8 1.2L21 14l-1.2-2.8L17 10l2.8-1.2L21 6Z" fill="currentColor" />
  {/if}
</svg>
