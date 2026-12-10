// A layered procedural engine note for the drive. A low putt with a chug LFO,
// a harmonic body, a quiet air layer and a short throttle blip, all through a
// soft limiter. Pitch, brightness and level follow speed and throttle; the
// master/effects sliders still apply. No audio files.

import { get } from 'svelte/store';
import { getAudioContext, getMasterLevel, unlockAudio } from '#lib/sounds/audioManager.js';
import { settings } from '#lib/stores/settings.js';
import { enginePose, shouldBlip } from './enginePose.js';
import { makeLoopableNoise } from './engineNoise.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function effectLevel() {
  const state = get(settings);
  if (!state.soundEnabled) return 0;
  const sfx = Number(state.sfxVolume);
  return getMasterLevel() * (Number.isFinite(sfx) ? clamp(sfx, 0, 1) : 0.8);
}

function createNoiseBuffer(ctx) {
  const length = Math.floor(ctx.sampleRate * 2);
  const fade = Math.floor(ctx.sampleRate * 0.02);
  const samples = makeLoopableNoise(length, fade);
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

export function createEngineSound({ preset = 'warm' } = {}) {
  let ctx = null;
  let mix = null;
  let limiter = null;
  let master = null;
  let chug = null;
  let chugGain = null;
  let lfo = null;
  let lfoDepth = null;
  let sub = null;
  let subGain = null;
  let bodyA = null;
  let bodyB = null;
  let bodyGain = null;
  let bodyFilter = null;
  let warmFilter = null;
  let air = null;
  let airGain = null;
  let airFilter = null;
  let blipGain = null;
  let started = false;
  let stopped = false;
  let disposed = false;
  let duckUntil = 0;
  let wasThrottle = false;
  let lastBlip = 0;
  let blipPitchUntil = 0;

  function start() {
    if (disposed) return;
    stopped = false;
    if (started) return;
    try {
      unlockAudio();
      ctx = getAudioContext();

      mix = ctx.createGain();
      mix.gain.value = 1;

      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -18;
      limiter.knee.value = 20;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.25;

      master = ctx.createGain();
      master.gain.value = 0;
      mix.connect(limiter);
      limiter.connect(master);
      master.connect(ctx.destination);

      chug = ctx.createOscillator();
      chug.type = 'triangle';
      chugGain = ctx.createGain();
      chugGain.gain.value = 0;
      chug.connect(chugGain);
      chugGain.connect(mix);

      blipGain = ctx.createGain();
      blipGain.gain.value = 0;
      chug.connect(blipGain);
      blipGain.connect(mix);

      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 8;
      lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0;
      lfo.connect(lfoDepth);
      lfoDepth.connect(chugGain.gain);
      lfo.start();

      sub = ctx.createOscillator();
      sub.type = 'sine';
      subGain = ctx.createGain();
      subGain.gain.value = 0;
      sub.connect(subGain);
      subGain.connect(mix);

      bodyA = ctx.createOscillator();
      bodyA.type = 'sawtooth';
      bodyA.detune.value = -4;
      bodyB = ctx.createOscillator();
      bodyB.type = 'sawtooth';
      bodyB.detune.value = 4;
      bodyGain = ctx.createGain();
      bodyGain.gain.value = 0;
      bodyFilter = ctx.createBiquadFilter();
      bodyFilter.type = 'lowpass';
      bodyFilter.Q.value = 1.2;
      warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'peaking';
      warmFilter.frequency.value = 600;
      warmFilter.Q.value = 1;
      warmFilter.gain.value = 4;
      bodyA.connect(bodyGain);
      bodyB.connect(bodyGain);
      bodyGain.connect(bodyFilter);
      bodyFilter.connect(warmFilter);
      warmFilter.connect(mix);

      air = ctx.createBufferSource();
      air.buffer = createNoiseBuffer(ctx);
      air.loop = true;
      airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = 900;
      airFilter.Q.value = 0.7;
      airGain = ctx.createGain();
      airGain.gain.value = 0;
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(mix);

      chug.start();
      sub.start();
      bodyA.start();
      bodyB.start();
      air.start();
      started = true;
    } catch {
      ctx = null;
      mix = null;
      limiter = null;
      master = null;
      chug = null;
      chugGain = null;
      lfo = null;
      lfoDepth = null;
      sub = null;
      subGain = null;
      bodyA = null;
      bodyB = null;
      bodyGain = null;
      bodyFilter = null;
      warmFilter = null;
      air = null;
      airGain = null;
      airFilter = null;
      blipGain = null;
    }
  }

  function update(speed, throttle = false, surface = 'asphalt', maxSpeed = 420) {
    if (disposed || stopped) return;
    if (!started) {
      if (!throttle && Math.abs(speed) < 2) return;
      start();
      if (!started) return;
    }

    const nowMs = performance.now();
    const pose = enginePose({ speed, maxSpeed, throttle, surface, preset });
    const duck = nowMs < duckUntil ? 0.7 : 1;
    const level = effectLevel();
    const t = ctx.currentTime;
    const smooth = 0.08;

    if (shouldBlip(wasThrottle, throttle, nowMs, lastBlip)) {
      lastBlip = nowMs;
      blipPitchUntil = nowMs + 120;
      try {
        blipGain.gain.cancelScheduledValues(t);
        blipGain.gain.setValueAtTime(0.02, t);
        blipGain.gain.setTargetAtTime(0.0001, t + 0.012, 0.04);
      } catch {}
    }

    const freq = pose.freq + (nowMs < blipPitchUntil ? 4 : 0);

    try {
      master.gain.setTargetAtTime(level * duck, t, 0.06);
      chug.frequency.setTargetAtTime(freq, t, 0.08);
      lfo.frequency.setTargetAtTime(pose.chugRate, t, 0.08);
      chugGain.gain.setTargetAtTime(pose.gain * 0.8, t, smooth);
      lfoDepth.gain.setTargetAtTime(pose.gain * pose.chugDepth * 0.5, t, smooth);
      sub.frequency.setTargetAtTime(freq / 2, t, 0.08);
      subGain.gain.setTargetAtTime(pose.gain * pose.subGain, t, smooth);
      bodyA.frequency.setTargetAtTime(freq * 1.5, t, 0.08);
      bodyB.frequency.setTargetAtTime(freq * 2, t, 0.08);
      bodyGain.gain.setTargetAtTime(pose.gain * pose.bodyGain, t, smooth);
      bodyFilter.frequency.setTargetAtTime(pose.cutoff, t, smooth);
      airGain.gain.setTargetAtTime(
        pose.gain * pose.airGain * (0.2 + pose.norm * 0.8),
        t,
        smooth
      );
    } catch {}

    wasThrottle = throttle;
  }

  function duckFor(duration = 350) {
    duckUntil = performance.now() + duration;
  }

  function stop() {
    stopped = true;
    if (!started || !master) return;
    try {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    } catch {}
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try {
      chug?.stop();
      sub?.stop();
      bodyA?.stop();
      bodyB?.stop();
      lfo?.stop();
      air?.stop();
    } catch {}
    try {
      chug?.disconnect();
      chugGain?.disconnect();
      blipGain?.disconnect();
      lfo?.disconnect();
      lfoDepth?.disconnect();
      sub?.disconnect();
      subGain?.disconnect();
      bodyA?.disconnect();
      bodyB?.disconnect();
      bodyGain?.disconnect();
      bodyFilter?.disconnect();
      warmFilter?.disconnect();
      air?.disconnect();
      airFilter?.disconnect();
      airGain?.disconnect();
      mix?.disconnect();
      limiter?.disconnect();
      master?.disconnect();
    } catch {}
    started = false;
    ctx = null;
    mix = null;
    limiter = null;
    master = null;
    chug = null;
    chugGain = null;
    lfo = null;
    lfoDepth = null;
    sub = null;
    subGain = null;
    bodyA = null;
    bodyB = null;
    bodyGain = null;
    bodyFilter = null;
    warmFilter = null;
    air = null;
    airGain = null;
    airFilter = null;
    blipGain = null;
  }

  return { start, update, stop, dispose, duck: duckFor };
}
