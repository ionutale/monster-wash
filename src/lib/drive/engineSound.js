// A procedural engine note for the drive. Two low oscillators run through a
// low-pass; pitch and volume follow the truck's speed and throttle. No audio
// files, no licensing, and the master/effects sliders still apply.

import { get } from 'svelte/store';
import { getAudioContext, getMasterLevel, unlockAudio } from '#lib/sounds/audioManager.js';
import { settings } from '#lib/stores/settings.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function effectLevel() {
  const state = get(settings);
  if (!state.soundEnabled) return 0;
  const sfx = Number(state.sfxVolume);
  return getMasterLevel() * (Number.isFinite(sfx) ? clamp(sfx, 0, 1) : 0.8);
}

export function createEngineSound() {
  let ctx = null;
  let master = null;
  let filter = null;
  let low = null;
  let high = null;
  let started = false;
  let disposed = false;
  let duckUntil = 0;

  function start() {
    if (started || disposed) return;
    try {
      unlockAudio();
      ctx = getAudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      filter.Q.value = 1.8;
      filter.connect(master);

      low = ctx.createOscillator();
      low.type = 'sawtooth';
      low.frequency.value = 38;
      const lowGain = ctx.createGain();
      lowGain.gain.value = 0.16;
      low.connect(lowGain);
      lowGain.connect(filter);

      high = ctx.createOscillator();
      high.type = 'square';
      high.frequency.value = 91;
      const highGain = ctx.createGain();
      highGain.gain.value = 0.07;
      high.connect(highGain);
      highGain.connect(filter);

      low.start();
      high.start();
      started = true;
    } catch {
      ctx = null;
      master = null;
      filter = null;
      low = null;
      high = null;
    }
  }

  function update(speed, throttle = false, surface = 'asphalt') {
    if (disposed) return;
    if (!started) {
      if (!throttle && Math.abs(speed) < 2) return;
      start();
      if (!started) return;
    }

    const level = effectLevel();
    const norm = clamp(Math.abs(speed) / 420, 0, 1);
    const moving = norm > 0.005 || throttle;
    const duck = performance.now() < duckUntil ? 0.7 : 1;
    const targetGain = moving ? level * (0.04 + norm * 0.14 + (throttle ? 0.02 : 0)) * duck : 0;
    const frequency = 38 + norm * 95 + (throttle ? 6 : 0);
    const cutoff = 260 + norm * 900 + (surface === 'mud' ? -90 : 0);

    try {
      const now = ctx.currentTime;
      master.gain.setTargetAtTime(targetGain, now, 0.06);
      low.frequency.setTargetAtTime(frequency, now, 0.08);
      high.frequency.setTargetAtTime(frequency * 2.4, now, 0.08);
      filter.frequency.setTargetAtTime(cutoff, now, 0.08);
    } catch {}
  }

  function duckFor(duration = 350) {
    duckUntil = performance.now() + duration;
  }

  function stop() {
    if (!started || !master) return;
    try {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    } catch {}
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try {
      low?.stop();
      high?.stop();
      low?.disconnect();
      high?.disconnect();
      filter?.disconnect();
      master?.disconnect();
    } catch {}
    started = false;
    low = null;
    high = null;
    filter = null;
    master = null;
  }

  return { start, update, stop, dispose, duck: duckFor };
}
