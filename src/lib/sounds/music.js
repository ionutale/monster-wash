// A quiet, generated wash-bay melody. No audio files to cache, and every note
// follows the master and music sliders live.

import { get } from 'svelte/store';
import { getAudioContext, isSoundEnabled } from './audioManager.js';
import { settings } from '#lib/stores/settings.js';

const NOTES = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
let ctx = null;
let gain = null;
let timer = null;
let noteIndex = 0;
let unlocked = false;

function musicLevel() {
  const state = get(settings);
  if (!state.soundEnabled) return 0;
  const master = Math.min(1, Math.max(0, Number(state.soundVolume) || 0));
  const music = Math.min(1, Math.max(0, Number(state.musicVolume) || 0));
  return master * music;
}

function applyLevel() {
  if (!gain || !ctx) return;
  try {
    gain.gain.setTargetAtTime(musicLevel() * 0.5, ctx.currentTime, 0.08);
  } catch {}
}

settings.subscribe(() => {
  applyLevel();
  if (unlocked && !timer && musicLevel() > 0) startMusic();
});

function playNote() {
  if (!ctx || !gain) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = NOTES[noteIndex % NOTES.length];
    noteIndex += 1;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.18, now + 0.45);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
    osc.connect(envelope);
    envelope.connect(gain);
    osc.start(now);
    osc.stop(now + 2.4);
  } catch {}
}

export function startMusic() {
  unlocked = true;
  if (timer || !isSoundEnabled() || musicLevel() <= 0) return;
  try {
    ctx = getAudioContext();
    gain = ctx.createGain();
    gain.gain.value = musicLevel() * 0.5;
    gain.connect(ctx.destination);
    playNote();
    timer = setInterval(playNote, 1800);
  } catch {
    ctx = null;
    gain = null;
  }
}
