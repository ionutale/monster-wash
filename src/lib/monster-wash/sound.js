// The monster wash-bay palette. Soft, wet and positive: no negative sting, no
// music loop. Built on the shared mute-aware player so the effects slider
// applies immediately.

import { get } from 'svelte/store';
import { createGameSound } from '#lib/sounds/gameSound.js';
import { settings } from '#lib/stores/settings.js';
import { ACTION_SOUNDS } from './actionSounds.js';

export function createWashSound() {
  let lastRub = 0;

  const sound = createGameSound(
    {
      tap: ({ tone }) => {
        tone({ freq: 190, dur: 0.05, type: 'triangle', vol: 0.045, slide: -30 });
      },
      rubSuds: ({ noise }) => {
        noise({ dur: 0.08, vol: 0.018, cutoff: 1600 });
      },
      rubScrub: ({ noise }) => {
        noise({ dur: 0.07, vol: 0.02, cutoff: 1000 });
      },
      rubRinse: ({ noise }) => {
        noise({ dur: 0.08, vol: 0.02, cutoff: 2200 });
      },
      rubDry: ({ noise }) => {
        noise({ dur: 0.08, vol: 0.022, cutoff: 1600 });
      },
      rubShine: ({ tone }) => {
        tone({ freq: 1200, dur: 0.04, type: 'triangle', vol: 0.015 });
      },
      suds: ({ tone, noise, after }) => {
        noise({ dur: 0.34, vol: 0.045, cutoff: 2600 });
        tone({ freq: 320, dur: 0.04, type: 'sine', vol: 0.02 });
        after(110, () => tone({ freq: 460, dur: 0.06, type: 'sine', vol: 0.035, slide: 90 }));
        after(220, () => tone({ freq: 390, dur: 0.07, type: 'sine', vol: 0.03, slide: 120 }));
      },
      scrubDone: ({ tone, noise }) => {
        noise({ dur: 0.2, vol: 0.03, cutoff: 900 });
        tone({ freq: 190, dur: 0.1, type: 'triangle', vol: 0.018, slide: -20 });
      },
      rinse: ({ tone, noise, after }) => {
        noise({ dur: 1.1, vol: 0.055, cutoff: 900 });
        tone({ freq: 220, dur: 0.5, type: 'sine', vol: 0.02, slide: -60 });
        after(420, () => noise({ dur: 0.3, vol: 0.025, cutoff: 1600 }));
      },
      dry: ({ noise, after }) => {
        noise({ dur: 0.28, vol: 0.04, cutoff: 700 });
        after(120, () => noise({ dur: 0.38, vol: 0.05, cutoff: 2200 }));
      },
      shine: ({ tone, after }) => {
        tone({ freq: 784, dur: 0.12, type: 'triangle', vol: 0.06 });
        after(90, () => tone({ freq: 988, dur: 0.12, type: 'triangle', vol: 0.055 }));
        after(180, () => tone({ freq: 1319, dur: 0.22, type: 'triangle', vol: 0.05 }));
      },
      chime: ({ tone, after }) => {
        tone({ freq: 660, dur: 0.09, type: 'triangle', vol: 0.03 });
        after(90, () => tone({ freq: 880, dur: 0.12, type: 'triangle', vol: 0.028 }));
      },
      victory: ({ tone, after }) => {
        const notes = [523, 659, 784, 1047, 1319];
        notes.forEach((freq, i) => {
          after(i * 105, () => tone({ freq, dur: 0.24, type: 'triangle', vol: 0.06 }));
        });
        after(540, () => tone({ freq: 110, dur: 0.35, type: 'sawtooth', vol: 0.022, slide: 30 }));
      },
      splat: ({ tone, noise }) => {
        noise({ dur: 0.13, vol: 0.06, cutoff: 520 });
        tone({ freq: 120, dur: 0.1, type: 'sine', vol: 0.04, slide: -60 });
      },
      nudge: ({ tone }) => {
        tone({ freq: 120, dur: 0.045, type: 'triangle', vol: 0.02 });
      },
      jump: ({ tone, noise }) => {
        noise({ dur: 0.16, vol: 0.028, cutoff: 1200 });
        tone({ freq: 300, dur: 0.14, type: 'sine', vol: 0.03, slide: 90 });
      },
      land: ({ tone, noise }) => {
        noise({ dur: 0.14, vol: 0.04, cutoff: 700 });
        tone({ freq: 95, dur: 0.12, type: 'sine', vol: 0.04, slide: -35 });
      },
      mud: ({ noise }) => {
        noise({ dur: 0.11, vol: 0.018, cutoff: 500 });
      },
      ...ACTION_SOUNDS
    },
    { volume: () => get(settings).sfxVolume }
  );

  return {
    unlock() {
      sound.unlock();
    },
    tap() {
      sound.play('tap');
    },
    rub(stepId) {
      const now = performance.now();
      if (now - lastRub < 90) return;
      lastRub = now;
      sound.play(`rub${stepId[0].toUpperCase()}${stepId.slice(1)}`);
    },
    stepDone(stepId) {
      sound.play(stepId === 'scrub' ? 'scrubDone' : stepId);
      sound.play('chime');
    },
    victory() {
      sound.play('victory');
    },
    splat() {
      sound.play('splat');
    },
    nudge() {
      sound.play('nudge');
    },
    jump() {
      sound.play('jump');
    },
    land() {
      sound.play('land');
    },
    mud() {
      sound.play('mud');
    },
    action(key) {
      sound.play(key);
    },
    stop() {
      sound.stop();
    },
    dispose() {
      sound.dispose();
    }
  };
}
