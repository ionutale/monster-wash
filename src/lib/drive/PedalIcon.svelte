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
      d="M5.5 16h19M17 8.5l7.5 7.5-7.5 7.5"
      stroke="currentColor"
      stroke-width="4.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/if}
</svg>

<style>
  svg {
    display: block;
  }
</style>
