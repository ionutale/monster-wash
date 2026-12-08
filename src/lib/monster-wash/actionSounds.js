// Per-vehicle signature action cues. Kept apart from the wash recipes so the
// action set can grow without turning sound.js into a catalogue.

export const ACTION_SOUNDS = Object.freeze({
  actionLift: ({ tone, noise, after }) => {
    noise({ dur: 0.45, vol: 0.026, cutoff: 900 });
    tone({ freq: 115, dur: 0.5, type: 'sawtooth', vol: 0.016, slide: 70 });
    after(330, () => tone({ freq: 190, dur: 0.07, type: 'triangle', vol: 0.022, slide: -35 }));
  }
});
