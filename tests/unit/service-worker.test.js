import { describe, it, expect, vi } from 'vitest';
import { setupServiceWorker } from '../../src/lib/pwa/serviceWorker.js';

function makeEnv({ controller = null, waiting = null } = {}) {
  const navListeners = new Map();
  const winListeners = new Map();
  const registration = { waiting, update: vi.fn(() => Promise.resolve()) };
  const serviceWorker = {
    controller,
    register: vi.fn(() => Promise.resolve(registration)),
    addEventListener: vi.fn((type, fn) => navListeners.set(type, fn)),
    removeEventListener: vi.fn((type) => navListeners.delete(type)),
    dispatch(type) {
      navListeners.get(type)?.();
    }
  };
  const win = {
    document: { visibilityState: 'visible' },
    addEventListener: vi.fn((type, fn) => winListeners.set(type, fn)),
    removeEventListener: vi.fn((type) => winListeners.delete(type))
  };
  return { nav: { serviceWorker }, win, registration, serviceWorker, winListeners };
}

describe('service worker update prompt', () => {
  it('does nothing in development', () => {
    const { nav } = makeEnv();
    setupServiceWorker({ isDev: true, nav, win: null });
    expect(nav.serviceWorker.register).not.toHaveBeenCalled();
  });

  it('does not announce the first install', async () => {
    const { nav, win, serviceWorker } = makeEnv();
    const onUpdate = vi.fn();
    setupServiceWorker({ nav, win, onUpdate });
    await Promise.resolve();
    serviceWorker.dispatch('controllerchange');
    expect(onUpdate).not.toHaveBeenCalled();
    serviceWorker.dispatch('controllerchange');
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('announces a controller change after the first install', () => {
    const { nav, win, serviceWorker } = makeEnv({ controller: {} });
    const onUpdate = vi.fn();
    setupServiceWorker({ nav, win, onUpdate });
    serviceWorker.dispatch('controllerchange');
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('announces a worker that is already waiting', async () => {
    const { nav, win } = makeEnv({ controller: {}, waiting: {} });
    const onUpdate = vi.fn();
    setupServiceWorker({ nav, win, onUpdate });
    await Promise.resolve();
    await Promise.resolve();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('checks for a new worker on focus', async () => {
    const { nav, win, registration, winListeners } = makeEnv({ controller: {} });
    setupServiceWorker({ nav, win });
    await Promise.resolve();
    registration.update.mockClear();
    winListeners.get('focus')?.();
    expect(registration.update).toHaveBeenCalledTimes(1);
  });

  it('removes its listeners when disposed', () => {
    const { nav, win } = makeEnv({ controller: {} });
    const cleanup = setupServiceWorker({ nav, win });
    cleanup();
    expect(nav.serviceWorker.removeEventListener).toHaveBeenCalledWith(
      'controllerchange',
      expect.any(Function)
    );
    expect(win.removeEventListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(win.removeEventListener).toHaveBeenCalledWith('focus', expect.any(Function));
  });
});
