<script>
  let { id = 0 } = $props();
  const tire = $derived(`drive-tire-${id}`);
</script>

<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id={tire} cx="38%" cy="32%" r="75%">
      <stop offset="0" stop-color="#34373c" />
      <stop offset=".62" stop-color="#212327" />
      <stop offset="1" stop-color="#131417" />
    </radialGradient>
  </defs>

  <circle cx="50" cy="50" r="49" fill="url(#{tire})" />

  <!-- Chunky tread lugs: the whole tyre reads as spinning, not just the hub. -->
  <g fill="#4a4e55">
    {#each Array.from({ length: 12 }, (_, i) => i) as i (i)}
      <rect
        x="45.3"
        y="1"
        width="9.4"
        height="14.5"
        rx="2.8"
        transform="rotate({i * 30} 50 50)"
      />
    {/each}
  </g>

  <circle cx="50" cy="50" r="41.8" fill="#22252a" stroke="#0a0b0d" stroke-width="2.2" />
  <circle cx="50" cy="50" r="39.4" fill="none" stroke="#f0d59a" stroke-width="1.8" opacity=".9" />

  <circle cx="50" cy="50" r="23.4" fill="#d99a45" stroke="#5f3a16" stroke-width="2" />
  <circle cx="50" cy="50" r="20" fill="#b97a38" />

  <g stroke="#8a5524" stroke-width="4" stroke-linecap="round">
    {#each Array.from({ length: 8 }, (_, i) => i) as i (i)}
      <line x1="50" y1="42" x2="50" y2="27.5" transform="rotate({i * 45} 50 50)" />
    {/each}
  </g>

  <circle cx="50" cy="50" r="7" fill="#f4cd7d" stroke="#6d451a" stroke-width="2" />
  <circle cx="50" cy="50" r="2.8" fill="#6d451a" />
  <circle cx="50" cy="26.4" r="2.8" fill="#e2573d" />
</svg>

<style>
  svg {
    display: block;
  }
</style>
