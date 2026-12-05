import { describe, it, expect, beforeEach, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});

async function load() {
  const { settings } = await import('../../src/lib/stores/settings.js');
  const { get } = await import('svelte/store');
  return { settings, get };
}

describe('settings store', () => {
  it('starts with sensible master, music and effects levels', async () => {
    const { settings, get } = await load();
    const state = get(settings);
    expect(state.soundVolume).toBeCloseTo(0.8);
    expect(state.musicVolume).toBeCloseTo(0.2);
    expect(state.sfxVolume).toBeCloseTo(0.8);
    expect(state.soundEnabled).toBe(true);
  });

  it('stores the master volume and unmutes above zero', async () => {
    const { settings, get } = await load();
    settings.setSoundVolume(0.45);
    expect(get(settings).soundVolume).toBeCloseTo(0.45);
    expect(get(settings).soundEnabled).toBe(true);

    settings.setSoundVolume(0);
    expect(get(settings).soundEnabled).toBe(false);
    const stored = JSON.parse(localStorage.getItem('monster-wash-settings'));
    expect(stored.soundVolume).toBe(0);
  });

  it('restores a master level when sound is toggled back on', async () => {
    const { settings, get } = await load();
    settings.setSoundVolume(0);
    settings.toggleSound();
    expect(get(settings).soundEnabled).toBe(true);
    expect(get(settings).soundVolume).toBeGreaterThan(0);
  });

  it('unmutes when music or effects return above zero', async () => {
    const { settings, get } = await load();
    settings.setSoundVolume(0);
    settings.setMusicVolume(0.4);
    expect(get(settings).soundEnabled).toBe(true);
    expect(get(settings).soundVolume).toBeGreaterThan(0);

    settings.setSoundVolume(0);
    settings.setSfxVolume(0.5);
    expect(get(settings).soundEnabled).toBe(true);
    expect(get(settings).soundVolume).toBeGreaterThan(0);
  });

  it('persists music and effects levels', async () => {
    const { settings, get } = await load();
    settings.setMusicVolume(0.6);
    settings.setSfxVolume(0.35);
    expect(get(settings).musicVolume).toBeCloseTo(0.6);
    expect(get(settings).sfxVolume).toBeCloseTo(0.35);
    const stored = JSON.parse(localStorage.getItem('monster-wash-settings'));
    expect(stored.musicVolume).toBeCloseTo(0.6);
    expect(stored.sfxVolume).toBeCloseTo(0.35);
  });
});
