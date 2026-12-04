<script>
  import { onMount } from 'svelte';
  import { dev } from '$app/env';
  import { setupServiceWorker } from '#lib/pwa/serviceWorker.js';
  import '../app.css';

  let { children } = $props();

  onMount(() => setupServiceWorker({ isDev: dev, reload: () => location.reload() }));
</script>

<div class="app">
  {@render children()}
</div>

<style>
  .app {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
</style>
