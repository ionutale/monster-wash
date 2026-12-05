<script>
  let { name = 'brake', size = 30 } = $props();
</script>

<svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true" focusable="false">
  {#if name === 'brake'}
    <path d="M10 3.2h12l6.8 6.8v12L22 28.8H10l-6.8-6.8V10L10 3.2Z" fill="#e2573d" />
    <path
      d="M9 16.2V9.6a1.55 1.55 0 0 1 3.1 0v5.2h.6V7.4a1.55 1.55 0 0 1 3.1 0v7.4h.6V8.1a1.55 1.55 0 0 1 3.1 0v6.7h.6v-4.9a1.5 1.5 0 0 1 3 0v7.3c0 5.1-3.2 9-8.1 9-2.7 0-4.5-1.3-6-3.5l-3-4.5c-.8-1.2.1-2.7 1.5-2.7.7 0 1.3.3 1.8.9L9 16.2Z"
      fill="#fff6dd"
    />
  {:else}
    <path
      d="M10.2 4.5h10.4l2.3 18.5c.25 2-1.3 3.7-3.3 3.7h-8.9c-2 0-3.55-1.7-3.3-3.7L10.2 4.5Z"
      fill="currentColor"
    />
    <path
      d="M11.2 9.2h9.4M10.6 13.4h10.6M10 17.6h11.8M9.4 21.8h13"
      stroke="#f2a93b"
      stroke-width="1.5"
      stroke-linecap="round"
      opacity=".75"
    />
    <path d="M8 27.6h16" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" />
    <path d="M16 24.2v2.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
  {/if}
</svg>

<style>
  svg {
    display: block;
  }
</style>
