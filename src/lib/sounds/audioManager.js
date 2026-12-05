import { get } from 'svelte/store';
import { settings } from '#lib/stores/settings.js';

let audioCtx = null;

function masterLevel() {
  const state = get(settings);
  if (!state.soundEnabled) return 0;
  const volume = state.soundVolume;
  return typeof volume === 'number' ? Math.min(1, Math.max(0, volume)) : 0.8;
}

function muted() {
  return masterLevel() <= 0;
}

// Effective SFX level: master volume times the effects slider.
function sfxLevel() {
  const volume = get(settings).sfxVolume;
  const sfx = typeof volume === 'number' ? Math.min(1, Math.max(0, volume)) : 0.8;
  return masterLevel() * sfx;
}

function getContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function getAudioContext() {
  return getContext();
}

export function isSoundEnabled() {
  return !muted();
}

export function getMasterLevel() {
  return masterLevel();
}

export function unlockAudio() {
  if (muted()) return;
  try {
    getContext();
  } catch {}
}

export function suspendAudio() {
  try {
    if (audioCtx?.state === 'running') audioCtx.suspend?.();
  } catch {}
}

function playTone(freq, duration, type = 'sine', volume = 0.3) {
  const level = volume * sfxLevel();
  if (muted() || level <= 0) return;
  try {
    const ctx = getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(level, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

export function playTap() {
  playTone(600, 0.08, 'sine', 0.2);
}

export function playPop(pitch = 1) {
  playTone(400 * pitch, 0.1, 'sine', 0.25);
  setTimeout(() => playTone(600 * pitch, 0.1, 'sine', 0.2), 60);
}

export function playMatch() {
  playTone(523, 0.15, 'sine', 0.2);
  setTimeout(() => playTone(659, 0.15, 'sine', 0.2), 100);
  setTimeout(() => playTone(784, 0.2, 'sine', 0.2), 200);
}

export function playWin() {
  const notes = [523, 587, 659, 784, 880, 1047];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.2, 'sine', 0.2), i * 80);
  });
}

let cheerBuffer = null;
let cheerLoading = null;

async function loadCheer() {
  if (cheerBuffer) return cheerBuffer;
  if (!cheerLoading) {
    cheerLoading = (async () => {
      try {
        const res = await fetch('/sounds/kids-cheer.mp3');
        if (!res.ok) return null;
        const ctx = getContext();
        cheerBuffer = await ctx.decodeAudioData(await res.arrayBuffer());
      } catch {
        cheerBuffer = null;
      }
      return cheerBuffer;
    })();
  }
  return cheerLoading;
}

export function playWinCheer() {
  if (muted() || sfxLevel() <= 0) return;
  loadCheer().then((buffer) => {
    if (buffer) {
      try {
        const ctx = getContext();
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = 0.7 * sfxLevel();
        src.buffer = buffer;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch {
        playWin();
      }
    } else {
      playWin();
    }
  });
}

export function playError() {
  playTone(200, 0.2, 'sawtooth', 0.15);
}

// Gentle "not this one" for toddler games: no sawtooth, low volume.
export function playSoftNo() {
  playTone(220, 0.16, 'sine', 0.07);
}

export function playSplash() {
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      playTone(300 + Math.random() * 400, 0.3, 'sine', 0.1);
    }, i * 50);
  }
}

let lastSplashChirpAt = -Infinity;

export function playSplashChirp() {
  if (muted()) return;
  const now = performance.now();
  if (now - lastSplashChirpAt < 120) return;
  lastSplashChirpAt = now;
  playTone(480 + Math.random() * 120, 0.1, 'sine', 0.08);
  setTimeout(() => playTone(720 + Math.random() * 120, 0.12, 'sine', 0.06), 55);
}

export function playGoal() {
  playWin();
  setTimeout(() => playTone(1047, 0.4, 'triangle', 0.3), 400);
}

export function vibrate(pattern = 30) {
  if (navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}
