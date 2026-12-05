<script>
  import { _ } from '#lib/stores/locale.js';

  let { onReload, onCancel } = $props();
</script>

<div class="update-toast" data-update-toast role="status" aria-live="polite">
  <p>{$_('mwUpdateReady')}</p>
  <div class="update-actions">
    <button type="button" class="update-cancel" data-action="update-cancel" onclick={onCancel}>
      {$_('mwUpdateCancel')}
    </button>
    <button type="button" class="update-reload" data-action="update-reload" onclick={onReload}>
      {$_('mwUpdateReload')}
    </button>
  </div>
</div>

<style>
  .update-toast {
    position: absolute;
    top: calc(70px + var(--safe-top));
    left: 50%;
    z-index: 80;
    width: min(340px, calc(100vw - 28px));
    padding: 14px 16px 16px;
    border: 2px solid rgba(255, 224, 130, 0.6);
    border-radius: 18px;
    background: linear-gradient(180deg, rgba(20, 26, 48, 0.97), rgba(10, 14, 30, 0.98));
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), inset 0 0 0 2px rgba(255, 255, 255, 0.04);
    color: #ffe6a8;
    transform: translateX(-50%);
    animation: update-toast-in 180ms ease-out;
  }
  p {
    margin: 0 0 12px;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
  }
  .update-actions {
    display: flex;
    justify-content: center;
    gap: 10px;
  }
  button {
    min-height: 44px;
    padding: 0 18px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 700;
    touch-action: manipulation;
  }
  .update-cancel {
    border: 2px solid rgba(255, 230, 168, 0.45);
    background: transparent;
    color: #ffe6a8;
  }
  .update-reload {
    border: 2px solid #fff0bb;
    background: linear-gradient(160deg, #ffe082, #f2a93b);
    box-shadow: 0 4px 0 rgba(0, 0, 0, 0.35);
    color: #3a1e08;
  }
  button:active {
    transform: translateY(2px);
  }
  @keyframes update-toast-in {
    from {
      opacity: 0;
      transform: translate(-50%, -8px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .update-toast { animation: none; }
  }
</style>
