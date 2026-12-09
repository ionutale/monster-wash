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
  },
  actionGrumble: ({ tone, noise, after }) => {
    tone({ freq: 62, dur: 0.55, type: 'sawtooth', vol: 0.022, slide: 20 });
    after(180, () => noise({ dur: 0.22, vol: 0.03, cutoff: 520 }));
  },
  actionSpark: ({ tone, noise, after }) => {
    tone({ freq: 210, dur: 0.5, type: 'sawtooth', vol: 0.015, slide: 90 });
    after(260, () => noise({ dur: 0.55, vol: 0.03, cutoff: 2200 }));
  },
  actionSarge: ({ tone, noise, after }) => {
    noise({ dur: 0.3, vol: 0.03, cutoff: 480 });
    after(220, () => tone({ freq: 440, dur: 0.12, type: 'square', vol: 0.018 }));
    after(360, () => tone({ freq: 330, dur: 0.16, type: 'square', vol: 0.016 }));
  },
  actionCabby: ({ tone, after }) => {
    tone({ freq: 1046, dur: 0.1, type: 'triangle', vol: 0.02 });
    after(140, () => tone({ freq: 1318, dur: 0.14, type: 'triangle', vol: 0.018 }));
    after(320, () => tone({ freq: 392, dur: 0.16, type: 'square', vol: 0.014 }));
  },
  actionSplash: ({ tone, noise, after }) => {
    noise({ dur: 0.8, vol: 0.035, cutoff: 1800 });
    tone({ freq: 180, dur: 0.3, type: 'sine', vol: 0.012, slide: -40 });
    after(420, () => noise({ dur: 0.3, vol: 0.02, cutoff: 2600 }));
  },
  actionClover: ({ tone, noise, after }) => {
    tone({ freq: 78, dur: 0.5, type: 'sawtooth', vol: 0.02, slide: 35 });
    after(240, () => noise({ dur: 0.24, vol: 0.024, cutoff: 700 }));
  },
  actionRev: ({ tone, noise, after }) => {
    tone({ freq: 320, dur: 0.28, type: 'sawtooth', vol: 0.016, slide: 180 });
    after(180, () => noise({ dur: 0.4, vol: 0.03, cutoff: 1500 }));
    after(380, () => tone({ freq: 160, dur: 0.18, type: 'triangle', vol: 0.018, slide: -60 }));
  },
  actionSiren: ({ tone, after }) => {
    tone({ freq: 620, dur: 0.22, type: 'square', vol: 0.016, slide: 120 });
    after(220, () => tone({ freq: 760, dur: 0.24, type: 'square', vol: 0.014, slide: -100 }));
  },
  actionBumble: ({ tone, noise, after }) => {
    noise({ dur: 0.2, vol: 0.02, cutoff: 1200 });
    after(160, () => tone({ freq: 660, dur: 0.1, type: 'triangle', vol: 0.02 }));
    after(280, () => tone({ freq: 880, dur: 0.12, type: 'triangle', vol: 0.018 }));
  },
  actionScoop: ({ tone, after }) => {
    tone({ freq: 880, dur: 0.1, type: 'triangle', vol: 0.018 });
    after(120, () => tone({ freq: 1175, dur: 0.12, type: 'triangle', vol: 0.016 }));
    after(260, () => tone({ freq: 1568, dur: 0.16, type: 'triangle', vol: 0.014 }));
  },
  actionPatch: ({ tone, noise, after }) => {
    noise({ dur: 0.18, vol: 0.022, cutoff: 900 });
    after(180, () => tone({ freq: 740, dur: 0.1, type: 'square', vol: 0.016 }));
    after(300, () => tone({ freq: 980, dur: 0.1, type: 'square', vol: 0.014 }));
  },
  actionDoze: ({ tone, noise, after }) => {
    tone({ freq: 88, dur: 0.5, type: 'sawtooth', vol: 0.02, slide: 40 });
    after(260, () => noise({ dur: 0.4, vol: 0.032, cutoff: 600 }));
  },
  actionRoam: ({ tone, noise, after }) => {
    tone({ freq: 150, dur: 0.5, type: 'triangle', vol: 0.016, slide: 60 });
    after(300, () => noise({ dur: 0.16, vol: 0.02, cutoff: 1400 }));
    after(430, () => tone({ freq: 300, dur: 0.08, type: 'triangle', vol: 0.018, slide: -30 }));
  },
  actionGulp: ({ tone, noise, after }) => {
    noise({ dur: 0.7, vol: 0.034, cutoff: 700 });
    tone({ freq: 70, dur: 0.6, type: 'sawtooth', vol: 0.016, slide: 30 });
    after(380, () => noise({ dur: 0.3, vol: 0.022, cutoff: 1600 }));
  }
});
