// Per-vehicle signature action cues. Kept apart from the wash recipes so the
// action set can grow without turning sound.js into a catalogue.

export const ACTION_SOUNDS = Object.freeze({
  actionLift: ({ tone, noise, after }) => {
    noise({ dur: 0.45, vol: 0.026, cutoff: 900 });
    tone({ freq: 115, dur: 0.5, type: 'sawtooth', vol: 0.016, slide: 70 });
    after(330, () => tone({ freq: 190, dur: 0.07, type: 'triangle', vol: 0.022, slide: -35 }));
  },
  actionMunch: ({ tone, noise, after }) => {
    tone({ freq: 92, dur: 0.55, type: 'sawtooth', vol: 0.02, slide: 40 });
    after(180, () => noise({ dur: 0.42, vol: 0.03, cutoff: 700 }));
    after(420, () => noise({ dur: 0.3, vol: 0.022, cutoff: 1200 }));
  },
  actionRubble: ({ tone, noise, after }) => {
    tone({ freq: 105, dur: 0.5, type: 'sawtooth', vol: 0.018, slide: 55 });
    after(220, () => noise({ dur: 0.55, vol: 0.035, cutoff: 650 }));
    after(520, () => noise({ dur: 0.25, vol: 0.02, cutoff: 1800 }));
  },
  actionSwirl: ({ tone, noise }) => {
    tone({ freq: 70, dur: 0.85, type: 'triangle', vol: 0.022, slide: 25 });
    noise({ dur: 0.8, vol: 0.026, cutoff: 420 });
  },
  actionFlurry: ({ tone, noise, after }) => {
    tone({ freq: 130, dur: 0.45, type: 'sawtooth', vol: 0.016, slide: 45 });
    noise({ dur: 0.5, vol: 0.024, cutoff: 1600 });
    after(260, () => noise({ dur: 0.3, vol: 0.018, cutoff: 2600 }));
  },
  actionHook: ({ tone, noise, after }) => {
    tone({ freq: 240, dur: 0.6, type: 'triangle', vol: 0.014, slide: 120 });
    after(380, () => noise({ dur: 0.18, vol: 0.024, cutoff: 2200 }));
    after(560, () => tone({ freq: 520, dur: 0.08, type: 'triangle', vol: 0.018, slide: -80 }));
  },
  actionRumble: ({ tone, after }) => {
    tone({ freq: 740, dur: 0.1, type: 'triangle', vol: 0.02, slide: 80 });
    after(140, () => tone({ freq: 980, dur: 0.12, type: 'sine', vol: 0.018 }));
  }
});
