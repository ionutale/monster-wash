<script>
  import { onMount } from 'svelte';
  import { dev } from '$app/env';
  import { setupServiceWorker } from '#lib/pwa/serviceWorker.js';
  import UpdateToast from '#lib/pwa/UpdateToast.svelte';
  import '../app.css';

  let { children } = $props();
  let updateReady = $state(false);

  onMount(() =>
    setupServiceWorker({
      isDev: dev,
      onUpdate: () => {
        updateReady = true;
      }
    })
  );
</script>

<div class="app">
  {@render children()}
  {#if updateReady}
    <UpdateToast
      onReload={() => location.reload()}
      onCancel={() => {
        updateReady = false;
      }}
    />
  {/if}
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
