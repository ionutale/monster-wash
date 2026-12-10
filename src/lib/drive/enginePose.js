// Pure engine voice mapping. Kept apart from Web Audio so the character can
// be reasoned about and tested without an AudioContext.

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const ENGINE_PRESETS = Object.freeze({
  warm: Object.freeze({
    idleFreq: 55,
    freqSpan: 60,
    throttlePitch: 6,
    chugBase: 8,
    chugSpan: 7,
    cutoffBase: 320,
    cutoffSpan: 1180,
    idleGain: 0.03,
    gainSpan: 0.13,
    bodyGain: 0.9,
    airGain: 0.5,
    subGain: 0.35,
    chugDepth: 0.45
  }),
  smooth: Object.freeze({
    idleFreq: 65,
    freqSpan: 70,
    throttlePitch: 5,
    chugBase: 12,
    chugSpan: 6,
    cutoffBase: 500,
    cutoffSpan: 1000,
    idleGain: 0.03,
    gainSpan: 0.11,
    bodyGain: 0.8,
    airGain: 0.4,
    subGain: 0.25,
    chugDepth: 0.3
  }),
  gruff: Object.freeze({
    idleFreq: 45,
    freqSpan: 50,
    throttlePitch: 7,
    chugBase: 6,
    chugSpan: 6,
    cutoffBase: 260,
    cutoffSpan: 1040,
    idleGain: 0.035,
    gainSpan: 0.15,
    bodyGain: 1,
    airGain: 0.6,
    subGain: 0.45,
    chugDepth: 0.6
  })
});

export function enginePose({
  speed = 0,
  maxSpeed = 420,
  throttle = false,
  surface = 'asphalt',
  preset = 'warm'
} = {}) {
  const voice = ENGINE_PRESETS[preset] ?? ENGINE_PRESETS.warm;
  const norm = clamp(Math.abs(speed) / Math.max(1, maxSpeed), 0, 1);
  const freq = voice.idleFreq + norm * voice.freqSpan + (throttle ? voice.throttlePitch : 0);

  return {
    norm,
    freq,
    bodyFreq: freq * 2,
    chugRate: voice.chugBase + norm * voice.chugSpan,
    chugDepth: voice.chugDepth,
    cutoff:
      voice.cutoffBase + norm * voice.cutoffSpan + (surface === 'mud' ? -90 : 0),
    gain: Math.min(0.2, voice.idleGain + norm * voice.gainSpan + (throttle ? 0.02 : 0)),
    bodyGain: voice.bodyGain,
    airGain: voice.airGain,
    subGain: voice.subGain
  };
}

export function shouldBlip(wasThrottle, throttle, now, lastBlip, minGap = 250) {
  return Boolean(
    throttle &&
      !wasThrottle &&
      Number.isFinite(now) &&
      now - lastBlip >= minGap
  );
}
