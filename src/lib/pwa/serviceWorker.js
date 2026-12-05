/**
 * Production-only PWA service-worker registration.
 *
 * Registers `/sw.js`, checks for a new worker when the tab becomes visible or
 * focused (long-lived/installed sessions otherwise only see a new shell when
 * the browser happens to re-check), and reports when a new worker takes over.
 * The page stays as-is until the player chooses to reload.
 */
export function setupServiceWorker({
  isDev = false,
  nav = typeof navigator !== 'undefined' ? navigator : null,
  win = typeof window !== 'undefined' ? window : null,
  onUpdate = () => {},
  url = '/sw.js',
  scope = '/'
} = {}) {
  if (isDev || !nav?.serviceWorker || typeof nav.serviceWorker.register !== 'function') {
    return () => {};
  }

  let registration = null;
  let disposed = false;
  let hadController = Boolean(nav.serviceWorker.controller);

  const onControllerChange = () => {
    if (disposed) return;
    if (hadController) onUpdate();
    else hadController = true;
  };

  const checkForUpdate = () => {
    if (disposed || !registration) return;
    const visibility = win?.document?.visibilityState;
    if (visibility && visibility !== 'visible') return;
    try {
      const result = registration.update?.();
      if (result?.catch) result.catch(() => {});
    } catch {}
  };

  nav.serviceWorker.addEventListener?.('controllerchange', onControllerChange);
  win?.addEventListener?.('visibilitychange', checkForUpdate);
  win?.addEventListener?.('focus', checkForUpdate);

  nav.serviceWorker
    .register(url, { scope })
    .then((reg) => {
      registration = reg;
      // A worker already waiting when the app opens is also a new version.
      if (reg.waiting && hadController) onUpdate();
      checkForUpdate();
    })
    .catch(() => {});

  return () => {
    disposed = true;
    nav.serviceWorker.removeEventListener?.('controllerchange', onControllerChange);
    win?.removeEventListener?.('visibilitychange', checkForUpdate);
    win?.removeEventListener?.('focus', checkForUpdate);
  };
}
