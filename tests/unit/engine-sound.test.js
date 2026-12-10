import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

function stubLocalStorage() {
  const store = {
    'monster-wash-settings': JSON.stringify({
      soundEnabled: true,
      soundVolume: 0.8,
      musicVolume: 0.2,
      sfxVolume: 0.8
    })
  };
  vi.stubGlobal('localStorage', {
    getItem: vi.fn((key) => store[key] ?? null),
    setItem: vi.fn((key, value) => { store[key] = value; }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { for (const key in store) delete store[key]; })
  });
}

function stubAudioContext() {
  const nodes = [];
  const param = (value = 0) => ({
    value,
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn()
  });
  const node = () => {
    const n = {
      type: '',
      connect: vi.fn(function (dest) { return dest; }),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      frequency: param(440),
      detune: param(0),
      Q: param(1),
      gain: param(1)
    };
    nodes.push(n);
    return n;
  };
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    createOscillator: vi.fn(node),
    createGain: vi.fn(node),
    createBiquadFilter: vi.fn(node),
    createBuffer: vi.fn((_ch, len) => ({ getChannelData: () => new Float32Array(len) })),
    createBufferSource: vi.fn(node),
    createDynamicsCompressor: vi.fn(() => {
      const n = node();
      n.threshold = param(-24);
      n.knee = param(30);
      n.ratio = param(12);
      n.attack = param(0.003);
      n.release = param(0.25);
      return n;
    }),
    resume: vi.fn()
  };
  vi.stubGlobal('window', { AudioContext: class { constructor() { return ctx; } } });
  return { ctx, nodes };
}

beforeEach(() => {
  vi.resetModules();
  stubLocalStorage();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('engine sound', () => {
  it('starts a layered engine note and follows speed and throttle', async () => {
    const { ctx, nodes } = stubAudioContext();
    const { createEngineSound } = await import('../../src/lib/drive/engineSound.js');
    const engine = createEngineSound();

    engine.start();
    expect(ctx.createOscillator).toHaveBeenCalledTimes(5);
    const started = nodes.filter((n) => n.start.mock.calls.length > 0);
    expect(started).toHaveLength(6);
    expect(nodes.filter((n) => n.type === 'sawtooth')).toHaveLength(2);
    expect(nodes.filter((n) => n.type === 'triangle')).toHaveLength(1);

    engine.update(300, true, 'asphalt', 420);
    const master = nodes.find(
      (n) => n.gain.setTargetAtTime.mock.calls.length > 0 && n.start.mock.calls.length === 0
    );
    expect(master).toBeTruthy();
    const gainCall = master.gain.setTargetAtTime.mock.calls.at(-1);
    expect(gainCall[0]).toBeGreaterThan(0);

    const chug = nodes.find((n) => n.type === 'triangle');
    const chugFreq = chug.frequency.setTargetAtTime.mock.calls.at(-1)[0];
    expect(chugFreq).toBeGreaterThan(80);

    engine.stop();
    const stopped = master.gain.setTargetAtTime.mock.calls.at(-1)[0];
    expect(stopped).toBe(0);
    engine.dispose();
  });

  it('does not start before a gesture', async () => {
    const { ctx } = stubAudioContext();
    const { createEngineSound } = await import('../../src/lib/drive/engineSound.js');
    const engine = createEngineSound();
    engine.update(0, false);
    engine.update(1, false);
    expect(ctx.createOscillator).not.toHaveBeenCalled();
    engine.dispose();
  });

  it('stays stopped after stop() even when update runs again', async () => {
    const { nodes } = stubAudioContext();
    const { createEngineSound } = await import('../../src/lib/drive/engineSound.js');
    const engine = createEngineSound();
    engine.start();
    engine.update(300, true, 'asphalt', 420);
    const master = nodes.find(
      (n) => n.gain.setTargetAtTime.mock.calls.length > 0 && n.start.mock.calls.length === 0
    );
    engine.stop();
    engine.update(300, true, 'asphalt', 420);
    expect(master.gain.setTargetAtTime.mock.calls.at(-1)[0]).toBe(0);
    engine.dispose();
  });

  it('stays silent while the master is muted', async () => {
    const { nodes } = stubAudioContext();
    const { settings } = await import('../../src/lib/stores/settings.js');
    const { get } = await import('svelte/store');
    if (get(settings).soundEnabled) settings.toggleSound();

    const { createEngineSound } = await import('../../src/lib/drive/engineSound.js');
    const engine = createEngineSound();
    engine.start();
    engine.update(300, true);
    const master = nodes.find(
      (n) => n.gain.setTargetAtTime.mock.calls.length > 0 && n.start.mock.calls.length === 0
    );
    expect(master.gain.setTargetAtTime.mock.calls.at(-1)[0]).toBe(0);
    engine.dispose();
  });
});


describe('engine ducking', () => {
  it('exposes a duck control', async () => {
    const { createEngineSound } = await import('../../src/lib/drive/engineSound.js');
    const engine = createEngineSound();
    expect(typeof engine.duck).toBe('function');
    engine.duck(100);
    engine.dispose();
  });
});
